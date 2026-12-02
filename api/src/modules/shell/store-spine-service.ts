// rigor: small (leaf worker under repo-root .rigor.md)
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { PoolClient } from 'pg';
import {
  AppError,
  NOTIFICATION_CHANNEL,
  OUTBOX_STATUS,
  ROLE_CODE,
  STATUS_LIGHT,
  STORE_STATUS,
  TASK_STATUS,
  addCalendarDays,
  computeProjectLine,
  computeRentFreeBand,
  computeSiteToRetailClock,
  computeStageDot,
  csvFilename,
  diffCalendarDays,
  evaluateUndoWindow,
  indiaDateFromInstant,
  indiaDateTimeToUtc,
  resolveOooTaskOwner,
  toCsv,
  type BigIntId,
  type CodeInt,
  type IsoDate,
  type NextHolder,
  type PageInfo,
  type WriteReceipt,
} from '@tvastar/core';
import {
  AUDIT_ORIGIN_CODE,
  StateTransitionError,
  executeStateTransition,
  loadRolePolicies,
  pii,
  recordAuditEvent,
  resolveUserScope,
  withRlsTx,
  type AuditDelta,
  type PoolLike,
  type Queryable,
  type RlsScopeContext,
  type UserScopeContext,
} from '@tvastar/db';
import {
  applyStandardHeaders,
  replyWrite,
} from '../../http/error-handler.js';
import {
  claimIdempotencyKey,
  completeIdempotencyKey,
  computeRequestSha256,
  extractIdempotencyKey,
  type IdempotentHttpMethod,
} from '../../http/idempotency.js';
import type { ObjectStore } from '../../storage/file-store.js';

// ---------------------------------------------------------------------------
// Structural ModuleDeps & RequestIdentity (compiles cleanly alongside 1A/1B/1D)
// ---------------------------------------------------------------------------

export interface RequestIdentity {
  readonly userId: BigIntId;
  readonly sessionId?: BigIntId | null;
  readonly reauthAtUtc?: Date | string | null;
  readonly emailCi?: string;
  readonly displayName?: string;
  readonly isOutside?: boolean;
  readonly scopeAll?: boolean;
  readonly commercialAllowed?: boolean;
  readonly settingsKeeper?: boolean;
  readonly storeIds?: readonly BigIntId[];
  readonly cityIds?: readonly BigIntId[];
  readonly zoneIds?: readonly BigIntId[];
  readonly clusterIds?: readonly BigIntId[];
  readonly vendorCompanyId?: BigIntId | null;
  readonly roleCodes?: readonly number[];
  readonly allowedScreens?: readonly string[];
  readonly allowedActions?: readonly string[];
  readonly scope?: UserScopeContext;
}

export interface NormalizedIdentity extends UserScopeContext {
  readonly sessionId: BigIntId | null;
  readonly reauthAtUtc: string | null;
  readonly emailCi: string | null;
  readonly displayName: string | null;
}

export interface ModuleDeps {
  readonly pool: PoolLike;
  readonly objectStore?: ObjectStore;
  readonly now?: () => Date;
  readonly otpPepper?: string;
  readonly authenticate?: (req: FastifyRequest, reply?: FastifyReply) => Promise<void>;
  readonly getIdentity?: (req: FastifyRequest) => RequestIdentity | undefined;
}

export interface ScopeOverrides {
  readonly scopeAll?: boolean;
  readonly commercialAllowed?: boolean;
  readonly settingsKeeper?: boolean;
  readonly storeIds?: readonly BigIntId[];
  readonly cityIds?: readonly BigIntId[];
  readonly zoneIds?: readonly BigIntId[];
  readonly clusterIds?: readonly BigIntId[];
}

export interface WriteExecutionResult<T> {
  readonly data: T;
  readonly receipt: WriteReceipt;
  readonly httpStatus?: number;
  readonly etag?: string;
  readonly afterCommit?: () => void | Promise<void>;
}

// ---------------------------------------------------------------------------
// Common Helpers (exported for reuse by api/src/modules/admin/)
// ---------------------------------------------------------------------------

export function nowOf(deps: Pick<ModuleDeps, 'now'>): Date {
  return deps.now ? deps.now() : new Date();
}

export function toIsoUtc(value: Date | string): string {
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

export function toNullableIsoUtc(value: Date | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return toIsoUtc(value);
}

export function toIsoDateString(value: Date | string | null | undefined): IsoDate | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : indiaDateFromInstant(parsed);
  }
  return indiaDateFromInstant(value);
}

export function hasRole(identity: Pick<NormalizedIdentity, 'roleCodes'>, roleCode: number): boolean {
  return identity.roleCodes.includes(roleCode);
}

export function hasAnyRole(
  identity: Pick<NormalizedIdentity, 'roleCodes'>,
  roleCodes: readonly number[],
): boolean {
  return roleCodes.some((code) => identity.roleCodes.includes(code));
}

export function encodeCursor(payload: Record<string, string | number | null>): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeCursor<T extends Record<string, unknown>>(
  raw: string | undefined,
  validate: (obj: Record<string, unknown>) => obj is T,
): T | null {
  if (!raw) return null;
  try {
    const decoded = Buffer.from(raw, 'base64url').toString('utf8');
    const parsed: unknown = JSON.parse(decoded);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      !Array.isArray(parsed)
    ) {
      const recParsed = parsed as Record<string, unknown>;
      if (validate(recParsed)) {
        return recParsed;
      }
    }
  } catch {
    // Fall through to structured 422
  }
  throw new AppError('VALIDATION_FAILED', 'Invalid pagination cursor.', {
    details: { field_errors: [{ field: 'cursor', reason: 'malformed_cursor' }] },
  });
}

export async function resolveRequestIdentity(
  req: FastifyRequest,
  deps: ModuleDeps,
): Promise<NormalizedIdentity> {
  const rec = req as unknown as Record<string, unknown>;
  const raw: RequestIdentity | undefined =
    deps.getIdentity?.(req) ??
    (rec['auth'] as RequestIdentity | undefined) ??
    (rec['identity'] as RequestIdentity | undefined) ??
    (rec['user'] as RequestIdentity | undefined);

  if (!raw || typeof raw.userId !== 'string' || !/^[1-9]\d*$/.test(raw.userId)) {
    throw new AppError('AUTH_REQUIRED', 'Sign in to access Tvastar.');
  }

  const scope = raw.scope ?? (await resolveUserScope(deps.pool, raw.userId));
  return {
    ...scope,
    ...(raw.scopeAll !== undefined ? { scopeAll: raw.scopeAll } : {}),
    ...(raw.commercialAllowed !== undefined ? { commercialAllowed: raw.commercialAllowed } : {}),
    ...(raw.settingsKeeper !== undefined ? { settingsKeeper: raw.settingsKeeper } : {}),
    ...(raw.storeIds !== undefined ? { storeIds: raw.storeIds } : {}),
    ...(raw.cityIds !== undefined ? { cityIds: raw.cityIds } : {}),
    ...(raw.zoneIds !== undefined ? { zoneIds: raw.zoneIds } : {}),
    ...(raw.clusterIds !== undefined ? { clusterIds: raw.clusterIds } : {}),
    ...(raw.vendorCompanyId !== undefined ? { vendorCompanyId: raw.vendorCompanyId } : {}),
    ...(raw.roleCodes !== undefined ? { roleCodes: raw.roleCodes } : {}),
    ...(raw.allowedScreens !== undefined ? { allowedScreens: raw.allowedScreens } : {}),
    ...(raw.allowedActions !== undefined ? { allowedActions: raw.allowedActions } : {}),
    sessionId: raw.sessionId ?? null,
    reauthAtUtc: toNullableIsoUtc(raw.reauthAtUtc),
    emailCi: raw.emailCi ?? null,
    displayName: raw.displayName ?? null,
  };
}

export function toRlsScope(
  identity: NormalizedIdentity,
  overrides?: ScopeOverrides,
): RlsScopeContext {
  return {
    scopeAll: overrides?.scopeAll ?? identity.scopeAll,
    commercialAllowed: overrides?.commercialAllowed ?? identity.commercialAllowed,
    settingsKeeper: overrides?.settingsKeeper ?? identity.settingsKeeper,
    storeIds: overrides?.storeIds ?? identity.storeIds,
    cityIds: overrides?.cityIds ?? identity.cityIds,
    zoneIds: overrides?.zoneIds ?? identity.zoneIds,
    clusterIds: overrides?.clusterIds ?? identity.clusterIds,
    vendorCompanyId: identity.vendorCompanyId,
    userId: identity.userId,
    roleCodes: identity.roleCodes,
  };
}

/**
 * Enforces 15-minute fresh re-auth window for sensitive admin actions (13-auth §4.3, DM-W47).
 */
export async function assertFreshReauth(
  tx: Queryable,
  identity: NormalizedIdentity,
  now: Date,
  maxAgeMs = 15 * 60 * 1000,
): Promise<void> {
  let reauthMs: number | null = null;
  if (identity.reauthAtUtc !== null) {
    const parsed = Date.parse(identity.reauthAtUtc);
    if (!Number.isNaN(parsed)) reauthMs = parsed;
  }
  if (reauthMs === null && identity.sessionId !== null) {
    const res = await tx.query<{ reauth_at: Date | string }>(
      `SELECT reauth_at
       FROM tvastar.auth_session
       WHERE id = $1::bigint
         AND user_id = $2::bigint
         AND revoked_at IS NULL`,
      [identity.sessionId, identity.userId],
    );
    const row = res.rows[0];
    if (row) {
      reauthMs = new Date(row.reauth_at).getTime();
    }
  }
  if (reauthMs === null || now.getTime() - reauthMs > maxAgeMs) {
    throw new AppError(
      'AUTH_REQUIRED',
      'Fresh re-authentication within the last 15 minutes is required for this sensitive action.',
    );
  }
}

export async function runIdempotentWrite<T>(
  req: FastifyRequest,
  reply: FastifyReply,
  deps: ModuleDeps,
  meta: {
    readonly httpMethod: IdempotentHttpMethod;
    readonly routePath: string;
    readonly parsedBody: unknown;
    readonly scopeOverrides?: ScopeOverrides;
    readonly requireIdempotencyKey?: boolean;
  },
  executor: (
    tx: PoolClient,
    identity: NormalizedIdentity,
    now: Date,
  ) => Promise<WriteExecutionResult<T>>,
): Promise<unknown> {
  const identity = await resolveRequestIdentity(req, deps);
  const now = nowOf(deps);
  const idempotencyKey = extractIdempotencyKey(req, {
    required: meta.requireIdempotencyKey !== false,
  });
  const requestSha256 = computeRequestSha256(meta.parsedBody);

  let afterCommitHook: (() => void | Promise<void>) | undefined;
  let etagHeader: string | undefined;

  const outcome = await withRlsTx(
    deps.pool,
    toRlsScope(identity, meta.scopeOverrides),
    async (tx) => {
      let claimRecordId: BigIntId | null = null;
      if (idempotencyKey !== null) {
        const claim = await claimIdempotencyKey(tx, {
          userId: identity.userId,
          idempotencyKey,
          httpMethod: meta.httpMethod,
          routePath: meta.routePath,
          requestSha256,
        });
        if (claim.status === 'replay') {
          return {
            replay: true as const,
            httpStatus: claim.httpStatus,
            envelope: claim.responseJson,
          };
        }
        claimRecordId = claim.recordId;
      }

      const result = await executor(tx, identity, now);
      afterCommitHook = result.afterCommit;
      etagHeader = result.etag;
      const status = result.httpStatus ?? 200;
      const envelope = replyWrite(req, reply, result.data, result.receipt, {
        status,
        serverTime: now,
      });

      if (claimRecordId !== null) {
        await completeIdempotencyKey(tx, claimRecordId, status, envelope);
      }

      return {
        replay: false as const,
        httpStatus: status,
        envelope,
      };
    },
  );

  if (outcome.replay) {
    applyStandardHeaders(req, reply, { serverTime: now });
    return reply.code(outcome.httpStatus).send(outcome.envelope);
  }

  if (etagHeader !== undefined) {
    reply.header('ETag', etagHeader);
  }
  if (afterCommitHook) {
    await afterCommitHook();
  }
  return outcome.envelope;
}

export async function fetchStateAlias(tx: Queryable, code: number): Promise<string> {
  const res = await tx.query<{ alias: string }>(
    `SELECT alias FROM tvastar.state_codes WHERE code = $1::smallint`,
    [code],
  );
  return res.rows[0]?.alias ?? String(code);
}

export async function fetchAllowedNextCodes(
  tx: Queryable,
  fromCode: number,
  roleCodes: readonly number[],
): Promise<CodeInt[]> {
  if (roleCodes.length === 0) return [];
  const res = await tx.query<{ to_code: number | string }>(
    `SELECT st.to_code
     FROM tvastar.state_transition st
     JOIN tvastar.state_codes sc ON sc.code = st.to_code AND sc.active = true
     WHERE st.from_code = $1::smallint
       AND st.allowed_role_codes && $2::smallint[]
     ORDER BY st.to_code ASC`,
    [fromCode, roleCodes],
  );
  return res.rows.map((r) => Number(r.to_code));
}

export async function fetchAllLegalNextCodes(tx: Queryable, fromCode: number): Promise<CodeInt[]> {
  const res = await tx.query<{ to_code: number | string }>(
    `SELECT st.to_code
     FROM tvastar.state_transition st
     JOIN tvastar.state_codes sc ON sc.code = st.to_code AND sc.active = true
     WHERE st.from_code = $1::smallint
     ORDER BY st.to_code ASC`,
    [fromCode],
  );
  return res.rows.map((r) => Number(r.to_code));
}

export function buildVersionConflictError(params: {
  readonly currentVersion: number;
  readonly currentStatusCode: number | null;
  readonly currentStatusAlias: string | null;
  readonly allowedToCodes?: CodeInt[];
  readonly updatedAtUtc?: string | null;
  readonly updatedByName?: string | null;
  readonly message?: string;
}): AppError {
  return new AppError(
    'VERSION_CONFLICT',
    params.message ?? 'Record changed since you loaded it. Refresh and retry.',
    {
      details: {
        conflict: {
          current_version: params.currentVersion,
          current_status_code: params.currentStatusCode,
          current_status_alias: params.currentStatusAlias,
          ...(params.allowedToCodes !== undefined ? { allowed_to_codes: params.allowedToCodes } : {}),
          updated_at_utc: params.updatedAtUtc ?? null,
          updated_by_name: params.updatedByName ?? null,
        },
      },
    },
  );
}

export function mapTransitionErrorToAppError(
  err: unknown,
  ctx: {
    readonly subjectTable: string;
    readonly subjectId: string | null;
    readonly currentVersion: number;
    readonly currentStatusCode: number;
    readonly currentStatusAlias: string;
    readonly allowedToCodes?: CodeInt[];
    readonly holderRoleCode?: number | null;
    readonly holderRoleAlias?: string | null;
    readonly holderName?: string | null;
  },
): never {
  if (err instanceof AppError) throw err;
  if (err instanceof StateTransitionError) {
    if (err.code === 'RETIRED_CODE') {
      throw new AppError('RETIRED_CODE', err.message, { cause: err });
    }
    if (err.code === 'CAMERA_PROOF_REQUIRED') {
      throw new AppError('CAMERA_PROOF_REQUIRED', err.message, { cause: err });
    }
    if (err.code === 'FORBIDDEN_ROLE') {
      throw new AppError('FORBIDDEN_ROLE', err.message, { cause: err });
    }
    if (err.code === 'ILLEGAL_TRANSITION') {
      throw new AppError('ILLEGAL_TRANSITION', err.message, {
        details: {
          conflict: {
            current_version: ctx.currentVersion,
            current_status_code: ctx.currentStatusCode,
            current_status_alias: ctx.currentStatusAlias,
            allowed_to_codes: ctx.allowedToCodes ?? [],
            updated_at_utc: null,
            updated_by_name: null,
          },
        },
        cause: err,
      });
    }
    throw new AppError('GUARD_FAILED', err.message, {
      details: {
        blocked_by: {
          guard_key: err.guardKey ?? 'transition_guard',
          subject_table: ctx.subjectTable,
          subject_id: ctx.subjectId,
          holder_role_code: ctx.holderRoleCode ?? null,
          holder_role_alias: ctx.holderRoleAlias ?? null,
          holder_name: ctx.holderName ?? null,
        },
      },
      cause: err,
    });
  }
  throw err;
}

export async function emitTvastarChange(
  tx: Queryable,
  payload: Record<string, unknown>,
): Promise<void> {
  await tx.query(`SELECT pg_notify('tvastar_change', $1::text)`, [JSON.stringify(payload)]);
}

export async function insertNotificationOutbox(
  tx: Queryable,
  params: {
    readonly dedupeKey: string;
    readonly taskId?: BigIntId | null;
    readonly storeId?: BigIntId | null;
    readonly recipientUserId: BigIntId;
    readonly channelCode: number;
    readonly noticeKindCode?: number;
    readonly stepKey?: string | null;
    readonly targetScreenId: string;
    readonly payloadJson: Record<string, unknown>;
  },
): Promise<void> {
  await tx.query(
    `INSERT INTO tvastar.notification_outbox (
       dedupe_key,
       task_id,
       store_id,
       recipient_user_id,
       channel_code,
       notice_kind_code,
       step_key,
       target_screen_id,
       status_code,
       payload_json
     )
     VALUES (
       $1::text,
       $2::bigint,
       $3::bigint,
       $4::bigint,
       $5::smallint,
       $6::smallint,
       $7::text,
       $8::text,
       $9::smallint,
       $10::jsonb
     )
     ON CONFLICT (dedupe_key) DO NOTHING`,
    [
      params.dedupeKey,
      params.taskId ?? null,
      params.storeId ?? null,
      params.recipientUserId,
      params.channelCode,
      params.noticeKindCode ?? 9525,
      params.stepKey ?? null,
      params.targetScreenId,
      OUTBOX_STATUS.PENDING,
      JSON.stringify(params.payloadJson),
    ],
  );
}

// ---------------------------------------------------------------------------
// 1. Rules Drawer (20-shared §1.4)
// ---------------------------------------------------------------------------

export async function getRulesDrawer(
  tx: Queryable,
  screenId: string,
  storeId: BigIntId | null,
): Promise<Record<string, unknown>> {
  let pinnedDayLimitsVersionId: BigIntId | null = null;
  if (storeId !== null) {
    const storeRes = await tx.query<{ day_limits_version_id: string }>(
      `SELECT day_limits_version_id::text AS day_limits_version_id
       FROM tvastar.store
       WHERE id = $1::bigint`,
      [storeId],
    );
    const storeRow = storeRes.rows[0];
    if (!storeRow) {
      throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
    }
    pinnedDayLimitsVersionId = storeRow.day_limits_version_id;
  }

  const versionsRes = await tx.query<{
    id: string;
    kind_code: number | string;
    sub_key: string;
    version_no: number | string;
    effective_from: Date | string;
    change_reason: string;
    payload_json: Record<string, unknown> | null;
  }>(
    `SELECT
       id::text AS id,
       kind_code,
       sub_key,
       version_no,
       effective_from,
       change_reason,
       payload_json
     FROM tvastar.master_version
     WHERE (effective_to IS NULL AND kind_code IN (9701, 9702, 9705, 9733, 9734))
        OR ($1::bigint IS NOT NULL AND id = $1::bigint)
     ORDER BY kind_code ASC, sub_key ASC, version_no DESC`,
    [pinnedDayLimitsVersionId],
  );

  const dayLimits =
    (pinnedDayLimitsVersionId !== null
      ? versionsRes.rows.find((r) => r.id === pinnedDayLimitsVersionId)
      : undefined) ?? versionsRes.rows.find((r) => Number(r.kind_code) === 9701);

  const houseRules = versionsRes.rows.find((r) => Number(r.kind_code) === 9705);
  const thresholds = versionsRes.rows.find((r) => Number(r.kind_code) === 9702);
  const scalars = versionsRes.rows
    .filter((r) => Number(r.kind_code) === 9733 || Number(r.kind_code) === 9734)
    .map((r) => ({
      id: r.id,
      kind_code: Number(r.kind_code),
      sub_key: r.sub_key,
      version_no: Number(r.version_no),
      effective_from_utc: toIsoUtc(r.effective_from),
      payload: r.payload_json ?? {},
    }));

  return {
    screen_id: screenId,
    store_id: storeId,
    day_limits: dayLimits
      ? {
          master_version_id: dayLimits.id,
          version_no: Number(dayLimits.version_no),
          effective_from_utc: toIsoUtc(dayLimits.effective_from),
          pinned_to_store: pinnedDayLimitsVersionId !== null && dayLimits.id === pinnedDayLimitsVersionId,
          payload: dayLimits.payload_json ?? {},
        }
      : null,
    house_rules: houseRules
      ? {
          master_version_id: houseRules.id,
          version_no: Number(houseRules.version_no),
          effective_from_utc: toIsoUtc(houseRules.effective_from),
          payload: houseRules.payload_json ?? {},
        }
      : null,
    watched_thresholds: thresholds
      ? {
          master_version_id: thresholds.id,
          version_no: Number(thresholds.version_no),
          effective_from_utc: toIsoUtc(thresholds.effective_from),
          payload: thresholds.payload_json ?? {},
        }
      : null,
    policy_scalars: scalars,
  };
}

// ---------------------------------------------------------------------------
// 2. s_tasks — List, Handover Offer/Decide, Complete Handed-Over Item, PM Ack, Vendor Supervisor
// ---------------------------------------------------------------------------

export interface ListTasksQuery {
  readonly view: 'pending' | 'completed';
  readonly store_id?: BigIntId;
  readonly zone_id?: BigIntId;
  readonly city_id?: BigIntId;
  readonly cluster_id?: BigIntId;
  readonly role_code?: number;
  readonly pm_user_id?: BigIntId;
  readonly vendor_company_id?: BigIntId;
  readonly due?: 'overdue' | 'today' | 'upcoming' | 'no_limit';
  readonly cursor?: string;
  readonly limit: number;
}

interface TaskCursor {
  readonly rank: number;
  readonly due_ms: number;
  readonly id: string;
}

function isTaskCursor(obj: Record<string, unknown>): obj is Record<string, unknown> & TaskCursor {
  return (
    typeof obj['rank'] === 'number' &&
    Number.isInteger(obj['rank']) &&
    typeof obj['due_ms'] === 'number' &&
    typeof obj['id'] === 'string' &&
    /^[1-9]\d*$/.test(obj['id'])
  );
}

interface TaskListRow {
  readonly id: string;
  readonly store_id: string | null;
  readonly store_name: string | null;
  readonly store_code: string | null;
  readonly property_ref: string | null;
  readonly city_id: string | null;
  readonly city_code: string | null;
  readonly city_name: string | null;
  readonly zone_id: string | null;
  readonly zone_code: string | null;
  readonly cluster_id: string | null;
  readonly cluster_code: string | null;
  readonly step_key: string;
  readonly cycle_no: number | string;
  readonly subject_table: string | null;
  readonly subject_id: string | null;
  readonly target_screen_id: string;
  readonly title_summary: string | null;
  readonly blocked_summary: string | null;
  readonly owner_user_id: string;
  readonly owner_name: string;
  readonly original_owner_user_id: string;
  readonly original_owner_name: string;
  readonly escalation_manager_id: string | null;
  readonly status_code: number | string;
  readonly status_alias: string;
  readonly no_limit: boolean;
  readonly waits_if_ooo: boolean;
  readonly is_money_limit_approval: boolean;
  readonly due_at: Date | string | null;
  readonly remind_count: number | string;
  readonly escalated_at: Date | string | null;
  readonly handover_offered_to_user_id: string | null;
  readonly handover_offered_to_name: string | null;
  readonly handover_status_code: number | string | null;
  readonly handover_status_alias: string | null;
  readonly handover_decline_reason: string | null;
  readonly handover_due_at: Date | string | null;
  readonly completed_by: string | null;
  readonly completed_at: Date | string | null;
  readonly version: number | string;
  readonly created_at: Date | string;
  readonly sort_rank: number | string;
  readonly sort_due_ms: string;
}

export async function listTasks(
  tx: Queryable,
  identity: NormalizedIdentity,
  query: ListTasksQuery,
  now: Date,
): Promise<{
  readonly items: Record<string, unknown>[];
  readonly page: PageInfo;
  readonly summary: Record<string, unknown>;
}> {
  const todayIst = indiaDateFromInstant(now);
  const todayEndUtc = indiaDateTimeToUtc(todayIst, 23, 59, 59).toISOString();
  const nowIso = now.toISOString();
  const cursor = decodeCursor(query.cursor, isTaskCursor);
  const openingTeamOnly =
    identity.roleCodes.length > 0 &&
    identity.roleCodes.every((rc) => rc === ROLE_CODE.OPENING_TEAM);

  const conditions: string[] = [];
  const params: unknown[] = [nowIso, todayEndUtc, identity.userId];

  if (query.view === 'completed') {
    conditions.push(`t.status_code = ${TASK_STATUS.COMPLETED}`);
  } else {
    conditions.push(`t.status_code IN (${TASK_STATUS.OPEN}, ${TASK_STATUS.OVERDUE})`);
  }

  // Opening team (9025) only sees offered (8201) / accepted (8202) handed-over items (DM-W437)
  if (openingTeamOnly) {
    conditions.push(
      `t.handover_offered_to_user_id = $3::bigint AND t.handover_status_code IN (8201, 8202)`,
    );
  } else if (query.view === 'pending' && !identity.scopeAll) {
    conditions.push(
      `(t.owner_user_id = $3::bigint OR t.original_owner_user_id = $3::bigint OR t.handover_offered_to_user_id = $3::bigint)`,
    );
  } else if (query.view === 'completed' && !identity.scopeAll) {
    conditions.push(
      `(t.owner_user_id = $3::bigint OR t.completed_by = $3::bigint OR t.original_owner_user_id = $3::bigint)`,
    );
  }

  if (query.store_id) {
    params.push(query.store_id);
    conditions.push(`t.store_id = $${params.length}::bigint`);
  }
  if (query.zone_id) {
    params.push(query.zone_id);
    conditions.push(`c.zone_id = $${params.length}::bigint`);
  }
  if (query.city_id) {
    params.push(query.city_id);
    conditions.push(`s.city_id = $${params.length}::bigint`);
  }
  if (query.cluster_id) {
    params.push(query.cluster_id);
    conditions.push(`s.cluster_id = $${params.length}::bigint`);
  }
  if (query.pm_user_id) {
    params.push(query.pm_user_id);
    conditions.push(`s.pm_user_id = $${params.length}::bigint`);
  }
  if (query.role_code !== undefined) {
    params.push(query.role_code);
    conditions.push(
      `EXISTS (
         SELECT 1 FROM tvastar.user_role_grant urg
         WHERE urg.user_id = t.owner_user_id
           AND urg.role_code = $${params.length}::smallint
           AND urg.revoked_at IS NULL
       )`,
    );
  }
  if (query.vendor_company_id) {
    params.push(query.vendor_company_id);
    conditions.push(
      `(owner_u.vendor_company_id = $${params.length}::bigint
        OR EXISTS (
          SELECT 1 FROM tvastar.vendor_allocation va
          WHERE va.store_id = t.store_id
            AND va.vendor_company_id = $${params.length}::bigint
            AND va.active = true
        ))`,
    );
  }

  if (query.due === 'overdue') {
    conditions.push(`t.no_limit = false AND t.due_at IS NOT NULL AND t.due_at < $1::timestamptz`);
  } else if (query.due === 'today') {
    conditions.push(
      `t.no_limit = false AND t.due_at IS NOT NULL AND t.due_at >= $1::timestamptz AND t.due_at <= $2::timestamptz`,
    );
  } else if (query.due === 'upcoming') {
    conditions.push(`t.no_limit = false AND t.due_at IS NOT NULL AND t.due_at > $2::timestamptz`);
  } else if (query.due === 'no_limit') {
    conditions.push(`(t.no_limit = true OR t.due_at IS NULL)`);
  }

  const baseWhere = conditions.length > 0 ? conditions.join(' AND ') : 'true';
  const countParams = [...params];

  const countsRes = await tx.query<{
    overdue_count: string;
    today_count: string;
    upcoming_count: string;
    no_limit_count: string;
    offered_to_me_count: string;
  }>(
    `SELECT
       COUNT(*) FILTER (WHERE t.no_limit = false AND t.due_at IS NOT NULL AND t.due_at < $1::timestamptz)::text AS overdue_count,
       COUNT(*) FILTER (WHERE t.no_limit = false AND t.due_at IS NOT NULL AND t.due_at >= $1::timestamptz AND t.due_at <= $2::timestamptz)::text AS today_count,
       COUNT(*) FILTER (WHERE t.no_limit = false AND t.due_at IS NOT NULL AND t.due_at > $2::timestamptz)::text AS upcoming_count,
       COUNT(*) FILTER (WHERE t.no_limit = true OR t.due_at IS NULL)::text AS no_limit_count,
       COUNT(*) FILTER (WHERE t.handover_offered_to_user_id = $3::bigint AND t.handover_status_code = 8201)::text AS offered_to_me_count
     FROM tvastar.task t
     JOIN tvastar.app_user owner_u ON owner_u.id = t.owner_user_id
     LEFT JOIN tvastar.store s ON s.id = t.store_id
     LEFT JOIN tvastar.city c ON c.id = s.city_id
     WHERE ${baseWhere}`,
    countParams,
  );

  const sortRankExpr = `CASE
    WHEN t.no_limit = false AND t.due_at IS NOT NULL AND t.due_at < $1::timestamptz THEN 1
    WHEN t.no_limit = false AND t.due_at IS NOT NULL AND t.due_at <= $2::timestamptz THEN 2
    WHEN t.no_limit = false AND t.due_at IS NOT NULL THEN 3
    ELSE 4
  END`;
  const sortDueMsExpr = `COALESCE((EXTRACT(EPOCH FROM COALESCE(t.due_at, t.completed_at, t.created_at)) * 1000)::bigint, 0)`;

  const listConditions = [baseWhere];
  if (cursor !== null) {
    params.push(cursor.rank, String(cursor.due_ms), cursor.id);
    const pRank = params.length - 2;
    const pDue = params.length - 1;
    const pId = params.length;
    if (query.view === 'completed') {
      // Reference pRank too so PostgreSQL can type every bound parameter (unreferenced $N -> 42P18 -> HTTP 500).
      listConditions.push(
        `$${pRank}::int IS NOT NULL AND (${sortDueMsExpr}, t.id) < ($${pDue}::bigint, $${pId}::bigint)`,
      );
    } else {
      listConditions.push(
        `(${sortRankExpr}, ${sortDueMsExpr}, t.id) > ($${pRank}::int, $${pDue}::bigint, $${pId}::bigint)`,
      );
    }
  }

  params.push(query.limit + 1);
  const limitParam = params.length;
  const orderClause =
    query.view === 'completed'
      ? `ORDER BY ${sortDueMsExpr} DESC, t.id DESC`
      : `ORDER BY ${sortRankExpr} ASC, ${sortDueMsExpr} ASC, t.id ASC`;

  const rowsRes = await tx.query<TaskListRow>(
    `SELECT
       t.id::text AS id,
       t.store_id::text AS store_id,
       s.name AS store_name,
       s.store_code,
       s.property_ref,
       s.city_id::text AS city_id,
       c.city_code,
       c.name AS city_name,
       c.zone_id::text AS zone_id,
       z.zone_code,
       s.cluster_id::text AS cluster_id,
       cl.cluster_code,
       t.step_key,
       t.cycle_no,
       t.subject_table,
       t.subject_id,
       t.target_screen_id,
       t.title_summary,
       t.blocked_summary,
       t.owner_user_id::text AS owner_user_id,
       owner_u.display_name AS owner_name,
       t.original_owner_user_id::text AS original_owner_user_id,
       orig_u.display_name AS original_owner_name,
       t.escalation_manager_id::text AS escalation_manager_id,
       t.status_code,
       sc.alias AS status_alias,
       t.no_limit,
       t.waits_if_ooo,
       t.is_money_limit_approval,
       t.due_at,
       t.remind_count,
       t.escalated_at,
       t.handover_offered_to_user_id::text AS handover_offered_to_user_id,
       ho_u.display_name AS handover_offered_to_name,
       t.handover_status_code,
       hsc.alias AS handover_status_alias,
       t.handover_decline_reason,
       t.handover_due_at,
       t.completed_by::text AS completed_by,
       t.completed_at,
       t.version,
       t.created_at,
       ${sortRankExpr} AS sort_rank,
       (${sortDueMsExpr})::text AS sort_due_ms
     FROM tvastar.task t
     JOIN tvastar.app_user owner_u ON owner_u.id = t.owner_user_id
     JOIN tvastar.app_user orig_u ON orig_u.id = t.original_owner_user_id
     JOIN tvastar.state_codes sc ON sc.code = t.status_code
     LEFT JOIN tvastar.app_user ho_u ON ho_u.id = t.handover_offered_to_user_id
     LEFT JOIN tvastar.state_codes hsc ON hsc.code = t.handover_status_code
     LEFT JOIN tvastar.store s ON s.id = t.store_id
     LEFT JOIN tvastar.city c ON c.id = s.city_id
     LEFT JOIN tvastar.zone z ON z.id = c.zone_id
     LEFT JOIN tvastar.cluster cl ON cl.id = s.cluster_id
     WHERE $3::bigint IS NOT NULL AND ${listConditions.join(' AND ')}
     ${orderClause}
     LIMIT $${limitParam}::int`,
    params,
  );

  const hasMore = rowsRes.rows.length > query.limit;
  const pageRows = hasMore ? rowsRes.rows.slice(0, query.limit) : rowsRes.rows;
  const lastRow = pageRows[pageRows.length - 1];
  const nextCursor =
    hasMore && lastRow !== undefined
      ? encodeCursor({
          rank: Number(lastRow.sort_rank),
          due_ms: Number(lastRow.sort_due_ms),
          id: lastRow.id,
        })
      : null;

  let pmMeasuresNotice: Record<string, unknown> | null = null;
  if (hasRole(identity, ROLE_CODE.PM)) {
    const noticeRes = await tx.query<{
      id: string;
      version_no: number | string;
      effective_from: Date | string;
      payload_json: Record<string, unknown> | null;
      acked: boolean;
    }>(
      `SELECT
         mv.id::text AS id,
         mv.version_no,
         mv.effective_from,
         mv.payload_json,
         EXISTS (
           SELECT 1 FROM tvastar.pm_measures_notice_ack ack
           WHERE ack.user_id = $1::bigint
             AND ack.master_version_id = mv.id
         ) AS acked
       FROM tvastar.master_version mv
       WHERE mv.kind_code = 9702
         AND mv.effective_to IS NULL
       ORDER BY mv.version_no DESC
       LIMIT 1`,
      [identity.userId],
    );
    const nr = noticeRes.rows[0];
    if (nr && !nr.acked) {
      pmMeasuresNotice = {
        master_version_id: nr.id,
        version_no: Number(nr.version_no),
        effective_from_utc: toIsoUtc(nr.effective_from),
        payload: nr.payload_json ?? {},
      };
    }
  }

  const items = pageRows.map((row) => ({
    id: row.id,
    store_id: row.store_id,
    store_name: row.store_name,
    store_code: row.store_code,
    property_ref: row.property_ref,
    city_id: row.city_id,
    city_code: row.city_code,
    city_name: row.city_name,
    zone_id: row.zone_id,
    zone_code: row.zone_code,
    cluster_id: row.cluster_id,
    cluster_code: row.cluster_code,
    step_key: row.step_key,
    cycle_no: Number(row.cycle_no),
    subject_table: row.subject_table,
    subject_id: row.subject_id,
    target_screen_id: row.target_screen_id,
    title_summary: row.title_summary,
    blocked_summary: row.blocked_summary,
    owner_user_id: row.owner_user_id,
    owner_name: row.owner_name,
    original_owner_user_id: row.original_owner_user_id,
    original_owner_name: row.original_owner_name,
    routed_via_ooo: row.owner_user_id !== row.original_owner_user_id && row.handover_status_code === null,
    escalation_manager_id: row.escalation_manager_id,
    status_code: Number(row.status_code),
    status_alias: row.status_alias,
    no_limit: row.no_limit,
    waits_if_ooo: row.waits_if_ooo,
    is_money_limit_approval: row.is_money_limit_approval,
    due_at_utc: toNullableIsoUtc(row.due_at),
    remind_count: Number(row.remind_count),
    escalated_at_utc: toNullableIsoUtc(row.escalated_at),
    handover_offered_to_user_id: row.handover_offered_to_user_id,
    handover_offered_to_name: row.handover_offered_to_name,
    handover_status_code: row.handover_status_code === null ? null : Number(row.handover_status_code),
    handover_status_alias: row.handover_status_alias,
    handover_decline_reason: row.handover_decline_reason,
    handover_due_at_utc: toNullableIsoUtc(row.handover_due_at),
    completed_by: row.completed_by,
    completed_at_utc: toNullableIsoUtc(row.completed_at),
    version: Number(row.version),
    created_at_utc: toIsoUtc(row.created_at),
  }));

  const c = countsRes.rows[0];
  return {
    items,
    page: {
      limit: query.limit,
      has_more: hasMore,
      next_cursor: nextCursor,
    },
    summary: {
      overdue_count: Number(c?.overdue_count ?? 0),
      today_count: Number(c?.today_count ?? 0),
      upcoming_count: Number(c?.upcoming_count ?? 0),
      no_limit_count: Number(c?.no_limit_count ?? 0),
      offered_to_me_count: Number(c?.offered_to_me_count ?? 0),
      pm_measures_notice: pmMeasuresNotice,
    },
  };
}

export async function offerTaskHandover(
  tx: Queryable,
  identity: NormalizedIdentity,
  taskId: BigIntId,
  input: {
    readonly to_user_id: BigIntId;
    readonly expected_version: number;
    readonly note?: string;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  const taskRes = await tx.query<{
    id: string;
    store_id: string | null;
    step_key: string;
    owner_user_id: string;
    original_owner_user_id: string;
    status_code: number | string;
    handover_offered_to_user_id: string | null;
    handover_status_code: number | string | null;
    due_at: Date | string | null;
    version: number | string;
  }>(
    `SELECT
       id::text AS id,
       store_id::text AS store_id,
       step_key,
       owner_user_id::text AS owner_user_id,
       original_owner_user_id::text AS original_owner_user_id,
       status_code,
       handover_offered_to_user_id::text AS handover_offered_to_user_id,
       handover_status_code,
       due_at,
       version
     FROM tvastar.task
     WHERE id = $1::bigint
     FOR UPDATE`,
    [taskId],
  );
  const task = taskRes.rows[0];
  if (!task) {
    throw new AppError('NOT_FOUND', 'Task not found or outside your scope.');
  }

  const currentVersion = Number(task.version);
  const taskStatusCode = Number(task.status_code);
  const currentHandoverCode =
    task.handover_status_code === null ? 0 : Number(task.handover_status_code);

  if (currentVersion !== input.expected_version) {
    const alias = await fetchStateAlias(tx, taskStatusCode);
    throw buildVersionConflictError({
      currentVersion,
      currentStatusCode: taskStatusCode,
      currentStatusAlias: alias,
    });
  }

  if (taskStatusCode !== TASK_STATUS.OPEN && taskStatusCode !== TASK_STATUS.OVERDUE) {
    throw new AppError('GUARD_FAILED', 'Only open or overdue tasks can be offered for handover.', {
      details: {
        blocked_by: {
          guard_key: 'retail_takeover_open_items_offered',
          subject_table: 'task',
          subject_id: task.id,
          holder_role_code: null,
          holder_role_alias: null,
          holder_name: null,
        },
      },
    });
  }

  if (task.store_id === null) {
    throw new AppError('GUARD_FAILED', 'Only store-scoped tasks can be offered for handover.', {
      details: {
        blocked_by: {
          guard_key: 'retail_takeover_open_items_offered',
          subject_table: 'task',
          subject_id: task.id,
          holder_role_code: null,
          holder_role_alias: null,
          holder_name: null,
        },
      },
    });
  }

  // Validate recipient holds active 9014 Store Manager or 9025 Opening Team (DM-W437)
  const recipientRes = await tx.query<{
    id: string;
    display_name: string;
    active: boolean;
    is_outside: boolean;
    eligible_role_code: number | string | null;
  }>(
    `SELECT
       u.id::text AS id,
       u.display_name,
       u.active,
       u.is_outside,
       (
         SELECT g.role_code
         FROM tvastar.user_role_grant g
         WHERE g.user_id = u.id
           AND g.revoked_at IS NULL
           AND g.role_code IN (9014, 9025)
         ORDER BY g.role_code ASC
         LIMIT 1
       ) AS eligible_role_code
     FROM tvastar.app_user u
     WHERE u.id = $1::bigint`,
    [input.to_user_id],
  );
  const recipient = recipientRes.rows[0];
  if (!recipient || !recipient.active || recipient.is_outside || recipient.eligible_role_code === null) {
    throw new AppError(
      'VALIDATION_FAILED',
      'Handover recipient must be an active internal Store Manager (9014) or Opening team (9025) user.',
      {
        details: {
          field_errors: [{ field: 'to_user_id', reason: 'ineligible_handover_recipient' }],
        },
      },
    );
  }

  const recipientRoleCode = Number(recipient.eligible_role_code);
  const recipientRoleAlias = await fetchStateAlias(tx, recipientRoleCode);
  const handoverDueAt = task.due_at ? toIsoUtc(task.due_at) : null;

  let auditEventId: string;
  try {
    const tr = await executeStateTransition(tx, {
      fromCode: currentHandoverCode,
      toCode: 8201,
      roleCodes: identity.roleCodes,
      subjectTable: 'task',
      subjectId: task.id,
      storeId: task.store_id,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9976,
      effectiveAt: now,
      guardContext: {
        flags: { retail_takeover_open_items_offered: true },
      },
      delta: {
        before: {
          handover_status_code: currentHandoverCode === 0 ? null : currentHandoverCode,
          handover_offered_to_user_id: task.handover_offered_to_user_id,
        },
        after: {
          handover_status_code: 8201,
          handover_offered_to_user_id: recipient.id,
        },
      },
    });
    auditEventId = tr.auditEventId;
  } catch (err) {
    const alias =
      currentHandoverCode === 0 ? 'Not offered' : await fetchStateAlias(tx, currentHandoverCode);
    const allowed = await fetchAllowedNextCodes(tx, currentHandoverCode, identity.roleCodes);
    mapTransitionErrorToAppError(err, {
      subjectTable: 'task',
      subjectId: task.id,
      currentVersion,
      currentStatusCode: currentHandoverCode,
      currentStatusAlias: alias,
      allowedToCodes: allowed,
    });
  }

  const updatedRes = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.task
     SET handover_offered_to_user_id = $1::bigint,
         handover_status_code = 8201,
         handover_decline_reason = NULL,
         handover_due_at = COALESCE(handover_due_at, due_at),
         version = version + 1
     WHERE id = $2::bigint
     RETURNING version`,
    [recipient.id, task.id],
  );
  const nextVersion = Number(updatedRes.rows[0]?.version ?? currentVersion + 1);
  const todayIst = indiaDateFromInstant(now);

  await insertNotificationOutbox(tx, {
    dedupeKey: `${task.store_id}:task_handover:${task.id}:offer:${todayIst}:${recipient.id}:9754`,
    taskId: task.id,
    storeId: task.store_id,
    recipientUserId: recipient.id,
    channelCode: NOTIFICATION_CHANNEL.IN_APP_INBOX,
    noticeKindCode: 9525,
    stepKey: task.step_key,
    targetScreenId: 's_tasks',
    payloadJson: {
      event: 'task_handover_offered',
      task_id: task.id,
      store_id: task.store_id,
      step_key: task.step_key,
      ...(input.note ? { has_note: true } : {}),
    },
  });

  await emitTvastarChange(tx, {
    entity: 'task',
    id: task.id,
    store_id: task.store_id,
    handover_status_code: 8201,
  });

  return {
    data: {
      id: task.id,
      store_id: task.store_id,
      handover_offered_to_user_id: recipient.id,
      handover_status_code: 8201,
      handover_status_alias: await fetchStateAlias(tx, 8201),
      version: nextVersion,
    },
    etag: `W/"v${nextVersion}"`,
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: nextVersion,
      next_holder: {
        role_code: recipientRoleCode,
        role_alias: recipientRoleAlias,
        user_id: recipient.id,
        display_name: recipient.display_name,
        due_at_utc: handoverDueAt,
      },
    },
  };
}

export async function decideTaskHandover(
  tx: Queryable,
  identity: NormalizedIdentity,
  taskId: BigIntId,
  input: {
    readonly to_code: 8202 | 8203;
    readonly expected_version: number;
    readonly reason?: string;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  const taskRes = await tx.query<{
    id: string;
    store_id: string | null;
    step_key: string;
    owner_user_id: string;
    original_owner_user_id: string;
    original_owner_name: string;
    status_code: number | string;
    handover_offered_to_user_id: string | null;
    handover_status_code: number | string | null;
    due_at: Date | string | null;
    version: number | string;
  }>(
    `SELECT
       t.id::text AS id,
       t.store_id::text AS store_id,
       t.step_key,
       t.owner_user_id::text AS owner_user_id,
       t.original_owner_user_id::text AS original_owner_user_id,
       orig.display_name AS original_owner_name,
       t.status_code,
       t.handover_offered_to_user_id::text AS handover_offered_to_user_id,
       t.handover_status_code,
       t.due_at,
       t.version
     FROM tvastar.task t
     JOIN tvastar.app_user orig ON orig.id = t.original_owner_user_id
     WHERE t.id = $1::bigint
     FOR UPDATE OF t`,
    [taskId],
  );
  const task = taskRes.rows[0];
  if (!task) {
    throw new AppError('NOT_FOUND', 'Task not found or outside your scope.');
  }

  const currentVersion = Number(task.version);
  const currentHandoverCode =
    task.handover_status_code === null ? 0 : Number(task.handover_status_code);
  if (currentVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion,
      currentStatusCode: currentHandoverCode === 0 ? Number(task.status_code) : currentHandoverCode,
      currentStatusAlias: await fetchStateAlias(
        tx,
        currentHandoverCode === 0 ? Number(task.status_code) : currentHandoverCode,
      ),
    });
  }

  if (input.to_code === 8203 && (!input.reason || input.reason.trim().length < 3)) {
    throw new AppError('VALIDATION_FAILED', 'A short reason is required when declining a handover.', {
      details: { field_errors: [{ field: 'reason', reason: 'must be at least 3 characters' }] },
    });
  }

  let auditEventId: string;
  try {
    const tr = await executeStateTransition(tx, {
      fromCode: currentHandoverCode,
      toCode: input.to_code,
      roleCodes: identity.roleCodes,
      subjectTable: 'task',
      subjectId: task.id,
      storeId: task.store_id,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9976,
      effectiveAt: now,
      guardContext: {
        offeredRecipientUserId: task.handover_offered_to_user_id,
        taskHandoverStatusCode: task.handover_status_code === null ? null : Number(task.handover_status_code),
      },
      delta: {
        before: {
          handover_status_code: currentHandoverCode === 0 ? null : currentHandoverCode,
          owner_user_id: task.owner_user_id,
        },
        after: {
          handover_status_code: input.to_code,
          owner_user_id: input.to_code === 8202 ? identity.userId : task.original_owner_user_id,
        },
      },
    });
    auditEventId = tr.auditEventId;
  } catch (err) {
    const alias =
      currentHandoverCode === 0 ? 'Not offered' : await fetchStateAlias(tx, currentHandoverCode);
    const allowed = await fetchAllowedNextCodes(tx, currentHandoverCode, identity.roleCodes);
    mapTransitionErrorToAppError(err, {
      subjectTable: 'task',
      subjectId: task.id,
      currentVersion,
      currentStatusCode: currentHandoverCode,
      currentStatusAlias: alias,
      allowedToCodes: allowed,
    });
  }

  const nextOwnerId = input.to_code === 8202 ? identity.userId : task.original_owner_user_id;
  const declineReason = input.to_code === 8203 ? input.reason!.trim() : null;

  const updRes = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.task
     SET owner_user_id = $1::bigint,
         handover_status_code = $2::smallint,
         handover_decline_reason = $3::text,
         version = version + 1
     WHERE id = $4::bigint
     RETURNING version`,
    [nextOwnerId, input.to_code, declineReason, task.id],
  );
  const nextVersion = Number(updRes.rows[0]?.version ?? currentVersion + 1);

  if (input.to_code === 8203) {
    const todayIst = indiaDateFromInstant(now);
    await insertNotificationOutbox(tx, {
      dedupeKey: `${task.store_id ?? 'global'}:task_handover:${task.id}:decline:${todayIst}:${task.original_owner_user_id}:9754`,
      taskId: task.id,
      storeId: task.store_id,
      recipientUserId: task.original_owner_user_id,
      channelCode: NOTIFICATION_CHANNEL.IN_APP_INBOX,
      noticeKindCode: 9526,
      stepKey: task.step_key,
      targetScreenId: 's_tasks',
      payloadJson: {
        event: 'task_handover_declined',
        task_id: task.id,
        store_id: task.store_id,
        step_key: task.step_key,
      },
    });
  }

  await emitTvastarChange(tx, {
    entity: 'task',
    id: task.id,
    store_id: task.store_id,
    handover_status_code: input.to_code,
  });

  const actorRole = hasRole(identity, ROLE_CODE.STORE_MANAGER)
    ? ROLE_CODE.STORE_MANAGER
    : ROLE_CODE.OPENING_TEAM;
  const nextHolder: NextHolder =
    input.to_code === 8202
      ? {
          role_code: actorRole,
          role_alias: await fetchStateAlias(tx, actorRole),
          user_id: identity.userId,
          display_name: identity.displayName,
          due_at_utc: toNullableIsoUtc(task.due_at),
        }
      : {
          role_code: ROLE_CODE.PM,
          role_alias: await fetchStateAlias(tx, ROLE_CODE.PM),
          user_id: task.original_owner_user_id,
          display_name: task.original_owner_name,
          due_at_utc: toNullableIsoUtc(task.due_at),
        };

  return {
    data: {
      id: task.id,
      store_id: task.store_id,
      owner_user_id: nextOwnerId,
      handover_status_code: input.to_code,
      handover_status_alias: await fetchStateAlias(tx, input.to_code),
      handover_decline_reason: declineReason,
      version: nextVersion,
    },
    etag: `W/"v${nextVersion}"`,
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: nextVersion,
      next_holder: nextHolder,
    },
  };
}

async function completeHandedOverTaskInner(
  tx: Queryable,
  identity: NormalizedIdentity,
  taskId: BigIntId,
  input: {
    readonly to_code: number;
    readonly expected_version: number;
    readonly payload?: { readonly note?: string; readonly proof_file_id?: string };
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  const taskRes = await tx.query<{
    id: string;
    store_id: string | null;
    owner_user_id: string;
    status_code: number | string;
    handover_offered_to_user_id: string | null;
    handover_status_code: number | string | null;
    version: number | string;
  }>(
    `SELECT
       id::text AS id,
       store_id::text AS store_id,
       owner_user_id::text AS owner_user_id,
       status_code,
       handover_offered_to_user_id::text AS handover_offered_to_user_id,
       handover_status_code,
       version
     FROM tvastar.task
     WHERE id = $1::bigint
     FOR UPDATE`,
    [taskId],
  );
  const task = taskRes.rows[0];
  if (!task) {
    throw new AppError('NOT_FOUND', 'Task not found or outside your scope.');
  }

  const currentVersion = Number(task.version);
  const currentStatus = Number(task.status_code);
  if (currentVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion,
      currentStatusCode: currentStatus,
      currentStatusAlias: await fetchStateAlias(tx, currentStatus),
    });
  }

  if (input.to_code !== TASK_STATUS.COMPLETED) {
    throw new AppError(
      'ILLEGAL_TRANSITION',
      'Only completion transition (8330) is supported on /tasks/:taskId/transitions.',
      {
        details: {
          conflict: {
            current_version: currentVersion,
            current_status_code: currentStatus,
            current_status_alias: await fetchStateAlias(tx, currentStatus),
            allowed_to_codes: [TASK_STATUS.COMPLETED],
            updated_at_utc: null,
            updated_by_name: null,
          },
        },
      },
    );
  }

  if (task.owner_user_id !== identity.userId && !hasAnyRole(identity, [ROLE_CODE.PROJECT_HEAD, ROLE_CODE.RETAIL_HEAD])) {
    throw new AppError('FORBIDDEN_ROLE', 'Only the current task holder may complete this open item.');
  }

  let auditEventId: string;
  try {
    const tr = await executeStateTransition(tx, {
      fromCode: currentStatus,
      toCode: TASK_STATUS.COMPLETED,
      roleCodes: identity.roleCodes,
      subjectTable: 'task',
      subjectId: task.id,
      storeId: task.store_id,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      effectiveAt: now,
      guardContext: {
        taskHandoverStatusCode:
          task.handover_status_code === null ? null : Number(task.handover_status_code),
      },
      delta: {
        before: { status_code: currentStatus },
        after: {
          status_code: TASK_STATUS.COMPLETED,
          ...(input.payload?.proof_file_id ? { proof_file_id: input.payload.proof_file_id } : {}),
        },
      },
    });
    auditEventId = tr.auditEventId;
  } catch (err) {
    const alias = await fetchStateAlias(tx, currentStatus);
    const allowed = await fetchAllowedNextCodes(tx, currentStatus, identity.roleCodes);
    mapTransitionErrorToAppError(err, {
      subjectTable: 'task',
      subjectId: task.id,
      currentVersion,
      currentStatusCode: currentStatus,
      currentStatusAlias: alias,
      allowedToCodes: allowed,
    });
  }

  const updRes = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.task
     SET status_code = $1::smallint,
         completed_by = $2::bigint,
         completed_at = $3::timestamptz,
         version = version + 1
     WHERE id = $4::bigint
     RETURNING version`,
    [TASK_STATUS.COMPLETED, identity.userId, now.toISOString(), task.id],
  );
  const nextVersion = Number(updRes.rows[0]?.version ?? currentVersion + 1);

  await emitTvastarChange(tx, {
    entity: 'task',
    id: task.id,
    store_id: task.store_id,
    status_code: TASK_STATUS.COMPLETED,
  });

  return {
    data: {
      id: task.id,
      store_id: task.store_id,
      status_code: TASK_STATUS.COMPLETED,
      status_alias: await fetchStateAlias(tx, TASK_STATUS.COMPLETED),
      completed_at_utc: now.toISOString(),
      version: nextVersion,
    },
    etag: `W/"v${nextVersion}"`,
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: nextVersion,
      next_holder: null,
    },
  };
}

export async function ackPmMeasuresNotice(
  tx: Queryable,
  identity: NormalizedIdentity,
  masterVersionId: BigIntId,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  if (!hasRole(identity, ROLE_CODE.PM)) {
    throw new AppError('FORBIDDEN_ROLE', 'Only Project Managers (9002) acknowledge the watched measures notice.');
  }

  const mvRes = await tx.query<{ id: string; version_no: number | string }>(
    `SELECT id::text AS id, version_no
     FROM tvastar.master_version
     WHERE id = $1::bigint
       AND kind_code = 9702`,
    [masterVersionId],
  );
  const mv = mvRes.rows[0];
  if (!mv) {
    throw new AppError('NOT_FOUND', 'Watched measures version not found.');
  }

  await tx.query(
    `INSERT INTO tvastar.pm_measures_notice_ack (user_id, master_version_id, shown_at)
     VALUES ($1::bigint, $2::bigint, $3::timestamptz)
     ON CONFLICT (user_id, master_version_id) DO NOTHING`,
    [identity.userId, mv.id, now.toISOString()],
  );

  const auditEventId = await recordAuditEvent(tx, {
    storeId: null,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9975,
    subjectTable: 'pm_measures_notice_ack',
    subjectId: `${identity.userId}:${mv.id}`,
    delta: {
      after: {
        master_version_id: mv.id,
        version_no: Number(mv.version_no),
      },
    },
    effectiveAt: now,
  });

  return {
    data: {
      master_version_id: mv.id,
      version_no: Number(mv.version_no),
      acknowledged_at_utc: now.toISOString(),
    },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: 1,
      next_holder: null,
    },
  };
}

export async function nominateVendorSupervisor(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: BigIntId,
  input: {
    readonly email: string;
    readonly display_name: string;
    readonly po_type_code?: number;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  if (!hasRole(identity, ROLE_CODE.BUILD_VENDOR) || identity.vendorCompanyId === null) {
    throw new AppError(
      'FORBIDDEN_ROLE',
      'Only an allocated Build Vendor (9019) may nominate a Site Supervisor.',
    );
  }
  if (input.po_type_code === 9112) {
    throw new AppError('RETIRED_CODE', 'Design PO type code 9112 is retired.');
  }

  const allocRes = await tx.query<{ po_type_code: number | string }>(
    `SELECT po_type_code
     FROM tvastar.vendor_allocation
     WHERE store_id = $1::bigint
       AND vendor_company_id = $2::bigint
       AND proposal_status_code = 2920
       AND active = true
       AND ($3::smallint IS NULL OR po_type_code = $3::smallint)
     ORDER BY po_type_code ASC
     LIMIT 1`,
    [storeId, identity.vendorCompanyId, input.po_type_code ?? null],
  );
  const alloc = allocRes.rows[0];
  if (!alloc) {
    throw new AppError(
      'FORBIDDEN_SCOPE',
      'Your vendor company does not hold a confirmed allocation on this store.',
    );
  }
  const effectivePoType = Number(alloc.po_type_code);
  const emailCi = input.email.trim().toLowerCase();

  const existingRes = await tx.query<{
    id: string;
    is_outside: boolean;
    vendor_company_id: string | null;
    active: boolean;
  }>(
    `SELECT
       id::text AS id,
       is_outside,
       vendor_company_id::text AS vendor_company_id,
       active
     FROM tvastar.app_user
     WHERE email_ci = $1::text
     FOR UPDATE`,
    [emailCi],
  );

  let supervisorUserId: BigIntId;
  const existing = existingRes.rows[0];
  if (existing) {
    if (!existing.is_outside || existing.vendor_company_id !== identity.vendorCompanyId) {
      throw new AppError(
        'DUPLICATE_CONFLICT',
        'That email belongs to a staff member or another vendor company.',
      );
    }
    supervisorUserId = existing.id;
    if (!existing.active) {
      await tx.query(
        `UPDATE tvastar.app_user
         SET active = true,
             deactivated_at = NULL,
             display_name = $1::text,
             version = version + 1
         WHERE id = $2::bigint`,
        [input.display_name, supervisorUserId],
      );
    }
  } else {
    const insUser = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.app_user (
         email_ci,
         display_name,
         is_outside,
         vendor_company_id,
         active
       )
       VALUES ($1::text, $2::text, true, $3::bigint, true)
       RETURNING id::text AS id`,
      [emailCi, input.display_name, identity.vendorCompanyId],
    );
    supervisorUserId = insUser.rows[0]!.id;
  }

  await tx.query(
    `INSERT INTO tvastar.user_role_grant (user_id, role_code, granted_by)
     SELECT $1::bigint, 9021, $2::bigint
     WHERE NOT EXISTS (
       SELECT 1 FROM tvastar.user_role_grant
       WHERE user_id = $1::bigint
         AND role_code = 9021
         AND revoked_at IS NULL
     )`,
    [supervisorUserId, identity.userId],
  );

  await tx.query(
    `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, po_type_code, assigned_by)
     SELECT $1::bigint, $2::bigint, 9021, $3::smallint, $4::bigint
     WHERE NOT EXISTS (
       SELECT 1 FROM tvastar.user_store_assignment
       WHERE user_id = $1::bigint
         AND store_id = $2::bigint
         AND role_code = 9021
         AND po_type_code = $3::smallint
         AND revoked_at IS NULL
     )`,
    [supervisorUserId, storeId, effectivePoType, identity.userId],
  );

  const auditEventId = await recordAuditEvent(tx, {
    storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9922,
    subjectTable: 'user_store_assignment',
    subjectId: `${supervisorUserId}:${storeId}:9021:${effectivePoType}`,
    delta: {
      after: {
        user_id: supervisorUserId,
        role_code: 9021,
        po_type_code: effectivePoType,
        email_hash: pii(emailCi),
      },
    },
    effectiveAt: now,
  });

  await emitTvastarChange(tx, {
    entity: 'user_store_assignment',
    store_id: storeId,
    user_id: supervisorUserId,
    role_code: 9021,
  });

  return {
    httpStatus: 201,
    data: {
      user_id: supervisorUserId,
      store_id: storeId,
      role_code: 9021,
      role_alias: await fetchStateAlias(tx, 9021),
      po_type_code: effectivePoType,
      display_name: input.display_name,
    },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: 1,
      next_holder: null,
    },
  };
}

// ---------------------------------------------------------------------------
// 3. s_board — Running Projects Board + CSV Export (DM-W302, DM-W460)
// ---------------------------------------------------------------------------

export interface BoardQuery {
  readonly zone_id?: BigIntId;
  readonly city_id?: BigIntId;
  readonly cluster_id?: BigIntId;
  readonly role_code?: number;
  readonly pm_user_id?: BigIntId;
  readonly vendor_company_id?: BigIntId;
  readonly status_code?: number;
  readonly stage_code?: number;
  readonly health_code?: 8001 | 8002 | 8003 | 8004;
  readonly period?: 'all' | 'this_month' | 'this_quarter' | 'last_90d';
  readonly include_closed: boolean;
  readonly cursor?: string;
  readonly limit: number;
}

interface BoardCursor {
  readonly health_rank: number;
  readonly id: string;
}

function isBoardCursor(obj: Record<string, unknown>): obj is Record<string, unknown> & BoardCursor {
  return (
    typeof obj['health_rank'] === 'number' &&
    Number.isInteger(obj['health_rank']) &&
    typeof obj['id'] === 'string' &&
    /^[1-9]\d*$/.test(obj['id'])
  );
}

interface BoardStoreRow {
  readonly id: string;
  readonly property_ref: string;
  readonly store_code: string | null;
  readonly name: string;
  readonly project_type_code: number | string;
  readonly city_id: string;
  readonly city_code: string;
  readonly city_name: string;
  readonly zone_id: string | null;
  readonly zone_code: string | null;
  readonly zone_name: string | null;
  readonly cluster_id: string | null;
  readonly cluster_code: string | null;
  readonly cluster_name: string | null;
  readonly status_code: number | string;
  readonly status_alias: string;
  readonly board_health_code: number | string;
  readonly board_health_alias: string;
  readonly pm_user_id: string | null;
  readonly pm_name: string | null;
  readonly store_manager_user_id: string | null;
  readonly store_manager_name: string | null;
  readonly committed_handover_date: Date | string | null;
  readonly effective_handover_date: Date | string | null;
  readonly rent_free_start_date: Date | string | null;
  readonly rent_free_days: number | string | null;
  readonly rent_start_date: Date | string | null;
  readonly m2_emitted_at: Date | string | null;
  readonly design_accepted_date: Date | string | null;
  readonly design_ready_date: Date | string | null;
  readonly construction_start_date: Date | string | null;
  readonly construction_end_date: Date | string | null;
  readonly retail_handover_date: Date | string | null;
  readonly go_live_date: Date | string | null;
  readonly cancelled_or_closed_at: Date | string | null;
  readonly undo_window_closed_at: Date | string | null;
  readonly prior_status_code: number | string | null;
  readonly extra_fields_json: Record<string, unknown> | null;
  readonly version: number | string;
  readonly created_at: Date | string;
  readonly open_task_count: string;
  readonly overdue_task_count: string;
  readonly latest_handover_status: number | string | null;
  readonly latest_handover_claimed_date: Date | string | null;
  readonly latest_handover_decided_at: Date | string | null;
  readonly health_rank: number | string;
}

function buildBoardWhere(
  query: BoardQuery,
  now: Date,
): { readonly whereSql: string; readonly params: unknown[] } {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (!query.include_closed && query.status_code === undefined) {
    conditions.push(
      `s.status_code NOT IN (${STORE_STATUS.REJECTED}, ${STORE_STATUS.CANCELLED}, ${STORE_STATUS.CLOSED})`,
    );
  }
  if (query.status_code !== undefined) {
    params.push(query.status_code);
    conditions.push(`s.status_code = $${params.length}::smallint`);
  }
  if (query.zone_id) {
    params.push(query.zone_id);
    conditions.push(`c.zone_id = $${params.length}::bigint`);
  }
  if (query.city_id) {
    params.push(query.city_id);
    conditions.push(`s.city_id = $${params.length}::bigint`);
  }
  if (query.cluster_id) {
    params.push(query.cluster_id);
    conditions.push(`s.cluster_id = $${params.length}::bigint`);
  }
  if (query.pm_user_id) {
    params.push(query.pm_user_id);
    conditions.push(`s.pm_user_id = $${params.length}::bigint`);
  }
  if (query.health_code !== undefined) {
    params.push(query.health_code);
    conditions.push(`s.board_health_code = $${params.length}::smallint`);
  }
  if (query.vendor_company_id) {
    params.push(query.vendor_company_id);
    conditions.push(
      `EXISTS (
         SELECT 1 FROM tvastar.vendor_allocation va
         WHERE va.store_id = s.id
           AND va.vendor_company_id = $${params.length}::bigint
           AND va.active = true
       )`,
    );
  }
  if (query.role_code !== undefined) {
    params.push(query.role_code);
    conditions.push(
      `EXISTS (
         SELECT 1 FROM tvastar.task t
         JOIN tvastar.user_role_grant urg
           ON urg.user_id = t.owner_user_id
          AND urg.revoked_at IS NULL
         WHERE t.store_id = s.id
           AND t.status_code IN (${TASK_STATUS.OPEN}, ${TASK_STATUS.OVERDUE})
           AND urg.role_code = $${params.length}::smallint
       )`,
    );
  }
  if (query.stage_code !== undefined) {
    if (query.stage_code === 9741) {
      conditions.push(`s.m2_emitted_at IS NOT NULL AND s.design_ready_date IS NULL`);
    } else if (query.stage_code === 9744) {
      conditions.push(`s.design_ready_date IS NOT NULL AND s.construction_start_date IS NULL`);
    } else if (query.stage_code === 9742) {
      conditions.push(`s.construction_start_date IS NOT NULL AND s.construction_end_date IS NULL`);
    } else if (query.stage_code === 9743) {
      conditions.push(`s.construction_end_date IS NOT NULL AND s.go_live_date IS NULL`);
    } else {
      params.push(query.stage_code);
      conditions.push(`s.status_code = $${params.length}::smallint`);
    }
  }
  if (query.period && query.period !== 'all') {
    const todayIst = indiaDateFromInstant(now);
    const year = Number(todayIst.slice(0, 4));
    const month = Number(todayIst.slice(5, 7));
    let startDateIst: IsoDate;
    if (query.period === 'this_month') {
      startDateIst = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-01`;
    } else if (query.period === 'this_quarter') {
      const qMonth = Math.floor((month - 1) / 3) * 3 + 1;
      startDateIst = `${String(year).padStart(4, '0')}-${String(qMonth).padStart(2, '0')}-01`;
    } else {
      startDateIst = addCalendarDays(todayIst, -90);
    }
    params.push(indiaDateTimeToUtc(startDateIst, 0, 0, 0).toISOString());
    conditions.push(`s.created_at >= $${params.length}::timestamptz`);
  }

  return {
    whereSql: conditions.length > 0 ? conditions.join(' AND ') : 'true',
    params,
  };
}

function buildStageLineView(row: BoardStoreRow, todayIst: IsoDate): Record<string, unknown> {
  const m2Date = toIsoDateString(row.m2_emitted_at);
  const designEnd = toIsoDateString(row.design_ready_date) ?? toIsoDateString(row.design_accepted_date);
  const constructionStart = toIsoDateString(row.construction_start_date);
  const constructionEnd = toIsoDateString(row.construction_end_date);
  const retailTakeover = toIsoDateString(row.retail_handover_date);
  const goLive = toIsoDateString(row.go_live_date);
  const committedHandover = toIsoDateString(row.committed_handover_date);
  const claimedDate = toIsoDateString(row.latest_handover_claimed_date);
  const handoverStatusNum =
    row.latest_handover_status === null ? null : (Number(row.latest_handover_status) as 1401 | 1402 | 1403);
  const confirmedHandoverClaimed = handoverStatusNum === 1402 ? claimedDate : null;

  const dots = [
    computeStageDot({
      stageCode: 9741,
      startDate: m2Date,
      endDate: designEnd,
      usualDays: 10,
      maxDays: 13,
      hasLimit: true,
      todayIst,
    }),
    computeStageDot({
      stageCode: 9744,
      startDate: designEnd,
      endDate: constructionStart,
      usualDays: null,
      maxDays: 5,
      hasLimit: true,
      todayIst,
    }),
    computeStageDot({
      stageCode: 9742,
      startDate: constructionStart,
      endDate: constructionEnd,
      usualDays: null,
      maxDays: 16,
      hasLimit: true,
      todayIst,
    }),
    computeStageDot({
      stageCode: 9743,
      startDate: constructionEnd,
      endDate: goLive,
      usualDays: null,
      maxDays: 7,
      hasLimit: true,
      todayIst,
    }),
  ];

  const projectLine = computeProjectLine({
    designStartDate: m2Date,
    designEndDate: designEnd,
    committedHandoverDate: committedHandover,
    confirmedHandoverClaimedDate: confirmedHandoverClaimed,
    goLiveDate: goLive,
    forecastGoLiveDate: null,
    todayIst,
  });

  const siteToRetailClock = computeSiteToRetailClock({
    handover: {
      statusCode: handoverStatusNum,
      claimedDate,
      confirmedDate:
        handoverStatusNum === 1402 ? toIsoDateString(row.latest_handover_decided_at) : null,
    },
    designReadyDate: toIsoDateString(row.design_ready_date),
    retailTakeoverDate: retailTakeover,
    todayIst,
  });

  const rentFreeStart = toIsoDateString(row.rent_free_start_date);
  const rentFreeDays = row.rent_free_days === null ? null : Number(row.rent_free_days);
  const rentFreeBand =
    rentFreeStart !== null && rentFreeDays !== null
      ? computeRentFreeBand({
          rentFreeStartDate: rentFreeStart,
          rentFreeDays,
          rentStartDate: toIsoDateString(row.rent_start_date),
          confirmedHandoverClaimedDate: confirmedHandoverClaimed,
          goLiveDate: goLive,
          forecastGoLiveDate: null,
          todayIst,
        })
      : null;

  return {
    stage_dots: dots,
    project_line: projectLine,
    site_to_retail_clock: siteToRetailClock,
    rent_free_band: rentFreeBand,
  };
}

const BOARD_SELECT_SQL = `
  SELECT
    s.id::text AS id,
    s.property_ref,
    s.store_code,
    s.name,
    s.project_type_code,
    s.city_id::text AS city_id,
    c.city_code,
    c.name AS city_name,
    c.zone_id::text AS zone_id,
    z.zone_code,
    z.name AS zone_name,
    s.cluster_id::text AS cluster_id,
    cl.cluster_code,
    cl.name AS cluster_name,
    s.status_code,
    sc.alias AS status_alias,
    s.board_health_code,
    bh.alias AS board_health_alias,
    s.pm_user_id::text AS pm_user_id,
    pm_u.display_name AS pm_name,
    COALESCE(sm_override.user_id, cl.store_manager_user_id)::text AS store_manager_user_id,
    COALESCE(sm_override.display_name, cl_sm.display_name) AS store_manager_name,
    s.committed_handover_date,
    s.effective_handover_date,
    s.rent_free_start_date,
    s.rent_free_days,
    s.rent_start_date,
    s.m2_emitted_at,
    s.design_accepted_date,
    s.design_ready_date,
    s.construction_start_date,
    s.construction_end_date,
    s.retail_handover_date,
    s.go_live_date,
    s.cancelled_or_closed_at,
    s.undo_window_closed_at,
    s.prior_status_code,
    s.extra_fields_json,
    s.version,
    s.created_at,
    COALESCE(t_agg.open_task_count, 0)::text AS open_task_count,
    COALESCE(t_agg.overdue_task_count, 0)::text AS overdue_task_count,
    shc.status_code AS latest_handover_status,
    shc.claimed_date AS latest_handover_claimed_date,
    shc.decided_at AS latest_handover_decided_at,
    CASE s.board_health_code
      WHEN 8003 THEN 1
      WHEN 8002 THEN 2
      WHEN 8001 THEN 3
      ELSE 4
    END AS health_rank
  FROM tvastar.store s
  JOIN tvastar.city c ON c.id = s.city_id
  LEFT JOIN tvastar.zone z ON z.id = c.zone_id
  LEFT JOIN tvastar.cluster cl ON cl.id = s.cluster_id
  LEFT JOIN tvastar.app_user cl_sm ON cl_sm.id = cl.store_manager_user_id
  LEFT JOIN LATERAL (
    SELECT usa.user_id, u.display_name
    FROM tvastar.user_store_assignment usa
    JOIN tvastar.app_user u ON u.id = usa.user_id
    WHERE usa.store_id = s.id
      AND usa.role_code = 9014
      AND usa.revoked_at IS NULL
    ORDER BY usa.assigned_at DESC
    LIMIT 1
  ) sm_override ON true
  JOIN tvastar.state_codes sc ON sc.code = s.status_code
  JOIN tvastar.state_codes bh ON bh.code = s.board_health_code
  LEFT JOIN tvastar.app_user pm_u ON pm_u.id = s.pm_user_id
  LEFT JOIN LATERAL (
    SELECT
      COUNT(*) FILTER (WHERE t.status_code IN (8310, 8320)) AS open_task_count,
      COUNT(*) FILTER (WHERE t.status_code = 8320) AS overdue_task_count
    FROM tvastar.task t
    WHERE t.store_id = s.id
  ) t_agg ON true
  LEFT JOIN LATERAL (
    SELECT claim.status_code, claim.claimed_date, claim.decided_at
    FROM tvastar.site_handover_claim claim
    WHERE claim.store_id = s.id
    ORDER BY claim.claim_no DESC
    LIMIT 1
  ) shc ON true
`;

export async function listBoardStores(
  tx: Queryable,
  identity: NormalizedIdentity,
  query: BoardQuery,
  now: Date,
): Promise<{
  readonly items: Record<string, unknown>[];
  readonly page: PageInfo;
  readonly summary: Record<string, unknown>;
}> {
  const todayIst = indiaDateFromInstant(now);
  const cursor = decodeCursor(query.cursor, isBoardCursor);
  const { whereSql, params } = buildBoardWhere(query, now);

  const summaryRes = await tx.query<{
    red_count: string;
    amber_count: string;
    green_count: string;
    neutral_count: string;
    total_count: string;
    frozen_blocker_count: string;
    waiting_pm_assign_count: string;
    undo_window_open_count: string;
  }>(
    `SELECT
       COUNT(*) FILTER (WHERE s.board_health_code = 8003)::text AS red_count,
       COUNT(*) FILTER (WHERE s.board_health_code = 8002)::text AS amber_count,
       COUNT(*) FILTER (WHERE s.board_health_code = 8001)::text AS green_count,
       COUNT(*) FILTER (WHERE s.board_health_code = 8004)::text AS neutral_count,
       COUNT(*)::text AS total_count,
       COUNT(*) FILTER (WHERE s.status_code = 1007)::text AS frozen_blocker_count,
       COUNT(*) FILTER (WHERE s.pm_user_id IS NULL AND s.status_code NOT IN (1006, 1008, 1009))::text AS waiting_pm_assign_count,
       COUNT(*) FILTER (WHERE s.status_code IN (1008, 1009) AND s.undo_window_closed_at IS NULL)::text AS undo_window_open_count
     FROM tvastar.store s
     JOIN tvastar.city c ON c.id = s.city_id
     WHERE ${whereSql}`,
    params,
  );

  const listParams = [...params];
  const listConditions = [whereSql];
  const healthRankExpr = `CASE s.board_health_code WHEN 8003 THEN 1 WHEN 8002 THEN 2 WHEN 8001 THEN 3 ELSE 4 END`;
  if (cursor !== null) {
    listParams.push(cursor.health_rank, cursor.id);
    const pHr = listParams.length - 1;
    const pId = listParams.length;
    listConditions.push(`(${healthRankExpr}, s.id) > ($${pHr}::int, $${pId}::bigint)`);
  }
  listParams.push(query.limit + 1);
  const limitParam = listParams.length;

  const rowsRes = await tx.query<BoardStoreRow>(
    `${BOARD_SELECT_SQL}
     WHERE ${listConditions.join(' AND ')}
     ORDER BY ${healthRankExpr} ASC, s.id ASC
     LIMIT $${limitParam}::int`,
    listParams,
  );

  const hasMore = rowsRes.rows.length > query.limit;
  const pageRows = hasMore ? rowsRes.rows.slice(0, query.limit) : rowsRes.rows;
  const lastRow = pageRows[pageRows.length - 1];
  const nextCursor =
    hasMore && lastRow !== undefined
      ? encodeCursor({ health_rank: Number(lastRow.health_rank), id: lastRow.id })
      : null;

  const items = pageRows.map((row) => {
    const statusNum = Number(row.status_code);
    const undo =
      (statusNum === STORE_STATUS.CANCELLED || statusNum === STORE_STATUS.CLOSED) &&
      row.cancelled_or_closed_at !== null &&
      row.undo_window_closed_at === null
        ? evaluateUndoWindow(row.cancelled_or_closed_at, now)
        : null;
    return {
      id: row.id,
      property_ref: row.property_ref,
      store_code: row.store_code,
      name: row.name,
      project_type_code: Number(row.project_type_code),
      city_id: row.city_id,
      city_code: row.city_code,
      city_name: row.city_name,
      zone_id: row.zone_id,
      zone_code: row.zone_code,
      zone_name: row.zone_name,
      cluster_id: row.cluster_id,
      cluster_code: row.cluster_code,
      cluster_name: row.cluster_name,
      status_code: statusNum,
      status_alias: row.status_alias,
      board_health_code: Number(row.board_health_code),
      board_health_alias: row.board_health_alias,
      pm_user_id: row.pm_user_id,
      pm_name: row.pm_name,
      store_manager_user_id: row.store_manager_user_id,
      store_manager_name: row.store_manager_name,
      open_task_count: Number(row.open_task_count),
      overdue_task_count: Number(row.overdue_task_count),
      stage_line: buildStageLineView(row, todayIst),
      undo_available: undo?.canUndo ?? false,
      undo_expires_at_utc: undo?.canUndo ? undo.expiresAtUtc.toISOString() : null,
      extra_fields_json: row.extra_fields_json ?? {},
      version: Number(row.version),
      created_at_utc: toIsoUtc(row.created_at),
    };
  });

  const s = summaryRes.rows[0];
  const totalCount = Number(s?.total_count ?? 0);
  const redCount = Number(s?.red_count ?? 0);
  const amberCount = Number(s?.amber_count ?? 0);
  const greenCount = Number(s?.green_count ?? 0);
  const neutralCount = Number(s?.neutral_count ?? 0);

  return {
    items,
    page: {
      limit: query.limit,
      has_more: hasMore,
      next_cursor: nextCursor,
      total_count: totalCount,
    },
    summary: {
      red_count: redCount,
      amber_count: amberCount,
      green_count: greenCount,
      neutral_count: neutralCount,
      total_count: totalCount,
      watch_lists: {
        frozen_blocker_count: Number(s?.frozen_blocker_count ?? 0),
        waiting_pm_assign_count: Number(s?.waiting_pm_assign_count ?? 0),
        undo_window_open_count: Number(s?.undo_window_open_count ?? 0),
      },
      start_here:
        redCount > 0
          ? { health_code: STATUS_LIGHT.FLAGGED, count: redCount }
          : amberCount > 0
            ? { health_code: STATUS_LIGHT.BEHIND, count: amberCount }
            : { health_code: STATUS_LIGHT.ON_TRACK, count: greenCount },
      viewer_commercial_allowed: identity.commercialAllowed,
    },
  };
}

export async function exportBoardStoresCsv(
  tx: Queryable,
  identity: NormalizedIdentity,
  query: BoardQuery,
  now: Date,
): Promise<{ readonly csv: string; readonly filename: string }> {
  const { whereSql, params } = buildBoardWhere(query, now);
  const rowsRes = await tx.query<BoardStoreRow>(
    `${BOARD_SELECT_SQL}
     WHERE ${whereSql}
     ORDER BY CASE s.board_health_code WHEN 8003 THEN 1 WHEN 8002 THEN 2 WHEN 8001 THEN 3 ELSE 4 END ASC, s.id ASC
     LIMIT 5000`,
    params,
  );

  const csvRows = rowsRes.rows.map((r) => ({
    property_ref: r.property_ref,
    store_code: r.store_code ?? '',
    store_name: r.name,
    zone_code: r.zone_code ?? '',
    city_code: r.city_code,
    cluster_code: r.cluster_code ?? '',
    status_code: Number(r.status_code),
    status_alias: r.status_alias,
    board_health_code: Number(r.board_health_code),
    board_health_alias: r.board_health_alias,
    pm_name: r.pm_name ?? '',
    store_manager_name: r.store_manager_name ?? '',
    open_task_count: Number(r.open_task_count),
    overdue_task_count: Number(r.overdue_task_count),
    committed_handover_date: toIsoDateString(r.committed_handover_date) ?? '',
    go_live_date: toIsoDateString(r.go_live_date) ?? '',
    extra_fields_json: r.extra_fields_json ?? {},
  }));

  const csv = toCsv(csvRows, [
    { key: 'property_ref', label: 'Property Ref' },
    { key: 'store_code', label: 'Store Code' },
    { key: 'store_name', label: 'Store Name' },
    { key: 'zone_code', label: 'Zone' },
    { key: 'city_code', label: 'City' },
    { key: 'cluster_code', label: 'Cluster' },
    { key: 'status_code', label: 'Status Code' },
    { key: 'status_alias', label: 'Status' },
    { key: 'board_health_code', label: 'Health Code' },
    { key: 'board_health_alias', label: 'Health' },
    { key: 'pm_name', label: 'PM' },
    { key: 'store_manager_name', label: 'Store Manager' },
    { key: 'open_task_count', label: 'Open Tasks' },
    { key: 'overdue_task_count', label: 'Overdue Tasks' },
    { key: 'committed_handover_date', label: 'Committed Handover Date' },
    { key: 'go_live_date', label: 'Go-Live Date' },
  ]);

  await recordAuditEvent(tx, {
    storeId: null,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9987,
    subjectTable: 'store',
    subjectId: 'board_export',
    delta: {
      format: 'csv',
      row_count: csvRows.length,
      query_scope: {
        zone_id: query.zone_id ?? null,
        city_id: query.city_id ?? null,
        cluster_id: query.cluster_id ?? null,
        status_code: query.status_code ?? null,
        health_code: query.health_code ?? null,
      },
    },
    effectiveAt: now,
  });

  return {
    csv,
    filename: csvFilename('projects-board', now),
  };
}

// ---------------------------------------------------------------------------
// 4. s_store — Detail, Stage Plan Confirm, Historical Dates, 1008/1009/Undo, Disputes
// ---------------------------------------------------------------------------

export async function getStoreDetail(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: BigIntId,
  now: Date,
): Promise<Record<string, unknown> & { readonly version: number }> {
  const todayIst = indiaDateFromInstant(now);

  const rowRes = await tx.query<
    BoardStoreRow & {
      readonly address: string;
      readonly maps_url: string | null;
      readonly gps_lat_e6: number | string | null;
      readonly gps_lng_e6: number | string | null;
      readonly carpet_area_sqft: string | null;
      readonly template_sqft: number | string | null;
      readonly fitment_score: string | null;
      readonly monthly_rent_paise: string | null;
      readonly currency_code: string;
      readonly broker_name: string | null;
      readonly landlord_name: string | null;
      readonly document_custodian_role_code: number | string;
      readonly is_historical_import: boolean;
      readonly drop_or_reject_reason: string | null;
      readonly cancel_or_close_reason: string | null;
      readonly commercial_closed_at: Date | string | null;
      readonly technical_closed_at: Date | string | null;
      readonly created_by: string;
    }
  >(
    `SELECT
       base.*,
       s2.address,
       s2.maps_url,
       s2.gps_lat_e6,
       s2.gps_lng_e6,
       s2.carpet_area_sqft::text AS carpet_area_sqft,
       s2.template_sqft,
       s2.fitment_score::text AS fitment_score,
       s2.monthly_rent_paise::text AS monthly_rent_paise,
       s2.currency_code,
       s2.broker_name,
       s2.landlord_name,
       s2.document_custodian_role_code,
       s2.is_historical_import,
       s2.drop_or_reject_reason,
       s2.cancel_or_close_reason,
       s2.commercial_closed_at,
       s2.technical_closed_at,
       s2.created_by::text AS created_by
     FROM (${BOARD_SELECT_SQL} WHERE s.id = $1::bigint) base
     JOIN tvastar.store s2 ON s2.id = base.id::bigint`,
    [storeId],
  );
  const store = rowRes.rows[0];
  if (!store) {
    throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  }

  const stagePlansRes = await tx.query<{
    id: string;
    stage_code: number | string;
    stage_alias: string;
    planned_days: number | string;
    proposed_start: Date | string;
    confirmed_start: Date | string | null;
    confirmed_by: string | null;
    confirmed_at: Date | string | null;
    version: number | string;
  }>(
    `SELECT
       sp.id::text AS id,
       sp.stage_code,
       sc.alias AS stage_alias,
       sp.planned_days,
       sp.proposed_start,
       sp.confirmed_start,
       sp.confirmed_by::text AS confirmed_by,
       sp.confirmed_at,
       sp.version
     FROM tvastar.store_stage_plan sp
     JOIN tvastar.state_codes sc ON sc.code = sp.stage_code
     WHERE sp.store_id = $1::bigint
     ORDER BY CASE sp.stage_code WHEN 9741 THEN 1 WHEN 9744 THEN 2 WHEN 9742 THEN 3 ELSE 4 END ASC`,
    [storeId],
  );

  const timelineRes = await tx.query<{
    id: string;
    actor_user_id: string | null;
    actor_name: string | null;
    origin_code: number | string;
    event_type_code: number | string;
    event_type_alias: string;
    subject_table: string;
    subject_id: string;
    from_code: number | string | null;
    to_code: number | string | null;
    effective_at: Date | string;
    recorded_at: Date | string;
  }>(
    `SELECT
       ae.id::text AS id,
       ae.actor_user_id::text AS actor_user_id,
       u.display_name AS actor_name,
       ae.origin_code,
       ae.event_type_code,
       sc.alias AS event_type_alias,
       ae.subject_table,
       ae.subject_id,
       ae.from_code,
       ae.to_code,
       ae.effective_at,
       ae.recorded_at
     FROM tvastar.audit_event ae
     JOIN tvastar.state_codes sc ON sc.code = ae.event_type_code
     LEFT JOIN tvastar.app_user u ON u.id = ae.actor_user_id
     WHERE ae.store_id = $1::bigint
     ORDER BY ae.recorded_at DESC, ae.id DESC
     LIMIT 30`,
    [storeId],
  );

  const disputesRes = await tx.query<{
    id: string;
    audit_event_id: string;
    reported_by: string;
    reported_by_name: string;
    reported_at: Date | string;
    reason: string;
    proof_file_id: string | null;
    status_code: number | string;
    status_alias: string;
    decided_by: string | null;
    decided_at: Date | string | null;
    decision_note: string | null;
    correction_task_id: string | null;
    version: number | string;
  }>(
    `SELECT
       ed.id::text AS id,
       ed.audit_event_id::text AS audit_event_id,
       ed.reported_by::text AS reported_by,
       u.display_name AS reported_by_name,
       ed.reported_at,
       ed.reason,
       ed.proof_file_id::text AS proof_file_id,
       ed.status_code,
       sc.alias AS status_alias,
       ed.decided_by::text AS decided_by,
       ed.decided_at,
       ed.decision_note,
       ed.correction_task_id::text AS correction_task_id,
       ed.version
     FROM tvastar.event_dispute ed
     JOIN tvastar.app_user u ON u.id = ed.reported_by
     JOIN tvastar.state_codes sc ON sc.code = ed.status_code
     WHERE ed.store_id = $1::bigint
     ORDER BY ed.reported_at DESC, ed.id DESC`,
    [storeId],
  );

  const statusCode = Number(store.status_code);
  const allowedNext = await fetchAllowedNextCodes(tx, statusCode, identity.roleCodes);
  const undo =
    (statusCode === STORE_STATUS.CANCELLED || statusCode === STORE_STATUS.CLOSED) &&
    store.cancelled_or_closed_at !== null &&
    store.undo_window_closed_at === null
      ? evaluateUndoWindow(store.cancelled_or_closed_at, now)
      : null;

  // Commercial split (DM-W307): non-commercial viewers NEVER receive rent or estimate totals
  let commercialSummary: Record<string, unknown> | undefined;
  if (identity.commercialAllowed) {
    const estRes = await tx.query<{
      id: string;
      version_no: number | string;
      status_code: number | string;
      boq_total_paise: string;
      outside_boq_total_paise: string;
      grand_total_paise: string;
      tax_paise: string;
      currency_code: string;
    }>(
      `SELECT
         id::text AS id,
         version_no,
         status_code,
         boq_total_paise::text AS boq_total_paise,
         outside_boq_total_paise::text AS outside_boq_total_paise,
         grand_total_paise::text AS grand_total_paise,
         tax_paise::text AS tax_paise,
         currency_code
       FROM tvastar.store_estimate
       WHERE store_id = $1::bigint
       ORDER BY version_no DESC
       LIMIT 1`,
      [storeId],
    );
    const est = estRes.rows[0];
    commercialSummary = {
      monthly_rent_paise: store.monthly_rent_paise === null ? null : Number(store.monthly_rent_paise),
      currency_code: store.currency_code,
      latest_estimate: est
        ? {
            id: est.id,
            version_no: Number(est.version_no),
            status_code: Number(est.status_code),
            boq_total_paise: Number(est.boq_total_paise),
            outside_boq_total_paise: Number(est.outside_boq_total_paise),
            grand_total_paise: Number(est.grand_total_paise),
            tax_paise: Number(est.tax_paise),
            currency_code: est.currency_code,
          }
        : null,
    };
  }

  return {
    id: store.id,
    property_ref: store.property_ref,
    store_code: store.store_code,
    name: store.name,
    project_type_code: Number(store.project_type_code),
    address: store.address,
    maps_url: store.maps_url,
    gps_lat_e6: store.gps_lat_e6 === null ? null : Number(store.gps_lat_e6),
    gps_lng_e6: store.gps_lng_e6 === null ? null : Number(store.gps_lng_e6),
    carpet_area_sqft: store.carpet_area_sqft === null ? null : Number(store.carpet_area_sqft),
    template_sqft: store.template_sqft === null ? null : Number(store.template_sqft),
    fitment_score: store.fitment_score === null ? null : Number(store.fitment_score),
    broker_name: store.broker_name,
    landlord_name: store.landlord_name,
    city_id: store.city_id,
    city_code: store.city_code,
    city_name: store.city_name,
    zone_id: store.zone_id,
    zone_code: store.zone_code,
    zone_name: store.zone_name,
    cluster_id: store.cluster_id,
    cluster_code: store.cluster_code,
    cluster_name: store.cluster_name,
    status_code: statusCode,
    status_alias: store.status_alias,
    prior_status_code: store.prior_status_code === null ? null : Number(store.prior_status_code),
    board_health_code: Number(store.board_health_code),
    board_health_alias: store.board_health_alias,
    pm_user_id: store.pm_user_id,
    pm_name: store.pm_name,
    store_manager_user_id: store.store_manager_user_id,
    store_manager_name: store.store_manager_name,
    document_custodian_role_code: Number(store.document_custodian_role_code),
    is_historical_import: store.is_historical_import,
    dates: {
      committed_handover_date: toIsoDateString(store.committed_handover_date),
      effective_handover_date: toIsoDateString(store.effective_handover_date),
      rent_free_start_date: toIsoDateString(store.rent_free_start_date),
      rent_free_days: store.rent_free_days === null ? null : Number(store.rent_free_days),
      rent_start_date: toIsoDateString(store.rent_start_date),
      m2_emitted_at_utc: toNullableIsoUtc(store.m2_emitted_at),
      design_accepted_date: toIsoDateString(store.design_accepted_date),
      design_ready_date: toIsoDateString(store.design_ready_date),
      construction_start_date: toIsoDateString(store.construction_start_date),
      construction_end_date: toIsoDateString(store.construction_end_date),
      retail_handover_date: toIsoDateString(store.retail_handover_date),
      go_live_date: toIsoDateString(store.go_live_date),
      commercial_closed_at_utc: toNullableIsoUtc(store.commercial_closed_at),
      technical_closed_at_utc: toNullableIsoUtc(store.technical_closed_at),
    },
    drop_or_reject_reason: store.drop_or_reject_reason,
    cancel_or_close_reason: store.cancel_or_close_reason,
    cancelled_or_closed_at_utc: toNullableIsoUtc(store.cancelled_or_closed_at),
    undo_window: {
      can_undo: undo?.canUndo ?? false,
      expires_at_utc: undo?.canUndo ? undo.expiresAtUtc.toISOString() : null,
      last_undo_date_ist: undo?.lastUndoDateIst ?? null,
      closed_at_utc: toNullableIsoUtc(store.undo_window_closed_at),
    },
    stage_line: buildStageLineView(store, todayIst),
    stage_plan: stagePlansRes.rows.map((sp) => ({
      id: sp.id,
      stage_code: Number(sp.stage_code),
      stage_alias: sp.stage_alias,
      planned_days: Number(sp.planned_days),
      proposed_start: toIsoDateString(sp.proposed_start),
      confirmed_start: toIsoDateString(sp.confirmed_start),
      confirmed_by: sp.confirmed_by,
      confirmed_at_utc: toNullableIsoUtc(sp.confirmed_at),
      version: Number(sp.version),
    })),
    timeline: timelineRes.rows.map((ev) => ({
      id: ev.id,
      actor_user_id: ev.actor_user_id,
      actor_name: ev.actor_name,
      origin_code: Number(ev.origin_code),
      event_type_code: Number(ev.event_type_code),
      event_type_alias: ev.event_type_alias,
      subject_table: ev.subject_table,
      subject_id: ev.subject_id,
      from_code: ev.from_code === null ? null : Number(ev.from_code),
      to_code: ev.to_code === null ? null : Number(ev.to_code),
      effective_at_utc: toIsoUtc(ev.effective_at),
      recorded_at_utc: toIsoUtc(ev.recorded_at),
    })),
    disputes: disputesRes.rows.map((d) => ({
      id: d.id,
      audit_event_id: d.audit_event_id,
      reported_by: d.reported_by,
      reported_by_name: d.reported_by_name,
      reported_at_utc: toIsoUtc(d.reported_at),
      reason: d.reason,
      proof_file_id: d.proof_file_id,
      status_code: Number(d.status_code),
      status_alias: d.status_alias,
      decided_by: d.decided_by,
      decided_at_utc: toNullableIsoUtc(d.decided_at),
      decision_note: d.decision_note,
      correction_task_id: d.correction_task_id,
      version: Number(d.version),
    })),
    ...(commercialSummary !== undefined ? { commercial: commercialSummary } : {}),
    allowed_next_codes: allowedNext,
    extra_fields_json: store.extra_fields_json ?? {},
    created_by: store.created_by,
    created_at_utc: toIsoUtc(store.created_at),
    version: Number(store.version),
  };
}

async function confirmStoreStagePlanInner(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: BigIntId,
  input: {
    readonly expected_version: number;
    readonly stages: ReadonlyArray<{ readonly stage_code: 9741 | 9744 | 9742 | 9743; readonly confirmed_start: IsoDate }>;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  const storeRes = await tx.query<{
    id: string;
    pm_user_id: string | null;
    status_code: number | string;
    version: number | string;
  }>(
    `SELECT id::text AS id, pm_user_id::text AS pm_user_id, status_code, version
     FROM tvastar.store
     WHERE id = $1::bigint
     FOR UPDATE`,
    [storeId],
  );
  const store = storeRes.rows[0];
  if (!store) {
    throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  }

  const currentVersion = Number(store.version);
  if (currentVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion,
      currentStatusCode: Number(store.status_code),
      currentStatusAlias: await fetchStateAlias(tx, Number(store.status_code)),
    });
  }

  const isAssignedPm = hasRole(identity, ROLE_CODE.PM) && store.pm_user_id === identity.userId;
  if (!isAssignedPm && !hasRole(identity, ROLE_CODE.PROJECT_HEAD)) {
    throw new AppError(
      'FORBIDDEN_ROLE',
      'Only the assigned PM (9002) or Project Head (9003) may confirm the baseline stage plan.',
    );
  }

  const stageCodes = new Set(input.stages.map((s) => s.stage_code));
  if (stageCodes.size !== 4) {
    throw new AppError('VALIDATION_FAILED', 'All four stages (9741, 9744, 9742, 9743) are required once.', {
      details: { field_errors: [{ field: 'stages', reason: 'must_include_all_4_distinct_stages' }] },
    });
  }

  const existingRes = await tx.query<{
    id: string;
    stage_code: number | string;
    confirmed_at: Date | string | null;
    planned_days: number | string;
  }>(
    `SELECT id::text AS id, stage_code, confirmed_at, planned_days
     FROM tvastar.store_stage_plan
     WHERE store_id = $1::bigint
     FOR UPDATE`,
    [storeId],
  );

  if (existingRes.rows.some((r) => r.confirmed_at !== null)) {
    throw new AppError(
      'GUARD_FAILED',
      'The baseline stage plan has already been confirmed once and cannot be edited (DM-W291).',
      {
        details: {
          blocked_by: {
            guard_key: 'store_stage_plan_once',
            subject_table: 'store_stage_plan',
            subject_id: storeId,
            holder_role_code: null,
            holder_role_alias: null,
            holder_name: null,
          },
        },
      },
    );
  }

  const defaultPlannedDays: Record<number, number> = { 9741: 10, 9744: 5, 9742: 16, 9743: 7 };
  const byCode = new Map(existingRes.rows.map((r) => [Number(r.stage_code), r]));
  const confirmedRows: Array<Record<string, unknown>> = [];

  for (const st of input.stages) {
    const existing = byCode.get(st.stage_code);
    if (existing) {
      await tx.query(
        `UPDATE tvastar.store_stage_plan
         SET confirmed_start = $1::date,
             confirmed_by = $2::bigint,
             confirmed_at = $3::timestamptz,
             version = version + 1
         WHERE id = $4::bigint`,
        [st.confirmed_start, identity.userId, now.toISOString(), existing.id],
      );
      confirmedRows.push({
        stage_code: st.stage_code,
        planned_days: Number(existing.planned_days),
        confirmed_start: st.confirmed_start,
      });
    } else {
      const plannedDays = defaultPlannedDays[st.stage_code] ?? 7;
      await tx.query(
        `INSERT INTO tvastar.store_stage_plan (
           store_id, stage_code, planned_days, proposed_start, confirmed_start, confirmed_by, confirmed_at
         )
         VALUES ($1::bigint, $2::smallint, $3::smallint, $4::date, $4::date, $5::bigint, $6::timestamptz)`,
        [storeId, st.stage_code, plannedDays, st.confirmed_start, identity.userId, now.toISOString()],
      );
      confirmedRows.push({
        stage_code: st.stage_code,
        planned_days: plannedDays,
        confirmed_start: st.confirmed_start,
      });
    }
  }

  const updStore = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.store SET version = version + 1 WHERE id = $1::bigint RETURNING version`,
    [storeId],
  );
  const nextVersion = Number(updStore.rows[0]?.version ?? currentVersion + 1);

  const auditEventId = await recordAuditEvent(tx, {
    storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9931,
    subjectTable: 'store_stage_plan',
    subjectId: storeId,
    delta: {
      after: {
        confirmed_count: confirmedRows.length,
        version: nextVersion,
      },
    },
    effectiveAt: now,
  });

  await emitTvastarChange(tx, { entity: 'store', id: storeId, action: 'stage_plan_confirmed' });

  return {
    etag: `W/"v${nextVersion}"`,
    data: {
      store_id: storeId,
      confirmed_at_utc: now.toISOString(),
      stages: confirmedRows,
      version: nextVersion,
    },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: nextVersion,
      next_holder: null,
    },
  };
}

export async function correctStoreHistoricalDates(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: BigIntId,
  input: {
    readonly expected_version: number;
    readonly committed_handover_date?: IsoDate;
    readonly rent_free_start_date?: IsoDate;
    readonly rent_free_days?: number;
    readonly rent_start_date?: IsoDate;
    readonly correction_reason: string;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  if (
    !hasAnyRole(identity, [
      ROLE_CODE.PROJECT_HEAD,
      ROLE_CODE.RETAIL_HEAD,
      ROLE_CODE.CPO,
      ROLE_CODE.FINANCE,
    ])
  ) {
    throw new AppError(
      'FORBIDDEN_ROLE',
      'Only Project Head, Retail Head, CPO, or Finance may correct historical store dates (DM-W363).',
    );
  }

  const curRes = await tx.query<{
    id: string;
    status_code: number | string;
    committed_handover_date: Date | string | null;
    rent_free_start_date: Date | string | null;
    rent_free_days: number | string | null;
    rent_start_date: Date | string | null;
    version: number | string;
  }>(
    `SELECT
       id::text AS id,
       status_code,
       committed_handover_date,
       rent_free_start_date,
       rent_free_days,
       rent_start_date,
       version
     FROM tvastar.store
     WHERE id = $1::bigint
     FOR UPDATE`,
    [storeId],
  );
  const cur = curRes.rows[0];
  if (!cur) {
    throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  }

  const currentVersion = Number(cur.version);
  if (currentVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion,
      currentStatusCode: Number(cur.status_code),
      currentStatusAlias: await fetchStateAlias(tx, Number(cur.status_code)),
    });
  }

  const nextCommitted =
    input.committed_handover_date !== undefined
      ? input.committed_handover_date
      : toIsoDateString(cur.committed_handover_date);
  const nextRfStart =
    input.rent_free_start_date !== undefined
      ? input.rent_free_start_date
      : toIsoDateString(cur.rent_free_start_date);
  const nextRfDays =
    input.rent_free_days !== undefined
      ? input.rent_free_days
      : cur.rent_free_days === null
        ? null
        : Number(cur.rent_free_days);
  const nextRentStart =
    input.rent_start_date !== undefined
      ? input.rent_start_date
      : nextRfStart !== null && nextRfDays !== null
        ? addCalendarDays(nextRfStart, nextRfDays)
        : toIsoDateString(cur.rent_start_date);

  const updRes = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.store
     SET committed_handover_date = $1::date,
         rent_free_start_date = $2::date,
         rent_free_days = $3::smallint,
         rent_start_date = $4::date,
         version = version + 1
     WHERE id = $5::bigint
     RETURNING version`,
    [nextCommitted, nextRfStart, nextRfDays, nextRentStart, storeId],
  );
  const nextVersion = Number(updRes.rows[0]?.version ?? currentVersion + 1);

  const auditEventId = await recordAuditEvent(tx, {
    storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9929,
    subjectTable: 'store',
    subjectId: storeId,
    delta: {
      reason_code: 'HISTORICAL_DATE_CORRECTION',
      before: {
        committed_handover_date: toIsoDateString(cur.committed_handover_date),
        rent_free_start_date: toIsoDateString(cur.rent_free_start_date),
        rent_free_days: cur.rent_free_days === null ? null : Number(cur.rent_free_days),
        rent_start_date: toIsoDateString(cur.rent_start_date),
      },
      after: {
        committed_handover_date: nextCommitted,
        rent_free_start_date: nextRfStart,
        rent_free_days: nextRfDays,
        rent_start_date: nextRentStart,
      },
    },
    effectiveAt: now,
  });

  await emitTvastarChange(tx, { entity: 'store', id: storeId, action: 'historical_dates_corrected' });

  return {
    etag: `W/"v${nextVersion}"`,
    data: {
      store_id: storeId,
      committed_handover_date: nextCommitted,
      rent_free_start_date: nextRfStart,
      rent_free_days: nextRfDays,
      rent_start_date: nextRentStart,
      version: nextVersion,
    },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: nextVersion,
      next_holder: null,
    },
  };
}

export async function transitionStoreLifecycle(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: BigIntId,
  input: {
    readonly to_code: number;
    readonly expected_version: number;
    readonly reason?: string;
    readonly effective_at_utc?: string;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  const storeRes = await tx.query<{
    id: string;
    name: string;
    city_id: string;
    status_code: number | string;
    prior_status_code: number | string | null;
    go_live_date: Date | string | null;
    cancelled_or_closed_at: Date | string | null;
    cancelled_or_closed_event_id: string | null;
    undo_window_closed_at: Date | string | null;
    version: number | string;
  }>(
    `SELECT
       id::text AS id,
       name,
       city_id::text AS city_id,
       status_code,
       prior_status_code,
       go_live_date,
       cancelled_or_closed_at,
       cancelled_or_closed_event_id::text AS cancelled_or_closed_event_id,
       undo_window_closed_at,
       version
     FROM tvastar.store
     WHERE id = $1::bigint
     FOR UPDATE`,
    [storeId],
  );
  const store = storeRes.rows[0];
  if (!store) {
    throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  }

  const currentVersion = Number(store.version);
  const currentStatus = Number(store.status_code);
  const priorStatus = store.prior_status_code === null ? null : Number(store.prior_status_code);
  if (currentVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion,
      currentStatusCode: currentStatus,
      currentStatusAlias: await fetchStateAlias(tx, currentStatus),
      allowedToCodes: await fetchAllowedNextCodes(tx, currentStatus, identity.roleCodes),
    });
  }

  const toCode = input.to_code;
  const trimmedReason = input.reason?.trim() ?? '';
  const effectiveAt = input.effective_at_utc ?? now.toISOString();
  const isCancel = toCode === STORE_STATUS.CANCELLED;
  const isClose = toCode === STORE_STATUS.CLOSED;
  const isUndo =
    (currentStatus === STORE_STATUS.CANCELLED || currentStatus === STORE_STATUS.CLOSED) &&
    toCode !== STORE_STATUS.CANCELLED &&
    toCode !== STORE_STATUS.CLOSED;

  if ((isCancel || isClose) && trimmedReason.length < 5) {
    throw new AppError(
      'VALIDATION_FAILED',
      'A plain-English reason (at least 5 characters) is required when cancelling or closing a store.',
      { details: { field_errors: [{ field: 'reason', reason: 'must be at least 5 characters' }] } },
    );
  }

  if (isClose && store.go_live_date === null) {
    throw new AppError(
      'GUARD_FAILED',
      'Only a live store (go-live recorded) can be marked Closed (1009). Use Cancelled (1008) for pre-live stores.',
      {
        details: {
          blocked_by: {
            guard_key: 'retail_head_with_reason_live_store',
            subject_table: 'store',
            subject_id: store.id,
            holder_role_code: ROLE_CODE.RETAIL_HEAD,
            holder_role_alias: 'Retail Head',
            holder_name: null,
          },
        },
      },
    );
  }

  let auditEventId: string;
  try {
    const tr = await executeStateTransition(tx, {
      fromCode: currentStatus,
      toCode,
      roleCodes: identity.roleCodes,
      subjectTable: 'store',
      subjectId: store.id,
      storeId: store.id,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: isCancel ? 9990 : isClose ? 9991 : isUndo ? 9920 : 9911,
      effectiveAt,
      guardContext: isUndo
        ? {
            cancelledOrClosedAtUtc: store.cancelled_or_closed_at,
            undoWindowClosedAtUtc: store.undo_window_closed_at,
            priorStatusCode: priorStatus,
            nowUtc: now,
          }
        : {
            priorStatusCode: priorStatus,
            flags: {
              retail_head_with_reason: isCancel && trimmedReason.length >= 5,
              retail_head_with_reason_live_store:
                isClose && trimmedReason.length >= 5 && store.go_live_date !== null,
              property_rejected_with_reason:
                toCode === STORE_STATUS.REJECTED && trimmedReason.length >= 5,
            },
          },
      delta: {
        before: { status_code: currentStatus, prior_status_code: priorStatus },
        after: { status_code: toCode },
        ...(isCancel
          ? { reason_code: 'STORE_CANCELLED_PRE_LIVE' }
          : isClose
            ? { reason_code: 'STORE_CLOSED_LIVE' }
            : isUndo
              ? { reason_code: 'STORE_CANCEL_CLOSE_UNDO' }
              : {}),
      },
    });
    auditEventId = tr.auditEventId;
  } catch (err) {
    const alias = await fetchStateAlias(tx, currentStatus);
    const allowed = await fetchAllowedNextCodes(tx, currentStatus, identity.roleCodes);
    mapTransitionErrorToAppError(err, {
      subjectTable: 'store',
      subjectId: store.id,
      currentVersion,
      currentStatusCode: currentStatus,
      currentStatusAlias: alias,
      allowedToCodes: allowed,
    });
  }

  let nextVersion = currentVersion + 1;
  let unreversedRecords:
    | {
        readonly cancelled_pos: Record<string, unknown>[];
        readonly disposed_or_moved_assets: Record<string, unknown>[];
      }
    | undefined;
  let assetCloseTaskId: BigIntId | null = null;

  if (isCancel || isClose) {
    const upd = await tx.query<{ version: number | string }>(
      `UPDATE tvastar.store
       SET status_code = $1::smallint,
           prior_status_code = $2::smallint,
           cancel_or_close_reason = $3::text,
           cancelled_or_closed_at = $4::timestamptz,
           cancelled_or_closed_by = $5::bigint,
           cancelled_or_closed_event_id = $6::bigint,
           undo_window_closed_at = NULL,
           version = version + 1
       WHERE id = $7::bigint
       RETURNING version`,
      [toCode, currentStatus, trimmedReason, now.toISOString(), identity.userId, auditEventId, store.id],
    );
    nextVersion = Number(upd.rows[0]?.version ?? currentVersion + 1);

    // Cancel active tasks stamping cancelled_by_store_mark_event_id so 1-day undo reopens ONLY these (DM-W438)
    await tx.query(
      `UPDATE tvastar.task
       SET status_code = ${TASK_STATUS.CANCELLED},
           cancelled_by_store_mark_event_id = $1::bigint,
           version = version + 1
       WHERE store_id = $2::bigint
         AND status_code IN (${TASK_STATUS.OPEN}, ${TASK_STATUS.OVERDUE})`,
      [auditEventId, store.id],
    );

    if (isClose) {
      await tx.query(
        `UPDATE tvastar.fm_visit_delegation
         SET revoked_at = $1::timestamptz,
             revoked_by = $2::bigint,
             revoke_reason_code = 9599,
             version = version + 1
         WHERE store_id = $3::bigint
           AND revoked_at IS NULL`,
        [now.toISOString(), identity.userId, store.id],
      );

      // Open no-limit 7.close_assets task for Central FM (9013) (DM-W356, DM-W372)
      const cfmRes = await tx.query<{ id: string }>(
        `SELECT u.id::text AS id
         FROM tvastar.app_user u
         JOIN tvastar.user_role_grant g
           ON g.user_id = u.id AND g.role_code = 9013 AND g.revoked_at IS NULL
         WHERE u.active = true
         ORDER BY u.id ASC
         LIMIT 1`,
      );
      const centralFmId = cfmRes.rows[0]?.id;
      if (centralFmId) {
        const taskIns = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.task (
             store_id, step_key, cycle_no, subject_table, subject_id, target_screen_id,
             title_summary, owner_user_id, original_owner_user_id, status_code,
             no_limit, due_at, reminder_every_days
           )
           VALUES (
             $1::bigint, '7.close_assets', 1, 'store', $1::text, 's_ch6_asset_register',
             'Close or transfer remaining store assets after store closure',
             $2::bigint, $2::bigint, ${TASK_STATUS.OPEN}, true, NULL, 3
           )
           RETURNING id::text AS id`,
          [store.id, centralFmId],
        );
        assetCloseTaskId = taskIns.rows[0]?.id ?? null;
      }
    }
  } else if (isUndo) {
    const prevMarkEventId = store.cancelled_or_closed_event_id;
    const prevMarkAt = store.cancelled_or_closed_at ?? now.toISOString();

    const upd = await tx.query<{ version: number | string }>(
      `UPDATE tvastar.store
       SET status_code = $1::smallint,
           prior_status_code = NULL,
           cancel_or_close_reason = NULL,
           cancelled_or_closed_at = NULL,
           cancelled_or_closed_by = NULL,
           cancelled_or_closed_event_id = NULL,
           undo_window_closed_at = NULL,
           version = version + 1
       WHERE id = $2::bigint
       RETURNING version`,
      [toCode, store.id],
    );
    nextVersion = Number(upd.rows[0]?.version ?? currentVersion + 1);

    // Reopen ONLY tasks cancelled by the undone cancel/close mark (DM-W438)
    if (prevMarkEventId !== null) {
      await tx.query(
        `UPDATE tvastar.task
         SET status_code = CASE
               WHEN no_limit = false AND due_at IS NOT NULL AND due_at < $1::timestamptz
                 THEN ${TASK_STATUS.OVERDUE}
               ELSE ${TASK_STATUS.OPEN}
             END,
             cancelled_by_store_mark_event_id = NULL,
             version = version + 1
         WHERE store_id = $2::bigint
           AND status_code = ${TASK_STATUS.CANCELLED}
           AND cancelled_by_store_mark_event_id = $3::bigint`,
        [now.toISOString(), store.id, prevMarkEventId],
      );
    }

    // Cancel any pending 7.close_assets task opened during closure
    await tx.query(
      `UPDATE tvastar.task
       SET status_code = ${TASK_STATUS.CANCELLED},
           version = version + 1
       WHERE store_id = $1::bigint
         AND step_key = '7.close_assets'
         AND status_code IN (${TASK_STATUS.OPEN}, ${TASK_STATUS.OVERDUE})`,
      [store.id],
    );

    // Collect records that remain unreversed after undo (DM-W420, DM-W438): 3104 POs & 6202/6203 assets
    const cancelledPosRes = await tx.query<{
      id: string;
      po_number: string | null;
      po_type_code: number | string;
      status_code: number | string;
      cancelled_at: Date | string | null;
      cancel_reason: string | null;
    }>(
      `SELECT
         id::text AS id,
         po_number,
         po_type_code,
         status_code,
         cancelled_at,
         cancel_reason
       FROM tvastar.uploaded_po
       WHERE store_id = $1::bigint
         AND status_code = 3104
         AND cancelled_at >= $2::timestamptz
       ORDER BY cancelled_at ASC, id ASC`,
      [store.id, prevMarkAt],
    );

    const disposedAssetsRes = await tx.query<{
      id: string;
      asset_tag_code: string;
      name: string;
      status_code: number | string;
      moved_to_store_id: string | null;
      disposition_at: Date | string | null;
      disposition_note: string | null;
    }>(
      `SELECT
         id::text AS id,
         asset_tag_code,
         name,
         status_code,
         moved_to_store_id::text AS moved_to_store_id,
         disposition_at,
         disposition_note
       FROM tvastar.asset
       WHERE store_id = $1::bigint
         AND status_code IN (6202, 6203)
         AND disposition_at >= $2::timestamptz
       ORDER BY disposition_at ASC, id ASC`,
      [store.id, prevMarkAt],
    );

    unreversedRecords = {
      cancelled_pos: cancelledPosRes.rows.map((po) => ({
        id: po.id,
        po_number: po.po_number,
        po_type_code: Number(po.po_type_code),
        status_code: Number(po.status_code),
        cancelled_at_utc: toNullableIsoUtc(po.cancelled_at),
        cancel_reason: po.cancel_reason,
      })),
      disposed_or_moved_assets: disposedAssetsRes.rows.map((a) => ({
        id: a.id,
        asset_tag_code: a.asset_tag_code,
        name: a.name,
        status_code: Number(a.status_code),
        moved_to_store_id: a.moved_to_store_id,
        disposition_at_utc: toNullableIsoUtc(a.disposition_at),
        disposition_note: a.disposition_note,
      })),
    };
  } else {
    const upd = await tx.query<{ version: number | string }>(
      `UPDATE tvastar.store
       SET status_code = $1::smallint,
           drop_or_reject_reason = CASE WHEN $1::smallint = 1006 THEN $2::text ELSE drop_or_reject_reason END,
           version = version + 1
       WHERE id = $3::bigint
       RETURNING version`,
      [toCode, trimmedReason || null, store.id],
    );
    nextVersion = Number(upd.rows[0]?.version ?? currentVersion + 1);
  }

  await emitTvastarChange(tx, {
    entity: 'store',
    id: store.id,
    from_code: currentStatus,
    to_code: toCode,
    version: nextVersion,
  });

  const undoVerdict = isCancel || isClose ? evaluateUndoWindow(now, now) : null;

  return {
    etag: `W/"v${nextVersion}"`,
    data: {
      id: store.id,
      status_code: toCode,
      status_alias: await fetchStateAlias(tx, toCode),
      prior_status_code: isCancel || isClose ? currentStatus : null,
      ...(undoVerdict !== null
        ? {
            undo_window: {
              can_undo: undoVerdict.canUndo,
              last_undo_date_ist: undoVerdict.lastUndoDateIst,
              expires_at_utc: undoVerdict.expiresAtUtc.toISOString(),
            },
          }
        : {}),
      ...(assetCloseTaskId !== null ? { asset_close_task_id: assetCloseTaskId } : {}),
      ...(unreversedRecords !== undefined ? { unreversed_records: unreversedRecords } : {}),
      allowed_next_codes: await fetchAllowedNextCodes(tx, toCode, identity.roleCodes),
      version: nextVersion,
    },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: nextVersion,
      next_holder: null,
    },
  };
}

export async function reportStoreEventDispute(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: BigIntId,
  auditEventId: BigIntId,
  input: { readonly reason: string; readonly proof_file_id?: string | null },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  const evRes = await tx.query<{ id: string; store_id: string | null }>(
    `SELECT id::text AS id, store_id::text AS store_id
     FROM tvastar.audit_event
     WHERE id = $1::bigint
       AND store_id = $2::bigint`,
    [auditEventId, storeId],
  );
  if (evRes.rows.length === 0) {
    throw new AppError('NOT_FOUND', 'Audit event not found on this store.');
  }

  const insRes = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.event_dispute (
       store_id, audit_event_id, reported_by, reported_at, reason, proof_file_id, status_code
     )
     VALUES ($1::bigint, $2::bigint, $3::bigint, $4::timestamptz, $5::text, $6::uuid, 7610)
     RETURNING id::text AS id`,
    [storeId, auditEventId, identity.userId, now.toISOString(), input.reason, input.proof_file_id ?? null],
  );
  const disputeId = insRes.rows[0]!.id;

  let receiptEventId: string;
  try {
    const tr = await executeStateTransition(tx, {
      fromCode: 0,
      toCode: 7610,
      roleCodes: identity.roleCodes,
      subjectTable: 'event_dispute',
      subjectId: disputeId,
      storeId,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      effectiveAt: now,
      delta: {
        after: { status_code: 7610, audit_event_id: auditEventId },
      },
    });
    receiptEventId = tr.auditEventId;
  } catch (err) {
    mapTransitionErrorToAppError(err, {
      subjectTable: 'event_dispute',
      subjectId: disputeId,
      currentVersion: 1,
      currentStatusCode: 0,
      currentStatusAlias: 'None',
      allowedToCodes: [7610],
    });
  }

  const phRes = await tx.query<{ id: string; display_name: string }>(
    `SELECT u.id::text AS id, u.display_name
     FROM tvastar.app_user u
     JOIN tvastar.user_role_grant g
       ON g.user_id = u.id AND g.role_code = 9003 AND g.revoked_at IS NULL
     WHERE u.active = true
     ORDER BY u.id ASC
     LIMIT 1`,
  );
  const ph = phRes.rows[0];
  if (ph) {
    const todayIst = indiaDateFromInstant(now);
    await insertNotificationOutbox(tx, {
      dedupeKey: `${storeId}:event_dispute:${disputeId}:open:${todayIst}:${ph.id}:9754`,
      storeId,
      recipientUserId: ph.id,
      channelCode: NOTIFICATION_CHANNEL.IN_APP_INBOX,
      noticeKindCode: 9526,
      stepKey: 'event_dispute',
      targetScreenId: 's_store',
      payloadJson: { event: 'event_dispute_opened', store_id: storeId, dispute_id: disputeId },
    });
  }

  return {
    httpStatus: 201,
    etag: 'W/"v1"',
    data: {
      id: disputeId,
      store_id: storeId,
      audit_event_id: auditEventId,
      status_code: 7610,
      status_alias: await fetchStateAlias(tx, 7610),
      version: 1,
    },
    receipt: {
      receipt_id: receiptEventId,
      received_at_utc: now.toISOString(),
      version: 1,
      next_holder: ph
        ? {
            role_code: ROLE_CODE.PROJECT_HEAD,
            role_alias: await fetchStateAlias(tx, ROLE_CODE.PROJECT_HEAD),
            user_id: ph.id,
            display_name: ph.display_name,
            due_at_utc: null,
          }
        : null,
    },
  };
}

export async function decideEventDispute(
  tx: Queryable,
  identity: NormalizedIdentity,
  disputeId: BigIntId,
  input: {
    readonly to_code: 7620 | 7630;
    readonly expected_version: number;
    readonly decision_note: string;
    readonly store_id?: BigIntId;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  const curRes = await tx.query<{
    id: string;
    store_id: string;
    audit_event_id: string;
    reported_by: string;
    status_code: number | string;
    version: number | string;
  }>(
    `SELECT
       id::text AS id,
       store_id::text AS store_id,
       audit_event_id::text AS audit_event_id,
       reported_by::text AS reported_by,
       status_code,
       version
     FROM tvastar.event_dispute
     WHERE id = $1::bigint
       AND ($2::bigint IS NULL OR store_id = $2::bigint)
     FOR UPDATE`,
    [disputeId, input.store_id ?? null],
  );
  const cur = curRes.rows[0];
  if (!cur) {
    throw new AppError('NOT_FOUND', 'Event dispute not found.');
  }

  const currentVersion = Number(cur.version);
  const currentStatus = Number(cur.status_code);
  if (currentVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion,
      currentStatusCode: currentStatus,
      currentStatusAlias: await fetchStateAlias(tx, currentStatus),
    });
  }

  let receiptEventId: string;
  try {
    const tr = await executeStateTransition(tx, {
      fromCode: currentStatus,
      toCode: input.to_code,
      roleCodes: identity.roleCodes,
      subjectTable: 'event_dispute',
      subjectId: cur.id,
      storeId: cur.store_id,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      effectiveAt: now,
      guardContext: {
        flags: { proj_head_dispute_decision: input.decision_note.trim().length >= 5 },
      },
      delta: {
        before: { status_code: currentStatus },
        after: { status_code: input.to_code },
        corrects_event_id: cur.audit_event_id,
      },
    });
    receiptEventId = tr.auditEventId;
  } catch (err) {
    const alias = await fetchStateAlias(tx, currentStatus);
    const allowed = await fetchAllowedNextCodes(tx, currentStatus, identity.roleCodes);
    mapTransitionErrorToAppError(err, {
      subjectTable: 'event_dispute',
      subjectId: cur.id,
      currentVersion,
      currentStatusCode: currentStatus,
      currentStatusAlias: alias,
      allowedToCodes: allowed,
    });
  }

  let correctionTaskId: BigIntId | null = null;
  if (input.to_code === 7620) {
    const storeRes = await tx.query<{ pm_user_id: string | null }>(
      `SELECT pm_user_id::text AS pm_user_id FROM tvastar.store WHERE id = $1::bigint`,
      [cur.store_id],
    );
    const taskOwner = storeRes.rows[0]?.pm_user_id ?? cur.reported_by;
    const taskIns = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.task (
         store_id, step_key, cycle_no, subject_table, subject_id, target_screen_id,
         title_summary, owner_user_id, original_owner_user_id, status_code, no_limit
       )
       VALUES (
         $1::bigint, 'event_dispute.correct', 1, 'event_dispute', $2::text, 's_store',
         'Record corrective follow-up for upheld audit event dispute',
         $3::bigint, $3::bigint, ${TASK_STATUS.OPEN}, true
       )
       RETURNING id::text AS id`,
      [cur.store_id, cur.id, taskOwner],
    );
    correctionTaskId = taskIns.rows[0]?.id ?? null;
  }

  const upd = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.event_dispute
     SET status_code = $1::smallint,
         decided_by = $2::bigint,
         decided_at = $3::timestamptz,
         decision_note = $4::text,
         correction_task_id = $5::bigint,
         version = version + 1
     WHERE id = $6::bigint
     RETURNING version`,
    [input.to_code, identity.userId, now.toISOString(), input.decision_note, correctionTaskId, cur.id],
  );
  const nextVersion = Number(upd.rows[0]?.version ?? currentVersion + 1);

  return {
    etag: `W/"v${nextVersion}"`,
    data: {
      id: cur.id,
      store_id: cur.store_id,
      status_code: input.to_code,
      status_alias: await fetchStateAlias(tx, input.to_code),
      correction_task_id: correctionTaskId,
      version: nextVersion,
    },
    receipt: {
      receipt_id: receiptEventId,
      received_at_utc: now.toISOString(),
      version: nextVersion,
      next_holder: null,
    },
  };
}

// ---------------------------------------------------------------------------
// 5. s_notifications — List, Seen, & Dead-Letter Replay (DM-W425, DM-W245)
// ---------------------------------------------------------------------------

export interface ListNotificationsQuery {
  readonly group: 'all' | 'failed' | 'open' | 'readonly';
  readonly cursor?: string;
  readonly limit: number;
}

interface NotificationCursor {
  readonly created_ms: number;
  readonly id: string;
}

function isNotificationCursor(
  obj: Record<string, unknown>,
): obj is Record<string, unknown> & NotificationCursor {
  return (
    typeof obj['created_ms'] === 'number' &&
    typeof obj['id'] === 'string' &&
    /^[1-9]\d*$/.test(obj['id'])
  );
}

// Procurement Head (9009) exception-only filter (DM-W425): routine PO updates stay muted
const PROC_HEAD_EXCEPTION_STEPS = [
  '3.1.no_rc',
  '3.3.exception',
  '3.6.overdue',
  '3.6.cancel',
  '3.7.advance_unadjusted',
  '6.3.over_po',
  '6.G.over_po',
];

export async function listNotifications(
  tx: Queryable,
  identity: NormalizedIdentity,
  query: ListNotificationsQuery,
  _now: Date,
): Promise<{
  readonly items: Record<string, unknown>[];
  readonly page: PageInfo;
  readonly counts: Record<string, number>;
}> {
  const cursor = decodeCursor(query.cursor, isNotificationCursor);
  const isToolAdmin = hasRole(identity, ROLE_CODE.TOOL_ADMIN);
  const isProcHeadOnly =
    hasRole(identity, ROLE_CODE.PROCUREMENT_HEAD) &&
    identity.roleCodes.every((rc) => rc === ROLE_CODE.PROCUREMENT_HEAD);

  const conditions: string[] = [];
  const params: unknown[] = [identity.userId];

  if (query.group === 'failed') {
    if (!isToolAdmin) {
      throw new AppError('FORBIDDEN_ROLE', 'Only Tool admin (9020) may inspect dead-letter notifications.');
    }
    conditions.push(`n.status_code = ${OUTBOX_STATUS.DEAD_LETTER}`);
  } else {
    if (isToolAdmin && query.group === 'all') {
      conditions.push(`(n.recipient_user_id = $1::bigint OR n.status_code = ${OUTBOX_STATUS.DEAD_LETTER})`);
    } else {
      conditions.push(`n.recipient_user_id = $1::bigint`);
    }

    if (query.group === 'open') {
      conditions.push(`n.task_id IS NOT NULL AND t.status_code IN (${TASK_STATUS.OPEN}, ${TASK_STATUS.OVERDUE})`);
    } else if (query.group === 'readonly') {
      conditions.push(`(n.task_id IS NULL OR t.status_code NOT IN (${TASK_STATUS.OPEN}, ${TASK_STATUS.OVERDUE}))`);
    }

    // DM-W425: Procurement Head receives exceptions/escalations, not routine PO noise
    if (isProcHeadOnly) {
      params.push(PROC_HEAD_EXCEPTION_STEPS);
      conditions.push(
        `(n.notice_kind_code IN (9526, 9527) OR n.step_key = ANY($${params.length}::text[]))`,
      );
    }
  }

  const baseWhere = conditions.join(' AND ');
  const countRes = await tx.query<{
    unread_count: string;
    failed_count: string;
    open_action_count: string;
  }>(
    `SELECT
       COUNT(*) FILTER (WHERE n.recipient_user_id = $1::bigint AND n.read_at IS NULL)::text AS unread_count,
       COUNT(*) FILTER (WHERE n.status_code = ${OUTBOX_STATUS.DEAD_LETTER})::text AS failed_count,
       COUNT(*) FILTER (WHERE n.recipient_user_id = $1::bigint AND t.status_code IN (${TASK_STATUS.OPEN}, ${TASK_STATUS.OVERDUE}))::text AS open_action_count
     FROM tvastar.notification_outbox n
     LEFT JOIN tvastar.task t ON t.id = n.task_id
     WHERE ${baseWhere}`,
    params,
  );

  const listParams = [...params];
  const listConditions = [baseWhere];
  const createdMsExpr = `(EXTRACT(EPOCH FROM n.created_at) * 1000)::bigint`;
  if (cursor !== null) {
    listParams.push(String(cursor.created_ms), cursor.id);
    listConditions.push(
      `(${createdMsExpr}, n.id) < ($${listParams.length - 1}::bigint, $${listParams.length}::bigint)`,
    );
  }
  listParams.push(query.limit + 1);
  const limitParam = listParams.length;

  const rowsRes = await tx.query<{
    id: string;
    task_id: string | null;
    store_id: string | null;
    recipient_user_id: string;
    recipient_name: string;
    channel_code: number | string;
    channel_alias: string;
    notice_kind_code: number | string;
    notice_kind_alias: string;
    step_key: string | null;
    target_screen_id: string;
    status_code: number | string;
    status_alias: string;
    attempt_count: number | string;
    payload_json: Record<string, unknown>;
    last_error_text: string | null;
    sent_at: Date | string | null;
    read_at: Date | string | null;
    version: number | string;
    created_at: Date | string;
    created_ms: string;
  }>(
    `SELECT
       n.id::text AS id,
       n.task_id::text AS task_id,
       n.store_id::text AS store_id,
       n.recipient_user_id::text AS recipient_user_id,
       ru.display_name AS recipient_name,
       n.channel_code,
       ch.alias AS channel_alias,
       n.notice_kind_code,
       nk.alias AS notice_kind_alias,
       n.step_key,
       n.target_screen_id,
       n.status_code,
       st.alias AS status_alias,
       n.attempt_count,
       n.payload_json,
       n.last_error_text,
       n.sent_at,
       n.read_at,
       n.version,
       n.created_at,
       (${createdMsExpr})::text AS created_ms
     FROM tvastar.notification_outbox n
     JOIN tvastar.app_user ru ON ru.id = n.recipient_user_id
     JOIN tvastar.state_codes ch ON ch.code = n.channel_code
     JOIN tvastar.state_codes nk ON nk.code = n.notice_kind_code
     JOIN tvastar.state_codes st ON st.code = n.status_code
     LEFT JOIN tvastar.task t ON t.id = n.task_id
     WHERE ${listConditions.join(' AND ')}
     ORDER BY ${createdMsExpr} DESC, n.id DESC
     LIMIT $${limitParam}::int`,
    listParams,
  );

  const hasMore = rowsRes.rows.length > query.limit;
  const pageRows = hasMore ? rowsRes.rows.slice(0, query.limit) : rowsRes.rows;
  const lastRow = pageRows[pageRows.length - 1];
  const counts = countRes.rows[0];

  return {
    items: pageRows.map((r) => ({
      id: r.id,
      task_id: r.task_id,
      store_id: r.store_id,
      recipient_user_id: r.recipient_user_id,
      recipient_name: r.recipient_name,
      channel_code: Number(r.channel_code),
      channel_alias: r.channel_alias,
      notice_kind_code: Number(r.notice_kind_code),
      notice_kind_alias: r.notice_kind_alias,
      step_key: r.step_key,
      target_screen_id: r.target_screen_id,
      status_code: Number(r.status_code),
      status_alias: r.status_alias,
      attempt_count: Number(r.attempt_count),
      payload_json: r.payload_json,
      last_error_text: isToolAdmin ? r.last_error_text : null,
      sent_at_utc: toNullableIsoUtc(r.sent_at),
      read_at_utc: toNullableIsoUtc(r.read_at),
      version: Number(r.version),
      created_at_utc: toIsoUtc(r.created_at),
    })),
    page: {
      limit: query.limit,
      has_more: hasMore,
      next_cursor:
        hasMore && lastRow
          ? encodeCursor({ created_ms: Number(lastRow.created_ms), id: lastRow.id })
          : null,
    },
    counts: {
      unread_count: Number(counts?.unread_count ?? 0),
      failed_count: isToolAdmin ? Number(counts?.failed_count ?? 0) : 0,
      open_action_count: Number(counts?.open_action_count ?? 0),
    },
  };
}

export async function markNotificationSeen(
  tx: Queryable,
  identity: NormalizedIdentity,
  outboxId: BigIntId,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  const res = await tx.query<{ id: string; read_at: Date | string; version: number | string }>(
    `UPDATE tvastar.notification_outbox
     SET read_at = COALESCE(read_at, $1::timestamptz),
         version = version + 1
     WHERE id = $2::bigint
       AND recipient_user_id = $3::bigint
     RETURNING id::text AS id, read_at, version`,
    [now.toISOString(), outboxId, identity.userId],
  );
  const row = res.rows[0];
  if (!row) {
    throw new AppError('NOT_FOUND', 'Notification not found.');
  }

  const auditEventId = await recordAuditEvent(tx, {
    storeId: null,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9911,
    subjectTable: 'notification_outbox',
    subjectId: row.id,
    delta: { after: { seen: true, version: Number(row.version) } },
    effectiveAt: now,
  });

  return {
    data: {
      id: row.id,
      read_at_utc: toIsoUtc(row.read_at),
      version: Number(row.version),
    },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: Number(row.version),
      next_holder: null,
    },
  };
}

export async function replayDeadLetterNotification(
  tx: Queryable,
  identity: NormalizedIdentity,
  outboxId: BigIntId,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  const curRes = await tx.query<{
    id: string;
    store_id: string | null;
    status_code: number | string;
    version: number | string;
  }>(
    `SELECT id::text AS id, store_id::text AS store_id, status_code, version
     FROM tvastar.notification_outbox
     WHERE id = $1::bigint
     FOR UPDATE`,
    [outboxId],
  );
  const cur = curRes.rows[0];
  if (!cur) {
    throw new AppError('NOT_FOUND', 'Notification outbox row not found.');
  }

  const currentStatus = Number(cur.status_code);
  const currentVersion = Number(cur.version);

  let auditEventId: string;
  try {
    const tr = await executeStateTransition(tx, {
      fromCode: currentStatus,
      toCode: OUTBOX_STATUS.PENDING,
      roleCodes: identity.roleCodes,
      subjectTable: 'notification_outbox',
      subjectId: cur.id,
      storeId: cur.store_id,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9977,
      effectiveAt: now,
      guardContext: {
        flags: { tool_admin_replay: currentStatus === OUTBOX_STATUS.DEAD_LETTER },
      },
      delta: {
        before: { status_code: currentStatus },
        after: { status_code: OUTBOX_STATUS.PENDING },
      },
    });
    auditEventId = tr.auditEventId;
  } catch (err) {
    const alias = await fetchStateAlias(tx, currentStatus);
    const allowed = await fetchAllowedNextCodes(tx, currentStatus, identity.roleCodes);
    mapTransitionErrorToAppError(err, {
      subjectTable: 'notification_outbox',
      subjectId: cur.id,
      currentVersion,
      currentStatusCode: currentStatus,
      currentStatusAlias: alias,
      allowedToCodes: allowed,
    });
  }

  const upd = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.notification_outbox
     SET status_code = ${OUTBOX_STATUS.PENDING},
         attempt_count = 0,
         next_retry_at = $1::timestamptz,
         claimed_at = NULL,
         last_error_text = NULL,
         version = version + 1
     WHERE id = $2::bigint
     RETURNING version`,
    [now.toISOString(), cur.id],
  );
  const nextVersion = Number(upd.rows[0]?.version ?? currentVersion + 1);

  await emitTvastarChange(tx, {
    entity: 'notification_outbox',
    id: cur.id,
    status_code: OUTBOX_STATUS.PENDING,
    action: 'replayed',
  });

  return {
    etag: `W/"v${nextVersion}"`,
    data: {
      id: cur.id,
      status_code: OUTBOX_STATUS.PENDING,
      status_alias: await fetchStateAlias(tx, OUTBOX_STATUS.PENDING),
      version: nextVersion,
    },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: nextVersion,
      next_holder: null,
    },
  };
}

// ---------------------------------------------------------------------------
// 6. s_profile — Profile & Out-of-Office (DM-W4, DM-W213, DM-W314)
// ---------------------------------------------------------------------------

export async function getProfile(
  tx: Queryable,
  identity: NormalizedIdentity,
  now: Date,
): Promise<Record<string, unknown> & { readonly user: Record<string, unknown> & { readonly version: number } }> {
  const userRes = await tx.query<{
    id: string;
    email_ci: string;
    display_name: string;
    phone: string | null;
    is_outside: boolean;
    vendor_company_id: string | null;
    vendor_legal_name: string | null;
    reporting_manager_id: string | null;
    reporting_manager_name: string | null;
    reporting_manager_ooo_until: Date | string | null;
    ooo_active: boolean;
    ooo_from: Date | string | null;
    ooo_until: Date | string | null;
    ooo_set_at: Date | string | null;
    active: boolean;
    extra_fields_json: Record<string, unknown>;
    version: number | string;
  }>(
    `SELECT
       u.id::text AS id,
       u.email_ci,
       u.display_name,
       u.phone,
       u.is_outside,
       u.vendor_company_id::text AS vendor_company_id,
       vc.legal_name AS vendor_legal_name,
       u.reporting_manager_id::text AS reporting_manager_id,
       mgr.display_name AS reporting_manager_name,
       mgr.ooo_until AS reporting_manager_ooo_until,
       u.ooo_active,
       u.ooo_from,
       u.ooo_until,
       u.ooo_set_at,
       u.active,
       u.extra_fields_json,
       u.version
     FROM tvastar.app_user u
     LEFT JOIN tvastar.vendor_company vc ON vc.id = u.vendor_company_id
     LEFT JOIN tvastar.app_user mgr ON mgr.id = u.reporting_manager_id
     WHERE u.id = $1::bigint`,
    [identity.userId],
  );
  const user = userRes.rows[0];
  if (!user) {
    throw new AppError('NOT_FOUND', 'User profile not found.');
  }

  const [grantsRes, sessionsRes, routedTasksRes, pmMeasuresRes] = await Promise.all([
    tx.query<{
      role_code: number | string;
      role_alias: string;
      zone_id: string | null;
      city_id: string | null;
      cluster_id: string | null;
    }>(
      `SELECT g.role_code, sc.alias AS role_alias, g.zone_id::text AS zone_id, g.city_id::text AS city_id, g.cluster_id::text AS cluster_id
       FROM tvastar.user_role_grant g
       JOIN tvastar.state_codes sc ON sc.code = g.role_code
       WHERE g.user_id = $1::bigint AND g.revoked_at IS NULL
       ORDER BY g.role_code ASC`,
      [identity.userId],
    ),
    tx.query<{
      id: string;
      session_kind_code: number | string;
      client_kind_code: number | string;
      device_label: string | null;
      is_trusted: boolean;
      trusted_until: Date | string | null;
      last_seen_at: Date | string;
      expires_at: Date | string;
    }>(
      `SELECT
         id::text AS id,
         session_kind_code,
         client_kind_code,
         device_label,
         is_trusted,
         trusted_until,
         last_seen_at,
         expires_at
       FROM tvastar.auth_session
       WHERE user_id = $1::bigint
         AND revoked_at IS NULL
         AND expires_at > $2::timestamptz
       ORDER BY last_seen_at DESC`,
      [identity.userId, now.toISOString()],
    ),
    tx.query<{
      id: string;
      store_id: string | null;
      step_key: string;
      title_summary: string | null;
      owner_user_id: string;
      owner_name: string;
      due_at: Date | string | null;
    }>(
      `SELECT
         t.id::text AS id,
         t.store_id::text AS store_id,
         t.step_key,
         t.title_summary,
         t.owner_user_id::text AS owner_user_id,
         ou.display_name AS owner_name,
         t.due_at
       FROM tvastar.task t
       JOIN tvastar.app_user ou ON ou.id = t.owner_user_id
       WHERE t.original_owner_user_id = $1::bigint
         AND t.owner_user_id <> $1::bigint
         AND t.status_code IN (${TASK_STATUS.OPEN}, ${TASK_STATUS.OVERDUE})
       ORDER BY t.due_at ASC NULLS LAST`,
      [identity.userId],
    ),
    hasRole(identity, ROLE_CODE.PM)
      ? tx.query<{
          id: string;
          version_no: number | string;
          payload_json: Record<string, unknown> | null;
          shown_at: Date | string | null;
        }>(
          `SELECT mv.id::text AS id, mv.version_no, mv.payload_json, ack.shown_at
           FROM tvastar.master_version mv
           LEFT JOIN tvastar.pm_measures_notice_ack ack
             ON ack.master_version_id = mv.id AND ack.user_id = $1::bigint
           WHERE mv.kind_code = 9702 AND mv.effective_to IS NULL
           ORDER BY mv.version_no DESC
           LIMIT 1`,
          [identity.userId],
        )
      : Promise.resolve({ rows: [] }),
  ]);

  const pmRow = pmMeasuresRes.rows[0];
  return {
    user: {
      id: user.id,
      email_ci: user.email_ci,
      display_name: user.display_name,
      phone: user.phone,
      is_outside: user.is_outside,
      vendor_company_id: user.vendor_company_id,
      vendor_legal_name: user.vendor_legal_name,
      reporting_manager_id: user.reporting_manager_id,
      reporting_manager_name: user.reporting_manager_name,
      reporting_manager_ooo_until: toIsoDateString(user.reporting_manager_ooo_until),
      ooo_active: user.ooo_active,
      ooo_from: toIsoDateString(user.ooo_from),
      ooo_until: toIsoDateString(user.ooo_until),
      ooo_set_at_utc: toNullableIsoUtc(user.ooo_set_at),
      extra_fields_json: user.extra_fields_json ?? {},
      version: Number(user.version),
    },
    grants: grantsRes.rows.map((g) => ({
      role_code: Number(g.role_code),
      role_alias: g.role_alias,
      zone_id: g.zone_id,
      city_id: g.city_id,
      cluster_id: g.cluster_id,
    })),
    ooo_routed_tasks: routedTasksRes.rows.map((t) => ({
      id: t.id,
      store_id: t.store_id,
      step_key: t.step_key,
      title_summary: t.title_summary,
      owner_user_id: t.owner_user_id,
      owner_name: t.owner_name,
      due_at_utc: toNullableIsoUtc(t.due_at),
    })),
    sessions: sessionsRes.rows.map((s) => ({
      id: s.id,
      is_current: identity.sessionId !== null && s.id === identity.sessionId,
      session_kind_code: Number(s.session_kind_code),
      client_kind_code: Number(s.client_kind_code),
      device_label: s.device_label,
      is_trusted: s.is_trusted,
      trusted_until_utc: toNullableIsoUtc(s.trusted_until),
      last_seen_at_utc: toIsoUtc(s.last_seen_at),
      expires_at_utc: toIsoUtc(s.expires_at),
    })),
    pm_measures: pmRow
      ? {
          master_version_id: pmRow.id,
          version_no: Number(pmRow.version_no),
          acknowledged_at_utc: toNullableIsoUtc(pmRow.shown_at),
          payload: pmRow.payload_json ?? {},
        }
      : null,
  };
}

export async function saveProfileOoo(
  tx: Queryable,
  identity: NormalizedIdentity,
  input: {
    readonly ooo_active: boolean;
    readonly ooo_from: IsoDate | null;
    readonly ooo_until: IsoDate | null;
    readonly expected_version: number;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  const todayIst = indiaDateFromInstant(now);

  const curRes = await tx.query<{
    id: string;
    reporting_manager_id: string | null;
    ooo_active: boolean;
    ooo_from: Date | string | null;
    ooo_until: Date | string | null;
    active: boolean;
    version: number | string;
  }>(
    `SELECT
       id::text AS id,
       reporting_manager_id::text AS reporting_manager_id,
       ooo_active,
       ooo_from,
       ooo_until,
       active,
       version
     FROM tvastar.app_user
     WHERE id = $1::bigint
     FOR UPDATE`,
    [identity.userId],
  );
  const cur = curRes.rows[0];
  if (!cur) {
    throw new AppError('NOT_FOUND', 'User profile not found.');
  }

  const currentVersion = Number(cur.version);
  if (currentVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion,
      currentStatusCode: null,
      currentStatusAlias: cur.ooo_active ? 'Out of office' : 'In office',
    });
  }

  const effectiveFrom = input.ooo_active ? (input.ooo_from ?? todayIst) : null;
  const effectiveUntil = input.ooo_active ? input.ooo_until : null;

  if (effectiveFrom !== null && effectiveUntil !== null && diffCalendarDays(effectiveFrom, effectiveUntil) < 0) {
    throw new AppError('VALIDATION_FAILED', 'ooo_until must be on or after ooo_from.', {
      details: { field_errors: [{ field: 'ooo_until', reason: 'must_be_on_or_after_ooo_from' }] },
    });
  }

  const updRes = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.app_user
     SET ooo_active = $1::boolean,
         ooo_from = $2::date,
         ooo_until = $3::date,
         ooo_set_at = CASE WHEN $1::boolean THEN $4::timestamptz ELSE NULL END,
         version = version + 1
     WHERE id = $5::bigint
     RETURNING version`,
    [input.ooo_active, effectiveFrom, effectiveUntil, now.toISOString(), identity.userId],
  );
  const nextVersion = Number(updRes.rows[0]?.version ?? currentVersion + 1);

  let routedCount = 0;
  let waitingCount = 0;
  let returnedCount = 0;

  if (!input.ooo_active) {
    // Early return: pull back all open tasks still routed to manager
    const ret = await tx.query<{ id: string }>(
      `UPDATE tvastar.task
       SET owner_user_id = original_owner_user_id,
           version = version + 1
       WHERE original_owner_user_id = $1::bigint
         AND owner_user_id <> $1::bigint
         AND handover_status_code IS NULL
         AND status_code IN (${TASK_STATUS.OPEN}, ${TASK_STATUS.OVERDUE})
       RETURNING id::text AS id`,
      [identity.userId],
    );
    returnedCount = ret.rows.length;
  } else if (effectiveFrom !== null && diffCalendarDays(effectiveFrom, todayIst) >= 0) {
    // Active today: evaluate each open task via deterministic resolveOooTaskOwner (DM-W4, DM-W213, DM-W314)
    let mgrRow: { id: string; ooo_until: Date | string | null; active: boolean } | null = null;
    if (cur.reporting_manager_id !== null) {
      const mRes = await tx.query<{ id: string; ooo_until: Date | string | null; active: boolean }>(
        `SELECT id::text AS id, ooo_until, active FROM tvastar.app_user WHERE id = $1::bigint`,
        [cur.reporting_manager_id],
      );
      mgrRow = mRes.rows[0] ?? null;
    }

    const tasksRes = await tx.query<{
      id: string;
      is_money_limit_approval: boolean;
      waits_if_ooo: boolean;
    }>(
      `SELECT id::text AS id, is_money_limit_approval, waits_if_ooo
       FROM tvastar.task
       WHERE owner_user_id = $1::bigint
         AND original_owner_user_id = $1::bigint
         AND handover_status_code IS NULL
         AND status_code IN (${TASK_STATUS.OPEN}, ${TASK_STATUS.OVERDUE})
       FOR UPDATE`,
      [identity.userId],
    );

    const effectiveOooUntilForResolver = effectiveUntil ?? addCalendarDays(todayIst, 3650);
    for (const t of tasksRes.rows) {
      const resolution = resolveOooTaskOwner({
        ownerUser: {
          id: Number(identity.userId),
          reportingManagerId: cur.reporting_manager_id ? Number(cur.reporting_manager_id) : null,
          oooUntil: effectiveOooUntilForResolver,
          active: cur.active,
        },
        reportingManager: mgrRow
          ? {
              id: Number(mgrRow.id),
              oooUntil: toIsoDateString(mgrRow.ooo_until),
              active: mgrRow.active,
            }
          : null,
        isMoneyLimitApproval: t.is_money_limit_approval,
        waitsIfOoo: t.waits_if_ooo,
        todayIst,
      });

      if (resolution.routedToManager && mgrRow) {
        await tx.query(
          `UPDATE tvastar.task
           SET owner_user_id = $1::bigint,
               version = version + 1
           WHERE id = $2::bigint`,
          [mgrRow.id, t.id],
        );
        routedCount += 1;
      } else if (resolution.waitsOnAwayOrBlankHolder) {
        waitingCount += 1;
      }
    }
  }

  const auditEventId = await recordAuditEvent(tx, {
    storeId: null,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9992,
    subjectTable: 'app_user',
    subjectId: identity.userId,
    delta: {
      before: { ooo_active: cur.ooo_active, ooo_until: toIsoDateString(cur.ooo_until) },
      after: {
        ooo_active: input.ooo_active,
        ooo_from: effectiveFrom,
        ooo_until: effectiveUntil,
        routed_count: routedCount,
        waiting_count: waitingCount,
        returned_count: returnedCount,
      },
    },
    effectiveAt: now,
  });

  await emitTvastarChange(tx, {
    entity: 'app_user',
    id: identity.userId,
    ooo_active: input.ooo_active,
  });

  return {
    etag: `W/"v${nextVersion}"`,
    data: {
      user_id: identity.userId,
      ooo_active: input.ooo_active,
      ooo_from: effectiveFrom,
      ooo_until: effectiveUntil,
      routed_task_count: routedCount,
      waiting_task_count: waitingCount,
      returned_task_count: returnedCount,
      version: nextVersion,
    },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: nextVersion,
      next_holder: null,
    },
  };
}


/**
 * Deterministic `store.board_health_code` recompute (8001 green / 8002 amber / 8003 red).
 * Red: open hard blocker (1510/1530), open task >= 3 days past due, or open quality correction on an overdue stage.
 * Amber: any open task past due. Green otherwise. 8004 (neutral, DM-W296) and terminal stores are left alone.
 * `storeId = null` recomputes every live store (used by the worker SLA tick; same SQL there).
 */
export async function recomputeStoreBoardHealth(tx: Queryable, storeId: string | null, now: Date): Promise<number> {
  const res = await tx.query(
    `WITH calc AS (
       SELECT s.id,
              CASE
                WHEN EXISTS (SELECT 1 FROM tvastar.hard_blocker hb
                              WHERE hb.store_id = s.id AND hb.status_code IN (1510, 1530))
                  OR EXISTS (SELECT 1 FROM tvastar.task t
                              WHERE t.store_id = s.id AND t.status_code IN (8310, 8320)
                                AND NOT t.no_limit AND t.due_at IS NOT NULL
                                AND t.due_at <= $2::timestamptz - interval '3 days')
                  OR EXISTS (SELECT 1 FROM tvastar.quality_check_correction qc
                               JOIN tvastar.quality_stage qs ON qs.id = qc.quality_stage_id
                              WHERE qc.store_id = s.id AND qc.status_code IN (4510, 4540)
                                AND qs.due_at IS NOT NULL AND qs.due_at < $2::timestamptz)
                  THEN 8003
                WHEN EXISTS (SELECT 1 FROM tvastar.task t
                              WHERE t.store_id = s.id AND t.status_code IN (8310, 8320)
                                AND NOT t.no_limit AND t.due_at IS NOT NULL
                                AND t.due_at < $2::timestamptz)
                  THEN 8002
                ELSE 8001
              END AS code
         FROM tvastar.store s
        WHERE ($1::bigint IS NULL OR s.id = $1::bigint)
          AND s.status_code NOT IN (1006, 1008, 1009)
          AND s.board_health_code <> 8004
     )
     UPDATE tvastar.store s
        SET board_health_code = c.code
       FROM calc c
      WHERE s.id = c.id AND s.board_health_code IS DISTINCT FROM c.code`,
    [storeId, now.toISOString()],
  );
  return res.rowCount ?? 0;
}

export async function completeHandedOverTask(
  tx: Queryable,
  identity: NormalizedIdentity,
  taskId: BigIntId,
  input: Parameters<typeof completeHandedOverTaskInner>[3],
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  const out = await completeHandedOverTaskInner(tx, identity, taskId, input, now);
  const t = await tx.query<{ store_id: string | null }>(
    `SELECT store_id::text AS store_id FROM tvastar.task WHERE id = $1::bigint`,
    [taskId],
  );
  const sid = t.rows[0]?.store_id;
  if (sid) await recomputeStoreBoardHealth(tx, sid, now);
  return out;
}

export async function confirmStoreStagePlan(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: BigIntId,
  input: Parameters<typeof confirmStoreStagePlanInner>[3],
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  const out = await confirmStoreStagePlanInner(tx, identity, storeId, input, now);
  await recomputeStoreBoardHealth(tx, storeId, now);
  return out;
}
