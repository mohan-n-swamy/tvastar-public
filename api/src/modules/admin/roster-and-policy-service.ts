// rigor: small (leaf worker under repo-root .rigor.md)
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { Queryable } from '@tvastar/db';
import {
  AUDIT_ORIGIN_CODE,
  ROLE_SCOPE_KIND_CODE,
  executeStateTransition,
  invalidateRolePolicyCache,
  loadRolePolicies,
  pii,
  recordAuditEvent,
} from '@tvastar/db';
import {
  AI_FEATURE_KIND_EXCEL_LAYOUT_FALLBACK,
  AI_RUN_STATUS,
  AppError,
  NOTIFICATION_CHANNEL,
  OUTBOX_STATUS,
  PARSED_DOCUMENT_STATUS,
  PARSER_KIND,
  ROLE_CODE,
  ROLE_CODE_MAX,
  ROLE_CODE_MIN,
  TASK_STATUS,
  addCalendarDays,
  indiaDateFromInstant,
  indiaDateTimeToUtc,
  isRetiredCode,
  parsePeopleRosterWorkbook,
  type ActiveRoleDescriptor,
  type BigIntId,
  type ExtraFieldsMap,
  type PageInfo,
  type ParsedPeopleRosterRow,
} from '@tvastar/core';
import {
  assertFreshReauth,
  buildVersionConflictError,
  decodeCursor,
  emitTvastarChange,
  encodeCursor,
  fetchAllowedNextCodes,
  fetchStateAlias,
  hasAnyRole,
  hasRole,
  insertNotificationOutbox,
  mapTransitionErrorToAppError,
  toIsoDateString,
  toIsoUtc,
  toNullableIsoUtc,
  type ModuleDeps,
  type NormalizedIdentity,
  type WriteExecutionResult,
} from '../shell/store-spine-service.js';

// ---------------------------------------------------------------------------
// Hard Security Invariants for DB-driven role_policy (DM-W459, DM-W428, DM-W3)
// ---------------------------------------------------------------------------

// Outside and admin roles can NEVER hold commercial_allowed=true or all-store/zone scope
const OUTSIDE_OR_ADMIN_ROLE_CODES = new Set<number>([
  ROLE_CODE.DESIGN_AGENCY,
  ROLE_CODE.BUILD_VENDOR,
  ROLE_CODE.TOOL_ADMIN,
  ROLE_CODE.VENDOR_SITE_SUPERVISOR,
  ROLE_CODE.EXTERNAL_PARTY,
]);

const FORBIDDEN_SCREENS = new Set<string>(['s_ml_6']);
const FORBIDDEN_ACTION_RE = /(?:^|\.)(?:po_(?:number_)?pool|issue_po|ml\.6)(?:\.|$)/i;
const VALID_SCOPE_KIND_SET = new Set<number>(Object.values(ROLE_SCOPE_KIND_CODE));
const REQUIRED_TOOL_ADMIN_SCREENS = ['s_users', 's_settings_people'];
const REQUIRED_TOOL_ADMIN_ACTIONS = [
  'admin.user.upsert',
  'admin.user.disable',
  'admin.role_policy.save',
];

function assertToolAdmin(identity: NormalizedIdentity): void {
  if (!hasRole(identity, ROLE_CODE.TOOL_ADMIN)) {
    throw new AppError('FORBIDDEN_ROLE', 'Only Tool admin (9020) may perform this action.');
  }
}

function validateRolePolicyInvariants(input: {
  readonly role_code: number;
  readonly scope_kind_code: number;
  readonly commercial_allowed: boolean;
  readonly settings_keeper: boolean;
  readonly allowed_screens: readonly string[];
  readonly allowed_actions: readonly string[];
  readonly active?: boolean;
}): void {
  const fieldErrors: Array<{ field: string; reason: string }> = [];

  if (!Number.isInteger(input.role_code) || input.role_code < ROLE_CODE_MIN || input.role_code > ROLE_CODE_MAX) {
    fieldErrors.push({ field: 'role_code', reason: 'must be integer in 9001..9099' });
  }
  if (!VALID_SCOPE_KIND_SET.has(input.scope_kind_code)) {
    fieldErrors.push({ field: 'scope_kind_code', reason: 'must be integer in 9881..9888' });
  }

  // Hard invariant: outside & admin roles (9018..9022) NEVER commercial_allowed=true or scope 9881/9882
  if (OUTSIDE_OR_ADMIN_ROLE_CODES.has(input.role_code)) {
    if (input.commercial_allowed) {
      fieldErrors.push({
        field: 'commercial_allowed',
        reason: 'outside_or_admin_role_cannot_have_commercial_allowed',
      });
    }
    if (
      input.scope_kind_code === ROLE_SCOPE_KIND_CODE.all_stores ||
      input.scope_kind_code === ROLE_SCOPE_KIND_CODE.zone_or_city_or_all
    ) {
      fieldErrors.push({
        field: 'scope_kind_code',
        reason: 'outside_or_admin_role_cannot_have_all_or_zone_scope',
      });
    }
  }

  // Hard invariant: outside/no-store scope kinds (9886, 9887, 9888) NEVER commercial_allowed=true
  if (
    (input.scope_kind_code === ROLE_SCOPE_KIND_CODE.outside_agency_stores ||
      input.scope_kind_code === ROLE_SCOPE_KIND_CODE.outside_vendor_stores ||
      input.scope_kind_code === ROLE_SCOPE_KIND_CODE.no_store_scope) &&
    input.commercial_allowed
  ) {
    fieldErrors.push({
      field: 'commercial_allowed',
      reason: 'outside_or_no_store_scope_cannot_enable_commercial_allowed',
    });
  }

  // Tool admin (9020) stays isolated from business stores and cannot lock itself out
  if (input.role_code === ROLE_CODE.TOOL_ADMIN) {
    if (input.active === false) {
      fieldErrors.push({ field: 'active', reason: 'cannot_retire_tool_admin_role' });
    }
    if (input.scope_kind_code !== ROLE_SCOPE_KIND_CODE.no_store_scope) {
      fieldErrors.push({ field: 'scope_kind_code', reason: 'tool_admin_must_use_no_store_scope_9888' });
    }
    if (input.settings_keeper) {
      fieldErrors.push({ field: 'settings_keeper', reason: 'tool_admin_cannot_hold_business_settings_keeper' });
    }
    for (const reqScreen of REQUIRED_TOOL_ADMIN_SCREENS) {
      if (!input.allowed_screens.includes(reqScreen)) {
        fieldErrors.push({ field: 'allowed_screens', reason: `tool_admin_requires_${reqScreen}` });
      }
    }
    for (const reqAction of REQUIRED_TOOL_ADMIN_ACTIONS) {
      if (!input.allowed_actions.includes(reqAction)) {
        fieldErrors.push({ field: 'allowed_actions', reason: `tool_admin_requires_${reqAction}` });
      }
    }
  }

  // Retired List 6 & PO-issue/pool actions forbidden (DM-W428)
  for (const screen of input.allowed_screens) {
    if (FORBIDDEN_SCREENS.has(screen)) {
      fieldErrors.push({ field: 'allowed_screens', reason: `retired_screen_${screen}` });
    }
  }
  for (const action of input.allowed_actions) {
    if (FORBIDDEN_ACTION_RE.test(action)) {
      fieldErrors.push({ field: 'allowed_actions', reason: `retired_action_${action}` });
    }
  }

  if (fieldErrors.length > 0) {
    throw new AppError(
      'VALIDATION_FAILED',
      'Role policy violates security or domain invariants.',
      { details: { field_errors: fieldErrors } },
    );
  }
}

async function resolveToolAdminRecipientId(tx: Queryable): Promise<BigIntId> {
  const res = await tx.query<{ id: string }>(
    `SELECT u.id::text AS id
     FROM tvastar.app_user u
     JOIN tvastar.user_role_grant g
       ON g.user_id = u.id
      AND g.role_code = 9020
      AND g.revoked_at IS NULL
     WHERE u.active = true
     ORDER BY u.id ASC
     LIMIT 1`,
  );
  const row = res.rows[0];
  if (!row) {
    throw new AppError('DEPENDENCY_UNAVAILABLE', 'No active Tool admin user is configured.');
  }
  return row.id;
}

// ---------------------------------------------------------------------------
// 1. DB role_policy CRUD (DM-W459)
// ---------------------------------------------------------------------------

export async function listRolePolicies(
  tx: Queryable,
  identity: NormalizedIdentity,
): Promise<Record<string, unknown>[]> {
  if (!hasAnyRole(identity, [ROLE_CODE.TOOL_ADMIN, ROLE_CODE.PROJECT_HEAD, ROLE_CODE.CPO])) {
    throw new AppError('FORBIDDEN_ROLE', 'You do not have permission to inspect role policies.');
  }

  const res = await tx.query<{
    role_code: number | string;
    alias: string;
    meaning: string;
    active: boolean;
    scope_kind_code: number | string;
    scope_kind_alias: string;
    commercial_allowed: boolean;
    settings_keeper: boolean;
    allowed_screens: string[];
    allowed_actions: string[];
    extra_fields_json: ExtraFieldsMap;
    version: number | string;
    updated_at: Date | string;
    active_user_count: string;
  }>(
    `SELECT
       rp.role_code,
       sc.alias,
       sc.meaning,
       sc.active,
       rp.scope_kind_code,
       sk.alias AS scope_kind_alias,
       rp.commercial_allowed,
       rp.settings_keeper,
       rp.allowed_screens,
       rp.allowed_actions,
       rp.extra_fields_json,
       rp.version,
       rp.updated_at,
       (
         SELECT COUNT(DISTINCT g.user_id)::text
         FROM tvastar.user_role_grant g
         JOIN tvastar.app_user u ON u.id = g.user_id AND u.active = true
         WHERE g.role_code = rp.role_code
           AND g.revoked_at IS NULL
       ) AS active_user_count
     FROM tvastar.role_policy rp
     JOIN tvastar.state_codes sc ON sc.code = rp.role_code
     JOIN tvastar.state_codes sk ON sk.code = rp.scope_kind_code
     ORDER BY rp.role_code ASC`,
  );

  return res.rows.map((r) => ({
    role_code: Number(r.role_code),
    alias: r.alias,
    meaning: r.meaning,
    active: r.active,
    scope_kind_code: Number(r.scope_kind_code),
    scope_kind_alias: r.scope_kind_alias,
    commercial_allowed: r.commercial_allowed,
    settings_keeper: r.settings_keeper,
    allowed_screens: r.allowed_screens ?? [],
    allowed_actions: r.allowed_actions ?? [],
    extra_fields_json: r.extra_fields_json ?? {},
    version: Number(r.version),
    updated_at_utc: toIsoUtc(r.updated_at),
    active_user_count: Number(r.active_user_count),
  }));
}

export async function createRolePolicy(
  tx: Queryable,
  identity: NormalizedIdentity,
  input: {
    readonly role_code?: number;
    readonly alias: string;
    readonly meaning: string;
    readonly scope_kind_code: number;
    readonly commercial_allowed: boolean;
    readonly settings_keeper: boolean;
    readonly allowed_screens: readonly string[];
    readonly allowed_actions: readonly string[];
    readonly extra_fields_json?: ExtraFieldsMap;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertToolAdmin(identity);
  await assertFreshReauth(tx, identity, now);

  let targetCode = input.role_code;
  if (targetCode === undefined) {
    const maxRes = await tx.query<{ next_code: number | string }>(
      `SELECT GREATEST(COALESCE(MAX(code), 9025) + 1, 9026) AS next_code
       FROM tvastar.state_codes
       WHERE code BETWEEN 9001 AND 9099`,
    );
    targetCode = Number(maxRes.rows[0]?.next_code ?? 9026);
    if (targetCode > ROLE_CODE_MAX) {
      throw new AppError('GUARD_FAILED', 'No free role codes remain in 9001..9099.', {
        details: {
          blocked_by: {
            guard_key: 'role_code_range_9001_9099',
            subject_table: 'role_policy',
            subject_id: null,
            holder_role_code: ROLE_CODE.TOOL_ADMIN,
            holder_role_alias: 'Tool admin',
            holder_name: null,
          },
        },
      });
    }
  }

  const dedupedScreens = [...new Set(input.allowed_screens)].sort();
  const dedupedActions = [...new Set(input.allowed_actions)].sort();

  validateRolePolicyInvariants({
    role_code: targetCode,
    scope_kind_code: input.scope_kind_code,
    commercial_allowed: input.commercial_allowed,
    settings_keeper: input.settings_keeper,
    allowed_screens: dedupedScreens,
    allowed_actions: dedupedActions,
    active: true,
  });

  const existingCode = await tx.query<{ code: number }>(
    `SELECT code FROM tvastar.state_codes WHERE code = $1::smallint`,
    [targetCode],
  );
  if (existingCode.rows.length > 0) {
    throw new AppError('DUPLICATE_CONFLICT', `Role code ${targetCode} already exists.`);
  }

  await tx.query(
    `INSERT INTO tvastar.state_codes (code, vocabulary, alias, meaning, sort_order, active, effective_from)
     VALUES ($1::smallint, 'role', $2::text, $3::text, $1::int, true, $4::timestamptz)`,
    [targetCode, input.alias.trim(), input.meaning.trim(), now.toISOString()],
  );

  await tx.query(
    `INSERT INTO tvastar.role_policy (
       role_code,
       scope_kind_code,
       commercial_allowed,
       settings_keeper,
       allowed_screens,
       allowed_actions,
       extra_fields_json,
       version,
       updated_at
     )
     VALUES ($1::smallint, $2::smallint, $3::boolean, $4::boolean, $5::text[], $6::text[], $7::jsonb, 1, $8::timestamptz)`,
    [
      targetCode,
      input.scope_kind_code,
      input.commercial_allowed,
      input.settings_keeper,
      dedupedScreens,
      dedupedActions,
      JSON.stringify(input.extra_fields_json ?? {}),
      now.toISOString(),
    ],
  );

  const auditEventId = await recordAuditEvent(tx, {
    storeId: null,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9912,
    subjectTable: 'role_policy',
    subjectId: String(targetCode),
    delta: {
      after: {
        role_code: targetCode,
        scope_kind_code: input.scope_kind_code,
        commercial_allowed: input.commercial_allowed,
        settings_keeper: input.settings_keeper,
        screen_count: dedupedScreens.length,
        action_count: dedupedActions.length,
        version: 1,
      },
    },
    effectiveAt: now,
  });

  await emitTvastarChange(tx, {
    entity: 'role_policy',
    role_code: targetCode,
    action: 'created',
    version: 1,
  });

  return {
    httpStatus: 201,
    etag: 'W/"v1"',
    afterCommit: () => {
      invalidateRolePolicyCache();
    },
    data: {
      role_code: targetCode,
      alias: input.alias.trim(),
      meaning: input.meaning.trim(),
      active: true,
      scope_kind_code: input.scope_kind_code,
      commercial_allowed: input.commercial_allowed,
      settings_keeper: input.settings_keeper,
      allowed_screens: dedupedScreens,
      allowed_actions: dedupedActions,
      extra_fields_json: input.extra_fields_json ?? {},
      version: 1,
      updated_at_utc: now.toISOString(),
    },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: 1,
      next_holder: null,
    },
  };
}

export async function saveRolePolicy(
  tx: Queryable,
  identity: NormalizedIdentity,
  roleCode: number,
  input: {
    readonly expected_version: number;
    readonly alias?: string;
    readonly meaning?: string;
    readonly active?: boolean;
    readonly scope_kind_code?: number;
    readonly commercial_allowed?: boolean;
    readonly settings_keeper?: boolean;
    readonly allowed_screens?: readonly string[];
    readonly allowed_actions?: readonly string[];
    readonly extra_fields_json?: ExtraFieldsMap;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertToolAdmin(identity);
  await assertFreshReauth(tx, identity, now);

  const curRes = await tx.query<{
    role_code: number | string;
    alias: string;
    meaning: string;
    active: boolean;
    scope_kind_code: number | string;
    commercial_allowed: boolean;
    settings_keeper: boolean;
    allowed_screens: string[];
    allowed_actions: string[];
    extra_fields_json: ExtraFieldsMap;
    version: number | string;
    updated_at: Date | string;
  }>(
    `SELECT
       rp.role_code,
       sc.alias,
       sc.meaning,
       sc.active,
       rp.scope_kind_code,
       rp.commercial_allowed,
       rp.settings_keeper,
       rp.allowed_screens,
       rp.allowed_actions,
       rp.extra_fields_json,
       rp.version,
       rp.updated_at
     FROM tvastar.role_policy rp
     JOIN tvastar.state_codes sc ON sc.code = rp.role_code
     WHERE rp.role_code = $1::smallint
     FOR UPDATE OF rp`,
    [roleCode],
  );
  const cur = curRes.rows[0];
  if (!cur) {
    throw new AppError('NOT_FOUND', `Role policy ${roleCode} not found.`);
  }

  const currentVersion = Number(cur.version);
  if (currentVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion,
      currentStatusCode: roleCode,
      currentStatusAlias: cur.alias,
      updatedAtUtc: toIsoUtc(cur.updated_at),
    });
  }

  const nextAlias = input.alias !== undefined ? input.alias.trim() : cur.alias;
  const nextMeaning = input.meaning !== undefined ? input.meaning.trim() : cur.meaning;
  const nextActive = input.active !== undefined ? input.active : cur.active;
  const nextScopeKind =
    input.scope_kind_code !== undefined ? input.scope_kind_code : Number(cur.scope_kind_code);
  const nextCommercial =
    input.commercial_allowed !== undefined ? input.commercial_allowed : cur.commercial_allowed;
  const nextSettingsKeeper =
    input.settings_keeper !== undefined ? input.settings_keeper : cur.settings_keeper;
  const nextScreens =
    input.allowed_screens !== undefined
      ? [...new Set(input.allowed_screens)].sort()
      : [...(cur.allowed_screens ?? [])];
  const nextActions =
    input.allowed_actions !== undefined
      ? [...new Set(input.allowed_actions)].sort()
      : [...(cur.allowed_actions ?? [])];
  const nextExtra =
    input.extra_fields_json !== undefined ? input.extra_fields_json : (cur.extra_fields_json ?? {});

  validateRolePolicyInvariants({
    role_code: roleCode,
    scope_kind_code: nextScopeKind,
    commercial_allowed: nextCommercial,
    settings_keeper: nextSettingsKeeper,
    allowed_screens: nextScreens,
    allowed_actions: nextActions,
    active: nextActive,
  });

  if (nextAlias !== cur.alias || nextMeaning !== cur.meaning || nextActive !== cur.active) {
    await tx.query(
      `UPDATE tvastar.state_codes
       SET alias = $1::text,
           meaning = $2::text,
           active = $3::boolean
       WHERE code = $4::smallint`,
      [nextAlias, nextMeaning, nextActive, roleCode],
    );
  }

  const updRes = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.role_policy
     SET scope_kind_code = $1::smallint,
         commercial_allowed = $2::boolean,
         settings_keeper = $3::boolean,
         allowed_screens = $4::text[],
         allowed_actions = $5::text[],
         extra_fields_json = $6::jsonb,
         version = version + 1,
         updated_at = $7::timestamptz
     WHERE role_code = $8::smallint
     RETURNING version`,
    [
      nextScopeKind,
      nextCommercial,
      nextSettingsKeeper,
      nextScreens,
      nextActions,
      JSON.stringify(nextExtra),
      now.toISOString(),
      roleCode,
    ],
  );
  const nextVersion = Number(updRes.rows[0]?.version ?? currentVersion + 1);

  const auditEventId = await recordAuditEvent(tx, {
    storeId: null,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9912,
    subjectTable: 'role_policy',
    subjectId: String(roleCode),
    delta: {
      before: {
        scope_kind_code: Number(cur.scope_kind_code),
        commercial_allowed: cur.commercial_allowed,
        settings_keeper: cur.settings_keeper,
        active: cur.active,
        version: currentVersion,
      },
      after: {
        scope_kind_code: nextScopeKind,
        commercial_allowed: nextCommercial,
        settings_keeper: nextSettingsKeeper,
        active: nextActive,
        screen_count: nextScreens.length,
        action_count: nextActions.length,
        version: nextVersion,
      },
    },
    effectiveAt: now,
  });

  await emitTvastarChange(tx, {
    entity: 'role_policy',
    role_code: roleCode,
    action: 'updated',
    version: nextVersion,
  });

  return {
    etag: `W/"v${nextVersion}"`,
    afterCommit: () => {
      invalidateRolePolicyCache();
    },
    data: {
      role_code: roleCode,
      alias: nextAlias,
      meaning: nextMeaning,
      active: nextActive,
      scope_kind_code: nextScopeKind,
      commercial_allowed: nextCommercial,
      settings_keeper: nextSettingsKeeper,
      allowed_screens: nextScreens,
      allowed_actions: nextActions,
      extra_fields_json: nextExtra,
      version: nextVersion,
      updated_at_utc: now.toISOString(),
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
// 2. s_users / s_settings_people — Users CRUD, Grants, Pending Transfers
// ---------------------------------------------------------------------------

export interface ListAdminUsersQuery {
  readonly active?: boolean;
  readonly is_outside?: boolean;
  readonly role_code?: number;
  readonly zone_id?: BigIntId;
  readonly city_id?: BigIntId;
  readonly cluster_id?: BigIntId;
  readonly search?: string;
  readonly cursor?: string;
  readonly limit: number;
}

interface IdCursor {
  readonly id: string;
}

function isIdCursor(obj: Record<string, unknown>): obj is Record<string, unknown> & IdCursor {
  return typeof obj['id'] === 'string' && /^[1-9]\d*$/.test(obj['id']);
}

export interface RoleGrantInput {
  readonly role_code: number;
  readonly zone_id?: BigIntId | null;
  readonly city_id?: BigIntId | null;
  readonly cluster_id?: BigIntId | null;
}

async function assertRolesActiveInDb(
  tx: Queryable,
  grants: readonly RoleGrantInput[],
  isOutside: boolean,
): Promise<void> {
  const policies = await loadRolePolicies(tx, { bypassCache: true });
  const fieldErrors: Array<{ field: string; reason: string }> = [];

  for (let i = 0; i < grants.length; i++) {
    const g = grants[i]!;
    const policy = policies.get(g.role_code);
    if (!policy) {
      fieldErrors.push({ field: `grants.${i}.role_code`, reason: `inactive_or_unknown_role_${g.role_code}` });
      continue;
    }
    const roleIsOutside =
      policy.scopeKindCode === ROLE_SCOPE_KIND_CODE.outside_agency_stores ||
      policy.scopeKindCode === ROLE_SCOPE_KIND_CODE.outside_vendor_stores;
    if (isOutside && !roleIsOutside && g.role_code !== ROLE_CODE.EXTERNAL_PARTY) {
      fieldErrors.push({
        field: `grants.${i}.role_code`,
        reason: 'outside_user_cannot_hold_internal_role',
      });
    }
    if (!isOutside && roleIsOutside) {
      fieldErrors.push({
        field: `grants.${i}.role_code`,
        reason: 'internal_user_cannot_hold_outside_vendor_or_agency_role',
      });
    }
  }

  if (fieldErrors.length > 0) {
    throw new AppError('VALIDATION_FAILED', 'One or more role grants violate active role policy.', {
      details: { field_errors: fieldErrors },
    });
  }
}

async function assertNotRemovingLastToolAdmin(
  tx: Queryable,
  targetUserId: BigIntId,
  willStillHaveToolAdmin: boolean,
): Promise<void> {
  if (willStillHaveToolAdmin) return;
  const countRes = await tx.query<{ cnt: string }>(
    `SELECT COUNT(DISTINCT u.id)::text AS cnt
     FROM tvastar.app_user u
     JOIN tvastar.user_role_grant g
       ON g.user_id = u.id
      AND g.role_code = 9020
      AND g.revoked_at IS NULL
     WHERE u.active = true
       AND u.id <> $1::bigint`,
    [targetUserId],
  );
  if (Number(countRes.rows[0]?.cnt ?? 0) < 1) {
    throw new AppError(
      'GUARD_FAILED',
      'Cannot disable or remove Tool admin role from the last active Tool admin.',
      {
        details: {
          blocked_by: {
            guard_key: 'last_active_tool_admin',
            subject_table: 'app_user',
            subject_id: targetUserId,
            holder_role_code: ROLE_CODE.TOOL_ADMIN,
            holder_role_alias: 'Tool admin',
            holder_name: null,
          },
        },
      },
    );
  }
}

export async function listAdminUsers(
  tx: Queryable,
  identity: NormalizedIdentity,
  query: ListAdminUsersQuery,
): Promise<{
  readonly items: Record<string, unknown>[];
  readonly page: PageInfo;
  readonly pending_transfers: Record<string, unknown>[];
}> {
  if (!hasAnyRole(identity, [ROLE_CODE.TOOL_ADMIN, ROLE_CODE.PROJECT_HEAD, ROLE_CODE.CPO])) {
    throw new AppError('FORBIDDEN_ROLE', 'You do not have permission to view the user directory.');
  }

  const cursor = decodeCursor(query.cursor, isIdCursor);
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (query.active !== undefined) {
    params.push(query.active);
    conditions.push(`u.active = $${params.length}::boolean`);
  }
  if (query.is_outside !== undefined) {
    params.push(query.is_outside);
    conditions.push(`u.is_outside = $${params.length}::boolean`);
  }
  if (query.role_code !== undefined) {
    params.push(query.role_code);
    conditions.push(
      `EXISTS (
         SELECT 1 FROM tvastar.user_role_grant g
         WHERE g.user_id = u.id
           AND g.revoked_at IS NULL
           AND g.role_code = $${params.length}::smallint
       )`,
    );
  }
  if (query.zone_id) {
    params.push(query.zone_id);
    conditions.push(
      `EXISTS (
         SELECT 1 FROM tvastar.user_role_grant g
         WHERE g.user_id = u.id
           AND g.revoked_at IS NULL
           AND g.zone_id = $${params.length}::bigint
       )`,
    );
  }
  if (query.city_id) {
    params.push(query.city_id);
    conditions.push(
      `EXISTS (
         SELECT 1 FROM tvastar.user_role_grant g
         WHERE g.user_id = u.id
           AND g.revoked_at IS NULL
           AND g.city_id = $${params.length}::bigint
       )`,
    );
  }
  if (query.cluster_id) {
    params.push(query.cluster_id);
    conditions.push(
      `EXISTS (
         SELECT 1 FROM tvastar.user_role_grant g
         WHERE g.user_id = u.id
           AND g.revoked_at IS NULL
           AND g.cluster_id = $${params.length}::bigint
       )`,
    );
  }
  if (query.search && query.search.trim().length > 0) {
    params.push(`%${query.search.trim().toLowerCase()}%`);
    conditions.push(`(u.email_ci LIKE $${params.length}::text OR lower(u.display_name) LIKE $${params.length}::text)`);
  }
  if (cursor !== null) {
    params.push(cursor.id);
    conditions.push(`u.id > $${params.length}::bigint`);
  }

  params.push(query.limit + 1);
  const limitParam = params.length;
  const whereSql = conditions.length > 0 ? conditions.join(' AND ') : 'true';

  const usersRes = await tx.query<{
    id: string;
    email_ci: string;
    display_name: string;
    phone: string | null;
    is_outside: boolean;
    vendor_company_id: string | null;
    vendor_legal_name: string | null;
    reporting_manager_id: string | null;
    reporting_manager_name: string | null;
    ooo_active: boolean;
    ooo_from: Date | string | null;
    ooo_until: Date | string | null;
    locked_until: Date | string | null;
    active: boolean;
    last_login_at: Date | string | null;
    extra_fields_json: ExtraFieldsMap;
    version: number | string;
    created_at: Date | string;
    deactivated_at: Date | string | null;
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
       u.ooo_active,
       u.ooo_from,
       u.ooo_until,
       u.locked_until,
       u.active,
       u.last_login_at,
       u.extra_fields_json,
       u.version,
       u.created_at,
       u.deactivated_at
     FROM tvastar.app_user u
     LEFT JOIN tvastar.vendor_company vc ON vc.id = u.vendor_company_id
     LEFT JOIN tvastar.app_user mgr ON mgr.id = u.reporting_manager_id
     WHERE ${whereSql}
     ORDER BY u.id ASC
     LIMIT $${limitParam}::int`,
    params,
  );

  const hasMore = usersRes.rows.length > query.limit;
  const pageRows = hasMore ? usersRes.rows.slice(0, query.limit) : usersRes.rows;
  const userIds = pageRows.map((r) => r.id);

  const grantsByUser = new Map<string, Record<string, unknown>[]>();
  if (userIds.length > 0) {
    const grantsRes = await tx.query<{
      id: string;
      user_id: string;
      role_code: number | string;
      role_alias: string;
      zone_id: string | null;
      zone_code: string | null;
      city_id: string | null;
      city_code: string | null;
      cluster_id: string | null;
      cluster_code: string | null;
      granted_at: Date | string;
    }>(
      `SELECT
         g.id::text AS id,
         g.user_id::text AS user_id,
         g.role_code,
         sc.alias AS role_alias,
         g.zone_id::text AS zone_id,
         z.zone_code,
         g.city_id::text AS city_id,
         c.city_code,
         g.cluster_id::text AS cluster_id,
         cl.cluster_code,
         g.granted_at
       FROM tvastar.user_role_grant g
       JOIN tvastar.state_codes sc ON sc.code = g.role_code
       LEFT JOIN tvastar.zone z ON z.id = g.zone_id
       LEFT JOIN tvastar.city c ON c.id = g.city_id
       LEFT JOIN tvastar.cluster cl ON cl.id = g.cluster_id
       WHERE g.user_id = ANY($1::bigint[])
         AND g.revoked_at IS NULL
       ORDER BY g.role_code ASC, g.id ASC`,
      [userIds],
    );
    for (const g of grantsRes.rows) {
      const list = grantsByUser.get(g.user_id) ?? [];
      list.push({
        id: g.id,
        role_code: Number(g.role_code),
        role_alias: g.role_alias,
        zone_id: g.zone_id,
        zone_code: g.zone_code,
        city_id: g.city_id,
        city_code: g.city_code,
        cluster_id: g.cluster_id,
        cluster_code: g.cluster_code,
        granted_at_utc: toIsoUtc(g.granted_at),
      });
      grantsByUser.set(g.user_id, list);
    }
  }

  const transfersRes = await tx.query<{
    id: string;
    from_user_id: string;
    from_user_name: string;
    to_user_id: string;
    to_user_name: string;
    role_code: number | string;
    role_alias: string;
    city_id: string | null;
    store_ids: string[];
    missing_grant_summary: string;
    reason: string;
    status_code: number | string;
    status_alias: string;
    version: number | string;
    created_at: Date | string;
  }>(
    `SELECT
       pt.id::text AS id,
       pt.from_user_id::text AS from_user_id,
       fu.display_name AS from_user_name,
       pt.to_user_id::text AS to_user_id,
       tu.display_name AS to_user_name,
       pt.role_code,
       rc.alias AS role_alias,
       pt.city_id::text AS city_id,
       pt.store_ids::text[] AS store_ids,
       pt.missing_grant_summary,
       pt.reason,
       pt.status_code,
       sc.alias AS status_alias,
       pt.version,
       pt.created_at
     FROM tvastar.pending_assignment_transfer pt
     JOIN tvastar.app_user fu ON fu.id = pt.from_user_id
     JOIN tvastar.app_user tu ON tu.id = pt.to_user_id
     JOIN tvastar.state_codes rc ON rc.code = pt.role_code
     JOIN tvastar.state_codes sc ON sc.code = pt.status_code
     WHERE pt.status_code = 7510
     ORDER BY pt.created_at ASC
     LIMIT 50`,
  );

  const lastRow = pageRows[pageRows.length - 1];
  return {
    items: pageRows.map((u) => ({
      id: u.id,
      email_ci: u.email_ci,
      display_name: u.display_name,
      phone: u.phone,
      is_outside: u.is_outside,
      vendor_company_id: u.vendor_company_id,
      vendor_legal_name: u.vendor_legal_name,
      reporting_manager_id: u.reporting_manager_id,
      reporting_manager_name: u.reporting_manager_name,
      ooo_active: u.ooo_active,
      ooo_from: toIsoDateString(u.ooo_from),
      ooo_until: toIsoDateString(u.ooo_until),
      locked_until_utc: toNullableIsoUtc(u.locked_until),
      active: u.active,
      last_login_at_utc: toNullableIsoUtc(u.last_login_at),
      extra_fields_json: u.extra_fields_json ?? {},
      grants: grantsByUser.get(u.id) ?? [],
      version: Number(u.version),
      created_at_utc: toIsoUtc(u.created_at),
      deactivated_at_utc: toNullableIsoUtc(u.deactivated_at),
    })),
    page: {
      limit: query.limit,
      has_more: hasMore,
      next_cursor: hasMore && lastRow ? encodeCursor({ id: lastRow.id }) : null,
    },
    pending_transfers: transfersRes.rows.map((pt) => ({
      id: pt.id,
      from_user_id: pt.from_user_id,
      from_user_name: pt.from_user_name,
      to_user_id: pt.to_user_id,
      to_user_name: pt.to_user_name,
      role_code: Number(pt.role_code),
      role_alias: pt.role_alias,
      city_id: pt.city_id,
      store_ids: pt.store_ids,
      missing_grant_summary: pt.missing_grant_summary,
      reason: pt.reason,
      status_code: Number(pt.status_code),
      status_alias: pt.status_alias,
      version: Number(pt.version),
      created_at_utc: toIsoUtc(pt.created_at),
    })),
  };
}

export async function createAdminUser(
  tx: Queryable,
  identity: NormalizedIdentity,
  input: {
    readonly email: string;
    readonly display_name: string;
    readonly phone?: string | null;
    readonly is_outside: boolean;
    readonly vendor_company_id?: BigIntId | null;
    readonly reporting_manager_id?: BigIntId | null;
    readonly grants: readonly RoleGrantInput[];
    readonly extra_fields_json?: ExtraFieldsMap;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertToolAdmin(identity);

  if (input.is_outside && !input.vendor_company_id) {
    throw new AppError('VALIDATION_FAILED', 'Outside users require a vendor_company_id.', {
      details: { field_errors: [{ field: 'vendor_company_id', reason: 'required_for_outside_user' }] },
    });
  }
  if (!input.is_outside && input.vendor_company_id) {
    throw new AppError('VALIDATION_FAILED', 'Internal staff users cannot belong to a vendor company.', {
      details: { field_errors: [{ field: 'vendor_company_id', reason: 'must_be_null_for_internal_user' }] },
    });
  }

  await assertRolesActiveInDb(tx, input.grants, input.is_outside);
  const emailCi = input.email.trim().toLowerCase();

  const dupRes = await tx.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.app_user WHERE email_ci = $1::text`,
    [emailCi],
  );
  if (dupRes.rows.length > 0) {
    throw new AppError('DUPLICATE_CONFLICT', 'A user account with this email already exists.');
  }

  const insRes = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.app_user (
       email_ci,
       display_name,
       phone,
       is_outside,
       vendor_company_id,
       reporting_manager_id,
       active,
       extra_fields_json
     )
     VALUES ($1::text, $2::text, $3::text, $4::boolean, $5::bigint, $6::bigint, true, $7::jsonb)
     RETURNING id::text AS id`,
    [
      emailCi,
      input.display_name.trim(),
      input.phone ?? null,
      input.is_outside,
      input.is_outside ? input.vendor_company_id! : null,
      input.reporting_manager_id ?? null,
      JSON.stringify(input.extra_fields_json ?? {}),
    ],
  );
  const userId = insRes.rows[0]!.id;

  for (const grant of input.grants) {
    await tx.query(
      `INSERT INTO tvastar.user_role_grant (user_id, role_code, zone_id, city_id, cluster_id, granted_by)
       VALUES ($1::bigint, $2::smallint, $3::bigint, $4::bigint, $5::bigint, $6::bigint)`,
      [
        userId,
        grant.role_code,
        grant.zone_id ?? null,
        grant.city_id ?? null,
        grant.cluster_id ?? null,
        identity.userId,
      ],
    );
  }

  const auditEventId = await recordAuditEvent(tx, {
    storeId: null,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9922,
    subjectTable: 'app_user',
    subjectId: userId,
    delta: {
      after: {
        user_id: userId,
        is_outside: input.is_outside,
        role_codes: [...new Set(input.grants.map((g) => g.role_code))].sort((a, b) => a - b),
        email_hash: pii(emailCi),
      },
    },
    effectiveAt: now,
  });

  await emitTvastarChange(tx, { entity: 'app_user', id: userId, action: 'created' });

  return {
    httpStatus: 201,
    etag: 'W/"v1"',
    data: {
      id: userId,
      email_ci: emailCi,
      display_name: input.display_name.trim(),
      is_outside: input.is_outside,
      vendor_company_id: input.is_outside ? input.vendor_company_id! : null,
      reporting_manager_id: input.reporting_manager_id ?? null,
      active: true,
      extra_fields_json: input.extra_fields_json ?? {},
      grants: input.grants,
      version: 1,
    },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: 1,
      next_holder: null,
    },
  };
}

export async function updateAdminUser(
  tx: Queryable,
  identity: NormalizedIdentity,
  userId: BigIntId,
  input: {
    readonly expected_version: number;
    readonly display_name?: string;
    readonly phone?: string | null;
    readonly reporting_manager_id?: BigIntId | null;
    readonly vendor_company_id?: BigIntId | null;
    readonly grants?: readonly RoleGrantInput[];
    readonly extra_fields_json?: ExtraFieldsMap;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertToolAdmin(identity);

  const curRes = await tx.query<{
    id: string;
    email_ci: string;
    display_name: string;
    phone: string | null;
    is_outside: boolean;
    vendor_company_id: string | null;
    reporting_manager_id: string | null;
    active: boolean;
    extra_fields_json: ExtraFieldsMap;
    version: number | string;
  }>(
    `SELECT
       id::text AS id,
       email_ci,
       display_name,
       phone,
       is_outside,
       vendor_company_id::text AS vendor_company_id,
       reporting_manager_id::text AS reporting_manager_id,
       active,
       extra_fields_json,
       version
     FROM tvastar.app_user
     WHERE id = $1::bigint
     FOR UPDATE`,
    [userId],
  );
  const cur = curRes.rows[0];
  if (!cur) {
    throw new AppError('NOT_FOUND', 'User not found.');
  }

  const currentVersion = Number(cur.version);
  if (currentVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion,
      currentStatusCode: null,
      currentStatusAlias: cur.active ? 'Active' : 'Disabled',
    });
  }

  if (input.reporting_manager_id === userId) {
    throw new AppError('VALIDATION_FAILED', 'A user cannot be their own reporting manager.', {
      details: { field_errors: [{ field: 'reporting_manager_id', reason: 'cannot_self_reference' }] },
    });
  }

  if (input.grants !== undefined) {
    await assertRolesActiveInDb(tx, input.grants, cur.is_outside);
    const keepsToolAdmin = input.grants.some((g) => g.role_code === ROLE_CODE.TOOL_ADMIN);
    await assertNotRemovingLastToolAdmin(tx, userId, keepsToolAdmin);

    await tx.query(
      `UPDATE tvastar.user_role_grant
       SET revoked_at = $1::timestamptz,
           version = version + 1
       WHERE user_id = $2::bigint
         AND revoked_at IS NULL`,
      [now.toISOString(), userId],
    );
    for (const g of input.grants) {
      await tx.query(
        `INSERT INTO tvastar.user_role_grant (user_id, role_code, zone_id, city_id, cluster_id, granted_by)
         VALUES ($1::bigint, $2::smallint, $3::bigint, $4::bigint, $5::bigint, $6::bigint)`,
        [userId, g.role_code, g.zone_id ?? null, g.city_id ?? null, g.cluster_id ?? null, identity.userId],
      );
    }
  }

  const nextDisplayName = input.display_name !== undefined ? input.display_name.trim() : cur.display_name;
  const nextPhone = input.phone !== undefined ? input.phone : cur.phone;
  const nextManager =
    input.reporting_manager_id !== undefined ? input.reporting_manager_id : cur.reporting_manager_id;
  const nextVendor =
    cur.is_outside && input.vendor_company_id !== undefined
      ? input.vendor_company_id
      : cur.vendor_company_id;
  const nextExtra =
    input.extra_fields_json !== undefined ? input.extra_fields_json : (cur.extra_fields_json ?? {});

  const updRes = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.app_user
     SET display_name = $1::text,
         phone = $2::text,
         reporting_manager_id = $3::bigint,
         vendor_company_id = $4::bigint,
         extra_fields_json = $5::jsonb,
         version = version + 1
     WHERE id = $6::bigint
     RETURNING version`,
    [nextDisplayName, nextPhone, nextManager, nextVendor, JSON.stringify(nextExtra), userId],
  );
  const nextVersion = Number(updRes.rows[0]?.version ?? currentVersion + 1);

  const auditEventId = await recordAuditEvent(tx, {
    storeId: null,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9922,
    subjectTable: 'app_user',
    subjectId: userId,
    delta: {
      before: { version: currentVersion, reporting_manager_id: cur.reporting_manager_id },
      after: {
        version: nextVersion,
        reporting_manager_id: nextManager,
        ...(input.grants !== undefined
          ? { role_codes: [...new Set(input.grants.map((g) => g.role_code))].sort((a, b) => a - b) }
          : {}),
      },
    },
    effectiveAt: now,
  });

  await emitTvastarChange(tx, { entity: 'app_user', id: userId, action: 'updated', version: nextVersion });

  return {
    etag: `W/"v${nextVersion}"`,
    data: {
      id: userId,
      email_ci: cur.email_ci,
      display_name: nextDisplayName,
      phone: nextPhone,
      is_outside: cur.is_outside,
      vendor_company_id: nextVendor,
      reporting_manager_id: nextManager,
      active: cur.active,
      extra_fields_json: nextExtra,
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

export async function supplyUserGrants(
  tx: Queryable,
  identity: NormalizedIdentity,
  userId: BigIntId,
  input: {
    readonly grants: readonly RoleGrantInput[];
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertToolAdmin(identity);

  const userRes = await tx.query<{ id: string; is_outside: boolean; active: boolean; version: number | string }>(
    `SELECT id::text AS id, is_outside, active, version
     FROM tvastar.app_user
     WHERE id = $1::bigint
     FOR UPDATE`,
    [userId],
  );
  const user = userRes.rows[0];
  if (!user) {
    throw new AppError('NOT_FOUND', 'User not found.');
  }
  if (!user.active) {
    throw new AppError('GUARD_FAILED', 'Cannot supply role grants to a deactivated user.', {
      details: {
        blocked_by: {
          guard_key: 'user_must_be_active',
          subject_table: 'app_user',
          subject_id: userId,
          holder_role_code: ROLE_CODE.TOOL_ADMIN,
          holder_role_alias: 'Tool admin',
          holder_name: null,
        },
      },
    });
  }

  await assertRolesActiveInDb(tx, input.grants, user.is_outside);

  let addedCount = 0;
  for (const g of input.grants) {
    const existsRes = await tx.query<{ id: string }>(
      `SELECT id::text AS id
       FROM tvastar.user_role_grant
       WHERE user_id = $1::bigint
         AND role_code = $2::smallint
         AND zone_id IS NOT DISTINCT FROM $3::bigint
         AND city_id IS NOT DISTINCT FROM $4::bigint
         AND cluster_id IS NOT DISTINCT FROM $5::bigint
         AND revoked_at IS NULL`,
      [userId, g.role_code, g.zone_id ?? null, g.city_id ?? null, g.cluster_id ?? null],
    );
    if (existsRes.rows.length === 0) {
      await tx.query(
        `INSERT INTO tvastar.user_role_grant (user_id, role_code, zone_id, city_id, cluster_id, granted_by)
         VALUES ($1::bigint, $2::smallint, $3::bigint, $4::bigint, $5::bigint, $6::bigint)`,
        [userId, g.role_code, g.zone_id ?? null, g.city_id ?? null, g.cluster_id ?? null, identity.userId],
      );
      addedCount += 1;
    }
  }

  const updUser = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.app_user SET version = version + 1 WHERE id = $1::bigint RETURNING version`,
    [userId],
  );
  const nextVersion = Number(updUser.rows[0]?.version ?? Number(user.version) + 1);

  const auditEventId = await recordAuditEvent(tx, {
    storeId: null,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9922,
    subjectTable: 'user_role_grant',
    subjectId: userId,
    delta: {
      after: {
        user_id: userId,
        added_count: addedCount,
        role_codes: [...new Set(input.grants.map((g) => g.role_code))].sort((a, b) => a - b),
      },
    },
    effectiveAt: now,
  });

  await emitTvastarChange(tx, { entity: 'user_role_grant', user_id: userId, added_count: addedCount });

  return {
    etag: `W/"v${nextVersion}"`,
    data: {
      user_id: userId,
      added_count: addedCount,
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

export async function decidePendingTransfer(
  tx: Queryable,
  identity: NormalizedIdentity,
  transferId: BigIntId,
  input: {
    readonly to_code: 7520 | 7530;
    readonly expected_version: number;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  const ptRes = await tx.query<{
    id: string;
    from_user_id: string;
    to_user_id: string;
    role_code: number | string;
    city_id: string | null;
    store_ids: string[];
    task_id: string;
    status_code: number | string;
    version: number | string;
  }>(
    `SELECT
       id::text AS id,
       from_user_id::text AS from_user_id,
       to_user_id::text AS to_user_id,
       role_code,
       city_id::text AS city_id,
       store_ids::text[] AS store_ids,
       task_id::text AS task_id,
       status_code,
       version
     FROM tvastar.pending_assignment_transfer
     WHERE id = $1::bigint
     FOR UPDATE`,
    [transferId],
  );
  const pt = ptRes.rows[0];
  if (!pt) {
    throw new AppError('NOT_FOUND', 'Pending assignment transfer not found.');
  }

  const currentVersion = Number(pt.version);
  const currentStatus = Number(pt.status_code);
  if (currentVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion,
      currentStatusCode: currentStatus,
      currentStatusAlias: await fetchStateAlias(tx, currentStatus),
    });
  }

  const targetRole = Number(pt.role_code);
  let grantsReady = false;
  if (input.to_code === 7520) {
    const grantRes = await tx.query<{ id: string }>(
      `SELECT g.id::text AS id
       FROM tvastar.user_role_grant g
       JOIN tvastar.app_user u ON u.id = g.user_id AND u.active = true
       WHERE g.user_id = $1::bigint
         AND g.role_code = $2::smallint
         AND g.revoked_at IS NULL
         AND ($3::bigint IS NULL OR g.city_id IS NULL OR g.city_id = $3::bigint)
       LIMIT 1`,
      [pt.to_user_id, targetRole, pt.city_id],
    );
    grantsReady = grantRes.rows.length > 0;
  }

  let auditEventId: string;
  try {
    const tr = await executeStateTransition(tx, {
      fromCode: currentStatus,
      toCode: input.to_code,
      roleCodes: identity.roleCodes,
      subjectTable: 'pending_assignment_transfer',
      subjectId: pt.id,
      storeId: null,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9972,
      effectiveAt: now,
      guardContext: {
        flags: { tool_admin_grants_ready: grantsReady },
      },
      delta: {
        before: { status_code: currentStatus },
        after: {
          status_code: input.to_code,
          role_code: targetRole,
          store_count: pt.store_ids.length,
        },
      },
    });
    auditEventId = tr.auditEventId;
  } catch (err) {
    const alias = await fetchStateAlias(tx, currentStatus);
    const allowed = await fetchAllowedNextCodes(tx, currentStatus, identity.roleCodes);
    mapTransitionErrorToAppError(err, {
      subjectTable: 'pending_assignment_transfer',
      subjectId: pt.id,
      currentVersion,
      currentStatusCode: currentStatus,
      currentStatusAlias: alias,
      allowedToCodes: allowed,
    });
  }

  if (input.to_code === 7520) {
    if (targetRole === ROLE_CODE.PM) {
      await tx.query(
        `UPDATE tvastar.store
         SET pm_user_id = $1::bigint,
             version = version + 1
         WHERE id = ANY($2::bigint[])
           AND pm_user_id = $3::bigint`,
        [pt.to_user_id, pt.store_ids, pt.from_user_id],
      );
    }
    await tx.query(
      `UPDATE tvastar.user_store_assignment
       SET revoked_at = $1::timestamptz,
           version = version + 1
       WHERE user_id = $2::bigint
         AND store_id = ANY($3::bigint[])
         AND role_code = $4::smallint
         AND revoked_at IS NULL`,
      [now.toISOString(), pt.from_user_id, pt.store_ids, targetRole],
    );
    for (const sid of pt.store_ids) {
      await tx.query(
        `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, assigned_by)
         SELECT $1::bigint, $2::bigint, $3::smallint, $4::bigint
         WHERE NOT EXISTS (
           SELECT 1 FROM tvastar.user_store_assignment
           WHERE user_id = $1::bigint
             AND store_id = $2::bigint
             AND role_code = $3::smallint
             AND revoked_at IS NULL
         )`,
        [pt.to_user_id, sid, targetRole, identity.userId],
      );
    }
    await tx.query(
      `UPDATE tvastar.task
       SET owner_user_id = $1::bigint,
           original_owner_user_id = $1::bigint,
           version = version + 1
       WHERE store_id = ANY($2::bigint[])
         AND owner_user_id = $3::bigint
         AND status_code IN (${TASK_STATUS.OPEN}, ${TASK_STATUS.OVERDUE})`,
      [pt.to_user_id, pt.store_ids, pt.from_user_id],
    );
  }

  const updPt = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.pending_assignment_transfer
     SET status_code = $1::smallint,
         completed_by = $2::bigint,
         completed_at = $3::timestamptz,
         version = version + 1
     WHERE id = $4::bigint
     RETURNING version`,
    [input.to_code, identity.userId, now.toISOString(), pt.id],
  );
  const nextVersion = Number(updPt.rows[0]?.version ?? currentVersion + 1);

  await tx.query(
    `UPDATE tvastar.task
     SET status_code = ${TASK_STATUS.COMPLETED},
         completed_by = $1::bigint,
         completed_at = $2::timestamptz,
         version = version + 1
     WHERE id = $3::bigint
       AND status_code IN (${TASK_STATUS.OPEN}, ${TASK_STATUS.OVERDUE})`,
    [identity.userId, now.toISOString(), pt.task_id],
  );

  await emitTvastarChange(tx, {
    entity: 'pending_assignment_transfer',
    id: pt.id,
    status_code: input.to_code,
  });

  return {
    etag: `W/"v${nextVersion}"`,
    data: {
      id: pt.id,
      status_code: input.to_code,
      status_alias: await fetchStateAlias(tx, input.to_code),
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

export async function disableAdminUser(
  tx: Queryable,
  identity: NormalizedIdentity,
  userId: BigIntId,
  input: { readonly expected_version: number },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertToolAdmin(identity);
  await assertFreshReauth(tx, identity, now);

  const curRes = await tx.query<{ id: string; active: boolean; version: number | string }>(
    `SELECT id::text AS id, active, version
     FROM tvastar.app_user
     WHERE id = $1::bigint
     FOR UPDATE`,
    [userId],
  );
  const cur = curRes.rows[0];
  if (!cur) {
    throw new AppError('NOT_FOUND', 'User not found.');
  }

  const currentVersion = Number(cur.version);
  if (currentVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion,
      currentStatusCode: null,
      currentStatusAlias: cur.active ? 'Active' : 'Disabled',
    });
  }

  await assertNotRemovingLastToolAdmin(tx, userId, false);

  const updRes = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.app_user
     SET active = false,
         deactivated_at = $1::timestamptz,
         ooo_active = false,
         version = version + 1
     WHERE id = $2::bigint
     RETURNING version`,
    [now.toISOString(), userId],
  );
  const nextVersion = Number(updRes.rows[0]?.version ?? currentVersion + 1);

  await tx.query(
    `UPDATE tvastar.auth_session
     SET revoked_at = $1::timestamptz
     WHERE user_id = $2::bigint AND revoked_at IS NULL`,
    [now.toISOString(), userId],
  );
  await tx.query(
    `UPDATE tvastar.user_push_token
     SET active = false, revoked_at = $1::timestamptz, updated_at = $1::timestamptz, version = version + 1
     WHERE user_id = $2::bigint AND revoked_at IS NULL`,
    [now.toISOString(), userId],
  );
  await tx.query(
    `UPDATE tvastar.pack_reader
     SET removed_at = $1::timestamptz, version = version + 1
     WHERE user_id = $2::bigint AND removed_at IS NULL`,
    [now.toISOString(), userId],
  );
  await tx.query(
    `UPDATE tvastar.fm_visit_delegation
     SET revoked_at = $1::timestamptz, revoked_by = $2::bigint, revoke_reason_code = 9598, version = version + 1
     WHERE store_mgr_user_id = $3::bigint AND revoked_at IS NULL`,
    [now.toISOString(), identity.userId, userId],
  );

  const auditEventId = await recordAuditEvent(tx, {
    storeId: null,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9914,
    subjectTable: 'app_user',
    subjectId: userId,
    delta: {
      reason_code: 'USER_DISABLED',
      before: { active: cur.active, version: currentVersion },
      after: { active: false, version: nextVersion },
    },
    effectiveAt: now,
  });

  await emitTvastarChange(tx, { entity: 'app_user', id: userId, action: 'disabled' });

  return {
    etag: `W/"v${nextVersion}"`,
    data: { id: userId, active: false, deactivated_at_utc: now.toISOString(), version: nextVersion },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: nextVersion,
      next_holder: null,
    },
  };
}

export async function revokeUserSessions(
  tx: Queryable,
  identity: NormalizedIdentity,
  userId: BigIntId,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertToolAdmin(identity);

  const userCheck = await tx.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.app_user WHERE id = $1::bigint`,
    [userId],
  );
  if (userCheck.rows.length === 0) {
    throw new AppError('NOT_FOUND', 'User not found.');
  }

  const sessRes = await tx.query<{ id: string }>(
    `UPDATE tvastar.auth_session
     SET revoked_at = $1::timestamptz
     WHERE user_id = $2::bigint AND revoked_at IS NULL
     RETURNING id::text AS id`,
    [now.toISOString(), userId],
  );
  await tx.query(
    `UPDATE tvastar.user_push_token
     SET active = false, revoked_at = $1::timestamptz, updated_at = $1::timestamptz, version = version + 1
     WHERE user_id = $2::bigint AND revoked_at IS NULL`,
    [now.toISOString(), userId],
  );

  const auditEventId = await recordAuditEvent(tx, {
    storeId: null,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9993,
    subjectTable: 'auth_session',
    subjectId: userId,
    delta: {
      reason_code: 'ADMIN_SESSION_REVOKE',
      row_count: sessRes.rows.length,
    },
    effectiveAt: now,
  });

  return {
    data: { user_id: userId, revoked_sessions: sessRes.rows.length },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: 1,
      next_holder: null,
    },
  };
}

export async function revokeUserStoreAccess(
  tx: Queryable,
  identity: NormalizedIdentity,
  userId: BigIntId,
  storeId: BigIntId,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertToolAdmin(identity);

  const userRes = await tx.query<{ id: string; is_outside: boolean }>(
    `SELECT id::text AS id, is_outside FROM tvastar.app_user WHERE id = $1::bigint`,
    [userId],
  );
  const user = userRes.rows[0];
  if (!user) {
    throw new AppError('NOT_FOUND', 'User not found.');
  }

  const revRes = await tx.query<{ id: string }>(
    `UPDATE tvastar.user_store_assignment
     SET revoked_at = $1::timestamptz, version = version + 1
     WHERE user_id = $2::bigint AND store_id = $3::bigint AND revoked_at IS NULL
     RETURNING id::text AS id`,
    [now.toISOString(), userId, storeId],
  );

  let sessionsRevoked = 0;
  if (user.is_outside) {
    const remRes = await tx.query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt
       FROM tvastar.user_store_assignment
       WHERE user_id = $1::bigint AND revoked_at IS NULL`,
      [userId],
    );
    if (Number(remRes.rows[0]?.cnt ?? 0) === 0) {
      const sRes = await tx.query<{ id: string }>(
        `UPDATE tvastar.auth_session
         SET revoked_at = $1::timestamptz
         WHERE user_id = $2::bigint AND revoked_at IS NULL
         RETURNING id::text AS id`,
        [now.toISOString(), userId],
      );
      sessionsRevoked = sRes.rows.length;
      await tx.query(
        `UPDATE tvastar.user_push_token
         SET active = false, revoked_at = $1::timestamptz, updated_at = $1::timestamptz, version = version + 1
         WHERE user_id = $2::bigint AND revoked_at IS NULL`,
        [now.toISOString(), userId],
      );
    }
  }

  const auditEventId = await recordAuditEvent(tx, {
    storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9914,
    subjectTable: 'user_store_assignment',
    subjectId: `${userId}:${storeId}`,
    delta: {
      reason_code: 'STORE_ACCESS_REVOKED',
      row_count: revRes.rows.length,
      meta: { sessions_revoked: sessionsRevoked },
    },
    effectiveAt: now,
  });

  await emitTvastarChange(tx, {
    entity: 'user_store_assignment',
    user_id: userId,
    store_id: storeId,
    action: 'revoked',
  });

  return {
    data: {
      user_id: userId,
      store_id: storeId,
      revoked_assignments: revRes.rows.length,
      sessions_revoked: sessionsRevoked,
    },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: 1,
      next_holder: null,
    },
  };
}

export async function recoverAdminUser(
  tx: Queryable,
  identity: NormalizedIdentity,
  deps: Pick<ModuleDeps, 'otpPepper'>,
  userId: BigIntId,
  input: {
    readonly action: 'unlock_otp' | 'rebind_google_sub' | 'change_external_email';
    readonly new_email?: string;
    readonly otp_code?: string;
    readonly expected_version: number;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertToolAdmin(identity);
  await assertFreshReauth(tx, identity, now);

  const curRes = await tx.query<{
    id: string;
    email_ci: string;
    is_outside: boolean;
    active: boolean;
    version: number | string;
  }>(
    `SELECT id::text AS id, email_ci, is_outside, active, version
     FROM tvastar.app_user
     WHERE id = $1::bigint
     FOR UPDATE`,
    [userId],
  );
  const cur = curRes.rows[0];
  if (!cur) {
    throw new AppError('NOT_FOUND', 'User not found.');
  }

  const currentVersion = Number(cur.version);
  if (currentVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion,
      currentStatusCode: null,
      currentStatusAlias: cur.active ? 'Active' : 'Disabled',
    });
  }

  if (input.action === 'unlock_otp') {
    const upd = await tx.query<{ version: number | string }>(
      `UPDATE tvastar.app_user
       SET locked_until = NULL,
           voided_otp_count = 0,
           failed_otp_window_at = NULL,
           version = version + 1
       WHERE id = $1::bigint
       RETURNING version`,
      [userId],
    );
    const nextVersion = Number(upd.rows[0]?.version ?? currentVersion + 1);
    const auditEventId = await recordAuditEvent(tx, {
      storeId: null,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9922,
      subjectTable: 'app_user',
      subjectId: userId,
      delta: { reason_code: 'RECOVER_UNLOCK_OTP', after: { version: nextVersion } },
      effectiveAt: now,
    });
    return {
      etag: `W/"v${nextVersion}"`,
      data: { user_id: userId, action: 'unlock_otp', unlocked: true, version: nextVersion },
      receipt: {
        receipt_id: auditEventId,
        received_at_utc: now.toISOString(),
        version: nextVersion,
        next_holder: null,
      },
    };
  }

  if (input.action === 'rebind_google_sub') {
    if (cur.is_outside) {
      throw new AppError('VALIDATION_FAILED', 'Outside accounts do not use Google sign-in.', {
        details: { field_errors: [{ field: 'action', reason: 'not_applicable_to_outside_user' }] },
      });
    }
    await tx.query(`DELETE FROM tvastar.user_google_identity WHERE user_id = $1::bigint`, [userId]);
    await tx.query(
      `UPDATE tvastar.auth_session SET revoked_at = $1::timestamptz WHERE user_id = $2::bigint AND revoked_at IS NULL`,
      [now.toISOString(), userId],
    );
    const upd = await tx.query<{ version: number | string }>(
      `UPDATE tvastar.app_user SET version = version + 1 WHERE id = $1::bigint RETURNING version`,
      [userId],
    );
    const nextVersion = Number(upd.rows[0]?.version ?? currentVersion + 1);
    const auditEventId = await recordAuditEvent(tx, {
      storeId: null,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9993,
      subjectTable: 'user_google_identity',
      subjectId: userId,
      delta: { reason_code: 'RECOVER_REBIND_GOOGLE_SUB', after: { version: nextVersion } },
      effectiveAt: now,
    });
    return {
      etag: `W/"v${nextVersion}"`,
      data: { user_id: userId, action: 'rebind_google_sub', rebound_ready: true, version: nextVersion },
      receipt: {
        receipt_id: auditEventId,
        received_at_utc: now.toISOString(),
        version: nextVersion,
        next_holder: null,
      },
    };
  }

  // change_external_email (requires OTP proof with purpose_code = 9496)
  if (!cur.is_outside) {
    throw new AppError('VALIDATION_FAILED', 'External email change applies only to outside accounts.', {
      details: { field_errors: [{ field: 'action', reason: 'internal_staff_email_is_google_managed' }] },
    });
  }
  const newEmailCi = input.new_email?.trim().toLowerCase() ?? '';
  const otpCode = input.otp_code?.trim() ?? '';
  if (!newEmailCi || !otpCode) {
    throw new AppError('VALIDATION_FAILED', 'new_email and otp_code are required for change_external_email.', {
      details: {
        field_errors: [
          ...(!newEmailCi ? [{ field: 'new_email', reason: 'required' }] : []),
          ...(!otpCode ? [{ field: 'otp_code', reason: 'required' }] : []),
        ],
      },
    });
  }

  const otpRes = await tx.query<{ id: string; code_hash: string; expires_at: Date | string }>(
    `SELECT id::text AS id, code_hash, expires_at
     FROM tvastar.auth_otp
     WHERE user_id = $1::bigint
       AND purpose_code = 9496
       AND target_email_ci = $2::text
       AND consumed_at IS NULL
     ORDER BY created_at DESC
     LIMIT 1
     FOR UPDATE`,
    [userId, newEmailCi],
  );
  const otpRow = otpRes.rows[0];
  if (!otpRow || new Date(otpRow.expires_at).getTime() < now.getTime()) {
    throw new AppError('GUARD_FAILED', 'No valid unexpired email-change OTP found for the target address.', {
      details: {
        blocked_by: {
          guard_key: 'email_change_otp_valid',
          subject_table: 'auth_otp',
          subject_id: userId,
          holder_role_code: ROLE_CODE.TOOL_ADMIN,
          holder_role_alias: 'Tool admin',
          holder_name: null,
        },
      },
    });
  }

  const pepper = deps.otpPepper ?? process.env['OTP_PEPPER'] ?? 'tvastar-dev-otp-pepper';
  const expectedHash = createHmac('sha256', pepper).update(otpCode, 'utf8').digest('hex');
  const aBuf = Buffer.from(expectedHash, 'hex');
  const bBuf = Buffer.from(otpRow.code_hash, 'hex');
  if (aBuf.length !== bBuf.length || !timingSafeEqual(aBuf, bBuf)) {
    await tx.query(`UPDATE tvastar.auth_otp SET attempts = attempts + 1 WHERE id = $1::bigint`, [otpRow.id]);
    throw new AppError('VALIDATION_FAILED', 'Invalid OTP code.', {
      details: { field_errors: [{ field: 'otp_code', reason: 'otp_mismatch' }] },
    });
  }

  await tx.query(`UPDATE tvastar.auth_otp SET consumed_at = $1::timestamptz WHERE id = $2::bigint`, [
    now.toISOString(),
    otpRow.id,
  ]);
  await tx.query(
    `UPDATE tvastar.auth_session SET revoked_at = $1::timestamptz WHERE user_id = $2::bigint AND revoked_at IS NULL`,
    [now.toISOString(), userId],
  );
  const upd = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.app_user
     SET email_ci = $1::text,
         locked_until = NULL,
         voided_otp_count = 0,
         version = version + 1
     WHERE id = $2::bigint
     RETURNING version`,
    [newEmailCi, userId],
  );
  const nextVersion = Number(upd.rows[0]?.version ?? currentVersion + 1);

  const auditEventId = await recordAuditEvent(tx, {
    storeId: null,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9922,
    subjectTable: 'app_user',
    subjectId: userId,
    delta: {
      reason_code: 'RECOVER_CHANGE_EXTERNAL_EMAIL',
      before: { email_hash: pii(cur.email_ci) },
      after: { email_hash: pii(newEmailCi), version: nextVersion },
    },
    effectiveAt: now,
  });

  return {
    etag: `W/"v${nextVersion}"`,
    data: { user_id: userId, action: 'change_external_email', email_ci: newEmailCi, version: nextVersion },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: nextVersion,
      next_holder: null,
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Bulk People Roster Excel Upload (9378, DM-W457, DM-W459)
// ---------------------------------------------------------------------------

async function loadActiveRoleDescriptors(tx: Queryable): Promise<ActiveRoleDescriptor[]> {
  const res = await tx.query<{
    role_code: number | string;
    alias: string;
    scope_kind_code: number | string;
    active: boolean;
  }>(
    `SELECT rp.role_code, sc.alias, rp.scope_kind_code, sc.active
     FROM tvastar.role_policy rp
     JOIN tvastar.state_codes sc ON sc.code = rp.role_code
     WHERE sc.active = true
     ORDER BY rp.role_code ASC`,
  );
  return res.rows.map((r) => {
    const scopeKind = Number(r.scope_kind_code);
    return {
      role_code: Number(r.role_code),
      alias: r.alias,
      is_outside:
        scopeKind === ROLE_SCOPE_KIND_CODE.outside_agency_stores ||
        scopeKind === ROLE_SCOPE_KIND_CODE.outside_vendor_stores,
      active: r.active,
    };
  });
}

export async function parsePeopleRoster(
  tx: Queryable,
  identity: NormalizedIdentity,
  deps: Pick<ModuleDeps, 'objectStore'>,
  input: {
    readonly file_id?: string;
    readonly file_base64?: string;
    readonly filename?: string;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertToolAdmin(identity);

  let fileId: string;
  let bytes: Buffer;
  let filename = input.filename?.trim() || 'people-roster.xlsx';

  if (input.file_id) {
    const blobRes = await tx.query<{
      id: string;
      sha256: string;
      size_bytes: string;
      original_filename: string;
      store_id: string | null;
      is_commercial: boolean;
    }>(
      `SELECT
         id::text AS id,
         sha256,
         size_bytes::text AS size_bytes,
         original_filename,
         store_id::text AS store_id,
         is_commercial
       FROM tvastar.file_blob
       WHERE id = $1::uuid
         AND store_id IS NULL
         AND is_commercial = false`,
      [input.file_id],
    );
    const blob = blobRes.rows[0];
    if (!blob) {
      throw new AppError('NOT_FOUND', 'Uploaded global roster file not found.');
    }
    if (!deps.objectStore) {
      throw new AppError('STORAGE_UNAVAILABLE', 'Object storage is not configured to read file_id.');
    }
    fileId = blob.id;
    filename = input.filename?.trim() || blob.original_filename;
    bytes = await deps.objectStore.getCommittedBuffer(blob.sha256, Number(blob.size_bytes));
  } else if (input.file_base64) {
    bytes = Buffer.from(input.file_base64, 'base64');
    if (bytes.length === 0) {
      throw new AppError('VALIDATION_FAILED', 'Uploaded roster file is empty.', {
        details: { field_errors: [{ field: 'file_base64', reason: 'empty_file' }] },
      });
    }
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    if (deps.objectStore) {
      await deps.objectStore.putCommittedBuffer(sha256, bytes);
    }
    const mime = filename.toLowerCase().endsWith('.csv')
      ? 'text/csv'
      : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const blobIns = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.file_blob (
         sha256, mime, size_bytes, original_filename, artifact_kind_code,
         capture_source_code, store_id, is_commercial, uploaded_by, received_at
       )
       VALUES ($1::text, $2::text, $3::bigint, $4::text, 9378, 9302, NULL, false, $5::bigint, $6::timestamptz)
       RETURNING id::text AS id`,
      [sha256, mime, bytes.length, filename.slice(0, 180), identity.userId, now.toISOString()],
    );
    fileId = blobIns.rows[0]!.id;
  } else {
    throw new AppError('VALIDATION_FAILED', 'Provide either file_id or file_base64 for roster upload.', {
      details: { field_errors: [{ field: 'file_id', reason: 'file_id_or_file_base64_required' }] },
    });
  }

  const activeRoles = await loadActiveRoleDescriptors(tx);
  const parsed = parsePeopleRosterWorkbook(bytes, { filename, activeRoles });

  if (parsed.status === 'validation_failed') {
    throw new AppError('VALIDATION_FAILED', parsed.message, {
      details: {
        field_errors: parsed.field_errors.map((e) => ({
          field: e.field,
          reason: e.reason,
          ...(e.row !== undefined ? { row: e.row } : {}),
        })),
      },
    });
  }

  // Unmatched headers -> queue Haiku 9820/9858 layout fallback in DB (worker executes Bedrock, A1/DM-W457)
  if (parsed.status === 'needs_ai_layout_fallback') {
    const profileArn =
      process.env['BEDROCK_HAIKU_PROFILE_ARN']?.trim() || 'pending-worker-haiku-profile';
    const aiIns = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.ai_run (
         store_id, feature_kind_code, bedrock_profile_arn, prompt_version,
         status_code, compared_against_json, raw_response_json, created_by, started_at
       )
       VALUES (
         NULL, $1::smallint, $2::text, 'excel-layout-v1',
         $3::smallint, $4::jsonb, '{}'::jsonb, $5::bigint, $6::timestamptz
       )
       RETURNING id::text AS id`,
      [
        AI_FEATURE_KIND_EXCEL_LAYOUT_FALLBACK,
        profileArn,
        AI_RUN_STATUS.RUNNING,
        JSON.stringify({ document_kind_code: 9378, filename }),
        identity.userId,
        now.toISOString(),
      ],
    );
    const aiRunId = aiIns.rows[0]!.id;

    const pdIns = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.parsed_document (
         store_id, file_id, document_kind_code, is_commercial,
         parser_kind_code, ai_run_id, status_code, extracted_json
       )
       VALUES (
         NULL, $1::uuid, 9378, false,
         $2::smallint, $3::bigint, $4::smallint, $5::jsonb
       )
       RETURNING id::text AS id`,
      [
        fileId,
        PARSER_KIND.BEDROCK_HAIKU,
        aiRunId,
        PARSED_DOCUMENT_STATUS.QUEUED,
        JSON.stringify({ fallback_sample: parsed }),
      ],
    );
    const parsedDocId = pdIns.rows[0]!.id;

    const auditEventId = await recordAuditEvent(tx, {
      storeId: null,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9978,
      subjectTable: 'parsed_document',
      subjectId: parsedDocId,
      fromCode: 0,
      toCode: PARSED_DOCUMENT_STATUS.QUEUED,
      delta: {
        after: {
          status_code: PARSED_DOCUMENT_STATUS.QUEUED,
          parser_kind_code: PARSER_KIND.BEDROCK_HAIKU,
          ai_run_id: aiRunId,
        },
      },
      effectiveAt: now,
    });

    await emitTvastarChange(tx, {
      entity: 'parsed_document',
      id: parsedDocId,
      document_kind_code: 9378,
      status_code: PARSED_DOCUMENT_STATUS.QUEUED,
    });

    return {
      httpStatus: 202,
      etag: 'W/"v1"',
      data: {
        parsed_document_id: parsedDocId,
        file_id: fileId,
        ai_run_id: aiRunId,
        document_kind_code: 9378,
        parser_kind_code: PARSER_KIND.BEDROCK_HAIKU,
        status_code: PARSED_DOCUMENT_STATUS.QUEUED,
        status_alias: await fetchStateAlias(tx, PARSED_DOCUMENT_STATUS.QUEUED),
        version: 1,
      },
      receipt: {
        receipt_id: auditEventId,
        received_at_utc: now.toISOString(),
        version: 1,
        next_holder: null,
      },
    };
  }

  // Deterministic parse succeeded -> insert parsed_document in 8720 Awaiting human confirmation
  const pdIns = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.parsed_document (
       store_id, file_id, document_kind_code, is_commercial,
       parser_kind_code, ai_run_id, status_code, extracted_json
     )
     VALUES (
       NULL, $1::uuid, 9378, false,
       $2::smallint, NULL, $3::smallint, $4::jsonb
     )
     RETURNING id::text AS id`,
    [
      fileId,
      PARSER_KIND.DETERMINISTIC_EXCEL,
      PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
      JSON.stringify({
        workbook_format: parsed.workbook_format,
        extra_columns: parsed.extra_columns,
        rows: parsed.rows,
      }),
    ],
  );
  const parsedDocId = pdIns.rows[0]!.id;

  const auditEventId = await recordAuditEvent(tx, {
    storeId: null,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9915,
    subjectTable: 'parsed_document',
    subjectId: parsedDocId,
    fromCode: 0,
    toCode: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
    delta: {
      row_count: parsed.rows.length,
      after: {
        status_code: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
        parser_kind_code: PARSER_KIND.DETERMINISTIC_EXCEL,
      },
    },
    effectiveAt: now,
  });

  return {
    httpStatus: 201,
    etag: 'W/"v1"',
    data: {
      parsed_document_id: parsedDocId,
      file_id: fileId,
      document_kind_code: 9378,
      parser_kind_code: PARSER_KIND.DETERMINISTIC_EXCEL,
      status_code: PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
      status_alias: await fetchStateAlias(tx, PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION),
      workbook_format: parsed.workbook_format,
      row_count: parsed.rows.length,
      extra_columns: parsed.extra_columns,
      rows: parsed.rows,
      version: 1,
    },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: 1,
      next_holder: null,
    },
  };
}

export async function confirmPeopleRoster(
  tx: Queryable,
  identity: NormalizedIdentity,
  parsedDocumentId: BigIntId,
  input: {
    readonly expected_version: number;
    readonly rows?: readonly ParsedPeopleRosterRow[];
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertToolAdmin(identity);

  const pdRes = await tx.query<{
    id: string;
    status_code: number | string;
    extracted_json: { rows?: ParsedPeopleRosterRow[] } | null;
    version: number | string;
  }>(
    `SELECT id::text AS id, status_code, extracted_json, version
     FROM tvastar.parsed_document
     WHERE id = $1::bigint
       AND document_kind_code = 9378
       AND store_id IS NULL
       AND is_commercial = false
     FOR UPDATE`,
    [parsedDocumentId],
  );
  const pd = pdRes.rows[0];
  if (!pd) {
    throw new AppError('NOT_FOUND', 'Roster parsed document not found.');
  }

  const currentVersion = Number(pd.version);
  const currentStatus = Number(pd.status_code);
  if (currentVersion !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion,
      currentStatusCode: currentStatus,
      currentStatusAlias: await fetchStateAlias(tx, currentStatus),
    });
  }

  const rows = input.rows ?? pd.extracted_json?.rows ?? [];
  if (rows.length === 0) {
    throw new AppError('VALIDATION_FAILED', 'No roster rows available to confirm.', {
      details: { field_errors: [{ field: 'rows', reason: 'no_data_rows' }] },
    });
  }

  let auditEventId: string;
  try {
    const tr = await executeStateTransition(tx, {
      fromCode: currentStatus,
      toCode: PARSED_DOCUMENT_STATUS.CONFIRMED,
      roleCodes: identity.roleCodes,
      subjectTable: 'parsed_document',
      subjectId: pd.id,
      storeId: null,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9917,
      effectiveAt: now,
      guardContext: {
        flags: {
          human_confirms_parsed_values: currentStatus === PARSED_DOCUMENT_STATUS.AWAITING_CONFIRMATION,
          human_confirms_manual_values: currentStatus === PARSED_DOCUMENT_STATUS.FAILED_MANUAL_PATH,
        },
      },
      delta: {
        row_count: rows.length,
        before: { status_code: currentStatus },
        after: { status_code: PARSED_DOCUMENT_STATUS.CONFIRMED },
      },
    });
    auditEventId = tr.auditEventId;
  } catch (err) {
    const alias = await fetchStateAlias(tx, currentStatus);
    const allowed = await fetchAllowedNextCodes(tx, currentStatus, identity.roleCodes);
    mapTransitionErrorToAppError(err, {
      subjectTable: 'parsed_document',
      subjectId: pd.id,
      currentVersion,
      currentStatusCode: currentStatus,
      currentStatusAlias: alias,
      allowedToCodes: allowed,
    });
  }

  // Load lookup tables for zone, city, cluster, store, and vendor company resolution
  const [zonesRes, citiesRes, clustersRes, vendorsRes] = await Promise.all([
    tx.query<{ id: string; zone_code: string }>(`SELECT id::text AS id, upper(zone_code) AS zone_code FROM tvastar.zone`),
    tx.query<{ id: string; city_code: string }>(`SELECT id::text AS id, upper(city_code) AS city_code FROM tvastar.city`),
    tx.query<{ id: string; cluster_code: string }>(`SELECT id::text AS id, upper(cluster_code) AS cluster_code FROM tvastar.cluster`),
    tx.query<{ id: string; legal_name: string }>(`SELECT id::text AS id, lower(btrim(legal_name)) AS legal_name FROM tvastar.vendor_company`),
  ]);

  const zoneByCode = new Map(zonesRes.rows.map((r) => [r.zone_code, r.id]));
  const cityByCode = new Map(citiesRes.rows.map((r) => [r.city_code, r.id]));
  const clusterByCode = new Map(clustersRes.rows.map((r) => [r.cluster_code, r.id]));
  const vendorByName = new Map(vendorsRes.rows.map((r) => [r.legal_name, r.id]));

  const upsertedUserIds = new Map<string, BigIntId>();
  let createdCount = 0;
  let updatedCount = 0;

  // Pass 1: upsert app_user rows (and extra_fields_json)
  for (const row of rows) {
    const emailCi = row.email_ci.trim().toLowerCase();
    const vendorCompanyId =
      row.is_outside && row.vendor_company
        ? (vendorByName.get(row.vendor_company.trim().toLowerCase()) ?? null)
        : null;
    if (row.is_outside && vendorCompanyId === null) {
      throw new AppError('VALIDATION_FAILED', `Unknown vendor company for row ${row.row_no}.`, {
        details: {
          field_errors: [{ row: row.row_no, field: 'vendor_company', reason: 'unknown_vendor_company' }],
        },
      });
    }

    await assertRolesActiveInDb(
      tx,
      row.role_codes.map((role_code) => ({ role_code })),
      row.is_outside,
    );

    const existingRes = await tx.query<{ id: string; active: boolean }>(
      `SELECT id::text AS id, active FROM tvastar.app_user WHERE email_ci = $1::text FOR UPDATE`,
      [emailCi],
    );
    const existing = existingRes.rows[0];
    let uid: BigIntId;
    if (existing) {
      if (!row.active) {
        await assertNotRemovingLastToolAdmin(tx, existing.id, false);
      }
      await tx.query(
        `UPDATE tvastar.app_user
         SET display_name = $1::text,
             phone = COALESCE($2::text, phone),
             is_outside = $3::boolean,
             vendor_company_id = $4::bigint,
             active = $5::boolean,
             deactivated_at = CASE WHEN $5::boolean THEN NULL ELSE COALESCE(deactivated_at, $6::timestamptz) END,
             extra_fields_json = extra_fields_json || $7::jsonb,
             version = version + 1
         WHERE id = $8::bigint`,
        [
          row.display_name.trim(),
          row.phone,
          row.is_outside,
          vendorCompanyId,
          row.active,
          now.toISOString(),
          JSON.stringify(row.extra_fields_json ?? {}),
          existing.id,
        ],
      );
      uid = existing.id;
      updatedCount += 1;
    } else {
      const ins = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.app_user (
           email_ci, display_name, phone, is_outside, vendor_company_id,
           active, deactivated_at, extra_fields_json
         )
         VALUES (
           $1::text, $2::text, $3::text, $4::boolean, $5::bigint,
           $6::boolean, CASE WHEN $6::boolean THEN NULL ELSE $7::timestamptz END, $8::jsonb
         )
         RETURNING id::text AS id`,
        [
          emailCi,
          row.display_name.trim(),
          row.phone,
          row.is_outside,
          vendorCompanyId,
          row.active,
          now.toISOString(),
          JSON.stringify(row.extra_fields_json ?? {}),
        ],
      );
      uid = ins.rows[0]!.id;
      createdCount += 1;
    }
    upsertedUserIds.set(emailCi, uid);
  }

  // Pass 2: link reporting managers and reconcile user_role_grant rows
  for (const row of rows) {
    const emailCi = row.email_ci.trim().toLowerCase();
    const uid = upsertedUserIds.get(emailCi)!;

    if (row.reporting_manager_email) {
      const mgrEmail = row.reporting_manager_email.trim().toLowerCase();
      let mgrId = upsertedUserIds.get(mgrEmail) ?? null;
      if (mgrId === null) {
        const mgrRes = await tx.query<{ id: string }>(
          `SELECT id::text AS id FROM tvastar.app_user WHERE email_ci = $1::text`,
          [mgrEmail],
        );
        mgrId = mgrRes.rows[0]?.id ?? null;
      }
      if (mgrId !== null && mgrId !== uid) {
        await tx.query(
          `UPDATE tvastar.app_user SET reporting_manager_id = $1::bigint WHERE id = $2::bigint`,
          [mgrId, uid],
        );
      }
    }

    const zoneId = row.zone_code ? (zoneByCode.get(row.zone_code.toUpperCase()) ?? null) : null;
    const cityId = row.city_code ? (cityByCode.get(row.city_code.toUpperCase()) ?? null) : null;
    const clusterId = row.cluster_code ? (clusterByCode.get(row.cluster_code.toUpperCase()) ?? null) : null;

    for (const rc of row.role_codes) {
      await tx.query(
        `INSERT INTO tvastar.user_role_grant (user_id, role_code, zone_id, city_id, cluster_id, granted_by)
         SELECT $1::bigint, $2::smallint, $3::bigint, $4::bigint, $5::bigint, $6::bigint
         WHERE NOT EXISTS (
           SELECT 1 FROM tvastar.user_role_grant
           WHERE user_id = $1::bigint
             AND role_code = $2::smallint
             AND zone_id IS NOT DISTINCT FROM $3::bigint
             AND city_id IS NOT DISTINCT FROM $4::bigint
             AND cluster_id IS NOT DISTINCT FROM $5::bigint
             AND revoked_at IS NULL
         )`,
        [uid, rc, zoneId, cityId, clusterId, identity.userId],
      );
    }
  }

  const updPd = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.parsed_document
     SET status_code = $1::smallint,
         confirmed_by = $2::bigint,
         confirmed_at = $3::timestamptz,
         version = version + 1
     WHERE id = $4::bigint
     RETURNING version`,
    [PARSED_DOCUMENT_STATUS.CONFIRMED, identity.userId, now.toISOString(), pd.id],
  );
  const nextVersion = Number(updPd.rows[0]?.version ?? currentVersion + 1);

  await emitTvastarChange(tx, {
    entity: 'people_roster',
    parsed_document_id: pd.id,
    created_count: createdCount,
    updated_count: updatedCount,
  });

  return {
    etag: `W/"v${nextVersion}"`,
    data: {
      parsed_document_id: pd.id,
      status_code: PARSED_DOCUMENT_STATUS.CONFIRMED,
      status_alias: await fetchStateAlias(tx, PARSED_DOCUMENT_STATUS.CONFIRMED),
      created_count: createdCount,
      updated_count: updatedCount,
      total_processed: rows.length,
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
// 4. user_change_request (8610 -> 8620 | 8630, DM-W379)
// ---------------------------------------------------------------------------

export async function listUserChangeRequests(
  tx: Queryable,
  identity: NormalizedIdentity,
  query: { readonly status_code?: number; readonly limit: number; readonly cursor?: string },
): Promise<{ readonly items: Record<string, unknown>[]; readonly page: PageInfo }> {
  const cursor = decodeCursor(query.cursor, isIdCursor);
  const isToolAdmin = hasRole(identity, ROLE_CODE.TOOL_ADMIN);
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (!isToolAdmin) {
    params.push(identity.userId);
    conditions.push(`ucr.requested_by = $${params.length}::bigint`);
  }
  if (query.status_code !== undefined) {
    params.push(query.status_code);
    conditions.push(`ucr.status_code = $${params.length}::smallint`);
  }
  if (cursor !== null) {
    params.push(cursor.id);
    conditions.push(`ucr.id < $${params.length}::bigint`);
  }
  params.push(query.limit + 1);
  const limitParam = params.length;
  const whereSql = conditions.length > 0 ? conditions.join(' AND ') : 'true';

  const res = await tx.query<{
    id: string;
    kind_code: number | string;
    kind_alias: string;
    target_email_ci: string;
    role_code: number | string;
    role_alias: string;
    city_id: string | null;
    requested_by: string;
    requested_by_name: string;
    requested_at: Date | string;
    due_on: Date | string;
    task_id: string;
    status_code: number | string;
    status_alias: string;
    decided_by: string | null;
    decided_at: Date | string | null;
    decision_note: string | null;
    version: number | string;
  }>(
    `SELECT
       ucr.id::text AS id,
       ucr.kind_code,
       kc.alias AS kind_alias,
       ucr.target_email_ci,
       ucr.role_code,
       rc.alias AS role_alias,
       ucr.city_id::text AS city_id,
       ucr.requested_by::text AS requested_by,
       req_u.display_name AS requested_by_name,
       ucr.requested_at,
       ucr.due_on,
       ucr.task_id::text AS task_id,
       ucr.status_code,
       sc.alias AS status_alias,
       ucr.decided_by::text AS decided_by,
       ucr.decided_at,
       ucr.decision_note,
       ucr.version
     FROM tvastar.user_change_request ucr
     JOIN tvastar.state_codes kc ON kc.code = ucr.kind_code
     JOIN tvastar.state_codes rc ON rc.code = ucr.role_code
     JOIN tvastar.state_codes sc ON sc.code = ucr.status_code
     JOIN tvastar.app_user req_u ON req_u.id = ucr.requested_by
     WHERE ${whereSql}
     ORDER BY ucr.id DESC
     LIMIT $${limitParam}::int`,
    params,
  );

  const hasMore = res.rows.length > query.limit;
  const pageRows = hasMore ? res.rows.slice(0, query.limit) : res.rows;
  const lastRow = pageRows[pageRows.length - 1];

  return {
    items: pageRows.map((r) => ({
      id: r.id,
      kind_code: Number(r.kind_code),
      kind_alias: r.kind_alias,
      target_email_ci: r.target_email_ci,
      role_code: Number(r.role_code),
      role_alias: r.role_alias,
      city_id: r.city_id,
      requested_by: r.requested_by,
      requested_by_name: r.requested_by_name,
      requested_at_utc: toIsoUtc(r.requested_at),
      due_on: toIsoDateString(r.due_on),
      task_id: r.task_id,
      status_code: Number(r.status_code),
      status_alias: r.status_alias,
      decided_by: r.decided_by,
      decided_at_utc: toNullableIsoUtc(r.decided_at),
      decision_note: r.decision_note,
      version: Number(r.version),
    })),
    page: {
      limit: query.limit,
      has_more: hasMore,
      next_cursor: hasMore && lastRow ? encodeCursor({ id: lastRow.id }) : null,
    },
  };
}

export async function createUserChangeRequest(
  tx: Queryable,
  identity: NormalizedIdentity,
  input: {
    readonly kind_code: 9794 | 9795 | 9796;
    readonly target_email: string;
    readonly role_code: number;
    readonly city_id?: BigIntId | null;
    readonly urgent_same_day?: boolean;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  const policies = await loadRolePolicies(tx, { bypassCache: true });
  if (!policies.has(input.role_code)) {
    throw new AppError('VALIDATION_FAILED', `Role code ${input.role_code} is not active.`, {
      details: { field_errors: [{ field: 'role_code', reason: 'inactive_or_unknown_role' }] },
    });
  }

  const toolAdminId = await resolveToolAdminRecipientId(tx);
  const todayIst = indiaDateFromInstant(now);
  const dueOn = input.urgent_same_day ? todayIst : addCalendarDays(todayIst, 1);
  const dueAtUtc = indiaDateTimeToUtc(dueOn, 23, 59, 59);
  const targetEmailCi = input.target_email.trim().toLowerCase();

  const taskIns = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.task (
       store_id, step_key, cycle_no, subject_table, subject_id, target_screen_id,
       title_summary, owner_user_id, original_owner_user_id, status_code,
       no_limit, due_at
     )
     VALUES (
       NULL, 'ucr', 1, 'user_change_request', 'pending', 's_users',
       'Review user access change request',
       $1::bigint, $1::bigint, ${TASK_STATUS.OPEN}, false, $2::timestamptz
     )
     RETURNING id::text AS id`,
    [toolAdminId, dueAtUtc.toISOString()],
  );
  const taskId = taskIns.rows[0]!.id;

  const ucrIns = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.user_change_request (
       kind_code, target_email_ci, role_code, city_id, requested_by,
       requested_at, due_on, task_id, status_code
     )
     VALUES ($1::smallint, $2::text, $3::smallint, $4::bigint, $5::bigint, $6::timestamptz, $7::date, $8::bigint, 8610)
     RETURNING id::text AS id`,
    [
      input.kind_code,
      targetEmailCi,
      input.role_code,
      input.city_id ?? null,
      identity.userId,
      now.toISOString(),
      dueOn,
      taskId,
    ],
  );
  const requestId = ucrIns.rows[0]!.id;

  await tx.query(`UPDATE tvastar.task SET subject_id = $1::text WHERE id = $2::bigint`, [requestId, taskId]);

  let auditEventId: string;
  try {
    const tr = await executeStateTransition(tx, {
      fromCode: 0,
      toCode: 8610,
      roleCodes: identity.roleCodes,
      subjectTable: 'user_change_request',
      subjectId: requestId,
      storeId: null,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9979,
      effectiveAt: now,
      guardContext: { flags: { requester_is_reporting_manager: true } },
      delta: {
        after: {
          status_code: 8610,
          kind_code: input.kind_code,
          role_code: input.role_code,
          email_hash: pii(targetEmailCi),
        },
      },
    });
    auditEventId = tr.auditEventId;
  } catch (err) {
    mapTransitionErrorToAppError(err, {
      subjectTable: 'user_change_request',
      subjectId: requestId,
      currentVersion: 1,
      currentStatusCode: 0,
      currentStatusAlias: 'None',
      allowedToCodes: [8610],
    });
  }

  await insertNotificationOutbox(tx, {
    dedupeKey: `global:ucr:${requestId}:open:${todayIst}:${toolAdminId}:9754`,
    taskId,
    storeId: null,
    recipientUserId: toolAdminId,
    channelCode: NOTIFICATION_CHANNEL.IN_APP_INBOX,
    noticeKindCode: 9525,
    stepKey: 'ucr',
    targetScreenId: 's_users',
    payloadJson: { event: 'user_change_request_opened', request_id: requestId, kind_code: input.kind_code },
  });

  return {
    httpStatus: 201,
    etag: 'W/"v1"',
    data: {
      id: requestId,
      kind_code: input.kind_code,
      target_email_ci: targetEmailCi,
      role_code: input.role_code,
      city_id: input.city_id ?? null,
      due_on: dueOn,
      task_id: taskId,
      status_code: 8610,
      status_alias: await fetchStateAlias(tx, 8610),
      version: 1,
    },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: 1,
      next_holder: {
        role_code: ROLE_CODE.TOOL_ADMIN,
        role_alias: await fetchStateAlias(tx, ROLE_CODE.TOOL_ADMIN),
        user_id: toolAdminId,
        display_name: null,
        due_at_utc: dueAtUtc.toISOString(),
      },
    },
  };
}

export async function decideUserChangeRequest(
  tx: Queryable,
  identity: NormalizedIdentity,
  requestId: BigIntId,
  input: {
    readonly to_code: 8620 | 8630;
    readonly expected_version: number;
    readonly decision_note?: string;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertToolAdmin(identity);

  const curRes = await tx.query<{
    id: string;
    requested_by: string;
    task_id: string;
    status_code: number | string;
    version: number | string;
  }>(
    `SELECT id::text AS id, requested_by::text AS requested_by, task_id::text AS task_id, status_code, version
     FROM tvastar.user_change_request
     WHERE id = $1::bigint
     FOR UPDATE`,
    [requestId],
  );
  const cur = curRes.rows[0];
  if (!cur) {
    throw new AppError('NOT_FOUND', 'User change request not found.');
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

  let auditEventId: string;
  try {
    const tr = await executeStateTransition(tx, {
      fromCode: currentStatus,
      toCode: input.to_code,
      roleCodes: identity.roleCodes,
      subjectTable: 'user_change_request',
      subjectId: cur.id,
      storeId: null,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9979,
      effectiveAt: now,
      guardContext: { flags: { tool_admin_decision: true } },
      delta: {
        before: { status_code: currentStatus },
        after: { status_code: input.to_code },
      },
    });
    auditEventId = tr.auditEventId;
  } catch (err) {
    const alias = await fetchStateAlias(tx, currentStatus);
    const allowed = await fetchAllowedNextCodes(tx, currentStatus, identity.roleCodes);
    mapTransitionErrorToAppError(err, {
      subjectTable: 'user_change_request',
      subjectId: cur.id,
      currentVersion,
      currentStatusCode: currentStatus,
      currentStatusAlias: alias,
      allowedToCodes: allowed,
    });
  }

  const upd = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.user_change_request
     SET status_code = $1::smallint,
         decided_by = $2::bigint,
         decided_at = $3::timestamptz,
         decision_note = $4::text,
         version = version + 1
     WHERE id = $5::bigint
     RETURNING version`,
    [input.to_code, identity.userId, now.toISOString(), input.decision_note?.trim() ?? null, cur.id],
  );
  const nextVersion = Number(upd.rows[0]?.version ?? currentVersion + 1);

  await tx.query(
    `UPDATE tvastar.task
     SET status_code = ${TASK_STATUS.COMPLETED},
         completed_by = $1::bigint,
         completed_at = $2::timestamptz,
         version = version + 1
     WHERE id = $3::bigint
       AND status_code IN (${TASK_STATUS.OPEN}, ${TASK_STATUS.OVERDUE})`,
    [identity.userId, now.toISOString(), cur.task_id],
  );

  const todayIst = indiaDateFromInstant(now);
  await insertNotificationOutbox(tx, {
    dedupeKey: `global:ucr:${cur.id}:decided:${todayIst}:${cur.requested_by}:9754`,
    storeId: null,
    recipientUserId: cur.requested_by,
    channelCode: NOTIFICATION_CHANNEL.IN_APP_INBOX,
    noticeKindCode: 9525,
    stepKey: 'ucr',
    targetScreenId: 's_users',
    payloadJson: { event: 'user_change_request_decided', request_id: cur.id, status_code: input.to_code },
  });

  return {
    etag: `W/"v${nextVersion}"`,
    data: {
      id: cur.id,
      status_code: input.to_code,
      status_alias: await fetchStateAlias(tx, input.to_code),
      decision_note: input.decision_note?.trim() ?? null,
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
// 5. pack_reader & pack_reader_request (7810 -> 7820 | 7830, DM-W411)
// ---------------------------------------------------------------------------

export async function listPackReaders(
  tx: Queryable,
  identity: NormalizedIdentity,
): Promise<Record<string, unknown>> {
  if (!hasAnyRole(identity, [ROLE_CODE.TOOL_ADMIN, ROLE_CODE.PROJECT_HEAD, ROLE_CODE.CPO])) {
    throw new AppError('FORBIDDEN_ROLE', 'You do not have permission to view pack reader membership.');
  }

  const [readersRes, reqsRes] = await Promise.all([
    tx.query<{
      id: string;
      user_id: string;
      display_name: string;
      email_ci: string;
      added_at: Date | string;
      version: number | string;
    }>(
      `SELECT
         pr.id::text AS id,
         pr.user_id::text AS user_id,
         u.display_name,
         u.email_ci,
         pr.added_at,
         pr.version
       FROM tvastar.pack_reader pr
       JOIN tvastar.app_user u ON u.id = pr.user_id
       WHERE pr.removed_at IS NULL
       ORDER BY u.display_name ASC`,
    ),
    tx.query<{
      id: string;
      user_id: string;
      display_name: string;
      action_code: number | string;
      action_alias: string;
      reason: string | null;
      status_code: number | string;
      status_alias: string;
      version: number | string;
      created_at: Date | string;
    }>(
      `SELECT
         r.id::text AS id,
         r.user_id::text AS user_id,
         u.display_name,
         r.action_code,
         ac.alias AS action_alias,
         r.reason,
         r.status_code,
         sc.alias AS status_alias,
         r.version,
         r.created_at
       FROM tvastar.pack_reader_request r
       JOIN tvastar.app_user u ON u.id = r.user_id
       JOIN tvastar.state_codes ac ON ac.code = r.action_code
       JOIN tvastar.state_codes sc ON sc.code = r.status_code
       WHERE r.status_code = 7810
       ORDER BY r.created_at ASC`,
    ),
  ]);

  return {
    readers: readersRes.rows.map((r) => ({
      id: r.id,
      user_id: r.user_id,
      display_name: r.display_name,
      email_ci: r.email_ci,
      added_at_utc: toIsoUtc(r.added_at),
      version: Number(r.version),
    })),
    open_requests: reqsRes.rows.map((r) => ({
      id: r.id,
      user_id: r.user_id,
      display_name: r.display_name,
      action_code: Number(r.action_code),
      action_alias: r.action_alias,
      reason: r.reason,
      status_code: Number(r.status_code),
      status_alias: r.status_alias,
      version: Number(r.version),
      created_at_utc: toIsoUtc(r.created_at),
    })),
  };
}

export async function addPackReader(
  tx: Queryable,
  identity: NormalizedIdentity,
  userId: BigIntId,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertToolAdmin(identity);

  const userRes = await tx.query<{ id: string; is_outside: boolean; active: boolean }>(
    `SELECT id::text AS id, is_outside, active FROM tvastar.app_user WHERE id = $1::bigint`,
    [userId],
  );
  const user = userRes.rows[0];
  if (!user) {
    throw new AppError('NOT_FOUND', 'User not found.');
  }
  if (user.is_outside || !user.active) {
    throw new AppError(
      'GUARD_FAILED',
      'Only active internal staff users may be added to the programme pack reader group.',
      {
        details: {
          blocked_by: {
            guard_key: 'pack_reader_guard',
            subject_table: 'pack_reader',
            subject_id: userId,
            holder_role_code: ROLE_CODE.TOOL_ADMIN,
            holder_role_alias: 'Tool admin',
            holder_name: null,
          },
        },
      },
    );
  }

  const existingRes = await tx.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.pack_reader WHERE user_id = $1::bigint AND removed_at IS NULL`,
    [userId],
  );
  let readerId: BigIntId;
  if (existingRes.rows[0]) {
    readerId = existingRes.rows[0].id;
  } else {
    const ins = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.pack_reader (user_id, added_by, added_at)
       VALUES ($1::bigint, $2::bigint, $3::timestamptz)
       RETURNING id::text AS id`,
      [userId, identity.userId, now.toISOString()],
    );
    readerId = ins.rows[0]!.id;
  }

  const auditEventId = await recordAuditEvent(tx, {
    storeId: null,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9922,
    subjectTable: 'pack_reader',
    subjectId: readerId,
    delta: { after: { user_id: userId, active: true } },
    effectiveAt: now,
  });

  return {
    httpStatus: 201,
    data: { id: readerId, user_id: userId, added_at_utc: now.toISOString() },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: 1,
      next_holder: null,
    },
  };
}

export async function removePackReader(
  tx: Queryable,
  identity: NormalizedIdentity,
  userId: BigIntId,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertToolAdmin(identity);

  const upd = await tx.query<{ id: string; version: number | string }>(
    `UPDATE tvastar.pack_reader
     SET removed_at = $1::timestamptz, version = version + 1
     WHERE user_id = $2::bigint AND removed_at IS NULL
     RETURNING id::text AS id, version`,
    [now.toISOString(), userId],
  );
  const row = upd.rows[0];
  if (!row) {
    throw new AppError('NOT_FOUND', 'Active pack reader membership not found for this user.');
  }

  const auditEventId = await recordAuditEvent(tx, {
    storeId: null,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9914,
    subjectTable: 'pack_reader',
    subjectId: row.id,
    delta: { after: { user_id: userId, active: false } },
    effectiveAt: now,
  });

  return {
    data: { id: row.id, user_id: userId, removed_at_utc: now.toISOString(), version: Number(row.version) },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: Number(row.version),
      next_holder: null,
    },
  };
}

export async function createPackReaderRequest(
  tx: Queryable,
  identity: NormalizedIdentity,
  input: { readonly action_code: 9879 | 9880; readonly reason?: string },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  if (identity.isOutside) {
    throw new AppError('FORBIDDEN_ROLE', 'Outside users cannot request programme pack reader access.');
  }

  const toolAdminId = await resolveToolAdminRecipientId(tx);
  const todayIst = indiaDateFromInstant(now);
  const dueAtUtc = indiaDateTimeToUtc(addCalendarDays(todayIst, 1), 23, 59, 59);

  const taskIns = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.task (
       store_id, step_key, cycle_no, subject_table, subject_id, target_screen_id,
       title_summary, owner_user_id, original_owner_user_id, status_code, no_limit, due_at
     )
     VALUES (
       NULL, 'pack_reader_req', 1, 'pack_reader_request', 'pending', 's_users',
       'Review programme pack reader group request',
       $1::bigint, $1::bigint, ${TASK_STATUS.OPEN}, false, $2::timestamptz
     )
     RETURNING id::text AS id`,
    [toolAdminId, dueAtUtc.toISOString()],
  );
  const taskId = taskIns.rows[0]!.id;

  const reqIns = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.pack_reader_request (user_id, action_code, reason, task_id, status_code)
     VALUES ($1::bigint, $2::smallint, $3::text, $4::bigint, 7810)
     RETURNING id::text AS id`,
    [identity.userId, input.action_code, input.reason?.trim() ?? null, taskId],
  );
  const requestId = reqIns.rows[0]!.id;
  await tx.query(`UPDATE tvastar.task SET subject_id = $1::text WHERE id = $2::bigint`, [requestId, taskId]);

  let auditEventId: string;
  try {
    const tr = await executeStateTransition(tx, {
      fromCode: 0,
      toCode: 7810,
      roleCodes: identity.roleCodes,
      subjectTable: 'pack_reader_request',
      subjectId: requestId,
      storeId: null,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9980,
      effectiveAt: now,
      delta: { after: { status_code: 7810, action_code: input.action_code } },
    });
    auditEventId = tr.auditEventId;
  } catch (err) {
    mapTransitionErrorToAppError(err, {
      subjectTable: 'pack_reader_request',
      subjectId: requestId,
      currentVersion: 1,
      currentStatusCode: 0,
      currentStatusAlias: 'None',
      allowedToCodes: [7810],
    });
  }

  return {
    httpStatus: 201,
    etag: 'W/"v1"',
    data: {
      id: requestId,
      user_id: identity.userId,
      action_code: input.action_code,
      status_code: 7810,
      status_alias: await fetchStateAlias(tx, 7810),
      task_id: taskId,
      version: 1,
    },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: 1,
      next_holder: {
        role_code: ROLE_CODE.TOOL_ADMIN,
        role_alias: await fetchStateAlias(tx, ROLE_CODE.TOOL_ADMIN),
        user_id: toolAdminId,
        display_name: null,
        due_at_utc: dueAtUtc.toISOString(),
      },
    },
  };
}

export async function decidePackReaderRequest(
  tx: Queryable,
  identity: NormalizedIdentity,
  requestId: BigIntId,
  input: { readonly to_code: 7820 | 7830; readonly expected_version: number },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertToolAdmin(identity);

  const curRes = await tx.query<{
    id: string;
    user_id: string;
    action_code: number | string;
    task_id: string;
    status_code: number | string;
    version: number | string;
  }>(
    `SELECT id::text AS id, user_id::text AS user_id, action_code, task_id::text AS task_id, status_code, version
     FROM tvastar.pack_reader_request
     WHERE id = $1::bigint
     FOR UPDATE`,
    [requestId],
  );
  const cur = curRes.rows[0];
  if (!cur) {
    throw new AppError('NOT_FOUND', 'Pack reader request not found.');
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

  let auditEventId: string;
  try {
    const tr = await executeStateTransition(tx, {
      fromCode: currentStatus,
      toCode: input.to_code,
      roleCodes: identity.roleCodes,
      subjectTable: 'pack_reader_request',
      subjectId: cur.id,
      storeId: null,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9980,
      effectiveAt: now,
      guardContext: { flags: { tool_admin_pack_reader: true } },
      delta: {
        before: { status_code: currentStatus },
        after: { status_code: input.to_code, action_code: Number(cur.action_code) },
      },
    });
    auditEventId = tr.auditEventId;
  } catch (err) {
    const alias = await fetchStateAlias(tx, currentStatus);
    const allowed = await fetchAllowedNextCodes(tx, currentStatus, identity.roleCodes);
    mapTransitionErrorToAppError(err, {
      subjectTable: 'pack_reader_request',
      subjectId: cur.id,
      currentVersion,
      currentStatusCode: currentStatus,
      currentStatusAlias: alias,
      allowedToCodes: allowed,
    });
  }

  if (input.to_code === 7820) {
    if (Number(cur.action_code) === 9879) {
      const exists = await tx.query<{ id: string }>(
        `SELECT id::text AS id FROM tvastar.pack_reader WHERE user_id = $1::bigint AND removed_at IS NULL`,
        [cur.user_id],
      );
      if (exists.rows.length === 0) {
        await tx.query(
          `INSERT INTO tvastar.pack_reader (user_id, added_by, added_at)
           VALUES ($1::bigint, $2::bigint, $3::timestamptz)`,
          [cur.user_id, identity.userId, now.toISOString()],
        );
      }
    } else {
      await tx.query(
        `UPDATE tvastar.pack_reader
         SET removed_at = $1::timestamptz, version = version + 1
         WHERE user_id = $2::bigint AND removed_at IS NULL`,
        [now.toISOString(), cur.user_id],
      );
    }
  }

  const upd = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.pack_reader_request
     SET status_code = $1::smallint,
         decided_by = $2::bigint,
         decided_at = $3::timestamptz,
         version = version + 1
     WHERE id = $4::bigint
     RETURNING version`,
    [input.to_code, identity.userId, now.toISOString(), cur.id],
  );
  const nextVersion = Number(upd.rows[0]?.version ?? currentVersion + 1);

  await tx.query(
    `UPDATE tvastar.task
     SET status_code = ${TASK_STATUS.COMPLETED},
         completed_by = $1::bigint,
         completed_at = $2::timestamptz,
         version = version + 1
     WHERE id = $3::bigint
       AND status_code IN (${TASK_STATUS.OPEN}, ${TASK_STATUS.OVERDUE})`,
    [identity.userId, now.toISOString(), cur.task_id],
  );

  return {
    etag: `W/"v${nextVersion}"`,
    data: {
      id: cur.id,
      status_code: input.to_code,
      status_alias: await fetchStateAlias(tx, input.to_code),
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
