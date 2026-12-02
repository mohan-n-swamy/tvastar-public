// rigor: small (leaf worker under repo-root .rigor.md)
import { deflateRawSync } from 'node:zlib';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { PoolClient } from 'pg';
import {
  AppError,
  INDIA_OFFSET_MS,
  MS_PER_DAY,
  ROLE_CODE,
  RETIRED_CODE_DESIGN_PO_TYPE,
  indiaDateFromInstant,
  indiaDateTimeToUtc,
  isValidIsoDate,
  normalizeItemCodeKey,
  normalizeUnit,
  type BigIntId,
  type CodeInt,
  type ExtraFieldsMap,
  type FieldError,
  type IsoDate,
  type NextHolder,
  type UtcInstant,
  type WriteReceipt,
} from '@tvastar/core';
import { ExtraFieldsMapSchema } from '@tvastar/contracts';
import {
  AUDIT_ORIGIN_CODE,
  loadRolePolicies,
  recordAuditEvent,
  withRlsTx,
  withWorkerTx,
  type PoolLike,
  type Queryable,
  type RolePolicyRecord,
  type UserScopeContext,
} from '@tvastar/db';
import { replyWrite } from '../../http/error-handler.js';
import {
  claimIdempotencyKey,
  completeIdempotencyKey,
  computeRequestSha256,
  extractIdempotencyKey,
  type IdempotentHttpMethod,
} from '../../http/idempotency.js';
import type { ObjectStore } from '../../storage/file-store.js';

// ---------------------------------------------------------------------------
// Route dependencies & caller resolution
// ---------------------------------------------------------------------------

export interface SettingsAuthenticatedCaller {
  readonly userId: BigIntId;
  readonly scope: UserScopeContext;
}

export interface SettingsRouteDeps {
  readonly pool: PoolLike;
  readonly objectStore?: ObjectStore;
  readonly now?: () => Date;
  readonly authenticate?: (
    req: FastifyRequest,
  ) => Promise<SettingsAuthenticatedCaller | null> | SettingsAuthenticatedCaller | null;
}

interface DecoratedAuthRequest {
  readonly tvastarAuth?: SettingsAuthenticatedCaller | null;
  readonly auth?: SettingsAuthenticatedCaller | { readonly userId?: BigIntId; readonly scope?: UserScopeContext } | null;
  readonly userScope?: UserScopeContext | null;
}

export async function resolveCaller(
  req: FastifyRequest,
  deps: SettingsRouteDeps,
): Promise<SettingsAuthenticatedCaller> {
  if (deps.authenticate !== undefined) {
    const resolved = await deps.authenticate(req);
    if (resolved !== null) {
      return resolved;
    }
    throw new AppError('AUTH_REQUIRED', 'Authentication is required.');
  }

  const decorated = req as unknown as DecoratedAuthRequest;
  if (decorated.tvastarAuth?.userId && decorated.tvastarAuth.scope) {
    return decorated.tvastarAuth;
  }
  if (decorated.auth?.userId && decorated.auth.scope) {
    return { userId: decorated.auth.userId, scope: decorated.auth.scope };
  }
  if (decorated.userScope?.userId) {
    return { userId: decorated.userScope.userId, scope: decorated.userScope };
  }
  throw new AppError('AUTH_REQUIRED', 'Authentication is required.');
}

// ---------------------------------------------------------------------------
// Timestamp, date, PG error & extra_fields helpers
// ---------------------------------------------------------------------------

export function toUtcIso(value: Date | string | null | undefined): UtcInstant | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

export function toIsoDate(value: Date | string | null | undefined): IsoDate | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) {
    const y = value.getUTCFullYear();
    const m = String(value.getUTCMonth() + 1).padStart(2, '0');
    const d = String(value.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const s = String(value).trim();
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(s);
  return match?.[1] ?? null;
}

export function todayIstDate(now: Date = new Date()): IsoDate {
  return indiaDateFromInstant(now);
}

export function getPgErrorCode(err: unknown): string | undefined {
  if (typeof err !== 'object' || err === null) return undefined;
  const code = (err as { code?: unknown }).code;
  return typeof code === 'string' ? code : undefined;
}

export function getPgConstraintName(err: unknown): string | undefined {
  if (typeof err !== 'object' || err === null) return undefined;
  const constraint = (err as { constraint?: unknown }).constraint;
  return typeof constraint === 'string' ? constraint : undefined;
}

export function sanitizeExtraFields(raw: unknown, fieldPath = 'extra_fields_json'): ExtraFieldsMap {
  if (raw === undefined || raw === null) {
    return {};
  }
  const parsed = ExtraFieldsMapSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: FieldError[] = parsed.error.issues.map((issue) => ({
      field: issue.path.length > 0 ? `${fieldPath}.${issue.path.join('.')}` : fieldPath,
      reason: issue.message,
    }));
    throw new AppError('VALIDATION_FAILED', 'Invalid extra_fields_json payload.', {
      details: { field_errors: fieldErrors },
    });
  }
  return parsed.data;
}

export function collectExtraColumns(rows: ReadonlyArray<{ extra_fields_json?: unknown }>): string[] {
  const seen = new Set<string>();
  const cols: string[] = [];
  for (const row of rows) {
    const map = row.extra_fields_json;
    if (map === null || map === undefined || typeof map !== 'object' || Array.isArray(map)) continue;
    for (const key of Object.keys(map as Record<string, unknown>)) {
      if (!seen.has(key)) {
        seen.add(key);
        cols.push(key);
      }
    }
  }
  return cols;
}

export function makeWriteReceipt(
  auditEventId: BigIntId,
  version: number,
  nextHolder: NextHolder | null = null,
  receivedAt: Date = new Date(),
): WriteReceipt {
  return {
    receipt_id: auditEventId,
    received_at_utc: receivedAt.toISOString(),
    version: Math.max(1, version),
    next_holder: nextHolder,
  };
}

// ---------------------------------------------------------------------------
// Transaction wrappers (RLS + single-TX Idempotency)
// ---------------------------------------------------------------------------

export async function withSettingsReadTx<T>(
  pool: PoolLike,
  caller: SettingsAuthenticatedCaller,
  fn: (tx: PoolClient) => Promise<T>,
): Promise<T> {
  return withRlsTx(pool, caller.scope, fn);
}

export interface SettingsWriteResult<T> {
  readonly status?: number;
  readonly data: T;
  readonly receipt: WriteReceipt;
}

export async function executeSettingsWrite<T>(
  req: FastifyRequest,
  reply: FastifyReply,
  deps: SettingsRouteDeps,
  caller: SettingsAuthenticatedCaller,
  httpMethod: IdempotentHttpMethod,
  routePath: string,
  bodyForHash: unknown,
  fn: (tx: PoolClient) => Promise<SettingsWriteResult<T>>,
): Promise<unknown> {
  const idempotencyKey = extractIdempotencyKey(req, { required: true });
  if (idempotencyKey === null) {
    throw new AppError(
      'PRECONDITION_REQUIRED',
      'Idempotency-Key header (UUIDv7) is required on write requests.',
    );
  }
  const requestSha256 = computeRequestSha256(bodyForHash);

  const outcome = await withRlsTx(deps.pool, caller.scope, async (tx) => {
    const claim = await claimIdempotencyKey(tx, {
      userId: caller.userId,
      idempotencyKey,
      httpMethod,
      routePath,
      requestSha256,
    });
    if (claim.status === 'replay') {
      return {
        replayed: true as const,
        httpStatus: claim.httpStatus,
        responseJson: claim.responseJson,
      };
    }

    const result = await fn(tx);
    const status = result.status ?? 201;
    const envelope = replyWrite(req, reply, result.data, result.receipt, { status });
    await completeIdempotencyKey(tx, claim.recordId, status, envelope);
    return {
      replayed: false as const,
      httpStatus: status,
      responseJson: envelope,
    };
  });

  if (outcome.replayed) {
    return reply.code(outcome.httpStatus).send(outcome.responseJson);
  }
  return outcome.responseJson;
}

/**
 * Tool admin (9020) intentionally holds `scope_all = 'off'` and `settings_keeper = 'off'` (13-auth §6.1.5),
 * so global non-commercial file_blob / parsed_document rows for H16 live-store cutover (9372) and
 * Geography Excel (9379) require a narrowly scoped non-commercial worker read/write helper strictly
 * constrained to `store_id IS NULL AND is_commercial = false` after DB role_policy verification.
 */
export async function withNonCommercialGlobalFileTx<T>(
  pool: PoolLike,
  caller: SettingsAuthenticatedCaller,
  fn: (tx: PoolClient) => Promise<T>,
): Promise<T> {
  const needsNonCommercialAdminTx =
    !caller.scope.scopeAll &&
    !caller.scope.settingsKeeper &&
    !caller.scope.isOutside &&
    (caller.scope.roleCodes.includes(ROLE_CODE.TOOL_ADMIN) ||
      caller.scope.roleCodes.includes(ROLE_CODE.CITY_HEAD));

  if (needsNonCommercialAdminTx) {
    return withWorkerTx(pool, { commercial: false }, fn);
  }
  return withRlsTx(pool, caller.scope, fn);
}

// ---------------------------------------------------------------------------
// DB-driven role_policy authorization helpers (DM-W459 — zero hardcoded maps)
// ---------------------------------------------------------------------------

export interface SettingsReaderContext {
  readonly policies: ReadonlyMap<number, RolePolicyRecord>;
  readonly callerPolicies: readonly RolePolicyRecord[];
  readonly isAgencyOnly: boolean;
}

export async function assertSettingsReader(
  tx: Queryable,
  caller: SettingsAuthenticatedCaller,
  opts?: { readonly allowAgencyOnDesign?: boolean; readonly requireCommercial?: boolean },
): Promise<SettingsReaderContext> {
  const policies = await loadRolePolicies(tx);
  const callerPolicies: RolePolicyRecord[] = [];
  for (const rc of caller.scope.roleCodes) {
    const p = policies.get(rc);
    if (p !== undefined) {
      callerPolicies.push(p);
    }
  }

  if (callerPolicies.length === 0) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit access to Settings.');
  }

  const canProposeDesignRule = callerPolicies.some((p) =>
    p.allowedActions.includes('settings.design_rule.propose'),
  );

  if (caller.scope.isOutside) {
    if (opts?.allowAgencyOnDesign === true && canProposeDesignRule && !opts.requireCommercial) {
      return { policies, callerPolicies, isAgencyOnly: true };
    }
    throw new AppError('FORBIDDEN_ROLE', 'Outside users cannot access this Settings screen.');
  }

  // Opening team (9025) and non-login external parties (9022) cannot read Settings unless granted a settings screen in role_policy.
  const hasInternalSettingsAccess = callerPolicies.some(
    (p) =>
      p.allowedScreens.includes('s_settings') ||
      p.allowedScreens.includes('s_settings_home') ||
      (p.roleCode !== ROLE_CODE.OPENING_TEAM && p.roleCode !== ROLE_CODE.EXTERNAL_PARTY),
  );
  if (!hasInternalSettingsAccess) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit access to Settings.');
  }

  if (opts?.requireCommercial === true && !caller.scope.commercialAllowed) {
    throw new AppError(
      'FORBIDDEN_COMMERCIAL',
      'Commercial rate cards and past BOQ benchmarks are hidden for your role.',
    );
  }

  return { policies, callerPolicies, isAgencyOnly: false };
}

export interface KeeperCheckOptions {
  /** Action keys checked against active DB `tvastar.role_policy.allowed_actions`. */
  readonly actionKeys?: readonly string[];
  /** Require `role_policy.settings_keeper = true` (default true for business keepers). */
  readonly requireSettingsKeeper?: boolean;
  /** Require `role_policy.commercial_allowed = true` (throws 403 FORBIDDEN_COMMERCIAL for non-commercial internal callers). */
  readonly requireCommercial?: boolean;
  /** Optional predicate over an active DB `RolePolicyRecord` for fine-grained policy matching. */
  readonly policyPredicate?: (policy: RolePolicyRecord) => boolean;
}

/**
 * Verifies keeper permission strictly against live DB `tvastar.role_policy` rows (DM-W459).
 * Returns the matched `role_code` for `master_version.keeper_role_code`.
 */
export async function assertKeeperRole(
  tx: Queryable,
  caller: SettingsAuthenticatedCaller,
  opts: KeeperCheckOptions,
): Promise<number> {
  const policies = await loadRolePolicies(tx);
  const callerPolicies: RolePolicyRecord[] = [];
  for (const rc of caller.scope.roleCodes) {
    const p = policies.get(rc);
    if (p !== undefined) {
      callerPolicies.push(p);
    }
  }

  if (callerPolicies.length === 0) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit saving this setting.');
  }

  if (opts.requireCommercial === true && !caller.scope.commercialAllowed) {
    if (caller.scope.isOutside) {
      throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit saving commercial settings.');
    }
    throw new AppError(
      'FORBIDDEN_COMMERCIAL',
      'Commercial access is required to modify this master list.',
    );
  }

  const requireKeeperFlag = opts.requireSettingsKeeper !== false;
  const matched = callerPolicies.find((policy) => {
    if (requireKeeperFlag && !policy.settingsKeeper) {
      return false;
    }
    if (opts.requireCommercial === true && !policy.commercialAllowed) {
      return false;
    }
    if (opts.actionKeys !== undefined && opts.actionKeys.length > 0) {
      const hasAction = opts.actionKeys.some((ak) => policy.allowedActions.includes(ak));
      if (!hasAction) {
        return false;
      }
    }
    if (opts.policyPredicate !== undefined && !opts.policyPredicate(policy)) {
      return false;
    }
    return true;
  });

  if (matched === undefined) {
    throw new AppError('FORBIDDEN_ROLE', 'Only the designated keeper role may save this setting.');
  }

  return matched.roleCode;
}

export function isCpoMoneyPolicy(policy: RolePolicyRecord): boolean {
  return (
    policy.settingsKeeper &&
    policy.allowedActions.includes('settings.money.save') &&
    (policy.allowedActions.includes('settings.calendar.save') ||
      policy.allowedActions.includes('ch3.est.capex_decide') ||
      policy.allowedActions.includes('kaizen.decide'))
  );
}

export function isProjectHeadPolicy(policy: RolePolicyRecord): boolean {
  return (
    policy.settingsKeeper &&
    (policy.allowedActions.includes('settings.checklists.save') ||
      policy.allowedActions.includes('ch2.score.decide'))
  );
}

export function isRetailHeadPolicy(policy: RolePolicyRecord): boolean {
  return (
    policy.settingsKeeper &&
    (policy.allowedActions.includes('settings.design.save') ||
      policy.allowedActions.includes('settings.design_rule.save'))
  );
}

export function isProcurementPolicy(policy: RolePolicyRecord): boolean {
  return (
    policy.settingsKeeper &&
    policy.commercialAllowed &&
    (policy.allowedActions.includes('settings.rates.save') ||
      policy.allowedActions.includes('settings.vendors.save'))
  );
}

export function assertCityInCallerScope(
  caller: SettingsAuthenticatedCaller,
  cityId: BigIntId,
  zoneId: BigIntId | null,
  allowToolAdminAllCities = false,
): void {
  if (caller.scope.scopeAll) return;
  if (allowToolAdminAllCities && caller.scope.roleCodes.includes(ROLE_CODE.TOOL_ADMIN)) return;
  if (caller.scope.cityIds.includes(cityId)) return;
  if (zoneId !== null && caller.scope.zoneIds.includes(zoneId)) return;
  throw new AppError(
    'FORBIDDEN_SCOPE',
    'This city or store is outside your granted zone/city scope.',
  );
}

// ---------------------------------------------------------------------------
// Master Version append-only writer with exact 28-master.md §2.3 same-day guard
// ---------------------------------------------------------------------------

export interface MasterVersionSummary {
  readonly id: BigIntId;
  readonly kind_code: CodeInt;
  readonly kind_alias: string;
  readonly sub_key: string;
  readonly version_no: number;
  readonly keeper_role_code: CodeInt;
  readonly keeper_role_alias: string;
  readonly effective_from: UtcInstant;
  readonly effective_to: UtcInstant | null;
  readonly change_reason: string;
  readonly replaces_version_id: BigIntId | null;
  readonly changed_by_user_id: BigIntId | null;
  readonly changed_by_name: string | null;
  readonly recorded_at: UtcInstant;
  readonly row_count: number;
}

export interface InsertMasterVersionInput {
  readonly kindCode: CodeInt;
  readonly subKey?: string;
  readonly keeperRoleCode: CodeInt;
  readonly effectiveFromIst: IsoDate;
  readonly changeReason: string;
  readonly changedByUserId: BigIntId;
  readonly payloadJson?: Record<string, unknown> | null;
  readonly expectedVersionNo?: number | null;
  readonly allowSameDaySupersede?: boolean;
  readonly rowCount?: number;
}

interface MasterVersionRowDb {
  readonly id: string;
  readonly kind_code: number | string;
  readonly kind_alias: string;
  readonly sub_key: string;
  readonly version_no: number | string;
  readonly keeper_role_code: number | string;
  readonly keeper_role_alias: string;
  readonly effective_from: Date | string;
  readonly effective_to: Date | string | null;
  readonly change_reason: string;
  readonly replaces_version_id: string | null;
  readonly changed_by: string | null;
  readonly changed_by_name: string | null;
  readonly recorded_at: Date | string;
}

export function mapMasterVersionRow(
  row: MasterVersionRowDb,
  rowCount = 0,
): MasterVersionSummary {
  return {
    id: row.id,
    kind_code: Number(row.kind_code),
    kind_alias: row.kind_alias,
    sub_key: row.sub_key,
    version_no: Number(row.version_no),
    keeper_role_code: Number(row.keeper_role_code),
    keeper_role_alias: row.keeper_role_alias,
    effective_from: toUtcIso(row.effective_from) ?? new Date().toISOString(),
    effective_to: toUtcIso(row.effective_to),
    change_reason: row.change_reason,
    replaces_version_id: row.replaces_version_id,
    changed_by_user_id: row.changed_by,
    changed_by_name: row.changed_by_name,
    recorded_at: toUtcIso(row.recorded_at) ?? new Date().toISOString(),
    row_count: rowCount,
  };
}

/**
 * Append-only `tvastar.master_version` insertion enforcing the exact 28-master.md §2.3
 * same-day IST `effective_from` conflict rule (`409 DUPLICATE_CONFLICT` vs ruled next timestamp
 * on `allow_same_day_supersede === true`), optimistic `expectedVersionNo` (`409 VERSION_CONFLICT`),
 * and PG `23505` race mapping to `409 DUPLICATE_CONFLICT`. Never updates prior versions (E5).
 */
export async function insertMasterVersionWithSameDayGuard(
  tx: Queryable,
  input: InsertMasterVersionInput,
): Promise<MasterVersionSummary> {
  const subKey = input.subKey ?? '';
  const changeReason = input.changeReason.trim();
  if (changeReason.length < 3 || changeReason.length > 500) {
    throw new AppError('VALIDATION_FAILED', 'change_reason must be between 3 and 500 characters.', {
      details: {
        field_errors: [
          { field: 'change_reason', reason: 'must be between 3 and 500 characters' },
        ],
      },
    });
  }
  if (!isValidIsoDate(input.effectiveFromIst)) {
    throw new AppError('VALIDATION_FAILED', 'effective_from_ist must be a valid YYYY-MM-DD date.', {
      details: {
        field_errors: [{ field: 'effective_from_ist', reason: 'must be a valid calendar date' }],
      },
    });
  }

  // Serialize version_no + same-day checks for this (kind_code, sub_key) inside the transaction.
  await tx.query(
    `SELECT pg_advisory_xact_lock(hashtext('tvastar:mv:' || $1::text || ':' || $2::text))`,
    [input.kindCode, subKey],
  );

  const latestRes = await tx.query<{
    id: string;
    version_no: number | string;
    recorded_at: Date | string;
    changed_by_name: string | null;
  }>(
    `SELECT mv.id::text AS id, mv.version_no, mv.recorded_at, u.display_name AS changed_by_name
     FROM tvastar.master_version mv
     LEFT JOIN tvastar.app_user u ON u.id = mv.changed_by
     WHERE mv.kind_code = $1::smallint
       AND mv.sub_key = $2::text
     ORDER BY mv.version_no DESC
     LIMIT 1`,
    [input.kindCode, subKey],
  );
  const latest = latestRes.rows[0];
  const currentVersionNo = latest !== undefined ? Number(latest.version_no) : 0;

  if (
    input.expectedVersionNo !== undefined &&
    input.expectedVersionNo !== null &&
    currentVersionNo !== input.expectedVersionNo
  ) {
    throw new AppError(
      'VERSION_CONFLICT',
      `Expected version ${input.expectedVersionNo}, but current version is ${currentVersionNo}.`,
      {
        details: {
          conflict: {
            current_version: currentVersionNo,
            current_status_code: null,
            current_status_alias: null,
            existing_id: latest?.id,
            updated_at_utc: toUtcIso(latest?.recorded_at),
            updated_by_name: latest?.changed_by_name ?? null,
          },
        },
      },
    );
  }

  const baseTs = indiaDateTimeToUtc(input.effectiveFromIst, 0, 0, 0, 0);
  const dayEndTs = new Date(baseTs.getTime() + MS_PER_DAY);

  const sameDayRes = await tx.query<{
    id: string;
    version_no: number | string;
    effective_from: Date | string;
    recorded_at: Date | string;
    changed_by_name: string | null;
  }>(
    `SELECT mv.id::text AS id, mv.version_no, mv.effective_from, mv.recorded_at,
            u.display_name AS changed_by_name
     FROM tvastar.master_version mv
     LEFT JOIN tvastar.app_user u ON u.id = mv.changed_by
     WHERE mv.kind_code = $1::smallint
       AND mv.sub_key = $2::text
       AND mv.effective_from >= $3::timestamptz
       AND mv.effective_from < $4::timestamptz
     ORDER BY mv.effective_from DESC
     LIMIT 1`,
    [input.kindCode, subKey, baseTs.toISOString(), dayEndTs.toISOString()],
  );

  const sameDayExisting = sameDayRes.rows[0];
  let effectiveFromUtc = baseTs;

  if (sameDayExisting !== undefined) {
    if (input.allowSameDaySupersede !== true) {
      throw new AppError(
        'DUPLICATE_CONFLICT',
        `A version already exists for IST date ${input.effectiveFromIst}. Pick a later date or confirm same-day supersede.`,
        {
          details: {
            conflict: {
              current_version: Number(sameDayExisting.version_no),
              current_status_code: null,
              current_status_alias: null,
              existing_id: sameDayExisting.id,
              updated_at_utc: toUtcIso(sameDayExisting.recorded_at),
              updated_by_name: sameDayExisting.changed_by_name ?? null,
            },
          },
        },
      );
    }

    const nowRes = await tx.query<{ now_utc: Date | string }>('SELECT now() AS now_utc');
    const nowUtc = new Date(nowRes.rows[0]?.now_utc ?? Date.now());
    const todayIst = indiaDateFromInstant(nowUtc);
    const existingEffMs = new Date(sameDayExisting.effective_from).getTime();
    const existingPlus1sMs = existingEffMs + 1_000;
    const candidateMs =
      input.effectiveFromIst > todayIst
        ? existingPlus1sMs
        : Math.max(nowUtc.getTime(), existingPlus1sMs);

    if (candidateMs >= dayEndTs.getTime()) {
      throw new AppError(
        'DUPLICATE_CONFLICT',
        `Cannot allocate another same-day timestamp within IST date ${input.effectiveFromIst}. Choose a later date.`,
        {
          details: {
            conflict: {
              current_version: Number(sameDayExisting.version_no),
              current_status_code: null,
              current_status_alias: null,
              existing_id: sameDayExisting.id,
              updated_at_utc: toUtcIso(sameDayExisting.recorded_at),
              updated_by_name: sameDayExisting.changed_by_name ?? null,
            },
          },
        },
      );
    }

    effectiveFromUtc = new Date(candidateMs);
  }

  const nextVersionNo = currentVersionNo + 1;
  const replacesVersionId = latest?.id ?? null;

  try {
    const insertRes = await tx.query<MasterVersionRowDb>(
      `WITH ins AS (
         INSERT INTO tvastar.master_version (
           kind_code,
           sub_key,
           version_no,
           keeper_role_code,
           effective_from,
           effective_to,
           change_reason,
           replaces_version_id,
           payload_json,
           changed_by
         )
         VALUES (
           $1::smallint,
           $2::text,
           $3::integer,
           $4::smallint,
           $5::timestamptz,
           NULL,
           $6::text,
           $7::bigint,
           $8::jsonb,
           $9::bigint
         )
         RETURNING id, kind_code, sub_key, version_no, keeper_role_code,
                   effective_from, effective_to, change_reason,
                   replaces_version_id, changed_by, recorded_at
       )
       SELECT
         ins.id::text AS id,
         ins.kind_code,
         sc_kind.alias AS kind_alias,
         ins.sub_key,
         ins.version_no,
         ins.keeper_role_code,
         sc_role.alias AS keeper_role_alias,
         ins.effective_from,
         ins.effective_to,
         ins.change_reason,
         ins.replaces_version_id::text AS replaces_version_id,
         ins.changed_by::text AS changed_by,
         u.display_name AS changed_by_name,
         ins.recorded_at
       FROM ins
       JOIN tvastar.state_codes sc_kind ON sc_kind.code = ins.kind_code
       JOIN tvastar.state_codes sc_role ON sc_role.code = ins.keeper_role_code
       LEFT JOIN tvastar.app_user u ON u.id = ins.changed_by`,
      [
        input.kindCode,
        subKey,
        nextVersionNo,
        input.keeperRoleCode,
        effectiveFromUtc.toISOString(),
        changeReason,
        replacesVersionId,
        input.payloadJson !== undefined && input.payloadJson !== null
          ? JSON.stringify(input.payloadJson)
          : null,
        input.changedByUserId,
      ],
    );

    const row = insertRes.rows[0];
    if (row === undefined) {
      throw new AppError('INTERNAL_ERROR', 'Failed to insert master_version record.');
    }
    return mapMasterVersionRow(row, input.rowCount ?? 0);
  } catch (err) {
    if (err instanceof AppError) throw err;
    const pgCode = getPgErrorCode(err);
    if (pgCode === '23505') {
      throw new AppError(
        'DUPLICATE_CONFLICT',
        `A conflicting version already exists for IST date ${input.effectiveFromIst}.`,
        {
          details: {
            conflict: {
              current_version: currentVersionNo,
              current_status_code: null,
              current_status_alias: null,
              existing_id: sameDayExisting?.id ?? latest?.id,
              updated_at_utc: toUtcIso(sameDayExisting?.recorded_at ?? latest?.recorded_at),
              updated_by_name: sameDayExisting?.changed_by_name ?? latest?.changed_by_name ?? null,
            },
          },
          cause: err,
        },
      );
    }
    if (pgCode === '23514') {
      const msg = err instanceof Error ? err.message : 'Master version constraint check failed.';
      throw new AppError('VALIDATION_FAILED', msg, {
        details: { field_errors: [{ field: 'payload', reason: msg }] },
        cause: err,
      });
    }
    throw err;
  }
}

export interface ActiveMasterVersionRow extends MasterVersionSummary {
  readonly payload_json: Record<string, unknown> | null;
}

export async function loadActiveMasterVersion(
  tx: Queryable,
  kindCode: CodeInt,
  subKey = '',
  includeFutureFallback = false,
): Promise<ActiveMasterVersionRow | null> {
  const selectSql = `SELECT
      mv.id::text AS id,
      mv.kind_code,
      sc_kind.alias AS kind_alias,
      mv.sub_key,
      mv.version_no,
      mv.keeper_role_code,
      sc_role.alias AS keeper_role_alias,
      mv.effective_from,
      mv.effective_to,
      mv.change_reason,
      mv.replaces_version_id::text AS replaces_version_id,
      mv.changed_by::text AS changed_by,
      u.display_name AS changed_by_name,
      mv.recorded_at,
      mv.payload_json
    FROM tvastar.master_version mv
    JOIN tvastar.state_codes sc_kind ON sc_kind.code = mv.kind_code
    JOIN tvastar.state_codes sc_role ON sc_role.code = mv.keeper_role_code
    LEFT JOIN tvastar.app_user u ON u.id = mv.changed_by`;

  const activeRes = await tx.query<MasterVersionRowDb & { payload_json: Record<string, unknown> | null }>(
    `${selectSql}
     WHERE mv.kind_code = $1::smallint
       AND mv.sub_key = $2::text
       AND mv.effective_from <= now()
     ORDER BY mv.effective_from DESC, mv.version_no DESC
     LIMIT 1`,
    [kindCode, subKey],
  );
  let row = activeRes.rows[0];

  if (row === undefined && includeFutureFallback) {
    const fallbackRes = await tx.query<MasterVersionRowDb & { payload_json: Record<string, unknown> | null }>(
      `${selectSql}
       WHERE mv.kind_code = $1::smallint
         AND mv.sub_key = $2::text
       ORDER BY mv.version_no DESC
       LIMIT 1`,
      [kindCode, subKey],
    );
    row = fallbackRes.rows[0];
  }

  if (row === undefined) return null;
  return {
    ...mapMasterVersionRow(row),
    payload_json: row.payload_json ?? null,
  };
}

// ---------------------------------------------------------------------------
// Auto-upsert new item_codes into item_catalogue on List 12 / 13 confirm (DM-W457)
// ---------------------------------------------------------------------------

export interface AutoUpsertCatalogueItemInput {
  readonly item_code: string;
  readonly default_po_type_code: CodeInt;
  readonly unit: string;
  readonly specification: string;
  readonly extra_fields_json?: ExtraFieldsMap;
}

export interface AutoUpsertCatalogueOptions {
  readonly actorUserId: BigIntId;
  readonly keeperRoleCode: CodeInt;
  readonly effectiveFromIst: IsoDate;
  readonly changeReason: string;
}

export interface AutoUpsertCatalogueResult {
  readonly itemIdByNormCode: ReadonlyMap<string, BigIntId>;
  readonly autoUpsertedItemCodes: string[];
  readonly catalogueVersion: MasterVersionSummary | null;
}

/**
 * Auto-upserts unknown `item_code`s introduced on confirmed Rate Card (`s_ml_12`)
 * or Template BOQ (`s_ml_13`) batches directly into `tvastar.item_catalogue` (DM-W457).
 * Refuses retired PO type `9112` (`422 RETIRED_CODE`) and appends a `9739` audit snapshot
 * whenever at least one catalogue row is inserted or re-activated.
 */
export async function autoUpsertCatalogueItems(
  tx: Queryable,
  items: readonly AutoUpsertCatalogueItemInput[],
  options: AutoUpsertCatalogueOptions,
): Promise<AutoUpsertCatalogueResult> {
  const itemIdByNormCode = new Map<string, BigIntId>();
  const autoUpsertedItemCodes: string[] = [];

  if (items.length === 0) {
    return { itemIdByNormCode, autoUpsertedItemCodes, catalogueVersion: null };
  }

  // Load active po_type codes once from state_codes
  const activePoTypesRes = await tx.query<{ code: number | string }>(
    `SELECT code FROM tvastar.state_codes WHERE vocabulary = 'po_type' AND active = true`,
  );
  const activePoTypes = new Set<number>(activePoTypesRes.rows.map((r) => Number(r.code)));

  const fieldErrors: FieldError[] = [];
  const deduped = new Map<string, AutoUpsertCatalogueItemInput & { schemaUnit: string }>();

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i]!;
    const itemCode = item.item_code.trim();
    const normCode = normalizeItemCodeKey(itemCode);
    if (!normCode) {
      fieldErrors.push({ row: i + 1, field: 'item_code', reason: 'blank_required_cell' });
      continue;
    }
    if (item.default_po_type_code === RETIRED_CODE_DESIGN_PO_TYPE) {
      throw new AppError(
        'RETIRED_CODE',
        `Item "${itemCode}" references retired PO type 9112 (Design) (DM-W428).`,
      );
    }
    if (!activePoTypes.has(item.default_po_type_code)) {
      fieldErrors.push({
        row: i + 1,
        field: 'default_po_type_code',
        reason: `inactive_or_unknown_po_type_${item.default_po_type_code}`,
      });
      continue;
    }
    const unitInfo = normalizeUnit(item.unit);
    if (unitInfo === null) {
      fieldErrors.push({ row: i + 1, field: 'unit', reason: 'invalid_unit' });
      continue;
    }
    const spec = item.specification.trim();
    if (spec.length < 3 || spec.length > 500) {
      fieldErrors.push({
        row: i + 1,
        field: 'specification',
        reason: 'new_item_specification_must_be_3_to_500_chars',
      });
      continue;
    }
    if (!deduped.has(normCode)) {
      deduped.set(normCode, {
        ...item,
        item_code: itemCode,
        specification: spec,
        schemaUnit: unitInfo.schemaUnit,
        extra_fields_json: sanitizeExtraFields(item.extra_fields_json),
      });
    }
  }

  if (fieldErrors.length > 0) {
    throw new AppError('VALIDATION_FAILED', 'Catalogue auto-upsert validation failed.', {
      details: { field_errors: fieldErrors },
    });
  }

  for (const [normCode, entry] of deduped.entries()) {
    const existingRes = await tx.query<{ id: string; active: boolean }>(
      `SELECT id::text AS id, active
       FROM tvastar.item_catalogue
       WHERE lower(btrim(item_code)) = $1::text
       ORDER BY active DESC, id DESC
       LIMIT 1`,
      [normCode],
    );
    const existing = existingRes.rows[0];
    if (existing !== undefined && existing.active) {
      itemIdByNormCode.set(normCode, existing.id);
      continue;
    }

    if (existing !== undefined && !existing.active) {
      const reactivated = await tx.query<{ id: string }>(
        `UPDATE tvastar.item_catalogue
         SET active = true,
             default_po_type_code = $2::smallint,
             unit = $3::text,
             specification = $4::text,
             extra_fields_json = extra_fields_json || $5::jsonb,
             version = version + 1
         WHERE id = $1::bigint
         RETURNING id::text AS id`,
        [
          existing.id,
          entry.default_po_type_code,
          entry.schemaUnit,
          entry.specification,
          JSON.stringify(entry.extra_fields_json ?? {}),
        ],
      );
      const reactivatedId = reactivated.rows[0]?.id ?? existing.id;
      itemIdByNormCode.set(normCode, reactivatedId);
      autoUpsertedItemCodes.push(entry.item_code);
      continue;
    }

    const inserted = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.item_catalogue (
         item_code,
         default_po_type_code,
         unit,
         specification,
         active,
         extra_fields_json
       )
       VALUES ($1::text, $2::smallint, $3::text, $4::text, true, $5::jsonb)
       RETURNING id::text AS id`,
      [
        entry.item_code,
        entry.default_po_type_code,
        entry.schemaUnit,
        entry.specification,
        JSON.stringify(entry.extra_fields_json ?? {}),
      ],
    );
    const newId = inserted.rows[0]?.id;
    if (newId === undefined) {
      throw new AppError('INTERNAL_ERROR', `Failed to insert item_catalogue row for ${entry.item_code}.`);
    }
    itemIdByNormCode.set(normCode, newId);
    autoUpsertedItemCodes.push(entry.item_code);
  }

  let catalogueVersion: MasterVersionSummary | null = null;
  if (autoUpsertedItemCodes.length > 0) {
    catalogueVersion = await insertMasterVersionWithSameDayGuard(tx, {
      kindCode: 9739,
      subKey: '',
      keeperRoleCode: options.keeperRoleCode,
      effectiveFromIst: options.effectiveFromIst,
      changeReason: `Auto-upserted ${autoUpsertedItemCodes.length} new item code(s): ${options.changeReason}`.slice(0, 500),
      changedByUserId: options.actorUserId,
      payloadJson: {
        auto_upserted_count: autoUpsertedItemCodes.length,
        source: 'dm_w457_auto_upsert',
      },
      allowSameDaySupersede: true,
      rowCount: autoUpsertedItemCodes.length,
    });

    await recordAuditEvent(tx, {
      actorUserId: options.actorUserId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9912,
      subjectTable: 'master_version',
      subjectId: catalogueVersion.id,
      delta: {
        after: {
          kind_code: 9739,
          version_no: catalogueVersion.version_no,
        },
        row_count: autoUpsertedItemCodes.length,
        reason_code: 'DM_W457_AUTO_UPSERT',
      },
    });
  }

  return { itemIdByNormCode, autoUpsertedItemCodes, catalogueVersion };
}

// ---------------------------------------------------------------------------
// Design Rule Book category resolver (9544..9550, E1)
// ---------------------------------------------------------------------------

const DESIGN_RULE_CATEGORY_ALIASES: Readonly<Record<string, CodeInt>> = {
  layout: 9544,
  layoutzoning: 9544,
  zoning: 9544,
  branding: 9545,
  brandingfacade: 9545,
  facade: 9545,
  signage: 9545,
  mep: 9546,
  meplighting: 9546,
  lighting: 9546,
  electrical: 9546,
  materials: 9547,
  materialsfinishes: 9547,
  finishes: 9547,
  fixtures: 9548,
  fixturesfurniture: 9548,
  furniture: 9548,
  safety: 9549,
  safetycompliance: 9549,
  compliance: 9549,
  general: 9550,
  generalother: 9550,
  other: 9550,
};

export function resolveDesignRuleCategoryCode(
  categoryCode: unknown,
  categoryLabel: unknown,
): CodeInt | null {
  if (
    typeof categoryCode === 'number' &&
    Number.isInteger(categoryCode) &&
    categoryCode >= 9544 &&
    categoryCode <= 9550
  ) {
    return categoryCode;
  }
  if (typeof categoryLabel === 'string') {
    const trimmed = categoryLabel.trim();
    if (/^954[4-9]|9550$/.test(trimmed)) {
      return Number(trimmed);
    }
    const key = trimmed.toLowerCase().replace(/[^a-z]/g, '');
    if (key.length > 0 && DESIGN_RULE_CATEGORY_ALIASES[key] !== undefined) {
      return DESIGN_RULE_CATEGORY_ALIASES[key]!;
    }
    // Non-empty custom category text defaults cleanly to General & other (9550) when no explicit code supplied
    if (trimmed.length > 0) {
      return 9550;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Task & Notification Outbox helpers (zero PII in payload_json)
// ---------------------------------------------------------------------------

export async function findActiveUsersByRole(
  tx: Queryable,
  roleCodes: readonly CodeInt[],
  scopeFilter?: { readonly cityId?: BigIntId | null; readonly zoneId?: BigIntId | null },
): Promise<Array<{ id: BigIntId; display_name: string; reporting_manager_id: BigIntId | null }>> {
  const res = await tx.query<{
    id: string;
    display_name: string;
    reporting_manager_id: string | null;
  }>(
    `SELECT DISTINCT u.id::text AS id, u.display_name, u.reporting_manager_id::text AS reporting_manager_id
     FROM tvastar.app_user u
     JOIN tvastar.user_role_grant rg ON rg.user_id = u.id
     WHERE u.active = true
       AND rg.revoked_at IS NULL
       AND rg.role_code = ANY($1::smallint[])
       AND (
         $2::bigint IS NULL
         OR rg.city_id = $2::bigint
         OR ($3::bigint IS NOT NULL AND rg.zone_id = $3::bigint)
         OR (rg.zone_id IS NULL AND rg.city_id IS NULL AND rg.cluster_id IS NULL)
       )
     ORDER BY u.id::text ASC`,
    [roleCodes, scopeFilter?.cityId ?? null, scopeFilter?.zoneId ?? null],
  );
  return res.rows;
}

export async function openSettingsTask(
  tx: Queryable,
  input: {
    readonly storeId?: BigIntId | null;
    readonly stepKey: string;
    readonly subjectTable?: string | null;
    readonly subjectId?: string | null;
    readonly targetScreenId: string;
    readonly titleSummary: string;
    readonly ownerUserId: BigIntId;
    readonly escalationManagerId?: BigIntId | null;
    readonly dueDays: number;
  },
): Promise<BigIntId> {
  const dueAt = new Date(Date.now() + input.dueDays * MS_PER_DAY);
  const res = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.task (
       store_id,
       step_key,
       subject_table,
       subject_id,
       target_screen_id,
       title_summary,
       owner_user_id,
       original_owner_user_id,
       escalation_manager_id,
       status_code,
       due_at,
       reminder_every_days
     )
     VALUES (
       $1::bigint,
       $2::text,
       $3::text,
       $4::text,
       $5::text,
       $6::text,
       $7::bigint,
       $7::bigint,
       $8::bigint,
       8310,
       $9::timestamptz,
       1
     )
     RETURNING id::text AS id`,
    [
      input.storeId ?? null,
      input.stepKey,
      input.subjectTable ?? null,
      input.subjectId ?? null,
      input.targetScreenId,
      input.titleSummary,
      input.ownerUserId,
      input.escalationManagerId ?? null,
      dueAt.toISOString(),
    ],
  );
  const taskId = res.rows[0]?.id;
  if (taskId === undefined) {
    throw new AppError('INTERNAL_ERROR', 'Failed to create task row.');
  }
  return taskId;
}

export async function closeOpenTasksByStepKey(
  tx: Queryable,
  input: {
    readonly stepKey: string;
    readonly actorUserId: BigIntId;
    readonly subjectTable?: string | null;
    readonly subjectId?: string | null;
  },
): Promise<BigIntId[]> {
  const res = await tx.query<{ id: string }>(
    `UPDATE tvastar.task
     SET status_code = 8330,
         completed_by = $2::bigint,
         completed_at = now(),
         version = version + 1
     WHERE step_key = $1::text
       AND status_code IN (8310, 8320)
       AND ($3::text IS NULL OR subject_table = $3::text)
       AND ($4::text IS NULL OR subject_id = $4::text)
     RETURNING id::text AS id`,
    [input.stepKey, input.actorUserId, input.subjectTable ?? null, input.subjectId ?? null],
  );
  return res.rows.map((r) => r.id);
}

export async function enqueueNotifications(
  tx: Queryable,
  input: {
    readonly dedupePrefix: string;
    readonly taskId?: BigIntId | null;
    readonly storeId?: BigIntId | null;
    readonly recipientUserIds: readonly BigIntId[];
    readonly channelCodes: readonly (9751 | 9752 | 9753 | 9754)[];
    readonly noticeKindCode: 9525 | 9526 | 9527;
    readonly stepKey?: string | null;
    readonly targetScreenId: string;
    readonly payload: Record<string, unknown>;
  },
): Promise<BigIntId[]> {
  const insertedIds: BigIntId[] = [];
  const uniqueRecipients = [...new Set(input.recipientUserIds)];
  const payloadStr = JSON.stringify(input.payload);

  for (const recipientId of uniqueRecipients) {
    for (const channelCode of input.channelCodes) {
      const dedupeKey = `${input.dedupePrefix}:${recipientId}:${channelCode}`;
      const res = await tx.query<{ id: string }>(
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
           8410,
           $9::jsonb
         )
         ON CONFLICT (dedupe_key) DO NOTHING
         RETURNING id::text AS id`,
        [
          dedupeKey,
          input.taskId ?? null,
          input.storeId ?? null,
          recipientId,
          channelCode,
          input.noticeKindCode,
          input.stepKey ?? null,
          input.targetScreenId,
          payloadStr,
        ],
      );
      if (res.rows[0]?.id !== undefined) {
        insertedIds.push(res.rows[0].id);
      }
    }
  }
  return insertedIds;
}

// ---------------------------------------------------------------------------
// 5-check zone-aware City Readiness query (28-master.md §3.1, DM-W460)
// ---------------------------------------------------------------------------

export interface CityReadinessRow {
  readonly id: BigIntId;
  readonly city_code: string;
  readonly name: string;
  readonly zone_id: BigIntId | null;
  readonly zone_code: string | null;
  readonly zone_name: string | null;
  readonly cluster_count: number;
  readonly check_1_city_listed: boolean;
  readonly check_2_four_heads: boolean;
  readonly check_3_pm_assigned: boolean;
  readonly check_4_vendors_per_po_type: boolean;
  readonly check_5_live_rates: boolean | null;
  readonly ch1_open: boolean;
  readonly all_ready: boolean;
}

export async function queryCityReadiness(
  tx: Queryable,
  cityId?: BigIntId | null,
): Promise<CityReadinessRow[]> {
  const res = await tx.query<{
    id: string;
    city_code: string;
    name: string;
    zone_id: string | null;
    zone_code: string | null;
    zone_name: string | null;
    cluster_count: string | number;
    check_1_city_listed: boolean;
    check_2_four_heads: boolean;
    check_3_pm_assigned: boolean;
    check_4_vendors_per_po_type: boolean;
    check_5_live_rates: boolean | null;
  }>(
    `WITH build_po_types AS (
       SELECT code FROM tvastar.state_codes
       WHERE vocabulary = 'po_type'
         AND active = true
         AND code IN (9101, 9102, 9103, 9104, 9105, 9106, 9107, 9108, 9109, 9110, 9113)
     )
     SELECT
       c.id::text AS id,
       c.city_code,
       c.name,
       c.zone_id::text AS zone_id,
       z.zone_code,
       z.name AS zone_name,
       (SELECT COUNT(*) FROM tvastar.cluster cl WHERE cl.city_id = c.id AND cl.active = true) AS cluster_count,
       true AS check_1_city_listed,
       ((SELECT COUNT(DISTINCT rg.role_code)
         FROM tvastar.user_role_grant rg
         JOIN tvastar.app_user u ON u.id = rg.user_id AND u.active = true
         WHERE rg.revoked_at IS NULL
           AND (
             rg.city_id = c.id
             OR (rg.zone_id IS NOT NULL AND rg.zone_id = c.zone_id)
             OR (rg.zone_id IS NULL AND rg.city_id IS NULL AND rg.cluster_id IS NULL)
           )
           AND rg.role_code IN (9003, 9004, 9005, 9015)
       ) = 4) AS check_2_four_heads,
       EXISTS (
         SELECT 1
         FROM tvastar.user_role_grant rg
         JOIN tvastar.app_user u ON u.id = rg.user_id AND u.active = true
         WHERE rg.revoked_at IS NULL
           AND rg.role_code = 9002
           AND (
             rg.city_id = c.id
             OR (rg.zone_id IS NOT NULL AND rg.zone_id = c.zone_id)
             OR (rg.zone_id IS NULL AND rg.city_id IS NULL AND rg.cluster_id IS NULL)
           )
       ) AS check_3_pm_assigned,
       NOT EXISTS (
         SELECT 1 FROM build_po_types pt
         WHERE NOT EXISTS (
           SELECT 1 FROM tvastar.vendor_company_scope vcs
           JOIN tvastar.vendor_company vc ON vc.id = vcs.vendor_company_id AND vc.active = true
           WHERE vcs.city_id = c.id
             AND vcs.po_type_code = pt.code
             AND vcs.active = true
         )
       ) AS check_4_vendors_per_po_type,
       tvastar.city_has_live_rates(c.id) AS check_5_live_rates
     FROM tvastar.city c
     LEFT JOIN tvastar.zone z ON z.id = c.zone_id
     WHERE c.active = true
       AND ($1::bigint IS NULL OR c.id = $1::bigint)
     ORDER BY z.name NULLS LAST, c.name ASC`,
    [cityId ?? null],
  );

  return res.rows.map((r) => {
    const ch1Open = r.check_1_city_listed && r.check_2_four_heads && r.check_3_pm_assigned;
    const allReady = ch1Open && r.check_4_vendors_per_po_type && r.check_5_live_rates === true;
    return {
      id: r.id,
      city_code: r.city_code,
      name: r.name,
      zone_id: r.zone_id,
      zone_code: r.zone_code,
      zone_name: r.zone_name,
      cluster_count: Number(r.cluster_count),
      check_1_city_listed: r.check_1_city_listed,
      check_2_four_heads: r.check_2_four_heads,
      check_3_pm_assigned: r.check_3_pm_assigned,
      check_4_vendors_per_po_type: r.check_4_vendors_per_po_type,
      check_5_live_rates: r.check_5_live_rates,
      ch1_open: ch1Open,
      all_ready: allReady,
    };
  });
}

// ---------------------------------------------------------------------------
// Static 53-entry Master Catalogue Manifest (28-master.md §3.1) & Screen-Step Map
// ---------------------------------------------------------------------------

export interface MasterCatalogueEntryDef {
  readonly key: string;
  readonly title: string;
  readonly kind: 'file_list' | 'setting';
  readonly list_no: number | null;
  readonly screen_id: string;
  readonly route: string;
  readonly chapter: string;
  readonly keeper_role_code: CodeInt;
  readonly kind_code: CodeInt;
  readonly sub_key: string;
  readonly is_commercial: boolean;
  readonly declared_rows: number | null;
  readonly note?: string;
}

export const MASTER_CATALOGUE_MANIFEST: readonly MasterCatalogueEntryDef[] = [
  // 20 active file-loaded master lists (List 6 retired under DM-W428)
  { key: 'ml_1', title: 'TDD Part A checklist & 15-document list', kind: 'file_list', list_no: 1, screen_id: 's_ml_1', route: '/settings/lists/1', chapter: 'Ch 1', keeper_role_code: 9005, kind_code: 9708, sub_key: 'list_1', is_commercial: false, declared_rows: 50 },
  { key: 'ml_2', title: 'TDD Part B technical checklist', kind: 'file_list', list_no: 2, screen_id: 's_ml_2', route: '/settings/lists/2', chapter: 'Ch 1', keeper_role_code: 9003, kind_code: 9708, sub_key: 'list_2', is_commercial: false, declared_rows: 58 },
  { key: 'ml_3', title: 'TDD Part C form', kind: 'file_list', list_no: 3, screen_id: 's_ml_3', route: '/settings/lists/3', chapter: 'Ch 1', keeper_role_code: 9003, kind_code: 9708, sub_key: 'list_3', is_commercial: false, declared_rows: 44 },
  { key: 'ml_9', title: 'SDR format template', kind: 'file_list', list_no: 9, screen_id: 's_ml_9', route: '/settings/lists/9', chapter: 'Ch 2', keeper_role_code: 9003, kind_code: 9709, sub_key: '', is_commercial: false, declared_rows: 1 },
  { key: 'ml_10', title: '3D checklists & fixture layout checks', kind: 'file_list', list_no: 10, screen_id: 's_ml_10', route: '/settings/lists/10', chapter: 'Ch 2', keeper_role_code: 9005, kind_code: 9708, sub_key: 'list_10', is_commercial: false, declared_rows: 3 },
  { key: 'ml_12', title: 'Vendor rate list', kind: 'file_list', list_no: 12, screen_id: 's_ml_12', route: '/settings/lists/12', chapter: 'Ch 3', keeper_role_code: 9008, kind_code: 9703, sub_key: '', is_commercial: true, declared_rows: null },
  { key: 'ml_13', title: 'Template BOQs (100/200/300 sq ft)', kind: 'file_list', list_no: 13, screen_id: 's_ml_13', route: '/settings/lists/13', chapter: 'Ch 2', keeper_role_code: 9002, kind_code: 9706, sub_key: '', is_commercial: false, declared_rows: 3 },
  { key: 'ml_15', title: 'Past BOQs, estimates and rates by city', kind: 'file_list', list_no: 15, screen_id: 's_ml_15', route: '/settings/lists/15', chapter: 'Ch 3', keeper_role_code: 9008, kind_code: 9713, sub_key: '', is_commercial: true, declared_rows: null },
  { key: 'ml_16', title: 'Construction schedule (16-day ServiceHub / project types)', kind: 'file_list', list_no: 16, screen_id: 's_ml_16', route: '/settings/lists/16', chapter: 'Ch 4', keeper_role_code: 9003, kind_code: 9707, sub_key: '', is_commercial: false, declared_rows: 39 },
  { key: 'ml_17', title: 'Quality checklist (5 stages + SOP)', kind: 'file_list', list_no: 17, screen_id: 's_ml_17', route: '/settings/lists/17', chapter: 'Ch 4', keeper_role_code: 9003, kind_code: 9708, sub_key: 'list_17', is_commercial: false, declared_rows: 45 },
  { key: 'ml_20', title: 'Admin takeover checklist', kind: 'file_list', list_no: 20, screen_id: 's_ml_20', route: '/settings/lists/20', chapter: 'Ch 5', keeper_role_code: 9013, kind_code: 9708, sub_key: 'list_20', is_commercial: false, declared_rows: 155, note: 'Initial photo groups are a provisional first grouping to be adjusted after pilot 1 without code changes (DM-W448).' },
  { key: 'ml_21', title: 'Retail takeover checklist', kind: 'file_list', list_no: 21, screen_id: 's_ml_21', route: '/settings/lists/21', chapter: 'Ch 5', keeper_role_code: 9005, kind_code: 9708, sub_key: 'list_21', is_commercial: false, declared_rows: 44, note: 'Initial photo groups are a provisional first grouping to be adjusted after pilot 1 without code changes (DM-W448).' },
  { key: 'ml_22', title: 'Compliance checklist, Section K', kind: 'file_list', list_no: 22, screen_id: 's_ml_22', route: '/settings/lists/22', chapter: 'Ch 5', keeper_role_code: 9013, kind_code: 9708, sub_key: 'list_22', is_commercial: false, declared_rows: 11 },
  { key: 'ml_23', title: 'FM 30-day visit checklist', kind: 'file_list', list_no: 23, screen_id: 's_ml_23', route: '/settings/lists/23', chapter: 'Ch 7', keeper_role_code: 9013, kind_code: 9708, sub_key: 'list_23', is_commercial: false, declared_rows: 24 },
  { key: 'ml_33', title: 'Vendors and emails of their people', kind: 'file_list', list_no: 33, screen_id: 's_ml_33', route: '/settings/lists/33', chapter: 'Shared', keeper_role_code: 9008, kind_code: 9740, sub_key: '', is_commercial: false, declared_rows: null },
  { key: 'ml_42', title: 'Handover document contents & Ch 6 templates', kind: 'file_list', list_no: 42, screen_id: 's_ml_42', route: '/settings/lists/42', chapter: 'Ch 6', keeper_role_code: 9003, kind_code: 9711, sub_key: '', is_commercial: false, declared_rows: 6 },
  { key: 'ml_43', title: 'Store review contents', kind: 'file_list', list_no: 43, screen_id: 's_ml_43', route: '/settings/lists/43', chapter: 'Ch 6', keeper_role_code: 9003, kind_code: 9712, sub_key: '', is_commercial: false, declared_rows: 6 },
  { key: 'ml_55', title: 'List of cities & Zone/Cluster geography', kind: 'file_list', list_no: 55, screen_id: 's_ml_55', route: '/settings/lists/55', chapter: 'Shared', keeper_role_code: 9005, kind_code: 9725, sub_key: '', is_commercial: false, declared_rows: null },
  { key: 'ml_56', title: 'Item catalogue', kind: 'file_list', list_no: 56, screen_id: 's_ml_56', route: '/settings/lists/56', chapter: 'Ch 3', keeper_role_code: 9008, kind_code: 9739, sub_key: '', is_commercial: false, declared_rows: null },
  { key: 'ml_58', title: 'Layout templates (100/200/300 sq ft)', kind: 'file_list', list_no: 58, screen_id: 's_ml_58', route: '/settings/lists/58', chapter: 'Ch 2', keeper_role_code: 9005, kind_code: 9710, sub_key: '', is_commercial: false, declared_rows: 3 },
  // Phase 2 CPO ticketing lists (016-tvastra-cpo-ticketing, C05) — served by the same /api/v1/settings/lists/:listNo family
  { key: 'ml_61', title: 'CPO Severity & Entitlement Policy Matrix', kind: 'file_list', list_no: 61, screen_id: 's_ml_61', route: '/settings/lists/61', chapter: 'Ch 7', keeper_role_code: 9016, kind_code: 9755, sub_key: '', is_commercial: false, declared_rows: 202 },
  { key: 'ml_62', title: 'CPO Repair & BOQ Ceiling Rate Card', kind: 'file_list', list_no: 62, screen_id: 's_ml_62', route: '/settings/lists/62', chapter: 'Ch 7', keeper_role_code: 9008, kind_code: 9756, sub_key: '', is_commercial: true, declared_rows: 570 },
  { key: 'ml_63', title: 'CPO Facility Trades, BOQ & 3D Zone Taxonomy', kind: 'file_list', list_no: 63, screen_id: 's_ml_63', route: '/settings/lists/63', chapter: 'Ch 7', keeper_role_code: 9013, kind_code: 9757, sub_key: '', is_commercial: false, declared_rows: 78 },
  // 33 Settings entries across the 8 themed screens (total 53 entries; md_6, md_57, md_72 retired)
  { key: 'set_po_types', title: 'PO types registry', kind: 'setting', list_no: null, screen_id: 's_settings_rates', route: '/settings/rates', chapter: 'Ch 3', keeper_role_code: 9008, kind_code: 9721, sub_key: '', is_commercial: false, declared_rows: 12 },
  { key: 'set_category_map', title: 'BOQ work-category to PO-type map', kind: 'setting', list_no: null, screen_id: 's_settings_rates', route: '/settings/rates', chapter: 'Ch 3', keeper_role_code: 9008, kind_code: 9721, sub_key: '', is_commercial: false, declared_rows: null },
  { key: 'set_po_upload_limit', title: 'External PO upload limit (step 3.6)', kind: 'setting', list_no: null, screen_id: 's_settings_rates', route: '/settings/rates', chapter: 'Ch 3', keeper_role_code: 9008, kind_code: 9701, sub_key: '', is_commercial: false, declared_rows: 1 },
  { key: 'set_design_rule_book', title: 'Design Rule Book', kind: 'setting', list_no: null, screen_id: 's_settings_design', route: '/settings/design', chapter: 'Ch 2', keeper_role_code: 9005, kind_code: 9719, sub_key: '', is_commercial: false, declared_rows: null },
  { key: 'set_design_file_kinds', title: 'Design pack file kinds', kind: 'setting', list_no: null, screen_id: 's_settings_design', route: '/settings/design', chapter: 'Ch 2', keeper_role_code: 9005, kind_code: 9738, sub_key: '', is_commercial: false, declared_rows: 3 },
  { key: 'set_opening_targets', title: 'Quarterly store opening targets', kind: 'setting', list_no: null, screen_id: 's_settings_design', route: '/settings/design', chapter: 'Shared', keeper_role_code: 9005, kind_code: 9704, sub_key: '', is_commercial: false, declared_rows: null },
  { key: 'set_gfc_legend', title: 'GFC drawing legend categories', kind: 'setting', list_no: null, screen_id: 's_settings_checklists', route: '/settings/checklists', chapter: 'Ch 2', keeper_role_code: 9003, kind_code: 9750, sub_key: '', is_commercial: false, declared_rows: 8 },
  { key: 'set_hr_legal_memo', title: 'HR & Legal pilot review memo', kind: 'setting', list_no: null, screen_id: 's_settings_checklists', route: '/settings/checklists', chapter: 'Shared', keeper_role_code: 9016, kind_code: 9720, sub_key: '', is_commercial: false, declared_rows: 1 },
  { key: 'set_day_limits', title: 'Calendar-day limits', kind: 'setting', list_no: null, screen_id: 's_settings_calendar', route: '/settings/calendar', chapter: 'Shared', keeper_role_code: 9016, kind_code: 9701, sub_key: '', is_commercial: false, declared_rows: 31 },
  { key: 'set_house_rules', title: 'House rules (H1-H27)', kind: 'setting', list_no: null, screen_id: 's_settings_calendar', route: '/settings/calendar', chapter: 'Shared', keeper_role_code: 9016, kind_code: 9705, sub_key: '', is_commercial: false, declared_rows: 27 },
  { key: 'set_returns_limit', title: 'Returns before escalation limit', kind: 'setting', list_no: null, screen_id: 's_settings_calendar', route: '/settings/calendar', chapter: 'Shared', keeper_role_code: 9016, kind_code: 9734, sub_key: 'returns_limit', is_commercial: false, declared_rows: 1 },
  { key: 'set_eng_limits', title: 'Property engineering visit/desk limits', kind: 'setting', list_no: null, screen_id: 's_settings_calendar', route: '/settings/calendar', chapter: 'Ch 1', keeper_role_code: 9003, kind_code: 9734, sub_key: 'eng_limits', is_commercial: false, declared_rows: 1 },
  { key: 'set_pack_schedule', title: 'Executive pack automatic schedule', kind: 'setting', list_no: null, screen_id: 's_settings_calendar', route: '/settings/calendar', chapter: 'Reports', keeper_role_code: 9016, kind_code: 9734, sub_key: 'pack_schedule', is_commercial: false, declared_rows: 1 },
  { key: 'set_delivery_retries', title: 'Delivery retries & outside phone TTL', kind: 'setting', list_no: null, screen_id: 's_settings_calendar', route: '/settings/calendar', chapter: 'Shared', keeper_role_code: 9020, kind_code: 9734, sub_key: 'delivery_retries', is_commercial: false, declared_rows: 1 },
  { key: 'set_reminder_ladder', title: 'Open-step 3-day reminder cadence', kind: 'setting', list_no: null, screen_id: 's_settings_calendar', route: '/settings/calendar', chapter: 'Shared', keeper_role_code: 9016, kind_code: 9734, sub_key: 'reminder_ladder', is_commercial: false, declared_rows: 1 },
  { key: 'set_ooo_waits', title: 'Manager away/unset wait rule (H21)', kind: 'setting', list_no: null, screen_id: 's_settings_calendar', route: '/settings/calendar', chapter: 'Shared', keeper_role_code: 9016, kind_code: 9734, sub_key: 'ooo_waits', is_commercial: false, declared_rows: 1 },
  { key: 'set_file_policy', title: 'File upload caps & retention policy', kind: 'setting', list_no: null, screen_id: 's_settings_calendar', route: '/settings/calendar', chapter: 'Shared', keeper_role_code: 9020, kind_code: 9722, sub_key: '', is_commercial: false, declared_rows: null },
  { key: 'set_watched_thresholds', title: 'Watched thresholds', kind: 'setting', list_no: null, screen_id: 's_settings_money', route: '/settings/money', chapter: 'Reports', keeper_role_code: 9016, kind_code: 9702, sub_key: '', is_commercial: false, declared_rows: 3 },
  { key: 'set_capex_threshold', title: 'CEO capex approval threshold', kind: 'setting', list_no: null, screen_id: 's_settings_money', route: '/settings/money', chapter: 'Ch 3', keeper_role_code: 9016, kind_code: 9714, sub_key: '', is_commercial: false, declared_rows: 1 },
  { key: 'set_retention', title: 'Vendor retention & release months', kind: 'setting', list_no: null, screen_id: 's_settings_money', route: '/settings/money', chapter: 'Ch 6', keeper_role_code: 9016, kind_code: 9715, sub_key: '', is_commercial: false, declared_rows: 1 },
  { key: 'set_boq_thresholds', title: 'BOQ variance thresholds', kind: 'setting', list_no: null, screen_id: 's_settings_money', route: '/settings/money', chapter: 'Ch 3', keeper_role_code: 9016, kind_code: 9733, sub_key: 'boq_thresholds', is_commercial: false, declared_rows: 1 },
  { key: 'set_gc_advance', title: 'GC early advance cap', kind: 'setting', list_no: null, screen_id: 's_settings_money', route: '/settings/money', chapter: 'Ch 2', keeper_role_code: 9016, kind_code: 9718, sub_key: '', is_commercial: false, declared_rows: 1 },
  { key: 'set_kaizen_window', title: 'Kaizen lookback window', kind: 'setting', list_no: null, screen_id: 's_settings_money', route: '/settings/money', chapter: 'Reports', keeper_role_code: 9016, kind_code: 9733, sub_key: 'kaizen_window', is_commercial: false, declared_rows: 1 },
  { key: 'set_health_rules', title: 'Programme health rules (counts only)', kind: 'setting', list_no: null, screen_id: 's_settings_money', route: '/settings/money', chapter: 'Reports', keeper_role_code: 9016, kind_code: 9733, sub_key: 'health_rules', is_commercial: false, declared_rows: 1 },
  { key: 'set_delay_reasons', title: 'Construction delay reasons (92xx)', kind: 'setting', list_no: null, screen_id: 's_settings_money', route: '/settings/money', chapter: 'Ch 4', keeper_role_code: 9003, kind_code: 9745, sub_key: '', is_commercial: false, declared_rows: null },
  { key: 'set_fitment_scale', title: 'TDD fitment score scale', kind: 'setting', list_no: null, screen_id: 's_settings_money', route: '/settings/money', chapter: 'Ch 1', keeper_role_code: 9003, kind_code: 9733, sub_key: 'fitment_scale', is_commercial: false, declared_rows: 3 },
  { key: 'set_vendor_points', title: 'Build vendor points config', kind: 'setting', list_no: null, screen_id: 's_settings_money', route: '/settings/money', chapter: 'Ch 4', keeper_role_code: 9003, kind_code: 9724, sub_key: '', is_commercial: false, declared_rows: 4 },
  { key: 'set_agency_points', title: 'Design agency points config', kind: 'setting', list_no: null, screen_id: 's_settings_money', route: '/settings/money', chapter: 'Ch 2', keeper_role_code: 9003, kind_code: 9723, sub_key: '', is_commercial: false, declared_rows: 4 },
  { key: 'set_upkeep_calendar', title: 'Live-store upkeep calendar', kind: 'setting', list_no: null, screen_id: 's_settings_upkeep', route: '/settings/upkeep', chapter: 'Ch 7', keeper_role_code: 9013, kind_code: 9717, sub_key: '', is_commercial: false, declared_rows: 1 },
  { key: 'set_qr_recheck', title: 'Periodic QR asset verification interval', kind: 'setting', list_no: null, screen_id: 's_settings_upkeep', route: '/settings/upkeep', chapter: 'Ch 7', keeper_role_code: 9013, kind_code: 9735, sub_key: 'qr_recheck', is_commercial: false, declared_rows: 1 },
  { key: 'set_repeat_fault', title: 'Repeat-fault detection window', kind: 'setting', list_no: null, screen_id: 's_settings_upkeep', route: '/settings/upkeep', chapter: 'Ch 7', keeper_role_code: 9013, kind_code: 9735, sub_key: 'repeat_fault', is_commercial: false, declared_rows: 1 },
  { key: 'set_paint_and_photos', title: 'Allowed paint shades & min photos', kind: 'setting', list_no: null, screen_id: 's_settings_upkeep', route: '/settings/upkeep', chapter: 'Ch 7', keeper_role_code: 9002, kind_code: 9735, sub_key: 'paint_and_photos', is_commercial: false, declared_rows: 1 },
  { key: 'set_carryover_config', title: 'Historical cutover (H16/H18) config', kind: 'setting', list_no: null, screen_id: 's_settings_home', route: '/settings', chapter: 'Shared', keeper_role_code: 9020, kind_code: 9730, sub_key: '', is_commercial: false, declared_rows: 2 },
] as const;

export const SCREEN_STEP_MAP: Readonly<Record<string, readonly string[]>> = {
  s_board: ['programme.plan_total', 'programme.site_to_retail', 'store.undo_close'],
  s_store: ['programme.plan_total', 'programme.site_to_retail', 'stage.design_total'],
  s_tasks: ['1.3', '1.4', '1.5', '1.6', '1.7', '2.1', '2.3', '3.6', '4.C', '4.D', '5.1', '5.2', '6.C', '7.A'],
  s_ch1_tdd_b: ['1.3'],
  s_ch1_tdd_c: ['1.4', '1.B'],
  s_ch1_blocker: ['1.5', '1.5.esc'],
  s_ch1_handover_conditions: ['1.6'],
  s_ch1_site_handover: ['1.7', '1.7.refused'],
  s_ch1_org_estimate: ['1.C'],
  s_ch2_sdr: ['2.1', '2.1.access', '2.A'],
  s_ch2_render: ['stage.design_total', '2.3', '2.3.esc'],
  s_ch2_pack: ['2.B', '2.F'],
  s_ch2_pack_review: ['2.G'],
  s_ch2_deviation: ['2.C', '2.D'],
  s_ch3_estimate: ['3.1', '3.2', '3.3', '3.B', '3.4'],
  s_ch3_proc_tracker: ['3.5', '3.6'],
  s_ch4_schedule: ['4.A', '4.B', '4.F', '4.G', '4.H', '4.I', '4.L'],
  s_ch4_today: ['4.C'],
  s_ch4_confirm_updates: ['4.D'],
  s_ch4_quality: ['4.B', '4.F', '4.G', '4.H', '4.I', '4.L'],
  s_ch4_delay: ['4.J'],
  s_ch5_takeover_admin: ['5.1'],
  s_ch5_takeover_retail: ['5.2'],
  s_ch5_walkthrough: ['5.3'],
  s_ch5_snag: ['5.A'],
  s_ch5_virtual_signoff: ['5.5'],
  s_ch5_golive: ['5.6', '5.C'],
  s_ch5_compliance: ['5.7'],
  s_ch6_final_bill: ['6.A', '6.C', '6.D'],
  s_ch6_over_po_approval: ['6.G'],
  s_ch6_handover_doc: ['6.H', '6.I'],
  s_ch6_asset_register: ['6.F'],
  s_ch7_visit_checklist: ['7.A'],
  s_ch7_action: ['7.B'],
  s_ch7_event: ['7.C', '7.D', '7.E'],
  s_ch7_service: ['7.F'],
  s_ch7_mod_request: ['7.H', '7.H.cost'],
  s_settings_rates: ['3.6'],
  s_settings_calendar: ['programme.plan_total', 'programme.site_to_retail', '1.5', '1.6', '3.6', '5.7', '6.F', '7.H'],
};

export const ALLOWED_REVIEW_SOURCE_LINKS: ReadonlySet<string> = new Set([
  'store_overview',
  'ch1_tdd_and_agreement',
  'ch2_design_and_deviations',
  'ch3_boq_and_pos',
  'ch4_schedule_and_delays',
  'ch5_takeover_and_golive',
  'ch6_final_bill_and_handover',
  'ch7_upkeep_and_assets',
  'lessons_learnt',
  'vendor_and_agency_scores',
]);

// ---------------------------------------------------------------------------
// Minimal deterministic OOXML .xlsx template generator (zero external deps)
// ---------------------------------------------------------------------------

function crc32Bytes(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i]!;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function xmlEscape(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colIndexToLetter(zeroBased: number): string {
  let n = zeroBased + 1;
  let letters = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

function buildWorksheetXml(
  headers: readonly string[],
  sampleRows?: readonly (readonly (string | number | boolean)[])[],
): string {
  const allRows: Array<readonly (string | number | boolean)[]> = [headers, ...(sampleRows ?? [])];
  const rowXmlParts: string[] = [];
  for (let r = 0; r < allRows.length; r += 1) {
    const row = allRows[r]!;
    const cells: string[] = [];
    for (let c = 0; c < row.length; c += 1) {
      const val = row[c];
      const ref = `${colIndexToLetter(c)}${r + 1}`;
      if (typeof val === 'number' && Number.isFinite(val)) {
        cells.push(`<c r="${ref}"><v>${val}</v></c>`);
      } else if (typeof val === 'boolean') {
        cells.push(`<c r="${ref}" t="b"><v>${val ? 1 : 0}</v></c>`);
      } else {
        cells.push(`<c r="${ref}" t="inlineStr"><is><t>${xmlEscape(String(val ?? ''))}</t></is></c>`);
      }
    }
    rowXmlParts.push(`<row r="${r + 1}">${cells.join('')}</row>`);
  }
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<sheetData>${rowXmlParts.join('')}</sheetData>` +
    '</worksheet>'
  );
}

function buildZipArchive(entries: ReadonlyArray<{ readonly name: string; readonly content: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const compressed = deflateRawSync(entry.content);
    const crc = crc32Bytes(entry.content);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(entry.content.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(entry.content.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

export interface XlsxTemplateSheetSpec {
  readonly name: string;
  readonly headers: readonly string[];
  readonly sampleRows?: readonly (readonly (string | number | boolean)[])[];
}

export function buildXlsxTemplateBuffer(sheets: readonly XlsxTemplateSheetSpec[]): Buffer {
  const safeSheets = sheets.length > 0 ? sheets : [{ name: 'Sheet1', headers: ['id'] }];
  const sheetOverrides = safeSheets
    .map(
      (_, idx) =>
        `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    )
    .join('');

  const contentTypesXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    sheetOverrides +
    '</Types>';

  const rootRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '</Relationships>';

  const wbSheetsXml = safeSheets
    .map(
      (s, idx) =>
        `<sheet name="${xmlEscape(s.name.slice(0, 31))}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`,
    )
    .join('');

  const workbookXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<sheets>${wbSheetsXml}</sheets>` +
    '</workbook>';

  const wbRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    safeSheets
      .map(
        (_, idx) =>
          `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`,
      )
      .join('') +
    '</Relationships>';

  const zipEntries: Array<{ name: string; content: Buffer }> = [
    { name: '[Content_Types].xml', content: Buffer.from(contentTypesXml, 'utf8') },
    { name: '_rels/.rels', content: Buffer.from(rootRelsXml, 'utf8') },
    { name: 'xl/workbook.xml', content: Buffer.from(workbookXml, 'utf8') },
    { name: 'xl/_rels/workbook.xml.rels', content: Buffer.from(wbRelsXml, 'utf8') },
  ];

  for (let i = 0; i < safeSheets.length; i += 1) {
    const spec = safeSheets[i]!;
    zipEntries.push({
      name: `xl/worksheets/sheet${i + 1}.xml`,
      content: Buffer.from(buildWorksheetXml(spec.headers, spec.sampleRows), 'utf8'),
    });
  }

  return buildZipArchive(zipEntries);
}

export function nowIstDateFallback(): IsoDate {
  return indiaDateFromInstant(new Date(Date.now() + 0 * INDIA_OFFSET_MS));
}
