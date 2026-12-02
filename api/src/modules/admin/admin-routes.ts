// rigor: small (leaf worker under repo-root .rigor.md)
// Admin HTTP routes over roster-and-policy-service, plus assignment writes (DM-W459, DM-W460, DM-W437).

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { BigIntIdSchema, CursorSchema, ExtraFieldsMapSchema } from '@tvastar/contracts';
import {
  AppError,
  NOTIFICATION_CHANNEL,
  ROLE_CODE,
  TASK_STATUS,
  addCalendarDays,
  indiaDateFromInstant,
  indiaDateTimeToUtc,
  type ExtraFieldsMap,
  type ParsedPeopleRosterRow,
} from '@tvastar/core';
import {
  AUDIT_ORIGIN_CODE,
  executeStateTransition,
  recordAuditEvent,
  withRlsTx,
  type Queryable,
} from '@tvastar/db';
import { replyList, replySuccess, zodErrorToAppError } from '../../http/error-handler.js';
import { extractExpectedVersion } from '../../http/idempotency.js';
import {
  addPackReader,
  confirmPeopleRoster,
  createAdminUser,
  createPackReaderRequest,
  createRolePolicy,
  createUserChangeRequest,
  decidePackReaderRequest,
  decidePendingTransfer,
  decideUserChangeRequest,
  disableAdminUser,
  listAdminUsers,
  listPackReaders,
  listRolePolicies,
  listUserChangeRequests,
  parsePeopleRoster,
  recoverAdminUser,
  removePackReader,
  revokeUserSessions,
  revokeUserStoreAccess,
  saveRolePolicy,
  supplyUserGrants,
  updateAdminUser,
} from './roster-and-policy-service.js';
import {
  assertFreshReauth,
  buildVersionConflictError,
  emitTvastarChange,
  fetchStateAlias,
  hasRole,
  insertNotificationOutbox,
  mapTransitionErrorToAppError,
  nowOf,
  resolveRequestIdentity,
  runIdempotentWrite,
  toRlsScope,
  type ModuleDeps,
  type NormalizedIdentity,
  type WriteExecutionResult,
} from '../shell/store-spine-service.js';

const EMPTY_ASSIGNMENTS =
  'All assignments clear: Assign PMs, Store managers, Opening team members or departure transfers here.';

function parseStrict<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data;
}

function asStrings(value: unknown): readonly string[] {
  if (value instanceof Set) {
    return [...value].filter((item): item is string => typeof item === 'string');
  }
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  return [];
}

function hasAction(identity: NormalizedIdentity, action: string): boolean {
  return asStrings(identity.allowedActions).includes(action);
}

function hasScreen(identity: NormalizedIdentity, screen: string): boolean {
  return asStrings(identity.allowedScreens).includes(screen);
}

function assertAnyAction(identity: NormalizedIdentity, actions: readonly string[]): void {
  if (actions.some((action) => hasAction(identity, action))) return;
  throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit this action.');
}

function assertCityHeadRetail(identity: NormalizedIdentity): void {
  if (!hasRole(identity, ROLE_CODE.CITY_HEAD)) {
    throw new AppError(
      'FORBIDDEN_ROLE',
      'Only City Head can save Store manager and Opening team assignments.',
    );
  }
  assertAnyAction(identity, ['assign.retail_rep.save', 'assign.opening_team.save']);
}

const GrantSchema = z
  .object({
    role_code: z.number().int().min(9001).max(9099),
    zone_id: BigIntIdSchema.nullable().optional(),
    city_id: BigIntIdSchema.nullable().optional(),
    cluster_id: BigIntIdSchema.nullable().optional(),
  })
  .strict();

const BoolQuery = z
  .union([z.literal('true'), z.literal('false'), z.boolean()])
  .transform((v) => v === true || v === 'true');

const ListUsersQuerySchema = z
  .object({
    active: BoolQuery.optional(),
    is_outside: BoolQuery.optional(),
    role_code: z.coerce.number().int().min(9001).max(9099).optional(),
    zone_id: BigIntIdSchema.optional(),
    city_id: BigIntIdSchema.optional(),
    cluster_id: BigIntIdSchema.optional(),
    search: z.string().trim().min(1).max(120).optional(),
    cursor: CursorSchema.optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();

const CreateUserBodySchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    display_name: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(5).max(32).nullable().optional(),
    is_outside: z.boolean(),
    vendor_company_id: BigIntIdSchema.nullable().optional(),
    reporting_manager_id: BigIntIdSchema.nullable().optional(),
    grants: z.array(GrantSchema).min(1),
    extra_fields_json: ExtraFieldsMapSchema.optional(),
  })
  .strict();

const UpdateUserBodySchema = z
  .object({
    expected_version: z.number().int().min(1).optional(),
    display_name: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().min(5).max(32).nullable().optional(),
    reporting_manager_id: BigIntIdSchema.nullable().optional(),
    vendor_company_id: BigIntIdSchema.nullable().optional(),
    grants: z.array(GrantSchema).optional(),
    extra_fields_json: ExtraFieldsMapSchema.optional(),
  })
  .strict();

const DisableBodySchema = z
  .object({
    expected_version: z.number().int().min(1).optional(),
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

const GrantsBodySchema = z.object({ grants: z.array(GrantSchema).min(1) }).strict();

const RecoverBodySchema = z
  .object({
    action: z.enum(['unlock_otp', 'rebind_google_sub', 'change_external_email']),
    new_email: z.string().trim().toLowerCase().email().max(254).optional(),
    otp_code: z.string().trim().min(4).max(12).optional(),
    expected_version: z.number().int().min(1).optional(),
  })
  .strict();

const RosterParseBodySchema = z
  .object({
    file_id: z.string().uuid().optional(),
    file_base64: z.string().min(1).optional(),
    filename: z.string().trim().min(1).max(180).optional(),
  })
  .strict();

const RosterRowSchema = z
  .object({
    row_no: z.number().int().min(1),
    email_ci: z.string().trim().min(3).max(254),
    display_name: z.string().trim().min(1).max(120),
    phone: z.string().trim().max(32).nullable(),
    is_outside: z.boolean(),
    vendor_company: z.string().trim().max(200).nullable(),
    reporting_manager_email: z.string().trim().max(254).nullable(),
    role_codes: z.array(z.number().int().min(9001).max(9099)),
    zone_code: z.string().trim().max(32).nullable(),
    city_code: z.string().trim().max(32).nullable(),
    cluster_code: z.string().trim().max(32).nullable(),
    store_code: z.string().trim().max(32).nullable(),
    active: z.boolean(),
    extra_fields_json: ExtraFieldsMapSchema,
  })
  .strict();

const RosterConfirmBodySchema = z
  .object({
    parsed_document_id: BigIntIdSchema,
    expected_version: z.number().int().min(1).optional(),
    change_reason: z.string().trim().max(500).optional(),
    rows: z.array(RosterRowSchema).optional(),
    edited_rows: z.array(RosterRowSchema).optional(),
    manual_rows: z.array(RosterRowSchema).optional(),
  })
  .strict();

const RolePolicyCreateSchema = z
  .object({
    role_code: z.number().int().min(9001).max(9099).optional(),
    alias: z.string().trim().min(1).max(80),
    meaning: z.string().trim().min(1).max(400),
    scope_kind_code: z.number().int().min(9881).max(9888),
    commercial_allowed: z.boolean(),
    settings_keeper: z.boolean(),
    allowed_screens: z.array(z.string().trim().min(1).max(80)).max(80),
    allowed_actions: z.array(z.string().trim().min(1).max(80)).max(200),
    extra_fields_json: ExtraFieldsMapSchema.optional(),
  })
  .strict();

const RolePolicySaveSchema = RolePolicyCreateSchema.partial()
  .extend({
    expected_version: z.number().int().min(1).optional(),
    active: z.boolean().optional(),
  })
  .strict();

const ListUcrQuerySchema = z
  .object({
    status_code: z.coerce.number().int().min(8610).max(8630).optional(),
    cursor: CursorSchema.optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();

const CreateUcrBodySchema = z
  .object({
    kind_code: z.union([z.literal(9794), z.literal(9795), z.literal(9796)]),
    target_email: z.string().trim().toLowerCase().email().max(254),
    role_code: z.number().int().min(9001).max(9099),
    city_id: BigIntIdSchema.nullable().optional(),
    urgent_same_day: z.boolean().optional(),
  })
  .strict();

const DecideUcrBodySchema = z
  .object({
    to_code: z.union([z.literal(8620), z.literal(8630)]),
    expected_version: z.number().int().min(1).optional(),
    decision_note: z.string().trim().min(1).max(1000).optional(),
  })
  .strict();

const PackReaderBodySchema = z.object({ user_id: BigIntIdSchema }).strict();
const PackRequestBodySchema = z
  .object({
    action_code: z.union([z.literal(9879), z.literal(9880)]),
    reason: z.string().trim().max(500).optional(),
  })
  .strict();
const DecidePackBodySchema = z
  .object({
    to_code: z.union([z.literal(7820), z.literal(7830)]),
    expected_version: z.number().int().min(1).optional(),
  })
  .strict();
const TransferDecisionSchema = z
  .object({
    to_code: z.union([z.literal(7520), z.literal(7530)]),
    expected_version: z.number().int().min(1).optional(),
  })
  .strict();

const UserIdParamSchema = z.object({ userId: BigIntIdSchema }).strict();
const UserStoreParamsSchema = z
  .object({ userId: BigIntIdSchema, storeId: BigIntIdSchema })
  .strict();
const RoleCodeParamSchema = z.object({ roleCode: z.coerce.number().int().min(9001).max(9099) }).strict();
const RequestIdParamSchema = z.object({ requestId: BigIntIdSchema }).strict();
const TransferIdParamSchema = z.object({ transferId: BigIntIdSchema }).strict();
const StoreIdParamSchema = z.object({ storeId: BigIntIdSchema }).strict();
const ClusterIdParamSchema = z.object({ clusterId: BigIntIdSchema }).strict();

const AssignmentsQuerySchema = z
  .object({
    city_id: BigIntIdSchema.optional(),
    store_id: BigIntIdSchema.optional(),
    tab: z.enum(['pm', 'retail', 'outside', 'fm', 'transfers']).optional(),
  })
  .strict();

const PmSaveSchema = z
  .object({
    assignments: z
      .array(
        z
          .object({
            store_id: BigIntIdSchema,
            pm_user_id: BigIntIdSchema,
            expected_store_version: z.number().int().min(1),
          })
          .strict(),
      )
      .min(1),
  })
  .strict();

const RetailOpsSchema = z
  .object({
    clusters: z
      .array(
        z
          .object({
            cluster_id: BigIntIdSchema,
            store_manager_user_id: BigIntIdSchema.nullable(),
            store_ids: z.array(BigIntIdSchema).optional(),
            expected_cluster_version: z.number().int().min(1),
          })
          .strict(),
      )
      .optional(),
    stores: z
      .array(
        z
          .object({
            store_id: BigIntIdSchema,
            retail_rep_user_id: BigIntIdSchema.nullable().optional(),
            store_manager_user_ids: z.array(BigIntIdSchema),
            opening_team_user_ids: z.array(BigIntIdSchema),
          })
          .strict(),
      )
      .optional(),
  })
  .strict();

const StoreAssignSchema = z
  .object({
    expected_version: z.number().int().min(1).optional(),
    retail_rep_user_id: BigIntIdSchema.nullable().optional(),
    store_manager_user_ids: z.array(BigIntIdSchema).optional(),
    opening_team_user_ids: z.array(BigIntIdSchema).optional(),
  })
  .strict();

const ClusterSmSchema = z
  .object({
    store_manager_user_id: BigIntIdSchema.nullable(),
    store_ids: z.array(BigIntIdSchema).optional(),
    expected_cluster_version: z.number().int().min(1).optional(),
  })
  .strict();

interface TransferWriteData {
  transfer_status_code: number;
  transfer_status_alias: string;
  transfer_id: string | null;
  transferred_store_ids: readonly string[];
  moved_task_count: number;
  tool_admin_task_id: string | null;
}

const TransferSchema = z
  .object({
    from_user_id: BigIntIdSchema,
    to_user_id: BigIntIdSchema,
    role_code: z.number().int().min(9001).max(9099),
    store_ids: z.array(BigIntIdSchema).min(1),
    reason: z.string().trim().min(5).max(300),
  })
  .strict();

const CityFmSchema = z
  .object({
    city_fm_user_id: BigIntIdSchema,
    store_ids: z.array(BigIntIdSchema).min(1),
  })
  .strict();

function inScope(
  identity: NormalizedIdentity,
  row: { readonly id: string; readonly city_id: string },
): boolean {
  if (identity.scopeAll) return true;
  if (identity.storeIds.includes(row.id)) return true;
  if (identity.cityIds.includes(row.city_id)) return true;
  return false;
}

function assertStoreScope(
  identity: NormalizedIdentity,
  row: { readonly id: string; readonly city_id: string },
): void {
  if (inScope(identity, row)) return;
  throw new AppError('FORBIDDEN_SCOPE', 'This store is outside your scope.');
}

async function assertGrant(
  tx: Queryable,
  userId: string,
  roleCode: number,
  cityId: string | null,
): Promise<void> {
  const res = await tx.query<{ id: string }>(
    `SELECT u.id::text AS id
     FROM tvastar.app_user u
     JOIN tvastar.user_role_grant g
       ON g.user_id = u.id
      AND g.role_code = $2::smallint
      AND g.revoked_at IS NULL
     WHERE u.id = $1::bigint
       AND u.active = true
       AND ($3::bigint IS NULL OR g.city_id IS NULL OR g.city_id = $3::bigint)`,
    [userId, roleCode, cityId],
  );
  if (!res.rows[0]) {
    throw new AppError('VALIDATION_FAILED', 'User is not an active holder of the required role.', {
      details: { field_errors: [{ field: 'user_id', reason: 'role_grant_missing' }] },
    });
  }
}

async function replaceStoreRole(
  tx: Queryable,
  storeId: string,
  roleCode: number,
  userIds: readonly string[],
  actorUserId: string,
  now: Date,
): Promise<void> {
  await tx.query(
    `UPDATE tvastar.user_store_assignment
     SET revoked_at = $3::timestamptz, version = version + 1
     WHERE store_id = $1::bigint
       AND role_code = $2::smallint
       AND revoked_at IS NULL
       AND NOT (user_id = ANY($4::bigint[]))`,
    [storeId, roleCode, now.toISOString(), userIds],
  );
  for (const userId of userIds) {
    await tx.query(
      `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, assigned_by, assigned_at)
       SELECT $1::bigint, $2::bigint, $3::smallint, $4::bigint, $5::timestamptz
       WHERE NOT EXISTS (
         SELECT 1 FROM tvastar.user_store_assignment
         WHERE user_id = $1::bigint
           AND store_id = $2::bigint
           AND role_code = $3::smallint
           AND revoked_at IS NULL
           AND po_type_code IS NULL
       )`,
      [userId, storeId, roleCode, actorUserId, now.toISOString()],
    );
  }
}

async function moveOneAssignee(
  tx: Queryable,
  storeId: string,
  roleCode: number,
  fromUserId: string,
  toUserId: string,
  actorUserId: string,
  now: Date,
): Promise<void> {
  await tx.query(
    `UPDATE tvastar.user_store_assignment
     SET revoked_at = $4::timestamptz, version = version + 1
     WHERE store_id = $1::bigint
       AND role_code = $2::smallint
       AND user_id = $3::bigint
       AND revoked_at IS NULL`,
    [storeId, roleCode, fromUserId, now.toISOString()],
  );
  await tx.query(
    `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, assigned_by, assigned_at)
     SELECT $1::bigint, $2::bigint, $3::smallint, $4::bigint, $5::timestamptz
     WHERE NOT EXISTS (
       SELECT 1 FROM tvastar.user_store_assignment
       WHERE user_id = $1::bigint
         AND store_id = $2::bigint
         AND role_code = $3::smallint
         AND revoked_at IS NULL
         AND po_type_code IS NULL
     )`,
    [toUserId, storeId, roleCode, actorUserId, now.toISOString()],
  );
}

async function auditAssignment(
  tx: Queryable,
  actorUserId: string,
  subjectTable: string,
  subjectId: string,
  storeId: string | null,
  after: Record<string, string | number | boolean | null | readonly string[]>,
  now: Date,
): Promise<string> {
  return recordAuditEvent(tx, {
    storeId,
    actorUserId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9922,
    subjectTable,
    subjectId,
    delta: { reason_code: 'assignment_saved', after },
    effectiveAt: now,
  });
}

async function notifyAssigned(
  tx: Queryable,
  dedupeKey: string,
  storeId: string | null,
  userId: string,
): Promise<void> {
  await insertNotificationOutbox(tx, {
    dedupeKey,
    storeId,
    recipientUserId: userId,
    channelCode: NOTIFICATION_CHANNEL.SLACK,
    noticeKindCode: 9525,
    stepKey: 'assign',
    targetScreenId: 's_assignments',
    payloadJson: { event: 'assignment_saved', store_id: storeId, user_id: userId },
  });
}

function assertCanTransfer(identity: NormalizedIdentity, roleCode: number): void {
  const retail =
    roleCode === ROLE_CODE.RETAIL_REP ||
    roleCode === ROLE_CODE.STORE_MANAGER ||
    roleCode === ROLE_CODE.OPENING_TEAM;
  if (retail) {
    if (!hasRole(identity, ROLE_CODE.CITY_HEAD)) {
      throw new AppError(
        'FORBIDDEN_ROLE',
        'Only City Head can transfer Store manager, Opening team, or Retail rep work.',
      );
    }
    assertAnyAction(identity, [
      'assign.departure.transfer',
      'assign.retail_rep.save',
      'assign.opening_team.save',
    ]);
    return;
  }
  if (roleCode === ROLE_CODE.CITY_FM) {
    if (!hasRole(identity, ROLE_CODE.CENTRAL_FM)) {
      throw new AppError('FORBIDDEN_ROLE', 'Only Central FM can transfer City FM work.');
    }
    assertAnyAction(identity, ['assign.city_fm.save', 'assign.departure.transfer']);
    return;
  }
  if (!hasRole(identity, ROLE_CODE.PROJECT_HEAD)) {
    throw new AppError('FORBIDDEN_ROLE', 'Only Project Head can transfer this assignment.');
  }
  assertAnyAction(identity, ['assign.departure.transfer']);
}

export function registerAdminRoutes(app: FastifyInstance, deps: ModuleDeps): void {
  const preHandler = deps.authenticate ? [deps.authenticate] : [];

  app.get('/api/v1/admin/users', { preHandler }, async (req, reply) => {
    const query = parseStrict(ListUsersQuerySchema, req.query ?? {});
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const result = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      listAdminUsers(tx, identity, query),
    );
    const envelope = replyList(req, reply, result.items, result.page, { serverTime: now });
    return { ...envelope, pending_transfers: result.pending_transfers };
  });

  app.post('/api/v1/admin/users', { preHandler }, async (req, reply) => {
    const body = parseStrict(CreateUserBodySchema, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/admin/users',
      parsedBody: body,
    }, (tx, identity, now) =>
      createAdminUser(tx, identity, { ...body, extra_fields_json: body.extra_fields_json as ExtraFieldsMap | undefined }, now),
    );
  });

  app.post('/api/v1/admin/users/roster/parse', { preHandler }, async (req, reply) => {
    const body = parseStrict(RosterParseBodySchema, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/admin/users/roster/parse',
      parsedBody: body,
    }, (tx, identity, now) => parsePeopleRoster(tx, identity, deps, body, now));
  });

  app.post('/api/v1/admin/users/roster/confirm', { preHandler }, async (req, reply) => {
    const body = parseStrict(RosterConfirmBodySchema, req.body ?? {});
    const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
    const rows = (body.rows ?? body.edited_rows ?? body.manual_rows) as ParsedPeopleRosterRow[] | undefined;
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/admin/users/roster/confirm',
      parsedBody: { parsed_document_id: body.parsed_document_id, expected_version: expectedVersion, row_count: rows?.length ?? null },
    }, async (tx, identity, now) => {
      await assertFreshReauth(tx, identity, now);
      return confirmPeopleRoster(tx, identity, body.parsed_document_id, {
        expected_version: expectedVersion!,
        rows,
      }, now);
    });
  });

  app.patch('/api/v1/admin/users/:userId', { preHandler }, async (req, reply) => {
    const { userId } = parseStrict(UserIdParamSchema, req.params);
    const body = parseStrict(UpdateUserBodySchema, req.body ?? {});
    const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'PATCH',
      routePath: `/api/v1/admin/users/${userId}`,
      parsedBody: { ...body, expected_version: expectedVersion },
    }, (tx, identity, now) =>
      updateAdminUser(tx, identity, userId, {
        expected_version: expectedVersion!,
        display_name: body.display_name,
        phone: body.phone,
        reporting_manager_id: body.reporting_manager_id,
        vendor_company_id: body.vendor_company_id,
        grants: body.grants,
        extra_fields_json: body.extra_fields_json as ExtraFieldsMap | undefined,
      }, now),
    );
  });

  app.post('/api/v1/admin/users/:userId/disable', { preHandler }, async (req, reply) => {
    const { userId } = parseStrict(UserIdParamSchema, req.params);
    const body = parseStrict(DisableBodySchema, req.body ?? {});
    const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: `/api/v1/admin/users/${userId}/disable`,
      parsedBody: { expected_version: expectedVersion },
    }, (tx, identity, now) => disableAdminUser(tx, identity, userId, { expected_version: expectedVersion! }, now));
  });

  app.post('/api/v1/admin/users/:userId/recover', { preHandler }, async (req, reply) => {
    const { userId } = parseStrict(UserIdParamSchema, req.params);
    const body = parseStrict(RecoverBodySchema, req.body ?? {});
    const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: `/api/v1/admin/users/${userId}/recover`,
      parsedBody: { ...body, expected_version: expectedVersion },
    }, (tx, identity, now) =>
      recoverAdminUser(tx, identity, deps, userId, {
        action: body.action,
        new_email: body.new_email,
        otp_code: body.otp_code,
        expected_version: expectedVersion!,
      }, now),
    );
  });

  app.post('/api/v1/admin/users/:userId/grants', { preHandler }, async (req, reply) => {
    const { userId } = parseStrict(UserIdParamSchema, req.params);
    const body = parseStrict(GrantsBodySchema, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: `/api/v1/admin/users/${userId}/grants`,
      parsedBody: body,
    }, (tx, identity, now) => supplyUserGrants(tx, identity, userId, body, now));
  });

  app.post('/api/v1/admin/users/:userId/sessions/revoke', { preHandler }, async (req, reply) => {
    const { userId } = parseStrict(UserIdParamSchema, req.params);
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: `/api/v1/admin/users/${userId}/sessions/revoke`,
      parsedBody: {},
    }, (tx, identity, now) => revokeUserSessions(tx, identity, userId, now));
  });

  app.post('/api/v1/admin/users/:userId/stores/:storeId/revoke', { preHandler }, async (req, reply) => {
    const { userId, storeId } = parseStrict(UserStoreParamsSchema, req.params);
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: `/api/v1/admin/users/${userId}/stores/${storeId}/revoke`,
      parsedBody: {},
    }, (tx, identity, now) => revokeUserStoreAccess(tx, identity, userId, storeId, now));
  });

  app.get('/api/v1/admin/role-policies', { preHandler }, async (req, reply) => {
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const rows = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => listRolePolicies(tx, identity));
    return replySuccess(req, reply, rows, { serverTime: now });
  });

  app.post('/api/v1/admin/role-policies', { preHandler }, async (req, reply) => {
    const body = parseStrict(RolePolicyCreateSchema, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/admin/role-policies',
      parsedBody: body,
    }, (tx, identity, now) =>
      createRolePolicy(tx, identity, { ...body, extra_fields_json: body.extra_fields_json as ExtraFieldsMap | undefined }, now),
    );
  });

  app.patch('/api/v1/admin/role-policies/:roleCode', { preHandler }, async (req, reply) => {
    const { roleCode } = parseStrict(RoleCodeParamSchema, req.params);
    const body = parseStrict(RolePolicySaveSchema, req.body ?? {});
    const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'PATCH',
      routePath: `/api/v1/admin/role-policies/${roleCode}`,
      parsedBody: { ...body, expected_version: expectedVersion },
    }, (tx, identity, now) =>
      saveRolePolicy(tx, identity, roleCode, {
        expected_version: expectedVersion!,
        alias: body.alias,
        meaning: body.meaning,
        active: body.active,
        scope_kind_code: body.scope_kind_code,
        commercial_allowed: body.commercial_allowed,
        settings_keeper: body.settings_keeper,
        allowed_screens: body.allowed_screens,
        allowed_actions: body.allowed_actions,
        extra_fields_json: body.extra_fields_json as ExtraFieldsMap | undefined,
      }, now),
    );
  });

  app.get('/api/v1/admin/user-change-requests', { preHandler }, async (req, reply) => {
    const query = parseStrict(ListUcrQuerySchema, req.query ?? {});
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const result = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      listUserChangeRequests(tx, identity, query),
    );
    return replyList(req, reply, result.items, result.page, { serverTime: now });
  });

  app.post('/api/v1/admin/user-change-requests', { preHandler }, async (req, reply) => {
    const body = parseStrict(CreateUcrBodySchema, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/admin/user-change-requests',
      parsedBody: body,
    }, (tx, identity, now) => createUserChangeRequest(tx, identity, body, now));
  });

  const decideUcr = async (req: FastifyRequest, reply: FastifyReply) => {
    const { requestId } = parseStrict(RequestIdParamSchema, req.params);
    const body = parseStrict(DecideUcrBodySchema, req.body ?? {});
    const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: `/api/v1/admin/user-change-requests/${requestId}/decide`,
      parsedBody: { to_code: body.to_code, expected_version: expectedVersion },
    }, (tx, identity, now) =>
      decideUserChangeRequest(tx, identity, requestId, {
        to_code: body.to_code,
        expected_version: expectedVersion!,
        decision_note: body.decision_note,
      }, now),
    );
  };
  app.post('/api/v1/admin/user-change-requests/:requestId/decide', { preHandler }, decideUcr);
  app.post('/api/v1/admin/user-change-requests/:requestId/transitions', { preHandler }, decideUcr);

  app.get('/api/v1/admin/pack-readers', { preHandler }, async (req, reply) => {
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => listPackReaders(tx, identity));
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.post('/api/v1/admin/pack-readers', { preHandler }, async (req, reply) => {
    const body = parseStrict(PackReaderBodySchema, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/admin/pack-readers',
      parsedBody: body,
    }, (tx, identity, now) => addPackReader(tx, identity, body.user_id, now));
  });

  app.post('/api/v1/admin/pack-readers/:userId/remove', { preHandler }, async (req, reply) => {
    const { userId } = parseStrict(UserIdParamSchema, req.params);
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: `/api/v1/admin/pack-readers/${userId}/remove`,
      parsedBody: {},
    }, (tx, identity, now) => removePackReader(tx, identity, userId, now));
  });

  const listPackRequests = async (req: FastifyRequest, reply: FastifyReply) => {
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => listPackReaders(tx, identity));
    return replySuccess(req, reply, data.open_requests, { serverTime: now });
  };
  app.get('/api/v1/pack-reader-requests', { preHandler }, listPackRequests);
  app.get('/api/v1/admin/pack-reader-requests', { preHandler }, listPackRequests);

  const createPackRequest = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseStrict(PackRequestBodySchema, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/pack-reader-requests',
      parsedBody: { action_code: body.action_code },
    }, (tx, identity, now) => createPackReaderRequest(tx, identity, body, now));
  };
  app.post('/api/v1/pack-reader-requests', { preHandler }, createPackRequest);
  app.post('/api/v1/admin/pack-reader-requests', { preHandler }, createPackRequest);

  const decidePack = async (req: FastifyRequest, reply: FastifyReply) => {
    const { requestId } = parseStrict(RequestIdParamSchema, req.params);
    const body = parseStrict(DecidePackBodySchema, req.body ?? {});
    const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: `/api/v1/pack-reader-requests/${requestId}/decide`,
      parsedBody: { to_code: body.to_code, expected_version: expectedVersion },
    }, (tx, identity, now) =>
      decidePackReaderRequest(tx, identity, requestId, {
        to_code: body.to_code,
        expected_version: expectedVersion!,
      }, now),
    );
  };
  app.post('/api/v1/pack-reader-requests/:requestId/decide', { preHandler }, decidePack);
  app.post('/api/v1/admin/pack-reader-requests/:requestId/decide', { preHandler }, decidePack);
  app.post('/api/v1/admin/pack-reader-requests/:requestId/transitions', { preHandler }, decidePack);

  app.post('/api/v1/admin/pending-transfers/:transferId/transitions', { preHandler }, async (req, reply) => {
    const { transferId } = parseStrict(TransferIdParamSchema, req.params);
    const body = parseStrict(TransferDecisionSchema, req.body ?? {});
    const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: `/api/v1/admin/pending-transfers/${transferId}/transitions`,
      parsedBody: { to_code: body.to_code, expected_version: expectedVersion },
    }, (tx, identity, now) =>
      decidePendingTransfer(tx, identity, transferId, { to_code: body.to_code, expected_version: expectedVersion! }, now),
    );
  });

  const listAssignments = async (req: FastifyRequest, reply: FastifyReply) => {
    const query = parseStrict(AssignmentsQuerySchema, req.query ?? {});
    const identity = await resolveRequestIdentity(req, deps);
    if (!hasScreen(identity, 's_assignments') && !asStrings(identity.allowedActions).some((action) => action.startsWith('assign.'))) {
      throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit assignment view.');
    }
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
      const params: unknown[] = [];
      const filters: string[] = ['s.status_code NOT IN (1006, 1008, 1009)'];
      if (!identity.scopeAll) {
        const parts: string[] = [];
        if (identity.cityIds.length > 0) {
          params.push(identity.cityIds);
          parts.push(`s.city_id = ANY($${params.length}::bigint[])`);
        }
        if (identity.storeIds.length > 0) {
          params.push(identity.storeIds);
          parts.push(`s.id = ANY($${params.length}::bigint[])`);
        }
        filters.push(parts.length > 0 ? `(${parts.join(' OR ')})` : 'false');
      }
      if (query.city_id) {
        params.push(query.city_id);
        filters.push(`s.city_id = $${params.length}::bigint`);
      }
      if (query.store_id) {
        params.push(query.store_id);
        filters.push(`s.id = $${params.length}::bigint`);
      }
      const stores = await tx.query<{
        id: string;
        city_id: string;
        cluster_id: string | null;
        pm_user_id: string | null;
        version: number | string;
        store_code: string | null;
      }>(
        `SELECT s.id::text AS id, s.city_id::text AS city_id, s.cluster_id::text AS cluster_id,
                s.pm_user_id::text AS pm_user_id, s.version, s.store_code
         FROM tvastar.store s
         WHERE ${filters.join(' AND ')}
         ORDER BY s.id
         LIMIT 200`,
        params,
      );
      const storeIds = stores.rows.map((row) => row.id);
      const assignments = storeIds.length
        ? await tx.query<{ store_id: string; user_id: string; role_code: number | string }>(
            `SELECT store_id::text AS store_id, user_id::text AS user_id, role_code
             FROM tvastar.user_store_assignment
             WHERE revoked_at IS NULL AND store_id = ANY($1::bigint[])`,
            [storeIds],
          )
        : { rows: [] };
      const clusters = await tx.query<{
        id: string;
        city_id: string;
        cluster_code: string;
        name: string;
        store_manager_user_id: string | null;
        version: number | string;
      }>(
        `SELECT id::text AS id, city_id::text AS city_id, cluster_code, name,
                store_manager_user_id::text AS store_manager_user_id, version
         FROM tvastar.cluster
         WHERE active = true
           AND ($1::boolean OR city_id = ANY($2::bigint[]))
         ORDER BY id`,
        [identity.scopeAll, identity.cityIds],
      );
      const candidates = await tx.query<{ user_id: string; role_code: number | string; display_name: string }>(
        `SELECT DISTINCT u.id::text AS user_id, g.role_code, u.display_name
         FROM tvastar.app_user u
         JOIN tvastar.user_role_grant g ON g.user_id = u.id AND g.revoked_at IS NULL
         WHERE u.active = true
           AND g.role_code IN (9007, 9014, 9025)
           AND ($1::boolean OR g.city_id IS NULL OR g.city_id = ANY($2::bigint[]))
         ORDER BY g.role_code, u.id`,
        [identity.scopeAll, identity.cityIds],
      );
      const transfers = await tx.query<{
        id: string;
        from_user_id: string;
        to_user_id: string;
        role_code: number | string;
        status_code: number | string;
        version: number | string;
      }>(
        `SELECT id::text AS id, from_user_id::text AS from_user_id, to_user_id::text AS to_user_id,
                role_code, status_code, version
         FROM tvastar.pending_assignment_transfer
         WHERE status_code = 7510
         ORDER BY id
         LIMIT 100`,
      );
      let pmLoad: Array<Record<string, unknown>> | undefined;
      if (hasRole(identity, ROLE_CODE.PROJECT_HEAD) && (query.tab === undefined || query.tab === 'pm')) {
        const load = await tx.query<{
          pm_user_id: string;
          active_store_count: number | string;
          ooo_active: boolean;
          ooo_from: Date | string | null;
          ooo_until: Date | string | null;
        }>(
          `SELECT s.pm_user_id::text AS pm_user_id,
                  COUNT(*)::int AS active_store_count,
                  u.ooo_active,
                  u.ooo_from,
                  u.ooo_until
           FROM tvastar.store s
           JOIN tvastar.app_user u ON u.id = s.pm_user_id
           WHERE s.pm_user_id IS NOT NULL
             AND s.status_code NOT IN (1006, 1008, 1009)
             AND ${filters.join(' AND ')}
           GROUP BY s.pm_user_id, u.ooo_active, u.ooo_from, u.ooo_until
           ORDER BY s.pm_user_id`,
          params,
        );
        pmLoad = load.rows.map((row) => ({
          pm_user_id: row.pm_user_id,
          active_store_count: Number(row.active_store_count),
          ooo_active: row.ooo_active,
          ooo_from: row.ooo_from,
          ooo_until: row.ooo_until,
        }));
      }
      const byStore = new Map<string, Array<{ user_id: string; role_code: number }>>();
      for (const row of assignments.rows) {
        const list = byStore.get(row.store_id) ?? [];
        list.push({ user_id: row.user_id, role_code: Number(row.role_code) });
        byStore.set(row.store_id, list);
      }
      const storeRows = stores.rows.map((store) => ({
        ...store,
        version: Number(store.version),
        assignments: byStore.get(store.id) ?? [],
      }));
      const vendors = await tx.query<{
        id: string;
        kind_code: number | string;
        legal_name: string;
      }>(
        `SELECT id::text AS id, kind_code, legal_name
           FROM tvastar.vendor_company
          WHERE active = true
          ORDER BY legal_name ASC
          LIMIT 500`,
      );
      const outsideAssignments = storeIds.length
        ? await tx.query<{
            store_id: string;
            user_id: string;
            display_name: string;
            email_ci: string;
            vendor_company_id: string | null;
            vendor_name: string | null;
            role_code: number | string;
            po_type_code: number | string | null;
          }>(
            `SELECT usa.store_id::text AS store_id,
                    u.id::text AS user_id,
                    u.display_name,
                    u.email_ci,
                    u.vendor_company_id::text AS vendor_company_id,
                    vc.legal_name AS vendor_name,
                    usa.role_code,
                    usa.po_type_code
               FROM tvastar.user_store_assignment usa
               JOIN tvastar.app_user u ON u.id = usa.user_id
               LEFT JOIN tvastar.vendor_company vc ON vc.id = u.vendor_company_id
              WHERE usa.revoked_at IS NULL
                AND u.is_outside = true
                AND u.active = true
                AND usa.store_id = ANY($1::bigint[])
              ORDER BY usa.store_id, vc.legal_name NULLS LAST, u.email_ci`,
            [storeIds],
          )
        : { rows: [] };
      const payload: Record<string, unknown> = {
        stores: storeRows,
        vendors: vendors.rows.map((v) => ({
          id: v.id,
          kind_code: Number(v.kind_code),
          legal_name: v.legal_name,
        })),
        outside_assignments: outsideAssignments.rows.map((oa) => ({
          store_id: oa.store_id,
          user_id: oa.user_id,
          display_name: oa.display_name,
          email_ci: oa.email_ci,
          vendor_company_id: oa.vendor_company_id,
          vendor_name: oa.vendor_name,
          role_code: Number(oa.role_code),
          po_type_code: oa.po_type_code === null ? null : Number(oa.po_type_code),
        })),
        clusters: clusters.rows.map((row) => ({
          ...row,
          version: Number(row.version),
          store_ids: storeRows.filter((store) => store.cluster_id === row.id).map((store) => store.id),
        })),
        candidates: {
          retail_reps: candidates.rows.filter((row) => Number(row.role_code) === ROLE_CODE.RETAIL_REP),
          store_managers: candidates.rows.filter((row) => Number(row.role_code) === ROLE_CODE.STORE_MANAGER),
          opening_team: candidates.rows.filter((row) => Number(row.role_code) === ROLE_CODE.OPENING_TEAM),
        },
        pending_transfers: transfers.rows.map((row) => ({
          id: row.id,
          from_user_id: row.from_user_id,
          to_user_id: row.to_user_id,
          role_code: Number(row.role_code),
          status_code: Number(row.status_code),
          version: Number(row.version),
        })),
      };
      if (pmLoad !== undefined) payload['pm_load'] = pmLoad;
      if (storeRows.length === 0 && transfers.rows.length === 0) payload['empty_state'] = { message: EMPTY_ASSIGNMENTS };
      return payload;
    });
    return replySuccess(req, reply, data, { serverTime: now });
  };
  app.get('/api/v1/admin/assignments', { preHandler }, listAssignments);
  app.get('/api/v1/assignments', { preHandler }, listAssignments);

  const savePm = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseStrict(PmSaveSchema, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/admin/assignments/pm',
      parsedBody: body,
    }, async (tx, identity, now) => {
      if (!hasRole(identity, ROLE_CODE.PROJECT_HEAD)) {
        throw new AppError('FORBIDDEN_ROLE', 'Only Project Head can save PM assignments.');
      }
      assertAnyAction(identity, ['assign.pm.save']);
      const ordered = [...body.assignments].sort((a, b) => (a.store_id < b.store_id ? -1 : 1));
      const updated: string[] = [];
      let moved = 0;
      let auditId = '';
      for (const item of ordered) {
        const locked = await tx.query<{
          id: string;
          city_id: string;
          pm_user_id: string | null;
          version: number | string;
        }>(
          `SELECT id::text AS id, city_id::text AS city_id, pm_user_id::text AS pm_user_id, version
           FROM tvastar.store WHERE id = $1::bigint FOR UPDATE`,
          [item.store_id],
        );
        const store = locked.rows[0];
        if (!store) throw new AppError('NOT_FOUND', 'Store not found.');
        assertStoreScope(identity, store);
        const version = Number(store.version);
        if (version !== item.expected_store_version) {
          throw buildVersionConflictError({
            currentVersion: version,
            currentStatusCode: null,
            currentStatusAlias: null,
          });
        }
        await assertGrant(tx, item.pm_user_id, ROLE_CODE.PM, store.city_id);
        if (store.pm_user_id !== item.pm_user_id) {
          await tx.query(
            `UPDATE tvastar.store SET pm_user_id = $2::bigint, version = version + 1 WHERE id = $1::bigint`,
            [store.id, item.pm_user_id],
          );
          await replaceStoreRole(tx, store.id, ROLE_CODE.PM, [item.pm_user_id], identity.userId, now);
          if (store.pm_user_id !== null) {
            const movedRes = await tx.query(
              `UPDATE tvastar.task
               SET owner_user_id = $3::bigint, version = version + 1
               WHERE store_id = $1::bigint
                 AND owner_user_id = $2::bigint
                 AND status_code IN ($4::smallint, $5::smallint)`,
              [store.id, store.pm_user_id, item.pm_user_id, TASK_STATUS.OPEN, TASK_STATUS.OVERDUE],
            );
            moved += movedRes.rowCount ?? 0;
          }
          await notifyAssigned(tx, `assign-pm:${store.id}:${item.pm_user_id}`, store.id, item.pm_user_id);
        }
        auditId = await auditAssignment(tx, identity.userId, 'user_store_assignment', store.id, store.id, {
          role_code: ROLE_CODE.PM,
          pm_user_id: item.pm_user_id,
        }, now);
        updated.push(store.id);
      }
      await emitTvastarChange(tx, { entity: 'assignment', action: 'pm', row_count: updated.length });
      return {
        data: { updated_store_ids: updated, reassigned_task_count: moved },
        receipt: {
          receipt_id: auditId,
          received_at_utc: now.toISOString(),
          version: 1,
          next_holder: null,
        },
      };
    });
  };
  app.post('/api/v1/admin/assignments/pm', { preHandler }, savePm);
  app.post('/api/v1/assignments/pm', { preHandler }, savePm);

  async function saveClusterManager(
    tx: Queryable,
    identity: NormalizedIdentity,
    now: Date,
    item: {
      readonly cluster_id: string;
      readonly store_manager_user_id: string | null;
      readonly store_ids?: readonly string[];
      readonly expected_cluster_version: number;
    },
  ): Promise<string> {
    const locked = await tx.query<{
      id: string;
      city_id: string;
      version: number | string;
      store_manager_user_id: string | null;
    }>(
      `SELECT id::text AS id, city_id::text AS city_id, version, store_manager_user_id::text AS store_manager_user_id
       FROM tvastar.cluster WHERE id = $1::bigint FOR UPDATE`,
      [item.cluster_id],
    );
    const cluster = locked.rows[0];
    if (!cluster) throw new AppError('NOT_FOUND', 'Cluster not found.');
    if (!identity.scopeAll && !identity.cityIds.includes(cluster.city_id)) {
      throw new AppError('FORBIDDEN_SCOPE', 'This cluster is outside your city scope.');
    }
    const version = Number(cluster.version);
    if (version !== item.expected_cluster_version) {
      throw buildVersionConflictError({
        currentVersion: version,
        currentStatusCode: null,
        currentStatusAlias: null,
      });
    }
    if (item.store_manager_user_id !== null) {
      await assertGrant(tx, item.store_manager_user_id, ROLE_CODE.STORE_MANAGER, cluster.city_id);
    }
    await tx.query(
      `UPDATE tvastar.cluster
       SET store_manager_user_id = $2::bigint, version = version + 1
       WHERE id = $1::bigint`,
      [cluster.id, item.store_manager_user_id],
    );
    for (const storeId of item.store_ids ?? []) {
      const store = await tx.query<{ id: string; city_id: string }>(
        `SELECT id::text AS id, city_id::text AS city_id FROM tvastar.store WHERE id = $1::bigint FOR UPDATE`,
        [storeId],
      );
      const row = store.rows[0];
      if (!row) throw new AppError('NOT_FOUND', 'Store not found.');
      if (row.city_id !== cluster.city_id) {
        throw new AppError('FORBIDDEN_SCOPE', 'Store city does not match the cluster city.');
      }
      assertStoreScope(identity, row);
      await tx.query(
        `UPDATE tvastar.store SET cluster_id = $2::bigint, version = version + 1 WHERE id = $1::bigint`,
        [row.id, cluster.id],
      );
    }
    const auditId = await auditAssignment(tx, identity.userId, 'cluster', cluster.id, null, {
      cluster_id: cluster.id,
      role_code: ROLE_CODE.STORE_MANAGER,
      user_id: item.store_manager_user_id,
    }, now);
    if (item.store_manager_user_id !== null) {
      await notifyAssigned(
        tx,
        `assign-retail:cluster:${cluster.id}:${item.store_manager_user_id}`,
        null,
        item.store_manager_user_id,
      );
    }
    return auditId;
  }

  async function saveStoreRoster(
    tx: Queryable,
    identity: NormalizedIdentity,
    now: Date,
    item: {
      readonly store_id: string;
      readonly retail_rep_user_id?: string | null;
      readonly store_manager_user_ids?: readonly string[];
      readonly opening_team_user_ids?: readonly string[];
    },
  ): Promise<string> {
    const locked = await tx.query<{ id: string; city_id: string }>(
      `SELECT id::text AS id, city_id::text AS city_id FROM tvastar.store WHERE id = $1::bigint FOR UPDATE`,
      [item.store_id],
    );
    const store = locked.rows[0];
    if (!store) throw new AppError('NOT_FOUND', 'Store not found.');
    assertStoreScope(identity, store);
    if (item.retail_rep_user_id) {
      await assertGrant(tx, item.retail_rep_user_id, ROLE_CODE.RETAIL_REP, store.city_id);
    }
    for (const userId of item.store_manager_user_ids ?? []) {
      await assertGrant(tx, userId, ROLE_CODE.STORE_MANAGER, store.city_id);
    }
    for (const userId of item.opening_team_user_ids ?? []) {
      await assertGrant(tx, userId, ROLE_CODE.OPENING_TEAM, store.city_id);
    }
    if (item.retail_rep_user_id !== undefined) {
      await replaceStoreRole(
        tx,
        store.id,
        ROLE_CODE.RETAIL_REP,
        item.retail_rep_user_id === null ? [] : [item.retail_rep_user_id],
        identity.userId,
        now,
      );
    }
    if (item.store_manager_user_ids !== undefined) {
      await replaceStoreRole(tx, store.id, ROLE_CODE.STORE_MANAGER, item.store_manager_user_ids, identity.userId, now);
    }
    if (item.opening_team_user_ids !== undefined) {
      await replaceStoreRole(tx, store.id, ROLE_CODE.OPENING_TEAM, item.opening_team_user_ids, identity.userId, now);
    }
    const auditId = await auditAssignment(tx, identity.userId, 'user_store_assignment', store.id, store.id, {
      role_code: ROLE_CODE.STORE_MANAGER,
      store_id: store.id,
    }, now);
    for (const userId of item.opening_team_user_ids ?? []) {
      await notifyAssigned(tx, `assign-retail:${store.id}:${userId}`, store.id, userId);
    }
    return auditId;
  }

  const saveRetail = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseStrict(RetailOpsSchema, req.body ?? {});
    if ((body.clusters?.length ?? 0) === 0 && (body.stores?.length ?? 0) === 0) {
      throw new AppError('VALIDATION_FAILED', 'Provide at least one cluster or store assignment.', {
        details: { field_errors: [{ field: 'clusters', reason: 'clusters_or_stores_required' }] },
      });
    }
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/admin/assignments/retail-ops',
      parsedBody: body,
    }, async (tx, identity, now) => {
      assertCityHeadRetail(identity);
      const clusters = [...(body.clusters ?? [])].sort((a, b) => (a.cluster_id < b.cluster_id ? -1 : 1));
      const stores = [...(body.stores ?? [])].sort((a, b) => (a.store_id < b.store_id ? -1 : 1));
      let auditId = '';
      for (const item of clusters) auditId = await saveClusterManager(tx, identity, now, item);
      for (const item of stores) auditId = await saveStoreRoster(tx, identity, now, item);
      await emitTvastarChange(tx, { entity: 'assignment', action: 'retail_ops' });
      return {
        data: {
          updated_cluster_ids: clusters.map((item) => item.cluster_id),
          updated_store_ids: stores.map((item) => item.store_id),
          prefilled_handover_candidate_count: stores.reduce(
            (sum, item) => sum + (item.opening_team_user_ids?.length ?? 0) + (item.store_manager_user_ids?.length ?? 0),
            0,
          ),
        },
        receipt: {
          receipt_id: auditId,
          received_at_utc: now.toISOString(),
          version: 1,
          next_holder: null,
        },
      };
    });
  };
  app.post('/api/v1/admin/assignments/retail-ops', { preHandler }, saveRetail);
  app.post('/api/v1/assignments/retail-ops', { preHandler }, saveRetail);

  const saveClusterRoute = async (req: FastifyRequest, reply: FastifyReply) => {
    const { clusterId } = parseStrict(ClusterIdParamSchema, req.params);
    const body = parseStrict(ClusterSmSchema, req.body ?? {});
    const expectedVersion = extractExpectedVersion(req, body.expected_cluster_version, { required: true });
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: `/api/v1/admin/assignments/clusters/${clusterId}/store-manager`,
      parsedBody: { ...body, expected_cluster_version: expectedVersion },
    }, async (tx, identity, now) => {
      assertCityHeadRetail(identity);
      const auditId = await saveClusterManager(tx, identity, now, {
        cluster_id: clusterId,
        store_manager_user_id: body.store_manager_user_id,
        store_ids: body.store_ids,
        expected_cluster_version: expectedVersion!,
      });
      return {
        data: { cluster_id: clusterId, store_manager_user_id: body.store_manager_user_id },
        receipt: {
          receipt_id: auditId,
          received_at_utc: now.toISOString(),
          version: expectedVersion! + 1,
          next_holder: null,
        },
      };
    });
  };
  app.post('/api/v1/admin/assignments/clusters/:clusterId/store-manager', { preHandler }, saveClusterRoute);
  app.post('/api/v1/assignments/clusters/:clusterId/store-manager', { preHandler }, saveClusterRoute);

  const saveStoreRoute = async (req: FastifyRequest, reply: FastifyReply) => {
    const { storeId } = parseStrict(StoreIdParamSchema, req.params);
    const body = parseStrict(StoreAssignSchema, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: `/api/v1/admin/assignments/stores/${storeId}`,
      parsedBody: body,
    }, async (tx, identity, now) => {
      assertCityHeadRetail(identity);
      const auditId = await saveStoreRoster(tx, identity, now, { store_id: storeId, ...body });
      return {
        data: { store_id: storeId },
        receipt: {
          receipt_id: auditId,
          received_at_utc: now.toISOString(),
          version: 1,
          next_holder: null,
        },
      };
    });
  };
  app.post('/api/v1/admin/assignments/stores/:storeId', { preHandler }, saveStoreRoute);
  app.put('/api/v1/admin/assignments/stores/:storeId', { preHandler }, saveStoreRoute);
  app.post('/api/v1/assignments/stores/:storeId', { preHandler }, saveStoreRoute);
  app.put('/api/v1/assignments/stores/:storeId', { preHandler }, saveStoreRoute);

  const saveCityFm = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseStrict(CityFmSchema, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/admin/assignments/city-fm',
      parsedBody: body,
    }, async (tx, identity, now) => {
      if (!hasRole(identity, ROLE_CODE.CENTRAL_FM)) {
        throw new AppError('FORBIDDEN_ROLE', 'Only Central FM can assign a City FM.');
      }
      assertAnyAction(identity, ['assign.city_fm.save']);
      const ordered = [...body.store_ids].sort();
      let auditId = '';
      for (const storeId of ordered) {
        const locked = await tx.query<{ id: string; city_id: string }>(
          `SELECT id::text AS id, city_id::text AS city_id FROM tvastar.store WHERE id = $1::bigint FOR UPDATE`,
          [storeId],
        );
        const store = locked.rows[0];
        if (!store) throw new AppError('NOT_FOUND', 'Store not found.');
        assertStoreScope(identity, store);
        await assertGrant(tx, body.city_fm_user_id, ROLE_CODE.CITY_FM, store.city_id);
        await replaceStoreRole(tx, store.id, ROLE_CODE.CITY_FM, [body.city_fm_user_id], identity.userId, now);
        auditId = await auditAssignment(tx, identity.userId, 'user_store_assignment', store.id, store.id, {
          role_code: ROLE_CODE.CITY_FM,
          user_id: body.city_fm_user_id,
        }, now);
      }
      return {
        data: { store_ids: ordered, city_fm_user_id: body.city_fm_user_id },
        receipt: {
          receipt_id: auditId,
          received_at_utc: now.toISOString(),
          version: 1,
          next_holder: null,
        },
      };
    });
  };
  app.post('/api/v1/admin/assignments/city-fm', { preHandler }, saveCityFm);
  app.post('/api/v1/assignments/city-fm', { preHandler }, saveCityFm);

  const transferWork = async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseStrict(TransferSchema, req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/admin/assignments/transfer',
      parsedBody: {
        from_user_id: body.from_user_id,
        to_user_id: body.to_user_id,
        role_code: body.role_code,
        store_ids: body.store_ids,
      },
    }, async (tx, identity, now): Promise<WriteExecutionResult<TransferWriteData>> => {
      assertCanTransfer(identity, body.role_code);
      const ordered = [...new Set(body.store_ids)].sort();
      const stores: Array<{ id: string; city_id: string }> = [];
      for (const storeId of ordered) {
        const locked = await tx.query<{ id: string; city_id: string }>(
          `SELECT id::text AS id, city_id::text AS city_id FROM tvastar.store WHERE id = $1::bigint FOR UPDATE`,
          [storeId],
        );
        const store = locked.rows[0];
        if (!store) throw new AppError('NOT_FOUND', 'Store not found.');
        assertStoreScope(identity, store);
        stores.push(store);
      }
      const cityIds = [...new Set(stores.map((store) => store.city_id))];
      let missing = false;
      for (const cityId of cityIds) {
        const grant = await tx.query(
          `SELECT 1
           FROM tvastar.user_role_grant g
           JOIN tvastar.app_user u ON u.id = g.user_id AND u.active = true
           WHERE g.user_id = $1::bigint
             AND g.role_code = $2::smallint
             AND g.revoked_at IS NULL
             AND (g.city_id IS NULL OR g.city_id = $3::bigint)`,
          [body.to_user_id, body.role_code, cityId],
        );
        if (grant.rows.length === 0) missing = true;
      }
      if (!missing) {
        let moved = 0;
        const keepPeers =
          body.role_code === ROLE_CODE.STORE_MANAGER || body.role_code === ROLE_CODE.OPENING_TEAM;
        for (const store of stores) {
          if (keepPeers) {
            await moveOneAssignee(
              tx,
              store.id,
              body.role_code,
              body.from_user_id,
              body.to_user_id,
              identity.userId,
              now,
            );
          } else {
            await replaceStoreRole(tx, store.id, body.role_code, [body.to_user_id], identity.userId, now);
          }
          if (body.role_code === ROLE_CODE.PM) {
            await tx.query(
              `UPDATE tvastar.store SET pm_user_id = $2::bigint, version = version + 1 WHERE id = $1::bigint`,
              [store.id, body.to_user_id],
            );
          }
          const movedRes = await tx.query(
            `UPDATE tvastar.task
             SET owner_user_id = $3::bigint, version = version + 1
             WHERE store_id = $1::bigint
               AND owner_user_id = $2::bigint
               AND status_code IN ($4::smallint, $5::smallint)`,
            [store.id, body.from_user_id, body.to_user_id, TASK_STATUS.OPEN, TASK_STATUS.OVERDUE],
          );
          moved += movedRes.rowCount ?? 0;
        }
        const auditId = await recordAuditEvent(tx, {
          storeId: stores[0]?.id ?? null,
          actorUserId: identity.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: 9972,
          subjectTable: 'user_store_assignment',
          subjectId: body.to_user_id,
          delta: {
            reason_code: 'assignment_transfer',
            row_count: stores.length,
            after: { status_code: 7520, role_code: body.role_code },
          },
          effectiveAt: now,
        });
        const alias = await fetchStateAlias(tx, 7520);
        return {
          data: {
            transfer_status_code: 7520,
            transfer_status_alias: alias,
            transfer_id: null,
            transferred_store_ids: stores.map((store) => store.id),
            moved_task_count: moved,
            tool_admin_task_id: null,
          },
          receipt: {
            receipt_id: auditId,
            received_at_utc: now.toISOString(),
            version: 1,
            next_holder: null,
          },
        };
      }

      const admin = await tx.query<{ id: string }>(
        `SELECT u.id::text AS id
         FROM tvastar.app_user u
         JOIN tvastar.user_role_grant g
           ON g.user_id = u.id AND g.role_code = $1::smallint AND g.revoked_at IS NULL
         WHERE u.active = true
         ORDER BY u.id
         LIMIT 1`,
        [ROLE_CODE.TOOL_ADMIN],
      );
      const toolAdminId = admin.rows[0]?.id;
      if (!toolAdminId) {
        throw new AppError('DEPENDENCY_UNAVAILABLE', 'No active Tool admin user is configured.');
      }
      const today = indiaDateFromInstant(now);
      const dueAt = indiaDateTimeToUtc(addCalendarDays(today, 1), 23, 59, 59);
      const task = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.task (
           store_id, step_key, cycle_no, subject_table, subject_id, target_screen_id,
           title_summary, owner_user_id, original_owner_user_id, status_code, no_limit, due_at
         )
         VALUES (
           NULL, 'supply_grants', 1, 'pending_assignment_transfer', 'pending', 's_users',
           'Supply grants',
           $1::bigint, $1::bigint, $2::smallint, false, $3::timestamptz
         )
         RETURNING id::text AS id`,
        [toolAdminId, TASK_STATUS.OPEN, dueAt.toISOString()],
      );
      const taskId = task.rows[0]?.id;
      if (!taskId) throw new AppError('INTERNAL_ERROR', 'Failed to open the grant task.');
      const ins = await tx.query<{ id: string }>(
        `INSERT INTO tvastar.pending_assignment_transfer (
           from_user_id, to_user_id, role_code, city_id, store_ids,
           missing_grant_summary, reason, requested_by, task_id, status_code
         )
         VALUES (
           $1::bigint, $2::bigint, $3::smallint, $4::bigint, $5::bigint[],
           $6::text, $7::text, $8::bigint, $9::bigint, 7510
         )
         RETURNING id::text AS id`,
        [
          body.from_user_id,
          body.to_user_id,
          body.role_code,
          cityIds[0] ?? null,
          ordered,
          `missing_grant_role_${body.role_code}`,
          body.reason,
          identity.userId,
          taskId,
        ],
      );
      const transferId = ins.rows[0]?.id;
      if (!transferId) throw new AppError('INTERNAL_ERROR', 'Failed to record the pending transfer.');
      await tx.query(`UPDATE tvastar.task SET subject_id = $1::text WHERE id = $2::bigint`, [transferId, taskId]);
      let auditId: string;
      try {
        const tr = await executeStateTransition(tx, {
          fromCode: 0,
          toCode: 7510,
          roleCodes: identity.roleCodes,
          subjectTable: 'pending_assignment_transfer',
          subjectId: transferId,
          storeId: stores[0]?.id ?? null,
          actorUserId: identity.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: 9972,
          effectiveAt: now,
          delta: {
            reason_code: 'assignment_transfer_pending',
            row_count: stores.length,
            after: { status_code: 7510, role_code: body.role_code },
          },
        });
        auditId = tr.auditEventId;
      } catch (err) {
        mapTransitionErrorToAppError(err, {
          subjectTable: 'pending_assignment_transfer',
          subjectId: transferId,
          currentVersion: 1,
          currentStatusCode: 0,
          currentStatusAlias: 'None',
          allowedToCodes: [7510],
        });
      }
      return {
        data: {
          transfer_status_code: 7510,
          transfer_status_alias: await fetchStateAlias(tx, 7510),
          transfer_id: transferId,
          transferred_store_ids: [] as string[],
          moved_task_count: 0,
          tool_admin_task_id: taskId,
        },
        receipt: {
          receipt_id: auditId,
          received_at_utc: now.toISOString(),
          version: 1,
          next_holder: null,
        },
      };
    });
  };
  app.post('/api/v1/admin/assignments/transfer', { preHandler }, transferWork);
  app.post('/api/v1/assignments/transfer', { preHandler }, transferWork);

  // Outside vendor / agency / site-supervisor store login hierarchy (Company -> Employee -> Email OTP -> Store)
  const AssignOutsidePersonSchema = z
    .object({
      vendor_company_id: BigIntIdSchema,
      email: z.string().trim().email().max(254),
      display_name: z.string().trim().min(1).max(200),
      phone: z.string().trim().max(32).nullable().optional(),
      role_code: z.union([
        z.literal(9018),
        z.literal(9019),
        z.literal(9021),
        z.literal(9022),
      ]),
      po_type_code: z.number().int().min(9101).max(9149).nullable().optional(),
    })
    .strict();

  const AssignAgencySchema = z
    .object({
      vendor_company_id: BigIntIdSchema,
    })
    .strict();

  const ProposeTradeVendorSchema = z
    .object({
      vendor_company_id: BigIntIdSchema,
      po_type_code: z.number().int().min(9101).max(9149),
    })
    .strict();

  app.post(
    '/api/v1/admin/assignments/stores/:storeId/outside-people',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const body = parseStrict(AssignOutsidePersonSchema, req.body ?? {});
      if (body.po_type_code === 9112) {
        throw new AppError('RETIRED_CODE', 'Design PO type 9112 is retired (DM-W428).');
      }
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/admin/assignments/stores/${storeId}/outside-people`,
          parsedBody: body,
        },
        async (tx, identity, now) => {
          assertAnyAction(identity, ['assign.outside.manage']);
          const storeRes = await tx.query<{ id: string; city_id: string }>(
            `SELECT id::text AS id, city_id::text AS city_id FROM tvastar.store WHERE id = $1::bigint FOR UPDATE`,
            [storeId],
          );
          const store = storeRes.rows[0];
          if (!store) throw new AppError('NOT_FOUND', 'Store not found.');
          assertStoreScope(identity, store);

          const vcRes = await tx.query<{ id: string; kind_code: number | string; active: boolean; legal_name: string }>(
            `SELECT id::text AS id, kind_code, active, legal_name
               FROM tvastar.vendor_company
              WHERE id = $1::bigint`,
            [body.vendor_company_id],
          );
          const vc = vcRes.rows[0];
          if (!vc || !vc.active) {
            throw new AppError('VALIDATION_FAILED', 'Selected vendor company was not found or is inactive.', {
              details: { field_errors: [{ field: 'vendor_company_id', reason: 'unknown_or_inactive_vendor' }] },
            });
          }

          const emailCi = body.email.trim().toLowerCase();
          const existingRes = await tx.query<{
            id: string;
            is_outside: boolean;
            vendor_company_id: string | null;
            active: boolean;
          }>(
            `SELECT id::text AS id, is_outside, vendor_company_id::text AS vendor_company_id, active
               FROM tvastar.app_user
              WHERE email_ci = $1::text
              FOR UPDATE`,
            [emailCi],
          );
          let targetUserId: string;
          const existing = existingRes.rows[0];
          if (existing) {
            if (!existing.is_outside || existing.vendor_company_id !== vc.id) {
              throw new AppError(
                'DUPLICATE_CONFLICT',
                'That email belongs to internal staff or a different vendor company.',
              );
            }
            targetUserId = existing.id;
            await tx.query(
              `UPDATE tvastar.app_user
                  SET display_name = $2::text,
                      phone = COALESCE($3::text, phone),
                      active = true,
                      deactivated_at = NULL,
                      version = version + 1
                WHERE id = $1::bigint`,
              [targetUserId, body.display_name.trim(), body.phone ?? null],
            );
          } else {
            const insU = await tx.query<{ id: string }>(
              `INSERT INTO tvastar.app_user (email_ci, display_name, phone, is_outside, vendor_company_id, active)
               VALUES ($1::text, $2::text, $3::text, true, $4::bigint, true)
               RETURNING id::text AS id`,
              [emailCi, body.display_name.trim(), body.phone ?? null, vc.id],
            );
            targetUserId = insU.rows[0]!.id;
          }

          await tx.query(
            `INSERT INTO tvastar.user_role_grant (user_id, role_code, granted_by)
             SELECT $1::bigint, $2::smallint, $3::bigint
              WHERE NOT EXISTS (
                SELECT 1 FROM tvastar.user_role_grant
                 WHERE user_id = $1::bigint
                   AND role_code = $2::smallint
                   AND revoked_at IS NULL
              )`,
            [targetUserId, body.role_code, identity.userId],
          );

          const poType = body.po_type_code ?? null;
          await tx.query(
            `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, po_type_code, assigned_by)
             SELECT $1::bigint, $2::bigint, $3::smallint, $4::smallint, $5::bigint
              WHERE NOT EXISTS (
                SELECT 1 FROM tvastar.user_store_assignment
                 WHERE user_id = $1::bigint
                   AND store_id = $2::bigint
                   AND role_code = $3::smallint
                   AND COALESCE(po_type_code, 0) = COALESCE($4::smallint, 0)
                   AND revoked_at IS NULL
              )`,
            [targetUserId, store.id, body.role_code, poType, identity.userId],
          );

          const auditId = await auditAssignment(
            tx,
            identity.userId,
            'user_store_assignment',
            `${targetUserId}:${store.id}:${body.role_code}`,
            store.id,
            {
              role_code: body.role_code,
              user_id: targetUserId,
              vendor_company_id: vc.id,
              po_type_code: poType,
            },
            now,
          );
          await emitTvastarChange(tx, { entity: 'assignment', action: 'outside_person' });
          return {
            httpStatus: 201,
            data: {
              store_id: store.id,
              user_id: targetUserId,
              email_ci: emailCi,
              display_name: body.display_name.trim(),
              vendor_company_id: vc.id,
              vendor_name: vc.legal_name,
              role_code: body.role_code,
              po_type_code: poType,
            },
            receipt: {
              receipt_id: auditId,
              received_at_utc: now.toISOString(),
              version: 1,
              next_holder: null,
            },
          };
        },
      );
    },
  );

  app.post(
    '/api/v1/admin/assignments/stores/:storeId/outside-people/:userId/revoke',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { userId, storeId } = parseStrict(UserStoreParamsSchema, req.params);
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/admin/assignments/stores/${storeId}/outside-people/${userId}/revoke`,
          parsedBody: {},
        },
        (tx, identity, now) => revokeUserStoreAccess(tx, identity, userId, storeId, now),
      );
    },
  );

  app.post(
    '/api/v1/admin/assignments/stores/:storeId/agency',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const body = parseStrict(AssignAgencySchema, req.body ?? {});
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/admin/assignments/stores/${storeId}/agency`,
          parsedBody: body,
        },
        async (tx, identity, now) => {
          assertAnyAction(identity, ['assign.agency.save']);
          const storeRes = await tx.query<{ id: string; city_id: string }>(
            `SELECT id::text AS id, city_id::text AS city_id FROM tvastar.store WHERE id = $1::bigint FOR UPDATE`,
            [storeId],
          );
          const store = storeRes.rows[0];
          if (!store) throw new AppError('NOT_FOUND', 'Store not found.');
          assertStoreScope(identity, store);

          const vcRes = await tx.query<{ id: string; kind_code: number | string; active: boolean }>(
            `SELECT id::text AS id, kind_code, active FROM tvastar.vendor_company WHERE id = $1::bigint`,
            [body.vendor_company_id],
          );
          const vc = vcRes.rows[0];
          if (!vc || !vc.active || Number(vc.kind_code) !== 9732) {
            throw new AppError('VALIDATION_FAILED', 'Select an active Design Agency (kind 9732).', {
              details: { field_errors: [{ field: 'vendor_company_id', reason: 'invalid_design_agency' }] },
            });
          }

          const linked = await tx.query(
            `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, po_type_code, assigned_by)
             SELECT u.id, $1::bigint, 9018, NULL, $3::bigint
               FROM tvastar.app_user u
               JOIN tvastar.user_role_grant g
                 ON g.user_id = u.id AND g.role_code = 9018 AND g.revoked_at IS NULL
              WHERE u.vendor_company_id = $2::bigint
                AND u.is_outside = true
                AND u.active = true
                AND NOT EXISTS (
                  SELECT 1 FROM tvastar.user_store_assignment usa
                   WHERE usa.user_id = u.id
                     AND usa.store_id = $1::bigint
                     AND usa.role_code = 9018
                     AND usa.revoked_at IS NULL
                )`,
            [store.id, vc.id, identity.userId],
          );
          const auditId = await auditAssignment(
            tx,
            identity.userId,
            'user_store_assignment',
            `${vc.id}:${store.id}:9018`,
            store.id,
            { role_code: 9018, vendor_company_id: vc.id, row_count: linked.rowCount ?? 0 },
            now,
          );
          return {
            data: { store_id: store.id, vendor_company_id: vc.id, assigned_users: linked.rowCount ?? 0 },
            receipt: {
              receipt_id: auditId,
              received_at_utc: now.toISOString(),
              version: 1,
              next_holder: null,
            },
          };
        },
      );
    },
  );

  app.post(
    '/api/v1/admin/assignments/stores/:storeId/trades/propose',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const body = parseStrict(ProposeTradeVendorSchema, req.body ?? {});
      if (body.po_type_code === 9112) {
        throw new AppError('RETIRED_CODE', 'Design PO type 9112 is retired (DM-W428).');
      }
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/admin/assignments/stores/${storeId}/trades/propose`,
          parsedBody: body,
        },
        async (tx, identity, now) => {
          assertAnyAction(identity, ['assign.vendor.save']);
          const storeRes = await tx.query<{ id: string; city_id: string }>(
            `SELECT id::text AS id, city_id::text AS city_id FROM tvastar.store WHERE id = $1::bigint FOR UPDATE`,
            [storeId],
          );
          const store = storeRes.rows[0];
          if (!store) throw new AppError('NOT_FOUND', 'Store not found.');
          assertStoreScope(identity, store);

          const vcRes = await tx.query<{ id: string; kind_code: number | string; active: boolean }>(
            `SELECT id::text AS id, kind_code, active FROM tvastar.vendor_company WHERE id = $1::bigint`,
            [body.vendor_company_id],
          );
          const vc = vcRes.rows[0];
          if (!vc || !vc.active || Number(vc.kind_code) !== 9731) {
            throw new AppError('VALIDATION_FAILED', 'Select an active Build Vendor (kind 9731).', {
              details: { field_errors: [{ field: 'vendor_company_id', reason: 'invalid_build_vendor' }] },
            });
          }

          const alloc = await tx.query<{ id: string }>(
            `INSERT INTO tvastar.vendor_allocation (
               store_id, po_type_code, vendor_company_id, proposal_status_code, selected_by, active
             ) VALUES ($1::bigint, $2::smallint, $3::bigint, 2910, $4::bigint, true)
             RETURNING id::text AS id`,
            [store.id, body.po_type_code, vc.id, identity.userId],
          );
          const linked = await tx.query(
            `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, po_type_code, assigned_by)
             SELECT u.id, $1::bigint, 9019, $3::smallint, $4::bigint
               FROM tvastar.app_user u
               JOIN tvastar.user_role_grant g
                 ON g.user_id = u.id AND g.role_code = 9019 AND g.revoked_at IS NULL
              WHERE u.vendor_company_id = $2::bigint
                AND u.is_outside = true
                AND u.active = true
                AND NOT EXISTS (
                  SELECT 1 FROM tvastar.user_store_assignment usa
                   WHERE usa.user_id = u.id
                     AND usa.store_id = $1::bigint
                     AND usa.role_code = 9019
                     AND COALESCE(usa.po_type_code, 0) = COALESCE($3::smallint, 0)
                     AND usa.revoked_at IS NULL
                )`,
            [store.id, vc.id, body.po_type_code, identity.userId],
          );
          const auditId = await auditAssignment(
            tx,
            identity.userId,
            'vendor_allocation',
            alloc.rows[0]!.id,
            store.id,
            { po_type_code: body.po_type_code, vendor_company_id: vc.id, row_count: linked.rowCount ?? 0 },
            now,
          );
          return {
            httpStatus: 201,
            data: {
              allocation_id: alloc.rows[0]!.id,
              store_id: store.id,
              vendor_company_id: vc.id,
              po_type_code: body.po_type_code,
              assigned_users: linked.rowCount ?? 0,
            },
            receipt: {
              receipt_id: auditId,
              received_at_utc: now.toISOString(),
              version: 1,
              next_holder: null,
            },
          };
        },
      );
    },
  );
}
