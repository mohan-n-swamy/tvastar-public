// rigor: small (leaf worker under repo-root .rigor.md)
// Typed HTTP + SSE client for @tvastar/web (`/api/v1/*`).
// - Hydrates in-memory `csrfToken` from `GET /api/v1/auth/me` (never stored in cookies/localStorage).
// - Sends `X-CSRF-Token` + RFC 9562 UUIDv7 `Idempotency-Key` on POST / PATCH / DELETE.
// - Exposes typed `ApiClientError` (`code`, `retryable`, `details.field_errors`, `details.ai_fallback`).
// - Provides ref-counted `EventSource('/api/v1/events/stream')` invalidation subscriber.
// - Zero hardcoded role maps (DM-W459): permissions come strictly from `/api/v1/auth/me` `effective_permissions`.

import {
  AI_BUDGET_EXHAUSTED_MESSAGE,
  CAPTURE_SOURCE,
  isApiErrorCode,
  type AiFallbackDetail,
  type ApiErrorCode,
  type ApiErrorDetails,
  type ApiErrorEnvelope,
  type ApiListSuccess,
  type ApiMeta,
  type ApiSuccess,
  type ApiWriteSuccess,
  type BigIntId,
  type CodeInt,
  type ExtraFieldsMap,
  type FieldError,
  type IsoDate,
  type PageInfo,
  type Paise,
  type StateTransitionRequest,
  type StatefulEntitySummary,
  type ToolAdminContact,
  type UtcInstant,
  type UuidV7,
  type WriteReceipt,
} from '@tvastar/core';
import type {
  ActiveListNo,
  FileUploadCompleteRequest,
  FileUploadInitRequest,
  ManualRow,
  ParsedDocConfirmRequest,
  ParsedDocumentPreview,
  ParsedDocumentPreviewRow,
  RolePolicyUpdate,
} from '@tvastar/contracts';
import {
  acquireCameraGeoOutcome,
  acquireFreshGeoFix,
  burnEvidenceWatermarkOntoImage,
  clearLastKnownGeoFix,
  evaluateStoreLocation,
  isVerifiedCameraFile,
  isWebCameraOnlyArtifact,
  sha256HexOfBlob,
  type StoreGeoPin,
} from '../lib/camera-stamp';
import {
  clearOfflineQueueOnSignOut,
  discardFailedOfflineItems,
  enqueueOfflineMediaUpload,
  enqueueOfflineMutation,
  flushOfflineQueue,
  referencesPendingOfflineFile,
  registerOfflineFlushHandlers,
  setOfflineQueueOwnerEmail,
  useOfflineQueueStatus,
  type OfflineMediaQueueItem,
  type OfflineQueueSnapshot,
} from '../lib/offline-queue';

export {
  AI_BUDGET_EXHAUSTED_MESSAGE,
  discardFailedOfflineItems,
  flushOfflineQueue,
  useOfflineQueueStatus,
  type OfflineQueueSnapshot,
};

// ---------------------------------------------------------------------------
// RFC 9562 UUIDv7 generator (browser-native, zero Node imports)
// ---------------------------------------------------------------------------

function randomBytes16(): Uint8Array {
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return bytes;
}

/** Generate a lowercase RFC 9562 UUIDv7 for `Idempotency-Key` and client-side IDs. */
export function generateUuidV7(nowMs = Date.now()): UuidV7 {
  const bytes = randomBytes16();
  const ts = BigInt(Math.max(0, Math.trunc(nowMs)));
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x70;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;

  let hex = '';
  for (let i = 0; i < 16; i += 1) {
    hex += (bytes[i] ?? 0).toString(16).padStart(2, '0');
  }
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

// ---------------------------------------------------------------------------
// In-memory CSRF token state (13-auth §3.5 — never persisted to cookie/storage)
// ---------------------------------------------------------------------------

let inMemoryCsrfToken: string | null = null;
let pendingCsrfHydration: Promise<string | null> | null = null;
let serverClockOffsetMs = 0;
let lastKnownAuthEmail: string | null = null;
const storePinCache = new Map<string, StoreGeoPin>();

export function getCsrfToken(): string | null {
  return inMemoryCsrfToken;
}

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token && token.trim().length > 0 ? token.trim() : null;
}

export function clearCsrfToken(): void {
  inMemoryCsrfToken = null;
}

export function isBrowserOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

// ---------------------------------------------------------------------------
// Typed ApiClientError (16-api-conventions §5)
// ---------------------------------------------------------------------------

export interface ApiClientErrorInit {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly message: string;
  readonly retryable: boolean;
  readonly details?: ApiErrorDetails;
  readonly requestId?: string;
  readonly retryAfterSeconds?: number;
  readonly cause?: unknown;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly retryable: boolean;
  readonly details: ApiErrorDetails | undefined;
  readonly requestId: string | undefined;
  readonly retryAfterSeconds: number | undefined;

  constructor(init: ApiClientErrorInit) {
    super(init.message);
    this.name = 'ApiClientError';
    this.status = init.status;
    this.code = init.code;
    this.retryable = init.retryable;
    this.details = init.details;
    this.requestId = init.requestId;
    this.retryAfterSeconds = init.retryAfterSeconds;
    if (init.cause !== undefined) {
      (this as { cause?: unknown }).cause = init.cause;
    }
  }

  get fieldErrors(): readonly FieldError[] {
    return this.details?.field_errors ?? [];
  }

  get aiFallback(): AiFallbackDetail | undefined {
    return this.details?.ai_fallback;
  }

  get isAiBudgetExhausted(): boolean {
    return this.code === 'AI_BUDGET_EXHAUSTED';
  }

  get isAuthError(): boolean {
    return this.code === 'AUTH_REQUIRED' || this.code === 'SESSION_REVOKED';
  }
}

export function isApiClientError(value: unknown): value is ApiClientError {
  return value instanceof ApiClientError;
}

// ---------------------------------------------------------------------------
// Shared Wire DTOs (Auth, Rules Drawer, Shell, Admin, Settings, Geography)
// ---------------------------------------------------------------------------

export interface ActiveRoleGrant {
  readonly role_code: CodeInt;
  readonly role_alias: string;
  readonly zone_id: BigIntId | null;
  readonly city_id: BigIntId | null;
  readonly cluster_id: BigIntId | null;
}

export interface EffectivePermissions {
  readonly scope_all?: boolean;
  readonly commercial_allowed: boolean;
  readonly settings_keeper: boolean;
  readonly allowed_screens: readonly string[];
  readonly allowed_actions: readonly string[];
}

export interface AuthUser {
  readonly id: BigIntId;
  readonly email_ci: string;
  readonly display_name: string;
  readonly is_outside: boolean;
  readonly vendor_company_id?: BigIntId | null;
  readonly extra_fields_json: ExtraFieldsMap;
  readonly roles: readonly ActiveRoleGrant[];
  readonly effective_permissions: EffectivePermissions;
}

export interface AuthScopeSummary {
  readonly scope_all: boolean;
  readonly commercial_allowed: boolean;
  readonly settings_keeper: boolean;
  readonly zone_ids: readonly BigIntId[];
  readonly city_ids: readonly BigIntId[];
  readonly cluster_ids: readonly BigIntId[];
  readonly store_ids: readonly BigIntId[];
  readonly vendor_company_id: BigIntId | null;
}

export interface AuthMePayload {
  readonly session_id: BigIntId;
  readonly csrf_token?: string;
  readonly expires_at_utc: UtcInstant;
  readonly idle_expires_at_utc: UtcInstant | null;
  readonly trusted_until_utc: UtcInstant | null;
  readonly reauth_at_utc?: UtcInstant;
  readonly user: AuthUser;
  readonly roles?: readonly ActiveRoleGrant[];
  readonly scope?: AuthScopeSummary;
  readonly landing_route: string;
}

export interface AuthSessionItem {
  readonly session_id: BigIntId;
  readonly is_current: boolean;
  readonly session_kind_code: CodeInt;
  readonly client_kind_code: CodeInt;
  readonly device_id: string | null;
  readonly device_label: string | null;
  readonly is_trusted: boolean;
  readonly trusted_until_utc: UtcInstant | null;
  readonly created_at_utc: UtcInstant;
  readonly last_seen_at_utc: UtcInstant;
  readonly expires_at_utc: UtcInstant;
}

export interface OtpRequestResult {
  readonly sent: true;
  readonly expires_in_seconds: number;
  readonly cooldown_seconds: number;
}

export interface SignInResult {
  readonly session_id: BigIntId;
  readonly csrf_token?: string;
  readonly expires_at_utc: UtcInstant;
  readonly idle_expires_at_utc: UtcInstant | null;
  readonly trusted_until_utc: UtcInstant | null;
  readonly user: AuthUser;
  readonly landing_route: string;
}

/** DB-driven screen visibility check (DM-W459 — zero hardcoded role maps). */
export function hasAllowedScreen(me: AuthMePayload | null | undefined, screenId: string): boolean {
  if (!me) return false;
  const screens = me.user.effective_permissions.allowed_screens;
  return screens.includes('*') || screens.includes(screenId);
}

/** DB-driven action permission check (DM-W459 — zero hardcoded role maps). */
export function hasAllowedAction(me: AuthMePayload | null | undefined, actionKey: string): boolean {
  if (!me) return false;
  const actions = me.user.effective_permissions.allowed_actions;
  return actions.includes('*') || actions.includes(actionKey);
}

export interface RulesDrawerDayLimitRow {
  readonly step_key: string;
  readonly work_kind_code?: CodeInt;
  readonly work_kind_alias?: string;
  readonly usual_days: number | null;
  readonly max_days: number | null;
  readonly remind_every_days: number | null;
}

export interface RulesDrawerHouseRuleRow {
  readonly rule_key: string;
  readonly rule_text: string;
  readonly screen_ids?: readonly string[];
}

export interface RulesDrawerVersionBlock {
  readonly master_version_id: BigIntId;
  readonly version_no: number;
  readonly effective_from_utc: UtcInstant;
  readonly pinned_to_store?: boolean;
  readonly payload: Record<string, unknown>;
}

/** Accepts both the version-envelope shape (store-spine-service) and row-array shape (20-shared §1.4). */
export interface RulesDrawerPayload {
  readonly screen_id?: string;
  readonly store_id?: BigIntId | null;
  readonly day_limits_version_id?: BigIntId;
  readonly house_rules_version_id?: BigIntId;
  readonly day_limits: RulesDrawerVersionBlock | readonly RulesDrawerDayLimitRow[] | null;
  readonly house_rules: RulesDrawerVersionBlock | readonly RulesDrawerHouseRuleRow[] | null;
  readonly watched_thresholds?: RulesDrawerVersionBlock | null;
  readonly policy_scalars?: readonly Record<string, unknown>[];
}

export interface FileUploadInitData {
  readonly upload_id: UuidV7;
  readonly file_id: UuidV7;
  readonly put_url: string;
  readonly put_headers?: Record<string, string>;
  readonly expires_at_utc?: UtcInstant;
  readonly already_completed?: boolean;
}

export interface FileUploadCompleteData {
  readonly file_id: UuidV7;
  readonly sha256?: string;
  readonly size_bytes?: number;
  readonly mime?: string;
  readonly parsed_document?: ParsedDocumentPreview | Record<string, unknown> | null;
  readonly queued_offline?: boolean;
}

export interface RolePolicyRow {
  readonly role_code: CodeInt;
  readonly alias: string;
  readonly meaning: string;
  readonly active: boolean;
  readonly scope_kind_code: CodeInt;
  readonly scope_kind_alias: string;
  readonly commercial_allowed: boolean;
  readonly settings_keeper: boolean;
  readonly allowed_screens: readonly string[];
  readonly allowed_actions: readonly string[];
  readonly extra_fields_json: ExtraFieldsMap;
  readonly version: number;
  readonly updated_at_utc: UtcInstant;
  readonly active_user_count?: number;
}

export interface ZoneRow {
  readonly id: BigIntId;
  readonly zone_code: string;
  readonly name: string;
  readonly active: boolean;
  readonly extra_fields_json: ExtraFieldsMap;
  readonly version: number;
  readonly city_count?: number;
  readonly retail_head_names?: readonly string[];
}

export interface CityGeoRow {
  readonly id: BigIntId;
  readonly zone_id: BigIntId | null;
  readonly zone_code: string | null;
  readonly zone_name: string | null;
  readonly city_code: string;
  readonly name: string;
  readonly next_property_seq: number;
  readonly next_store_seq: number;
  readonly next_property_ref_preview?: string;
  readonly next_store_id_preview?: string;
  readonly active: boolean;
  readonly extra_fields_json: ExtraFieldsMap;
  readonly version: number;
  readonly cluster_count?: number;
}

export interface ClusterRow {
  readonly id: BigIntId;
  readonly city_id: BigIntId;
  readonly city_code?: string;
  readonly city_name?: string;
  readonly cluster_code: string;
  readonly name: string;
  readonly store_manager_user_id: BigIntId | null;
  readonly store_manager_name?: string | null;
  readonly active: boolean;
  readonly extra_fields_json: ExtraFieldsMap;
  readonly version: number;
  readonly store_count?: number;
}

export interface ApiListWithExtra<T, TExtra extends Record<string, unknown> = Record<string, unknown>>
  extends ApiListSuccess<T> {
  readonly summary?: TExtra;
  readonly counts?: Record<string, number>;
}

// ---------------------------------------------------------------------------
// Core fetch implementation
// ---------------------------------------------------------------------------

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  readonly method?: HttpMethod;
  readonly query?: Record<string, string | number | boolean | null | undefined>;
  readonly body?: unknown;
  readonly idempotencyKey?: UuidV7;
  readonly skipIdempotencyKey?: boolean;
  readonly skipCsrf?: boolean;
  readonly headers?: Record<string, string>;
  readonly signal?: AbortSignal;
}

const API_BASE = '/api/v1';

export function buildApiUrl(
  path: string,
  query?: Record<string, string | number | boolean | null | undefined>,
): string {
  const normalizedPath = path.startsWith('/api/v1')
    ? path
    : `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;
  if (!query) return normalizedPath;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs.length > 0 ? `${normalizedPath}?${qs}` : normalizedPath;
}

function parseRetryAfter(headerValue: string | null): number | undefined {
  if (!headerValue) return undefined;
  const parsed = Number.parseInt(headerValue.trim(), 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function isApiErrorEnvelope(value: unknown): value is ApiErrorEnvelope {
  if (typeof value !== 'object' || value === null) return false;
  const rec = value as Record<string, unknown>;
  if (rec['ok'] !== false) return false;
  const err = rec['error'];
  if (typeof err !== 'object' || err === null) return false;
  const errRec = err as Record<string, unknown>;
  return typeof errRec['code'] === 'string' && typeof errRec['message'] === 'string';
}

function statusToFallbackErrorCode(status: number): ApiErrorCode {
  if (status === 401) return 'AUTH_REQUIRED';
  if (status === 403) return 'FORBIDDEN_ROLE';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'VERSION_CONFLICT';
  if (status === 413) return 'PAYLOAD_TOO_LARGE';
  if (status === 415) return 'UNSUPPORTED_MEDIA_TYPE';
  if (status === 422) return 'VALIDATION_FAILED';
  if (status === 428) return 'PRECONDITION_REQUIRED';
  if (status === 429) return 'RATE_LIMITED';
  if (status === 503) return 'DEPENDENCY_UNAVAILABLE';
  return 'INTERNAL_ERROR';
}

async function ensureCsrfHydrated(): Promise<string | null> {
  if (inMemoryCsrfToken !== null) return inMemoryCsrfToken;
  if (pendingCsrfHydration !== null) return pendingCsrfHydration;

  pendingCsrfHydration = (async () => {
    try {
      const res = await fetch(buildApiUrl('/auth/me'), {
        method: 'GET',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return null;
      const json: unknown = await res.json().catch(() => null);
      if (typeof json === 'object' && json !== null) {
        const data = (json as Record<string, unknown>)['data'];
        if (typeof data === 'object' && data !== null) {
          const token = (data as Record<string, unknown>)['csrf_token'];
          if (typeof token === 'string' && token.trim().length > 0) {
            setCsrfToken(token);
            return inMemoryCsrfToken;
          }
        }
      }
      return null;
    } catch {
      return null;
    } finally {
      pendingCsrfHydration = null;
    }
  })();

  return pendingCsrfHydration;
}

/**
 * Raw typed fetch returning the parsed API envelope (`ApiSuccess<T>`, `ApiListSuccess<T>`, or `ApiWriteSuccess<T>`).
 * Throws `ApiClientError` on non-2xx responses or network failures.
 */
export async function apiRequestRaw<TEnvelope>(
  path: string,
  options: RequestOptions = {},
): Promise<TEnvelope> {
  const method: HttpMethod = options.method ?? 'GET';
  const isMutation = method === 'POST' || method === 'PATCH' || method === 'DELETE';
  const url = buildApiUrl(path, options.query);

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options.headers,
  };

  if (isMutation) {
    if (!options.skipIdempotencyKey && headers['Idempotency-Key'] === undefined) {
      headers['Idempotency-Key'] = options.idempotencyKey ?? generateUuidV7();
    }
    if (!options.skipCsrf && headers['X-CSRF-Token'] === undefined) {
      const token = inMemoryCsrfToken ?? (await ensureCsrfHydrated());
      if (token !== null) {
        headers['X-CSRF-Token'] = token;
      }
    }
  }

  let bodyStr: string | undefined;
  if (options.body !== undefined) {
    headers['Content-Type'] = headers['Content-Type'] ?? 'application/json';
    bodyStr = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers,
      body: bodyStr,
      signal: options.signal,
    });
  } catch (err) {
    throw new ApiClientError({
      status: 0,
      code: 'DEPENDENCY_UNAVAILABLE',
      message: isBrowserOnline()
        ? 'Could not reach Tvastar. Check your connection and try again.'
        : 'Needs internet connection to record this decision.',
      retryable: true,
      cause: err,
    });
  }

  const retryAfterSeconds = parseRetryAfter(response.headers.get('Retry-After'));
  const rawText = await response.text().catch(() => '');
  let parsed: unknown = null;
  if (rawText.trim().length > 0) {
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    if (isApiErrorEnvelope(parsed)) {
      const rawCode = parsed.error.code;
      const code: ApiErrorCode = isApiErrorCode(rawCode)
        ? rawCode
        : statusToFallbackErrorCode(response.status);
      if (code === 'AUTH_REQUIRED' || code === 'SESSION_REVOKED') {
        clearCsrfToken();
      }
      throw new ApiClientError({
        status: response.status,
        code,
        message: parsed.error.message,
        retryable: parsed.error.retryable,
        details: parsed.error.details,
        requestId: parsed.meta?.request_id,
        retryAfterSeconds,
      });
    }

    const fallbackCode = statusToFallbackErrorCode(response.status);
    if (fallbackCode === 'AUTH_REQUIRED') {
      clearCsrfToken();
    }
    throw new ApiClientError({
      status: response.status,
      code: fallbackCode,
      message: response.statusText || `Request failed (${response.status}).`,
      retryable: response.status >= 500 || response.status === 429,
      retryAfterSeconds,
    });
  }

  const metaTs =
    typeof parsed === 'object' &&
    parsed !== null &&
    typeof (parsed as Record<string, unknown>)['meta'] === 'object' &&
    (parsed as Record<string, unknown>)['meta'] !== null
      ? ((parsed as { meta?: { timestamp_utc?: unknown } }).meta?.timestamp_utc ?? null)
      : null;
  if (typeof metaTs === 'string') {
    const metaMs = Date.parse(metaTs);
    if (Number.isFinite(metaMs)) {
      serverClockOffsetMs = metaMs - Date.now();
    }
  } else {
    const serverDateHdr = response.headers.get('date');
    if (serverDateHdr) {
      const serverMs = Date.parse(serverDateHdr);
      if (Number.isFinite(serverMs)) {
        serverClockOffsetMs = serverMs - Date.now();
      }
    }
  }

  return parsed as TEnvelope;
}

export async function apiGet<T>(
  path: string,
  query?: RequestOptions['query'],
  options?: Omit<RequestOptions, 'method' | 'query' | 'body'>,
): Promise<ApiSuccess<T>> {
  return apiRequestRaw<ApiSuccess<T>>(path, { ...options, method: 'GET', query });
}

export async function apiGetList<T, TExtra extends Record<string, unknown> = Record<string, unknown>>(
  path: string,
  query?: RequestOptions['query'],
  options?: Omit<RequestOptions, 'method' | 'query' | 'body'>,
): Promise<ApiListWithExtra<T, TExtra>> {
  return apiRequestRaw<ApiListWithExtra<T, TExtra>>(path, { ...options, method: 'GET', query });
}

export async function apiPost<T>(
  path: string,
  body?: unknown,
  options?: Omit<RequestOptions, 'method' | 'body'>,
): Promise<ApiWriteSuccess<T>> {
  return apiRequestRaw<ApiWriteSuccess<T>>(path, { ...options, method: 'POST', body });
}

export async function apiPostSuccess<T>(
  path: string,
  body?: unknown,
  options?: Omit<RequestOptions, 'method' | 'body'>,
): Promise<ApiSuccess<T>> {
  return apiRequestRaw<ApiSuccess<T>>(path, { ...options, method: 'POST', body });
}

export async function apiPatch<T>(
  path: string,
  body?: unknown,
  options?: Omit<RequestOptions, 'method' | 'body'>,
): Promise<ApiWriteSuccess<T>> {
  return apiRequestRaw<ApiWriteSuccess<T>>(path, { ...options, method: 'PATCH', body });
}

export async function apiDelete<T>(
  path: string,
  options?: Omit<RequestOptions, 'method'>,
): Promise<ApiSuccess<T>> {
  return apiRequestRaw<ApiSuccess<T>>(path, { ...options, method: 'DELETE' });
}

// ---------------------------------------------------------------------------
// SSE Invalidation Stream (`EventSource('/api/v1/events/stream')`, 16 §12.2)
// ---------------------------------------------------------------------------

export interface InvalidationEvent {
  readonly event_id: string;
  readonly store_id: BigIntId | null;
  readonly subject_table: string;
  readonly subject_id: string;
  readonly event_type_code: CodeInt;
  readonly occurred_at_utc: UtcInstant;
}

export type SseConnectionStatus = 'idle' | 'connecting' | 'open' | 'reconnecting' | 'closed';

export interface InvalidationSubscriptionOptions {
  readonly tables?: readonly string[];
  readonly storeId?: BigIntId;
  readonly onStatusChange?: (status: SseConnectionStatus) => void;
}

type InvalidationListener = (event: InvalidationEvent) => void;

interface SubscriberEntry {
  readonly listener: InvalidationListener;
  readonly tables: ReadonlySet<string> | null;
  readonly storeId: BigIntId | null;
  readonly onStatusChange: ((status: SseConnectionStatus) => void) | undefined;
}

const subscribers = new Set<SubscriberEntry>();
let sharedEventSource: EventSource | null = null;
let currentSseStatus: SseConnectionStatus = 'idle';

function setSseStatus(next: SseConnectionStatus): void {
  currentSseStatus = next;
  for (const sub of subscribers) {
    sub.onStatusChange?.(next);
  }
}

function parseInvalidationFrame(rawData: string): InvalidationEvent | null {
  try {
    const parsed: unknown = JSON.parse(rawData);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const rec = parsed as Record<string, unknown>;
    if (
      typeof rec['event_id'] !== 'string' ||
      typeof rec['subject_table'] !== 'string' ||
      typeof rec['subject_id'] !== 'string' ||
      typeof rec['event_type_code'] !== 'number'
    ) {
      return null;
    }
    return {
      event_id: rec['event_id'],
      store_id: typeof rec['store_id'] === 'string' ? rec['store_id'] : null,
      subject_table: rec['subject_table'],
      subject_id: rec['subject_id'],
      event_type_code: rec['event_type_code'],
      occurred_at_utc:
        typeof rec['occurred_at_utc'] === 'string'
          ? rec['occurred_at_utc']
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function dispatchInvalidation(event: InvalidationEvent): void {
  for (const sub of subscribers) {
    if (sub.tables !== null && !sub.tables.has(event.subject_table)) continue;
    if (sub.storeId !== null && event.store_id !== null && event.store_id !== sub.storeId) continue;
    try {
      sub.listener(event);
    } catch {
      // Isolate individual subscriber failures
    }
  }
}

function openSharedEventSource(): void {
  if (sharedEventSource !== null) return;
  if (typeof globalThis.EventSource === 'undefined') return;

  setSseStatus('connecting');
  const source = new EventSource('/api/v1/events/stream', { withCredentials: true });
  sharedEventSource = source;

  const handleFrame = (evt: MessageEvent) => {
    if (typeof evt.data !== 'string') return;
    const parsed = parseInvalidationFrame(evt.data);
    if (parsed !== null) {
      dispatchInvalidation(parsed);
    }
  };

  source.addEventListener('open', () => {
    setSseStatus('open');
  });
  source.addEventListener('invalidate', handleFrame as EventListener);
  source.addEventListener('message', handleFrame as EventListener);
  source.addEventListener('error', () => {
    if (source.readyState === EventSource.CLOSED) {
      setSseStatus('closed');
    } else {
      setSseStatus('reconnecting');
    }
  });
}

function closeSharedEventSourceIfUnused(): void {
  if (subscribers.size > 0 || sharedEventSource === null) return;
  sharedEventSource.close();
  sharedEventSource = null;
  setSseStatus('idle');
}

/**
 * Subscribe to zero-PII invalidation hints over `EventSource('/api/v1/events/stream')`.
 * Returns an unsubscribe function; closes the shared EventSource when the last listener unsubscribes.
 */
export function subscribeInvalidations(
  listener: InvalidationListener,
  options: InvalidationSubscriptionOptions = {},
): () => void {
  const entry: SubscriberEntry = {
    listener,
    tables: options.tables && options.tables.length > 0 ? new Set(options.tables) : null,
    storeId: options.storeId ?? null,
    onStatusChange: options.onStatusChange,
  };
  subscribers.add(entry);
  openSharedEventSource();
  entry.onStatusChange?.(currentSseStatus);

  return () => {
    subscribers.delete(entry);
    closeSharedEventSourceIfUnused();
  };
}

// ---------------------------------------------------------------------------
// Auth & Session endpoints
// ---------------------------------------------------------------------------

export async function fetchMe(signal?: AbortSignal): Promise<AuthMePayload> {
  const res = await apiGet<AuthMePayload>('/auth/me', undefined, { signal });
  if (typeof res.data.csrf_token === 'string' && res.data.csrf_token.length > 0) {
    setCsrfToken(res.data.csrf_token);
  }
  if (typeof res.data.user?.email_ci === 'string' && res.data.user.email_ci.length > 0) {
    lastKnownAuthEmail = res.data.user.email_ci;
    setOfflineQueueOwnerEmail(lastKnownAuthEmail);
    try {
      sessionStorage.setItem('tvastar_auth_email_ci', lastKnownAuthEmail);
    } catch {
      // ignore private mode storage restrictions
    }
  }
  return res.data;
}

export async function fetchHelpContact(signal?: AbortSignal): Promise<ToolAdminContact> {
  const res = await apiGet<ToolAdminContact>('/auth/help-contact', undefined, { signal });
  return res.data;
}

export function buildGoogleSignInUrl(redirectPath?: string, reauth = false): string {
  return buildApiUrl('/auth/google/start', {
    redirect: redirectPath,
    reauth: reauth ? '1' : undefined,
  });
}

export async function requestOutsideOtp(
  email: string,
  purposeCode: 9494 | 9495 = 9494,
): Promise<OtpRequestResult> {
  const res = await apiPostSuccess<OtpRequestResult>(
    '/auth/otp/request',
    { email, purpose_code: purposeCode },
    { skipCsrf: purposeCode === 9494 },
  );
  return res.data;
}

export async function verifyOutsideOtp(
  email: string,
  code: string,
  purposeCode: 9494 | 9495 = 9494,
): Promise<SignInResult> {
  const res = await apiPostSuccess<SignInResult>(
    '/auth/otp/verify',
    {
      email,
      code,
      client_kind_code: 9497,
      purpose_code: purposeCode,
    },
    { skipCsrf: purposeCode === 9494 },
  );
  if (typeof res.data.csrf_token === 'string' && res.data.csrf_token.length > 0) {
    setCsrfToken(res.data.csrf_token);
  }
  return res.data;
}

export async function listAuthSessions(signal?: AbortSignal): Promise<readonly AuthSessionItem[]> {
  const res = await apiGet<{ readonly sessions: readonly AuthSessionItem[] }>('/auth/sessions', undefined, {
    signal,
  });
  return res.data.sessions;
}

export async function signOutCurrentSession(): Promise<{ signed_out: true; revoked_session_count: number }> {
  try {
    const res = await apiDelete<{ signed_out: true; revoked_session_count: number }>('/auth/me/session');
    return res.data;
  } finally {
    clearCsrfToken();
    lastKnownAuthEmail = null;
    clearLastKnownGeoFix();
    await clearOfflineQueueOnSignOut().catch(() => undefined);
    try {
      sessionStorage.removeItem('tvastar_auth_email_ci');
    } catch {
      // ignore
    }
  }
}

export async function revokeAuthSession(
  sessionId: BigIntId,
): Promise<{ signed_out: true; revoked_session_count: number }> {
  const res = await apiDelete<{ signed_out: true; revoked_session_count: number }>(
    `/auth/sessions/${encodeURIComponent(sessionId)}`,
  );
  return res.data;
}

export async function signOutAllSessions(): Promise<{ signed_out: true; revoked_session_count: number }> {
  try {
    const res = await apiPostSuccess<{ signed_out: true; revoked_session_count: number }>('/auth/logout-all', {});
    return res.data;
  } finally {
    clearCsrfToken();
    lastKnownAuthEmail = null;
    clearLastKnownGeoFix();
    await clearOfflineQueueOnSignOut().catch(() => undefined);
    try {
      sessionStorage.removeItem('tvastar_auth_email_ci');
    } catch {
      // ignore
    }
  }
}

// ---------------------------------------------------------------------------
// Rules Drawer & 3-Step Presigned File Upload (`15-files §5.1`)
// ---------------------------------------------------------------------------

export async function fetchRulesDrawer(
  screenId: string,
  storeId?: BigIntId | null,
  signal?: AbortSignal,
): Promise<RulesDrawerPayload> {
  const res = await apiGet<RulesDrawerPayload>(
    '/settings/rules-drawer',
    {
      screen_id: screenId,
      store_id: storeId ?? undefined,
    },
    { signal },
  );
  return res.data;
}

export function getFileDownloadUrl(fileId: UuidV7): string {
  return buildApiUrl(`/files/${encodeURIComponent(fileId)}`);
}

export interface UploadedFileReceiptMeta {
  readonly file_id: UuidV7;
  readonly original_filename: string;
  readonly mime: string;
  readonly uploaded_by_name: string;
  readonly uploaded_by_email: string | null;
  readonly received_at_utc: UtcInstant;
  readonly received_at_ist: string;
  readonly stamp: {
    readonly version_no: number;
    readonly stamp_status_code: number;
    readonly stamp_status_alias: string;
    readonly action_line: string;
  };
}

export async function fetchFileMeta(
  fileId: UuidV7,
  signal?: AbortSignal,
): Promise<UploadedFileReceiptMeta> {
  const res = await apiGet<UploadedFileReceiptMeta>(
    `/files/${encodeURIComponent(fileId)}/meta`,
    undefined,
    { signal },
  );
  return res.data;
}

export async function initFileUpload(
  body: FileUploadInitRequest,
  idempotencyKey?: UuidV7,
): Promise<FileUploadInitData> {
  const res = await apiPostSuccess<FileUploadInitData>('/files/uploads', body, {
    idempotencyKey,
  });
  return res.data;
}

export async function uploadBytesToPresignedUrl(
  putUrl: string,
  file: Blob,
  contentType: string,
  extraHeaders?: Record<string, string>,
): Promise<void> {
  const response = await fetch(putUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': contentType,
      ...extraHeaders,
    },
    body: file,
  });
  if (!response.ok) {
    throw new ApiClientError({
      status: response.status,
      code: 'STORAGE_UNAVAILABLE',
      message: `File upload to storage failed (${response.status}).`,
      retryable: response.status >= 500,
    });
  }
}

export async function completeFileUpload(
  uploadId: UuidV7,
  body: FileUploadCompleteRequest = {},
  idempotencyKey?: UuidV7,
): Promise<ApiWriteSuccess<FileUploadCompleteData>> {
  return apiPost<FileUploadCompleteData>(
    `/files/uploads/${encodeURIComponent(uploadId)}/complete`,
    body,
    { idempotencyKey },
  );
}

async function resolveStoreGeoPin(storeId: BigIntId | null): Promise<StoreGeoPin | null> {
  if (!storeId) return null;
  const cached = storePinCache.get(storeId);
  if (cached) return cached;
  try {
    const rawSession = sessionStorage.getItem(`tvastar_store_pin_${storeId}`);
    if (rawSession && !isBrowserOnline()) {
      const parsedPin = JSON.parse(rawSession) as StoreGeoPin;
      storePinCache.set(storeId, parsedPin);
      return parsedPin;
    }
  } catch {
    // ignore storage parse error
  }
  try {
    const detail = await getStoreDetailApi(storeId);
    const storeCode =
      typeof detail['store_code'] === 'string' && detail['store_code'].length > 0
        ? detail['store_code']
        : typeof detail['property_ref'] === 'string'
          ? detail['property_ref']
          : null;
    const latRaw = detail['gps_lat_e6'];
    const lngRaw = detail['gps_lng_e6'];
    const pin: StoreGeoPin = {
      storeCode,
      gpsLatE6: typeof latRaw === 'number' && Number.isFinite(latRaw) ? Math.trunc(latRaw) : null,
      gpsLngE6: typeof lngRaw === 'number' && Number.isFinite(lngRaw) ? Math.trunc(lngRaw) : null,
    };
    storePinCache.set(storeId, pin);
    try {
      sessionStorage.setItem(`tvastar_store_pin_${storeId}`, JSON.stringify(pin));
    } catch {
      // ignore private mode restrictions
    }
    return pin;
  } catch {
    try {
      const rawSession = sessionStorage.getItem(`tvastar_store_pin_${storeId}`);
      if (rawSession) return JSON.parse(rawSession) as StoreGeoPin;
    } catch {
      // ignore
    }
    return null;
  }
}

async function replayOfflineMediaUpload(item: OfflineMediaQueueItem): Promise<UuidV7> {
  // Distinct deterministic idempotency keys per step so POST /files/uploads and POST /complete never collide on path-agnostic servers
  const initRes = await initFileUpload(item.uploadInit, item.idempotencyKey);
  if (!initRes.already_completed) {
    await uploadBytesToPresignedUrl(
      initRes.put_url,
      item.fileBlob,
      item.fileType,
      initRes.put_headers,
    );
  }
  const completeKey = generateUuidV7();
  const done = await completeFileUpload(initRes.upload_id, item.completeBody, completeKey);
  return done.data.file_id;
}

registerOfflineFlushHandlers({
  uploadMedia: replayOfflineMediaUpload,
  sendMutation: async (method, path, body, idempotencyKey) =>
    apiRequestRaw(path, { method, body, idempotencyKey }),
  onFlushed: () => {
    dispatchInvalidation({
      event_id: generateUuidV7(),
      store_id: null,
      subject_table: 'offline_queue_flushed',
      subject_id: '0',
      event_type_code: 9986,
      occurred_at_utc: new Date().toISOString(),
    });
  },
});

/**
 * Full 3-step presigned upload (`POST /files/uploads` -> direct S3 `PUT` -> `POST /files/uploads/:uploadId/complete`).
 * For camera-only site photo/video artifacts (DM-W309, DM-W462), enforces live camera capture (blocking saved gallery picks),
 * acquires fresh GPS, evaluates Haversine distance to the store pin, and burns login email + server-synced IST
 * date/time + lat/long + ON LOCATION / NOT CLICKED ON LOCATION directly onto the photo pixels before upload.
 * When offline in a basement (DM-W463), queues the stamped media in browser IndexedDB (`tvastar_web_offline_v1`)
 * and returns a client UUIDv7 `file_id` that `submitOrQueueFieldMutation` substitutes on replay.
 */
export async function uploadFileThreeStep(
  file: File,
  init: Omit<FileUploadInitRequest, 'declared_mime' | 'declared_size_bytes' | 'original_filename'>,
  completeBody: FileUploadCompleteRequest = {},
  options: { readonly allowOfflineQueue?: boolean; readonly screenId?: string; readonly label?: string } = {},
): Promise<FileUploadCompleteData> {
  const idempotencyKey = generateUuidV7();
  let uploadTarget: File = file;
  let effectiveInit = init;

  const requiresCamera =
    isWebCameraOnlyArtifact(init.artifact_kind_code, init.photo_slot_code) ||
    init.capture_source_code === CAPTURE_SOURCE.CAMERA;

  if (requiresCamera) {
    if (!isVerifiedCameraFile(file)) {
      throw new ApiClientError({
        status: 422,
        code: 'CAMERA_PROOF_REQUIRED',
        message: 'Camera capture only: gallery or saved photos are blocked for site evidence.',
        retryable: false,
      });
    }

    const geoOutcome = await acquireCameraGeoOutcome();
    const geo = geoOutcome.geo;
    const capturedAtUtc = new Date(Date.now() + serverClockOffsetMs).toISOString();
    let loginEmail = lastKnownAuthEmail;
    if (!loginEmail) {
      try {
        loginEmail = sessionStorage.getItem('tvastar_auth_email_ci');
      } catch {
        loginEmail = null;
      }
    }
    if (!loginEmail && isBrowserOnline()) {
      try {
        const me = await fetchMe();
        loginEmail = me.user.email_ci;
      } catch {
        loginEmail = 'authenticated-user';
      }
    }
    const storePin = await resolveStoreGeoPin(init.store_id);
    const verdict = evaluateStoreLocation(geo, storePin);

    const rawMime = file.type && file.type.trim().length > 0 ? file.type : 'application/octet-stream';
    if (rawMime.startsWith('image/')) {
      uploadTarget = await burnEvidenceWatermarkOntoImage(file, {
        loginEmail: loginEmail || 'authenticated-user',
        capturedAtUtc,
        geo,
        storePin,
        verdict,
      });
    }

    const stampedSha256 = await sha256HexOfBlob(uploadTarget);
    effectiveInit = geo
      ? {
          ...init,
          declared_sha256: stampedSha256,
          capture_source_code: CAPTURE_SOURCE.CAMERA,
          captured_at_utc: capturedAtUtc,
          gps_lat_e6: geo.gpsLatE6,
          gps_lng_e6: geo.gpsLngE6,
          gps_accuracy_m: geo.gpsAccuracyM,
          ...(geo.signalReceivedAtUtc
            ? { gps_signal_received_at_utc: geo.signalReceivedAtUtc }
            : {}),
        }
      : {
          ...init,
          declared_sha256: stampedSha256,
          capture_source_code: CAPTURE_SOURCE.CAMERA,
          captured_at_utc: capturedAtUtc,
          gps_lat_e6: null,
          gps_lng_e6: null,
          gps_accuracy_m: null,
          gps_signal_unavailable: true,
        };
  }

  const mime =
    uploadTarget.type && uploadTarget.type.trim().length > 0
      ? uploadTarget.type
      : 'application/octet-stream';
  const fullInit: FileUploadInitRequest = {
    ...effectiveInit,
    declared_mime: mime,
    declared_size_bytes: uploadTarget.size,
    original_filename: uploadTarget.name,
  };
  const canQueueOffline = options.allowOfflineQueue ?? requiresCamera;

  if (!isBrowserOnline() && canQueueOffline) {
    const offlineFileId = generateUuidV7();
    await enqueueOfflineMediaUpload({
      id: `media-${offlineFileId}`,
      offlineFileId,
      idempotencyKey,
      storeId: init.store_id ?? null,
      screenId: options.screenId ?? 'field',
      label: options.label ?? uploadTarget.name,
      file: uploadTarget,
      uploadInit: fullInit,
      completeBody,
    });
    return {
      file_id: offlineFileId,
      sha256: fullInit.declared_sha256,
      size_bytes: uploadTarget.size,
      mime,
      queued_offline: true,
    };
  }

  try {
    const initRes = await initFileUpload(fullInit, idempotencyKey);
    if (!initRes.already_completed) {
      await uploadBytesToPresignedUrl(initRes.put_url, uploadTarget, mime, initRes.put_headers);
    }
    const done = await completeFileUpload(initRes.upload_id, completeBody, idempotencyKey);
    return done.data;
  } catch (err) {
    if (canQueueOffline && isApiClientError(err) && err.status === 0) {
      const offlineFileId = generateUuidV7();
      await enqueueOfflineMediaUpload({
        id: `media-${offlineFileId}`,
        offlineFileId,
        idempotencyKey,
        storeId: init.store_id ?? null,
        screenId: options.screenId ?? 'field',
        label: options.label ?? uploadTarget.name,
        file: uploadTarget,
        uploadInit: fullInit,
        completeBody,
      });
      return {
        file_id: offlineFileId,
        sha256: fullInit.declared_sha256,
        size_bytes: uploadTarget.size,
        mime,
        queued_offline: true,
      };
    }
    throw err;
  }
}

export interface FieldOfflineMutationMeta {
  readonly storeId?: BigIntId | null;
  readonly screenId: string;
  readonly label: string;
}

export interface FieldMutationResult<T = Record<string, unknown>> {
  readonly queued_offline: boolean;
  readonly data: T;
  readonly receipt?: WriteReceipt;
}

/**
 * Executes a field POST/PATCH mutation immediately when online, OR queues it in IndexedDB (`tvastar_web_offline_v1`)
 * when offline, when network is unreachable in a basement (`status === 0`), or when `body`/`path` references
 * a camera photo queued earlier in the same offline session (DM-W463).
 */
export async function submitOrQueueFieldMutation<T = Record<string, unknown>>(
  method: 'POST' | 'PATCH',
  path: string,
  body: unknown,
  meta: FieldOfflineMutationMeta,
): Promise<FieldMutationResult<T>> {
  const idempotencyKey = generateUuidV7();
  const hasPendingMedia = referencesPendingOfflineFile(body) || referencesPendingOfflineFile(path);

  if (!isBrowserOnline() || hasPendingMedia) {
    const item = await enqueueOfflineMutation({
      id: `mut-${idempotencyKey}`,
      idempotencyKey,
      storeId: meta.storeId ?? null,
      screenId: meta.screenId,
      label: meta.label,
      method,
      path,
      body,
    });
    if (isBrowserOnline()) {
      void flushOfflineQueue();
    }
    return {
      queued_offline: true,
      data: ({ queued_offline: true, offline_queue_id: item.id } as unknown) as T,
    };
  }

  try {
    const res =
      method === 'POST'
        ? await apiPost<T>(path, body, { idempotencyKey })
        : await apiPatch<T>(path, body, { idempotencyKey });
    return {
      queued_offline: false,
      data: res.data,
      receipt: res.receipt,
    };
  } catch (err) {
    if (isApiClientError(err) && err.status === 0) {
      const item = await enqueueOfflineMutation({
        id: `mut-${idempotencyKey}`,
        idempotencyKey,
        storeId: meta.storeId ?? null,
        screenId: meta.screenId,
        label: meta.label,
        method,
        path,
        body,
      });
      return {
        queued_offline: true,
        data: ({ queued_offline: true, offline_queue_id: item.id } as unknown) as T,
      };
    }
    throw err;
  }
}

export async function fetchParsedDocument(
  docId: BigIntId,
  signal?: AbortSignal,
): Promise<ParsedDocumentPreview> {
  const res = await apiGet<ParsedDocumentPreview>(
    `/parsed-documents/${encodeURIComponent(docId)}`,
    undefined,
    { signal },
  );
  return res.data;
}

export async function confirmParsedDocument(
  docId: BigIntId,
  body: Record<string, unknown>,
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>(
    `/parsed-documents/${encodeURIComponent(docId)}/confirm`,
    body,
  );
}

// ---------------------------------------------------------------------------
// Shell Endpoints (`s_tasks`, `s_board`, `s_store`, `s_notifications`, `s_profile`, `s_review`, `s_revision`)
// ---------------------------------------------------------------------------

export async function listTasksApi(
  query?: Record<string, string | number | boolean | null | undefined>,
  signal?: AbortSignal,
): Promise<ApiListWithExtra<Record<string, unknown>, Record<string, unknown>>> {
  return apiGetList<Record<string, unknown>, Record<string, unknown>>('/tasks', query, { signal });
}

export async function offerTaskHandoverApi(
  taskId: BigIntId,
  body: { to_user_id: BigIntId; expected_version: number; note?: string },
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>(`/tasks/${encodeURIComponent(taskId)}/handover/offer`, body);
}

export async function decideTaskHandoverApi(
  taskId: BigIntId,
  body: { to_code: 8202 | 8203; expected_version: number; reason?: string },
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>(`/tasks/${encodeURIComponent(taskId)}/handover/decide`, body);
}

export async function transitionTaskApi(
  taskId: BigIntId,
  body: StateTransitionRequest<{ note?: string; proof_file_id?: UuidV7 }>,
): Promise<ApiWriteSuccess<StatefulEntitySummary>> {
  return apiPost<StatefulEntitySummary>(`/tasks/${encodeURIComponent(taskId)}/transitions`, body);
}

export async function ackPmMeasuresNoticeApi(
  masterVersionId: BigIntId,
): Promise<ApiWriteSuccess<{ acknowledged_at_utc: UtcInstant }>> {
  return apiPost<{ acknowledged_at_utc: UtcInstant }>('/tasks/pm-measures-notice/ack', {
    master_version_id: masterVersionId,
  });
}

export async function listBoardStoresApi(
  query?: Record<string, string | number | boolean | null | undefined>,
  signal?: AbortSignal,
): Promise<ApiListWithExtra<Record<string, unknown>, Record<string, unknown>>> {
  return apiGetList<Record<string, unknown>, Record<string, unknown>>('/stores', query, { signal });
}

export function getBoardExportCsvUrl(
  query?: Record<string, string | number | boolean | null | undefined>,
): string {
  return buildApiUrl('/stores/export', { ...query, format: 'csv' });
}

export async function getStoreDetailApi(
  storeId: BigIntId,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  const res = await apiGet<Record<string, unknown>>(
    `/stores/${encodeURIComponent(storeId)}`,
    undefined,
    { signal },
  );
  return res.data;
}

export async function tagStoreMasterLocationApi(
  storeId: BigIntId,
  body: {
    gps_lat_e6?: number;
    gps_lng_e6?: number;
    gps_accuracy_m?: number;
    maps_url?: string | null;
    expected_version?: number;
  },
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  storePinCache.delete(storeId);
  return apiPatch<Record<string, unknown>>(
    `/stores/${encodeURIComponent(storeId)}/location`,
    body,
  );
}

export async function transitionStoreLifecycleApi(
  storeId: BigIntId,
  body: StateTransitionRequest<Record<string, unknown>>,
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>(`/stores/${encodeURIComponent(storeId)}/transitions`, body);
}

export async function confirmStoreStagePlanApi(
  storeId: BigIntId,
  body: {
    expected_version: number;
    stages: ReadonlyArray<{ stage_code: 9741 | 9744 | 9742 | 9743; confirmed_start: IsoDate }>;
  },
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>(
    `/stores/${encodeURIComponent(storeId)}/stage-plan/confirm`,
    body,
  );
}

export async function correctStoreHistoricalDatesApi(
  storeId: BigIntId,
  body: {
    expected_version: number;
    committed_handover_date?: IsoDate;
    rent_free_start_date?: IsoDate;
    rent_free_days?: number;
    rent_start_date?: IsoDate;
    correction_reason: string;
  },
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPatch<Record<string, unknown>>(
    `/stores/${encodeURIComponent(storeId)}/historical-dates`,
    body,
  );
}

export async function reportStoreEventDisputeApi(
  storeId: BigIntId,
  auditEventId: BigIntId,
  body: { reason: string; proof_file_id?: UuidV7 | null },
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>(
    `/stores/${encodeURIComponent(storeId)}/events/${encodeURIComponent(auditEventId)}/dispute`,
    body,
  );
}

export async function listNotificationsApi(
  query?: { group?: 'all' | 'failed' | 'open' | 'readonly'; cursor?: string; limit?: number },
  signal?: AbortSignal,
): Promise<ApiListWithExtra<Record<string, unknown>, Record<string, unknown>>> {
  return apiGetList<Record<string, unknown>, Record<string, unknown>>('/notifications', query, {
    signal,
  });
}

export async function markNotificationSeenApi(
  outboxId: BigIntId,
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>(
    `/notifications/${encodeURIComponent(outboxId)}/seen`,
    {},
  );
}

export async function replayDeadLetterNotificationApi(
  outboxId: BigIntId,
  body: { expected_version: number; repair_note: string },
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>(
    `/admin/notifications/${encodeURIComponent(outboxId)}/replay`,
    body,
  );
}

export async function getProfileApi(signal?: AbortSignal): Promise<Record<string, unknown>> {
  const res = await apiGet<Record<string, unknown>>('/profile', undefined, { signal });
  return res.data;
}

export async function saveProfileOooApi(body: {
  ooo_active: boolean;
  ooo_from: IsoDate | null;
  ooo_until: IsoDate | null;
  expected_version: number;
}): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPatch<Record<string, unknown>>('/profile/ooo', body);
}

export async function getReviewItemApi(
  storeId: BigIntId,
  itemId: string,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  const res = await apiGet<Record<string, unknown>>(
    `/stores/${encodeURIComponent(storeId)}/reviews/${encodeURIComponent(itemId)}`,
    undefined,
    { signal },
  );
  return res.data;
}

export async function decideReviewItemApi(
  storeId: BigIntId,
  kind: 'design_deliverable' | 'design_pack',
  entityId: BigIntId,
  body: StateTransitionRequest<Record<string, unknown>>,
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  const segment = kind === 'design_pack' ? 'design-packs' : 'design-deliverables';
  return apiPost<Record<string, unknown>>(
    `/stores/${encodeURIComponent(storeId)}/${segment}/${encodeURIComponent(entityId)}/transitions`,
    body,
  );
}

export async function getRevisionItemApi(
  storeId: BigIntId,
  itemId: string,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  const res = await apiGet<Record<string, unknown>>(
    `/stores/${encodeURIComponent(storeId)}/revisions/${encodeURIComponent(itemId)}`,
    undefined,
    { signal },
  );
  return res.data;
}

export async function resubmitRevisionApi(
  storeId: BigIntId,
  itemId: string,
  body: {
    expected_version: number;
    reason: string;
    replacement_file_ids?: readonly UuidV7[];
    parsed_document_id?: BigIntId | null;
    point_responses: ReadonlyArray<{
      revision_point_id: BigIntId;
      reply_text?: string | null;
      reply_file_id?: UuidV7 | null;
    }>;
  },
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>(
    `/stores/${encodeURIComponent(storeId)}/revisions/${encodeURIComponent(itemId)}/resubmit`,
    body,
  );
}

// ---------------------------------------------------------------------------
// Admin People & Access (`s_users` / `s_settings_people`), Role Policy, Assignments
// ---------------------------------------------------------------------------

export async function listAdminUsersApi(
  query?: Record<string, string | number | boolean | null | undefined>,
  signal?: AbortSignal,
): Promise<ApiListWithExtra<Record<string, unknown>, Record<string, unknown>>> {
  return apiGetList<Record<string, unknown>, Record<string, unknown>>('/admin/users', query, {
    signal,
  });
}

export async function disableAdminUserApi(
  userId: BigIntId,
  body: { expected_version: number; reason: string },
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>(`/admin/users/${encodeURIComponent(userId)}/disable`, body);
}

export async function parsePeopleRosterApi(
  fileId: UuidV7,
): Promise<ApiWriteSuccess<ParsedDocumentPreview>> {
  return apiPost<ParsedDocumentPreview>('/admin/users/roster/parse', { file_id: fileId });
}

export async function confirmPeopleRosterApi(body: {
  parsed_document_id: BigIntId;
  expected_version: number;
  change_reason: string;
  edited_rows?: readonly ManualRow[];
  manual_rows?: readonly ManualRow[];
}): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>('/admin/users/roster/confirm', body);
}

export async function listRolePoliciesApi(signal?: AbortSignal): Promise<readonly RolePolicyRow[]> {
  const res = await apiGet<readonly RolePolicyRow[] | { readonly roles: readonly RolePolicyRow[] }>(
    '/admin/role-policies',
    undefined,
    { signal },
  );
  if (Array.isArray(res.data)) return res.data;
  const wrapped = res.data as { readonly roles?: readonly RolePolicyRow[] };
  return wrapped.roles ?? [];
}

export async function createRolePolicyApi(body: {
  role_code?: CodeInt;
  alias: string;
  meaning: string;
  scope_kind_code: CodeInt;
  commercial_allowed: boolean;
  settings_keeper: boolean;
  allowed_screens: readonly string[];
  allowed_actions: readonly string[];
  extra_fields_json?: ExtraFieldsMap;
}): Promise<ApiWriteSuccess<RolePolicyRow>> {
  return apiPost<RolePolicyRow>('/admin/role-policies', body);
}

export async function saveRolePolicyApi(
  roleCode: CodeInt,
  body: RolePolicyUpdate & { alias?: string; meaning?: string; active?: boolean },
): Promise<ApiWriteSuccess<RolePolicyRow>> {
  return apiPatch<RolePolicyRow>(`/admin/role-policies/${roleCode}`, body);
}

export async function getAssignmentsApi(
  query?: Record<string, string | number | boolean | null | undefined>,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  const res = await apiGet<Record<string, unknown>>('/admin/assignments', query, { signal });
  return res.data;
}

export async function savePmAssignmentsApi(body: {
  assignments: ReadonlyArray<{
    store_id: BigIntId;
    pm_user_id: BigIntId;
    expected_store_version: number;
  }>;
}): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>('/admin/assignments/pm', body);
}

export async function saveRetailOpsAssignmentsApi(body: {
  clusters?: ReadonlyArray<{
    cluster_id: BigIntId;
    store_manager_user_id: BigIntId | null;
    store_ids?: readonly BigIntId[];
    expected_cluster_version: number;
  }>;
  stores?: ReadonlyArray<{
    store_id: BigIntId;
    retail_rep_user_id?: BigIntId | null;
    store_manager_user_ids: readonly BigIntId[];
    opening_team_user_ids: readonly BigIntId[];
  }>;
}): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>('/admin/assignments/retail-ops', body);
}

export async function transferAssignmentWorkApi(body: {
  from_user_id: BigIntId;
  to_user_id: BigIntId;
  role_code: CodeInt;
  store_ids: readonly BigIntId[];
  reason: string;
}): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>('/admin/assignments/transfer', body);
}

export async function assignOutsidePersonToStoreApi(
  storeId: BigIntId,
  body: {
    vendor_company_id: BigIntId;
    email: string;
    display_name: string;
    phone?: string | null;
    role_code: 9018 | 9019 | 9021 | 9022;
    po_type_code?: number | null;
  },
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>(`/admin/assignments/stores/${storeId}/outside-people`, body);
}

export async function revokeOutsidePersonFromStoreApi(
  storeId: BigIntId,
  userId: BigIntId,
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>(
    `/admin/assignments/stores/${storeId}/outside-people/${userId}/revoke`,
    {},
  );
}

// ---------------------------------------------------------------------------
// Settings, Master Lists (20 active `s_ml_*`), and Geography (`DM-W460`)
// ---------------------------------------------------------------------------

export async function getSettingsSectionApi(
  sectionPath:
    | 'home'
    | 'vendors'
    | 'rates'
    | 'boq'
    | 'design'
    | 'checklists'
    | 'calendar'
    | 'money'
    | 'upkeep',
  query?: Record<string, string | number | boolean | null | undefined>,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  const res = await apiGet<Record<string, unknown>>(`/settings/${sectionPath}`, query, { signal });
  return res.data;
}

export async function postSettingsActionApi(
  subPath: string,
  body: Record<string, unknown>,
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  const clean = subPath.startsWith('/') ? subPath : `/${subPath}`;
  return apiPost<Record<string, unknown>>(`/settings${clean}`, body);
}

export async function getMasterListApi(
  listNo: ActiveListNo,
  query?: Record<string, string | number | boolean | null | undefined>,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  const res = await apiGet<Record<string, unknown>>(`/settings/lists/${listNo}`, query, { signal });
  return res.data;
}

export async function getMasterListVersionsApi(
  listNo: ActiveListNo,
  versionId?: BigIntId,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  const res = await apiGet<Record<string, unknown>>(
    `/settings/lists/${listNo}/versions`,
    { version_id: versionId },
    { signal },
  );
  return res.data;
}

export async function getMasterListAffectedStoresApi(
  listNo: ActiveListNo,
  versionId?: BigIntId,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  const res = await apiGet<Record<string, unknown>>(
    `/settings/lists/${listNo}/affected-stores`,
    { version_id: versionId },
    { signal },
  );
  return res.data;
}

export function getMasterListTemplateUrl(listNo: ActiveListNo): string {
  return buildApiUrl(`/settings/lists/${listNo}/template`);
}

export async function parseMasterListApi(
  listNo: ActiveListNo,
  body: {
    file_id: UuidV7;
    secondary_file_id?: UuidV7 | null;
    retry_parsed_document_id?: BigIntId;
    vendor_company_id?: BigIntId;
    city_id?: BigIntId;
    nominal_sqft?: 100 | 200 | 300;
  },
): Promise<ApiWriteSuccess<ParsedDocumentPreview>> {
  return apiPost<ParsedDocumentPreview>(`/settings/lists/${listNo}/parse`, body);
}

export async function confirmMasterListApi(
  listNo: ActiveListNo,
  body: ParsedDocConfirmRequest,
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  return apiPost<Record<string, unknown>>(`/settings/lists/${listNo}/confirm`, body);
}

export async function listZonesApi(signal?: AbortSignal): Promise<readonly ZoneRow[]> {
  const res = await apiGet<{ readonly zones: readonly ZoneRow[] }>('/settings/zones', undefined, {
    signal,
  });
  return res.data.zones;
}

export async function createZoneApi(body: {
  zone_code: string;
  name: string;
  active?: boolean;
  extra_fields_json?: ExtraFieldsMap;
  change_reason?: string;
  effective_from_ist?: IsoDate;
}): Promise<ApiWriteSuccess<{ readonly zone: ZoneRow }>> {
  return apiPost<{ readonly zone: ZoneRow }>('/settings/zones', body);
}

export async function patchZoneApi(
  zoneId: BigIntId,
  body: {
    name?: string;
    active?: boolean;
    extra_fields_json?: ExtraFieldsMap;
    expected_version: number;
    change_reason?: string;
    effective_from_ist?: IsoDate;
  },
): Promise<ApiWriteSuccess<{ readonly zone: ZoneRow }>> {
  return apiPatch<{ readonly zone: ZoneRow }>(`/settings/zones/${encodeURIComponent(zoneId)}`, body);
}

export async function listCitiesApi(
  query?: { zone_id?: BigIntId; active?: 'true' | 'false' },
  signal?: AbortSignal,
): Promise<readonly CityGeoRow[]> {
  const res = await apiGet<{ readonly cities: readonly CityGeoRow[] }>('/settings/cities', query, {
    signal,
  });
  return res.data.cities;
}

export async function createCityApi(body: {
  city_code: string;
  name: string;
  zone_id?: BigIntId | null;
  active?: boolean;
  extra_fields_json?: ExtraFieldsMap;
  change_reason?: string;
  effective_from_ist?: IsoDate;
}): Promise<ApiWriteSuccess<{ readonly city: CityGeoRow }>> {
  return apiPost<{ readonly city: CityGeoRow }>('/settings/cities', body);
}

export async function patchCityApi(
  cityId: BigIntId,
  body: {
    name?: string;
    zone_id?: BigIntId | null;
    active?: boolean;
    extra_fields_json?: ExtraFieldsMap;
    expected_version: number;
    change_reason?: string;
    effective_from_ist?: IsoDate;
  },
): Promise<ApiWriteSuccess<{ readonly city: CityGeoRow }>> {
  return apiPatch<{ readonly city: CityGeoRow }>(
    `/settings/cities/${encodeURIComponent(cityId)}`,
    body,
  );
}

export async function listClustersApi(
  query?: { city_id?: BigIntId; zone_id?: BigIntId; active?: 'true' | 'false' },
  signal?: AbortSignal,
): Promise<readonly ClusterRow[]> {
  const res = await apiGet<{ readonly clusters: readonly ClusterRow[] }>(
    '/settings/clusters',
    query,
    { signal },
  );
  return res.data.clusters;
}

export async function createClusterApi(body: {
  city_id: BigIntId;
  cluster_code: string;
  name: string;
  store_manager_user_id?: BigIntId | null;
  active?: boolean;
  extra_fields_json?: ExtraFieldsMap;
  change_reason?: string;
  effective_from_ist?: IsoDate;
}): Promise<ApiWriteSuccess<{ readonly cluster: ClusterRow }>> {
  return apiPost<{ readonly cluster: ClusterRow }>('/settings/clusters', body);
}

export async function patchClusterApi(
  clusterId: BigIntId,
  body: {
    name?: string;
    store_manager_user_id?: BigIntId | null;
    active?: boolean;
    extra_fields_json?: ExtraFieldsMap;
    expected_version: number;
    change_reason?: string;
    effective_from_ist?: IsoDate;
  },
): Promise<ApiWriteSuccess<{ readonly cluster: ClusterRow }>> {
  return apiPatch<{ readonly cluster: ClusterRow }>(
    `/settings/clusters/${encodeURIComponent(clusterId)}`,
    body,
  );
}

export async function parseGeographyWorkbookApi(
  fileId: UuidV7,
  entityKind?: 'zones' | 'cities' | 'clusters',
): Promise<ApiWriteSuccess<ParsedDocumentPreview>> {
  const path = entityKind ? `/settings/geography/${entityKind}/parse` : '/settings/geography/parse';
  return apiPost<ParsedDocumentPreview>(path, { file_id: fileId });
}

export async function confirmGeographyWorkbookApi(
  body: {
    parsed_document_id: BigIntId;
    expected_version: number;
    change_reason: string;
    effective_from_ist: IsoDate;
    allow_same_day_supersede?: boolean;
    manual_rows?: Record<string, unknown>;
  },
  entityKind?: 'zones' | 'cities' | 'clusters',
): Promise<ApiWriteSuccess<Record<string, unknown>>> {
  const path = entityKind
    ? `/settings/geography/${entityKind}/confirm`
    : '/settings/geography/confirm';
  return apiPost<Record<string, unknown>>(path, body);
}

export type {
  ActiveListNo,
  ApiErrorCode,
  ApiErrorDetails,
  ApiListSuccess,
  ApiMeta,
  ApiSuccess,
  ApiWriteSuccess,
  BigIntId,
  CodeInt,
  ExtraFieldsMap,
  FieldError,
  IsoDate,
  ManualRow,
  PageInfo,
  Paise,
  ParsedDocConfirmRequest,
  ParsedDocumentPreview,
  ParsedDocumentPreviewRow,
  RolePolicyUpdate,
  StateTransitionRequest,
  StatefulEntitySummary,
  ToolAdminContact,
  UtcInstant,
  UuidV7,
  WriteReceipt,
};
