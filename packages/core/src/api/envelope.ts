// packages/core/src/api/envelope.ts
// JSON envelopes, wire types, and the closed error-code registry.
// Source: specs/015-tvastra-lld/16-api-conventions-and-offline.md §3-§5 (DM-W27).
// Pure TypeScript: no I/O, no framework imports (A1).

export type BigIntId = string; // /^[1-9][0-9]{0,18}$/
export type UuidV7 = string; // RFC 9562 v7 lowercase UUID
export type EntityId = BigIntId | UuidV7;
export type UtcInstant = string; // YYYY-MM-DDTHH:mm:ss.sssZ
export type IsoDate = string; // YYYY-MM-DD (IST calendar date)
export type Paise = number; // Safe integer minor units; convert via BigInt() in packages/core
export type CodeInt = number; // 4-digit xxyy SMALLINT (1000..9999)
export type ExtraFieldValue = string | number | boolean | null;
export type ExtraFieldsMap = Record<string, ExtraFieldValue>; // extra_fields_json wire type (DM-W458, DM-W459, DM-W460)

export interface ApiMeta {
  request_id: UuidV7;
  server_time_utc: UtcInstant;
  api_version: 'v1';
  idempotent_replay?: boolean;
}

export interface ApiSuccess<T> {
  ok: true;
  data: T;
  meta: ApiMeta;
}

export interface PageInfo {
  limit: number;
  has_more: boolean;
  next_cursor: string | null;
  total_count?: number; // Included only on bounded lists (e.g. /stores); omitted on growing logs (D13)
}

export interface ApiListSuccess<T> {
  ok: true;
  data: T[];
  page: PageInfo;
  meta: ApiMeta;
}

export interface NextHolder {
  role_code: CodeInt;
  role_alias: string;
  user_id: BigIntId | null;
  display_name: string | null;
  due_at_utc: UtcInstant | null; // null on the 5 no-limit steps (DM-W356)
}

export interface LateReceiptNotice {
  cutoff_utc: UtcInstant;
  received_at_utc: UtcInstant;
  marked_late: true;
}

export interface WriteReceipt {
  receipt_id: BigIntId; // audit_event.id committed in the same transaction (E5)
  received_at_utc: UtcInstant; // server receipt clock for DM-W19 badges and deadlines
  version: number; // new optimistic-concurrency version of the mutated entity
  next_holder: NextHolder | null; // H5: who holds the work next and by when
  late_receipt_notice?: LateReceiptNotice;
}

export interface ApiWriteSuccess<T> {
  ok: true;
  data: T;
  receipt: WriteReceipt;
  meta: ApiMeta;
}

export type ApiErrorCode =
  | 'AUTH_REQUIRED'
  | 'SESSION_REVOKED'
  | 'AUTH_DOMAIN_DENIED'
  | 'ACCOUNT_NOT_PROVISIONED'
  | 'CSRF_INVALID'
  | 'FORBIDDEN_ROLE'
  | 'FORBIDDEN_SCOPE'
  | 'FORBIDDEN_COMMERCIAL'
  | 'NOT_FOUND'
  | 'VERSION_CONFLICT'
  | 'ILLEGAL_TRANSITION'
  | 'GUARD_FAILED'
  | 'DUPLICATE_CONFLICT'
  | 'IDEMPOTENCY_KEY_REUSED_MISMATCH'
  | 'IDEMPOTENCY_IN_PROGRESS'
  | 'PRECONDITION_REQUIRED'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'VALIDATION_FAILED'
  | 'CAMERA_PROOF_REQUIRED'
  | 'CROSS_STORE_WORKBOOK'
  | 'RETIRED_CODE'
  | 'PARSE_UNCONFIRMED'
  | 'RATE_LIMITED'
  | 'AI_BUDGET_EXHAUSTED'
  | 'AI_UPSTREAM_FAILED'
  | 'STORAGE_UNAVAILABLE'
  | 'DEPENDENCY_UNAVAILABLE'
  | 'INTERNAL_ERROR';

export interface FieldError {
  field: string;
  reason: string;
  row?: number; // 1-based workbook row for Excel/master-list refusals (DM-W407)
}

export interface ConflictDetail {
  current_version: number;
  current_status_code: CodeInt | null;
  current_status_alias: string | null;
  allowed_to_codes?: CodeInt[];
  existing_id?: EntityId;
  updated_at_utc: UtcInstant | null;
  updated_by_name: string | null;
}

export interface BlockedByDetail {
  guard_key: string;
  subject_table: string;
  subject_id: EntityId | null;
  holder_role_code: CodeInt | null;
  holder_role_alias: string | null;
  holder_name: string | null;
}

export interface AiFallbackDetail {
  manual_path_available: true;
  parsed_document_id?: BigIntId;
  ai_run_id?: BigIntId;
}

export interface ToolAdminContact {
  display_name: string;
  company_contact: string;
}

export interface ApiErrorDetails {
  field_errors?: FieldError[];
  conflict?: ConflictDetail;
  blocked_by?: BlockedByDetail;
  ai_fallback?: AiFallbackDetail;
  tool_admin?: ToolAdminContact;
  cross_store?: {
    sheet_name: string;
    found_store_label: string;
    expected_store_label: string;
  };
  file_cap?: {
    max_bytes: number;
    actual_bytes: number;
    file_kind: string;
  };
}

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string; // Plain English safe for UI display (DM-W246); zero stack traces or PII (E13)
  retryable: boolean; // Expo queue retries ONLY when true (I6)
  details?: ApiErrorDetails;
}

export interface ApiErrorEnvelope {
  ok: false;
  error: ApiErrorBody;
  meta: ApiMeta;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiWriteSuccess<T> | ApiErrorEnvelope;
export type ApiListResponse<T> = ApiListSuccess<T> | ApiErrorEnvelope;

export interface StateTransitionRequest<TPayload = Record<string, never>> {
  to_code: CodeInt;
  expected_version: number;
  effective_at_utc?: UtcInstant; // E18: optional world event time; defaults to server now()
  reason?: string;
  payload?: TPayload;
}

export interface StatefulEntitySummary {
  id: EntityId;
  status_code: CodeInt;
  status_alias: string;
  version: number;
  allowed_next_codes: CodeInt[];
}

// ---------------------------------------------------------------------------
// Runtime registry (16 §5): one HTTP status + retryable flag per ApiErrorCode.
// `Record<ApiErrorCode, ...>` makes the compiler refuse a missing or extra code.
// ---------------------------------------------------------------------------

export type ApiErrorDetailKey = keyof ApiErrorDetails;

export interface ApiErrorSpec {
  readonly httpStatus: number;
  readonly retryable: boolean;
  /** `details` keys that the registry table marks as required for this code. */
  readonly requiredDetails: readonly ApiErrorDetailKey[];
}

export const API_ERROR_REGISTRY: Readonly<Record<ApiErrorCode, ApiErrorSpec>> = {
  AUTH_REQUIRED: { httpStatus: 401, retryable: false, requiredDetails: [] },
  SESSION_REVOKED: { httpStatus: 401, retryable: false, requiredDetails: [] },
  AUTH_DOMAIN_DENIED: { httpStatus: 403, retryable: false, requiredDetails: [] },
  ACCOUNT_NOT_PROVISIONED: { httpStatus: 403, retryable: false, requiredDetails: ['tool_admin'] },
  CSRF_INVALID: { httpStatus: 403, retryable: false, requiredDetails: [] },
  FORBIDDEN_ROLE: { httpStatus: 403, retryable: false, requiredDetails: [] },
  FORBIDDEN_SCOPE: { httpStatus: 403, retryable: false, requiredDetails: [] },
  FORBIDDEN_COMMERCIAL: { httpStatus: 403, retryable: false, requiredDetails: [] },
  NOT_FOUND: { httpStatus: 404, retryable: false, requiredDetails: [] },
  VERSION_CONFLICT: { httpStatus: 409, retryable: false, requiredDetails: ['conflict'] },
  ILLEGAL_TRANSITION: { httpStatus: 409, retryable: false, requiredDetails: ['conflict'] },
  GUARD_FAILED: { httpStatus: 409, retryable: false, requiredDetails: ['blocked_by'] },
  DUPLICATE_CONFLICT: { httpStatus: 409, retryable: false, requiredDetails: [] },
  IDEMPOTENCY_KEY_REUSED_MISMATCH: { httpStatus: 409, retryable: false, requiredDetails: [] },
  IDEMPOTENCY_IN_PROGRESS: { httpStatus: 409, retryable: true, requiredDetails: [] },
  PRECONDITION_REQUIRED: { httpStatus: 428, retryable: false, requiredDetails: [] },
  PAYLOAD_TOO_LARGE: { httpStatus: 413, retryable: false, requiredDetails: ['file_cap'] },
  UNSUPPORTED_MEDIA_TYPE: { httpStatus: 415, retryable: false, requiredDetails: [] },
  VALIDATION_FAILED: { httpStatus: 422, retryable: false, requiredDetails: ['field_errors'] },
  CAMERA_PROOF_REQUIRED: { httpStatus: 422, retryable: false, requiredDetails: [] },
  CROSS_STORE_WORKBOOK: { httpStatus: 422, retryable: false, requiredDetails: ['cross_store'] },
  RETIRED_CODE: { httpStatus: 422, retryable: false, requiredDetails: [] },
  PARSE_UNCONFIRMED: { httpStatus: 422, retryable: false, requiredDetails: [] },
  RATE_LIMITED: { httpStatus: 429, retryable: true, requiredDetails: [] },
  AI_BUDGET_EXHAUSTED: { httpStatus: 503, retryable: false, requiredDetails: ['ai_fallback'] },
  AI_UPSTREAM_FAILED: { httpStatus: 503, retryable: true, requiredDetails: ['ai_fallback'] },
  STORAGE_UNAVAILABLE: { httpStatus: 503, retryable: true, requiredDetails: [] },
  DEPENDENCY_UNAVAILABLE: { httpStatus: 503, retryable: true, requiredDetails: [] },
  INTERNAL_ERROR: { httpStatus: 500, retryable: true, requiredDetails: [] },
};

export const API_ERROR_CODES: readonly ApiErrorCode[] = Object.keys(
  API_ERROR_REGISTRY,
) as ApiErrorCode[];

/** Locked `message` for `AI_BUDGET_EXHAUSTED` (16 §5, DM-W436). */
export const AI_BUDGET_EXHAUSTED_MESSAGE =
  'AI assistance is paused because the monthly AI budget is spent.';

export function isApiErrorCode(value: unknown): value is ApiErrorCode {
  return typeof value === 'string' && Object.hasOwn(API_ERROR_REGISTRY, value);
}

export function httpStatusForCode(code: ApiErrorCode): number {
  return API_ERROR_REGISTRY[code].httpStatus;
}

export function isRetryableCode(code: ApiErrorCode): boolean {
  return API_ERROR_REGISTRY[code].retryable;
}

/** Returns the required `details` keys that `details` does not carry (empty = complete). */
export function missingRequiredDetails(
  code: ApiErrorCode,
  details: ApiErrorDetails | undefined,
): ApiErrorDetailKey[] {
  return API_ERROR_REGISTRY[code].requiredDetails.filter(
    (key) => details === undefined || details[key] === undefined,
  );
}

/**
 * Thrown by `api/` handlers and the transition engine; the HTTP error handler maps it to
 * `ApiErrorEnvelope` using the registry above. `message` must be safe for UI display (E13).
 */
export class AppError extends Error {
  readonly code: ApiErrorCode;
  readonly httpStatus: number;
  readonly retryable: boolean;
  readonly details: ApiErrorDetails | undefined;
  /** Seconds for the `Retry-After` header on `RATE_LIMITED` (16 §5). */
  readonly retryAfterSeconds: number | undefined;

  constructor(
    code: ApiErrorCode,
    message: string,
    options: { details?: ApiErrorDetails; retryAfterSeconds?: number; cause?: unknown } = {},
  ) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.name = 'AppError';
    const spec = API_ERROR_REGISTRY[code];
    this.code = code;
    this.httpStatus = spec.httpStatus;
    this.retryable = spec.retryable;
    this.details = options.details;
    this.retryAfterSeconds = options.retryAfterSeconds;
  }

  toBody(): ApiErrorBody {
    const body: ApiErrorBody = {
      code: this.code,
      message: this.message,
      retryable: this.retryable,
    };
    if (this.details !== undefined) body.details = this.details;
    return body;
  }

  toEnvelope(meta: ApiMeta): ApiErrorEnvelope {
    return { ok: false, error: this.toBody(), meta };
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}

// ---------------------------------------------------------------------------
// Wire-format validators (16 §3).
// ---------------------------------------------------------------------------

const BIGINT_ID_RE = /^[1-9][0-9]{0,18}$/;
const UUID_V7_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const UTC_INSTANT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

export function isBigIntId(value: unknown): value is BigIntId {
  return typeof value === 'string' && BIGINT_ID_RE.test(value);
}

export function isUuidV7(value: unknown): value is UuidV7 {
  return typeof value === 'string' && UUID_V7_RE.test(value);
}

export function isEntityId(value: unknown): value is EntityId {
  return isBigIntId(value) || isUuidV7(value);
}

/** Shape check only (`YYYY-MM-DD`); calendar validity is enforced by `india-time.ts`. */
export function isIsoDateShape(value: unknown): value is IsoDate {
  return typeof value === 'string' && ISO_DATE_RE.test(value);
}

/** Shape check only (`YYYY-MM-DDTHH:mm:ss.sssZ`). */
export function isUtcInstantShape(value: unknown): value is UtcInstant {
  return typeof value === 'string' && UTC_INSTANT_RE.test(value);
}

/** `CodeInt`: integer `xxyy` SMALLINT in 1000..9999 (E1). */
export function isCodeInt(value: unknown): value is CodeInt {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1000 && value <= 9999;
}
