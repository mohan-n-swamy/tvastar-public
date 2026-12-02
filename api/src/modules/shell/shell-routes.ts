// rigor: small (leaf worker under repo-root .rigor.md)
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  BigIntIdSchema,
  CodeIntSchema,
  CursorSchema,
  IsoDateSchema,
  RoleCodeSchema,
  StateTransitionRequestSchema,
  UuidV7Schema,
} from '@tvastar/contracts';
import { AppError } from '@tvastar/core';
import {
  AUDIT_ORIGIN_CODE,
  pullAndSynchrms_providerToDb,
  recordAuditEvent,
  withRlsTx,
  type Queryable,
} from '@tvastar/db';
import {
  applyStandardHeaders,
  replyList,
  replySuccess,
  zodErrorToAppError,
} from '../../http/error-handler.js';
import { extractExpectedVersion } from '../../http/idempotency.js';
import {
  ackPmMeasuresNotice,
  completeHandedOverTask,
  confirmStoreStagePlan,
  correctStoreHistoricalDates,
  decideEventDispute,
  decideTaskHandover,
  exportBoardStoresCsv,
  getProfile,
  getRulesDrawer,
  getStoreDetail,
  listBoardStores,
  listNotifications,
  listTasks,
  markNotificationSeen,
  nominateVendorSupervisor,
  nowOf,
  offerTaskHandover,
  reportStoreEventDispute,
  replayDeadLetterNotification,
  resolveRequestIdentity,
  runIdempotentWrite,
  saveProfileOoo,
  toRlsScope,
  transitionStoreLifecycle,
  buildVersionConflictError,
  type ModuleDeps,
  type NormalizedIdentity,
  type RequestIdentity,
} from './store-spine-service.js';

export type { ModuleDeps, RequestIdentity };

// ---------------------------------------------------------------------------
// Strict Zod schemas (16-api-conventions §6.2: unknown query/body keys -> 422)
// ---------------------------------------------------------------------------

function parseStrict<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw zodErrorToAppError(parsed.error);
  }
  return parsed.data;
}

const StrictBooleanQuerySchema = z
  .union([z.literal('true'), z.literal('false'), z.boolean()])
  .transform((v) => v === true || v === 'true');

const RulesDrawerQuerySchema = z
  .object({
    screen_id: z.string().trim().min(1).max(80),
    store_id: BigIntIdSchema.optional(),
  })
  .strict();

const ListTasksQuerySchema = z
  .object({
    view: z.enum(['pending', 'completed']).default('pending'),
    store_id: BigIntIdSchema.optional(),
    zone_id: BigIntIdSchema.optional(),
    city_id: BigIntIdSchema.optional(),
    cluster_id: BigIntIdSchema.optional(),
    role_code: z.coerce.number().int().min(9001).max(9099).optional(),
    pm_user_id: BigIntIdSchema.optional(),
    vendor_company_id: BigIntIdSchema.optional(),
    due: z.enum(['overdue', 'today', 'upcoming', 'no_limit']).optional(),
    cursor: CursorSchema.optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();

const OfferTaskHandoverBodySchema = z
  .object({
    to_user_id: BigIntIdSchema,
    expected_version: z.number().int().min(1).optional(),
    note: z.string().trim().max(500).optional(),
  })
  .strict();

const DecideTaskHandoverBodySchema = z
  .object({
    to_code: z.union([z.literal(8202), z.literal(8203)]),
    expected_version: z.number().int().min(1).optional(),
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

const TaskTransitionBodySchema = StateTransitionRequestSchema.extend({
  expected_version: z.number().int().min(1).optional(),
  payload: z
    .object({
      note: z.string().trim().min(3).max(500).optional(),
      proof_file_id: UuidV7Schema.optional(),
    })
    .strict()
    .optional(),
}).strict();

const AckPmMeasuresBodySchema = z
  .object({
    master_version_id: BigIntIdSchema,
  })
  .strict();

const NominateVendorSupervisorBodySchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
    display_name: z.string().trim().min(2).max(120),
    po_type_code: CodeIntSchema.optional(),
  })
  .strict();

const BoardQuerySchema = z
  .object({
    zone_id: BigIntIdSchema.optional(),
    city_id: BigIntIdSchema.optional(),
    cluster_id: BigIntIdSchema.optional(),
    role_code: z.coerce.number().int().min(9001).max(9099).optional(),
    pm_user_id: BigIntIdSchema.optional(),
    vendor_company_id: BigIntIdSchema.optional(),
    status_code: z.coerce.number().int().min(1000).max(9999).optional(),
    stage_code: z.coerce.number().int().min(1000).max(9999).optional(),
    health_code: z.coerce
      .number()
      .int()
      .refine((v): v is 8001 | 8002 | 8003 | 8004 => v >= 8001 && v <= 8004, {
        message: 'health_code must be one of 8001, 8002, 8003, 8004',
      })
      .optional(),
    period: z.enum(['all', 'this_month', 'this_quarter', 'last_90d']).optional(),
    include_closed: StrictBooleanQuerySchema.default(false),
    cursor: CursorSchema.optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();

const BoardExportQuerySchema = BoardQuerySchema.extend({
  format: z.literal('csv'),
}).strict();

const ConfirmStagePlanBodySchema = z
  .object({
    expected_version: z.number().int().min(1).optional(),
    stages: z
      .array(
        z
          .object({
            stage_code: z.union([
              z.literal(9741),
              z.literal(9744),
              z.literal(9742),
              z.literal(9743),
            ]),
            confirmed_start: IsoDateSchema,
          })
          .strict(),
      )
      .length(4),
  })
  .strict();

const CorrectStoreDatesBodySchema = z
  .object({
    expected_version: z.number().int().min(1).optional(),
    committed_handover_date: IsoDateSchema.optional(),
    rent_free_start_date: IsoDateSchema.optional(),
    rent_free_days: z.number().int().min(0).max(3650).optional(),
    rent_start_date: IsoDateSchema.optional(),
    correction_reason: z.string().trim().min(10).max(500),
  })
  .strict();

const StoreTransitionBodySchema = StateTransitionRequestSchema.extend({
  expected_version: z.number().int().min(1).optional(),
}).strict();

const ReportDisputeBodySchema = z
  .object({
    reason: z.string().trim().min(10).max(1000),
    proof_file_id: UuidV7Schema.nullable().optional(),
  })
  .strict();

const DecideDisputeBodySchema = z
  .object({
    to_code: z.union([z.literal(7620), z.literal(7630)]),
    expected_version: z.number().int().min(1).optional(),
    decision_note: z.string().trim().min(5).max(1000).optional(),
    reason: z.string().trim().min(5).max(1000).optional(),
  })
  .strict();

const ListNotificationsQuerySchema = z
  .object({
    group: z.enum(['all', 'failed', 'open', 'readonly']).default('all'),
    cursor: CursorSchema.optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();

const SaveOooBodySchema = z
  .object({
    ooo_active: z.boolean(),
    ooo_from: IsoDateSchema.nullable().optional().default(null),
    ooo_until: IsoDateSchema.nullable().optional().default(null),
    expected_version: z.number().int().min(1).optional(),
  })
  .strict();

const TaskIdParamSchema = z.object({ taskId: BigIntIdSchema }).strict();
const StoreIdParamSchema = z.object({ storeId: BigIntIdSchema }).strict();
const StoreEventParamsSchema = z
  .object({ storeId: BigIntIdSchema, auditEventId: BigIntIdSchema })
  .strict();
const StoreDisputeParamsSchema = z
  .object({ storeId: BigIntIdSchema, disputeId: BigIntIdSchema })
  .strict();
const DisputeIdParamSchema = z.object({ disputeId: BigIntIdSchema }).strict();
const OutboxIdParamSchema = z.object({ outboxId: BigIntIdSchema }).strict();

const ReplayNotificationBodySchema = z
  .object({
    expected_version: z.number().int().min(1).optional(),
    repair_note: z.string().trim().max(500).optional(),
  })
  .strict();
const NotificationIdParamSchema = z.object({ id: BigIntIdSchema }).strict();
const StoreItemParamsSchema = z
  .object({ storeId: BigIntIdSchema, itemId: BigIntIdSchema })
  .strict();
const ResubmitRevisionBodySchema = z
  .object({
    expected_version: z.number().int().min(1).optional(),
    reason: z.string().trim().min(1).max(1000),
    replacement_file_ids: z.array(UuidV7Schema).max(50).optional(),
    parsed_document_id: BigIntIdSchema.nullable().optional(),
    point_responses: z
      .array(
        z
          .object({
            revision_point_id: BigIntIdSchema,
            reply_text: z.string().trim().min(1).max(2000).nullable().optional(),
            reply_file_id: UuidV7Schema.nullable().optional(),
          })
          .strict(),
      )
      .max(200),
  })
  .strict();

interface CycleRow {
  readonly id: string;
  readonly store_id: string;
  readonly kind_code: number | string;
  readonly subject_table: string;
  readonly subject_id: string;
  readonly cycle_no: number | string;
  readonly round_no: number | string;
  readonly direction_note: string | null;
  readonly version: number | string;
  readonly opened_at: Date | string;
  readonly closed_at: Date | string | null;
}

const CYCLE_COLUMNS = `c.id::text AS id, c.store_id::text AS store_id, c.kind_code, c.subject_table,
       c.subject_id::text AS subject_id, c.cycle_no, c.round_no, c.direction_note, c.version,
       c.opened_at, c.closed_at`;

async function loadRevisionPoints(
  tx: Queryable,
  storeId: string,
  cycleId: string,
): Promise<Record<string, unknown>[]> {
  const res = await tx.query<Record<string, unknown>>(
    `SELECT rp.id::text AS id, rp.approval_turn_id::text AS approval_turn_id, rp.round_no,
            rp.target_part_code, rp.part_ref, rp.design_rule_ref, rp.point_text,
            rp.requires_new_photo, rp.raised_by::text AS raised_by, rp.raised_at,
            rp.reply_text, rp.reply_file_id::text AS reply_file_id,
            rp.replied_by::text AS replied_by, rp.replied_at, rp.resolved_at, rp.version
     FROM tvastar.revision_point rp
     JOIN tvastar.approval_turn t ON t.id = rp.approval_turn_id
     WHERE rp.store_id = $1::bigint
       AND t.approval_cycle_id = $2::bigint
     ORDER BY rp.raised_at ASC, rp.id ASC`,
    [storeId, cycleId],
  );
  return res.rows;
}

async function loadTurns(tx: Queryable, cycleId: string): Promise<Record<string, unknown>[]> {
  const res = await tx.query<Record<string, unknown>>(
    `SELECT t.id::text AS id, t.round_no, t.sequence_order, t.approver_role_code,
            t.assigned_user_id::text AS assigned_user_id, t.status_code, t.due_at,
            t.decided_by::text AS decided_by, t.decided_at, t.justification,
            t.rejection_reason, t.part_scope_key, t.version
     FROM tvastar.approval_turn t
     WHERE t.approval_cycle_id = $1::bigint
     ORDER BY t.round_no ASC, t.sequence_order ASC, t.id ASC`,
    [cycleId],
  );
  return res.rows;
}

function shapeCycle(c: CycleRow): Record<string, unknown> {
  return {
    id: c.id,
    store_id: c.store_id,
    kind_code: Number(c.kind_code),
    subject_table: c.subject_table,
    subject_id: c.subject_id,
    cycle_no: Number(c.cycle_no),
    round_no: Number(c.round_no),
    direction_note: c.direction_note,
    version: Number(c.version),
    opened_at: c.opened_at,
    closed_at: c.closed_at,
  };
}

async function loadReviewItem(
  tx: Queryable,
  storeId: string,
  itemId: string,
): Promise<Record<string, unknown>> {
  // :itemId is an approval_turn id (preferred) or an approval_cycle id.
  const turnRes = await tx.query<CycleRow & { turn_id: string }>(
    `SELECT t.id::text AS turn_id, ${CYCLE_COLUMNS}
     FROM tvastar.approval_turn t
     JOIN tvastar.approval_cycle c ON c.id = t.approval_cycle_id
     WHERE t.id = $1::bigint AND c.store_id = $2::bigint`,
    [itemId, storeId],
  );
  let cycleRow: CycleRow | undefined = turnRes.rows[0];
  const focusTurnId = turnRes.rows[0]?.turn_id ?? null;
  if (!cycleRow) {
    const cycleRes = await tx.query<CycleRow>(
      `SELECT ${CYCLE_COLUMNS}
       FROM tvastar.approval_cycle c
       WHERE c.id = $1::bigint AND c.store_id = $2::bigint`,
      [itemId, storeId],
    );
    cycleRow = cycleRes.rows[0];
  }
  if (!cycleRow) {
    throw new AppError('NOT_FOUND', 'Review item not found.');
  }
  const [turns, points] = await Promise.all([
    loadTurns(tx, cycleRow.id),
    loadRevisionPoints(tx, storeId, cycleRow.id),
  ]);
  return {
    item_id: itemId,
    focus_turn_id: focusTurnId,
    cycle: shapeCycle(cycleRow),
    turns,
    revision_points: points,
  };
}

async function loadRevisionItem(
  tx: Queryable,
  storeId: string,
  itemId: string,
): Promise<Record<string, unknown>> {
  const res = await tx.query<CycleRow>(
    `SELECT ${CYCLE_COLUMNS}
     FROM tvastar.approval_cycle c
     WHERE c.id = $1::bigint AND c.store_id = $2::bigint`,
    [itemId, storeId],
  );
  const cycleRow = res.rows[0];
  if (!cycleRow) {
    throw new AppError('NOT_FOUND', 'Revision item not found.');
  }
  const points = await loadRevisionPoints(tx, storeId, cycleRow.id);
  return {
    item_id: itemId,
    cycle: shapeCycle(cycleRow),
    revision_points: points,
    open_point_count: points.filter((p) => p['resolved_at'] === null).length,
  };
}

async function resubmitRevision(
  tx: Queryable,
  identity: NormalizedIdentity,
  storeId: string,
  itemId: string,
  body: z.infer<typeof ResubmitRevisionBodySchema>,
  expectedVersion: number,
  now: Date,
) {
  const curRes = await tx.query<CycleRow>(
    `SELECT ${CYCLE_COLUMNS}
     FROM tvastar.approval_cycle c
     WHERE c.id = $1::bigint AND c.store_id = $2::bigint
     FOR UPDATE`,
    [itemId, storeId],
  );
  const cur = curRes.rows[0];
  if (!cur) {
    throw new AppError('NOT_FOUND', 'Revision item not found.');
  }
  const currentVersion = Number(cur.version);
  if (currentVersion !== expectedVersion) {
    throw buildVersionConflictError({
      currentVersion,
      currentStatusCode: null,
      currentStatusAlias: null,
    });
  }
  if (cur.closed_at !== null) {
    throw new AppError('ILLEGAL_TRANSITION', 'This approval cycle is closed and cannot be resubmitted.');
  }

  for (const resp of body.point_responses) {
    const replyText = resp.reply_text ?? null;
    const replyFileId = resp.reply_file_id ?? null;
    if (replyText === null && replyFileId === null) continue;
    const upd = await tx.query<{ id: string }>(
      `UPDATE tvastar.revision_point rp
       SET reply_text = $1::text,
           reply_file_id = $2::uuid,
           replied_by = $3::bigint,
           replied_at = $4::timestamptz,
           version = rp.version + 1
       FROM tvastar.approval_turn t
       WHERE rp.id = $5::bigint
         AND rp.store_id = $6::bigint
         AND t.id = rp.approval_turn_id
         AND t.approval_cycle_id = $7::bigint
         AND rp.resolved_at IS NULL
       RETURNING rp.id::text AS id`,
      [replyText, replyFileId, identity.userId, now.toISOString(), resp.revision_point_id, storeId, cur.id],
    );
    if (!upd.rows[0]) {
      throw new AppError('NOT_FOUND', `Revision point ${resp.revision_point_id} not found on this cycle.`);
    }
  }

  const unanswered = await tx.query<{ n: string }>(
    `SELECT count(*)::text AS n
     FROM tvastar.revision_point rp
     JOIN tvastar.approval_turn t ON t.id = rp.approval_turn_id
     WHERE rp.store_id = $1::bigint
       AND t.approval_cycle_id = $2::bigint
       AND rp.resolved_at IS NULL
       AND rp.replied_at IS NULL`,
    [storeId, cur.id],
  );
  if (Number(unanswered.rows[0]?.n ?? '0') > 0) {
    throw new AppError('VALIDATION_FAILED', 'Every open revision point needs a reply before resubmitting.', {
      details: {
        field_errors: [{ field: 'point_responses', reason: 'unanswered revision points remain' }],
      },
    });
  }

  const upd = await tx.query<{ round_no: number | string; version: number | string }>(
    `UPDATE tvastar.approval_cycle
     SET round_no = round_no + 1,
         version = version + 1
     WHERE id = $1::bigint AND store_id = $2::bigint
     RETURNING round_no, version`,
    [cur.id, storeId],
  );
  const updRow = upd.rows[0];
  if (!updRow) {
    throw new AppError('NOT_FOUND', 'Revision item not found.');
  }
  const nextVersion = Number(updRow.version);
  const nextRound = Number(updRow.round_no);

  const auditEventId = await recordAuditEvent(tx, {
    storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9941,
    subjectTable: 'approval_cycle',
    subjectId: cur.id,
    delta: {
      before: { round_no: Number(cur.round_no), version: currentVersion },
      after: { round_no: nextRound, version: nextVersion },
    },
    effectiveAt: now,
  });

  return {
    etag: `W/"v${nextVersion}"`,
    data: { id: cur.id, store_id: storeId, round_no: nextRound, version: nextVersion },
    receipt: {
      receipt_id: auditEventId,
      received_at_utc: now.toISOString(),
      version: nextVersion,
      next_holder: null,
    },
  };
}

// Ensure RoleCodeSchema is used cleanly where needed
void RoleCodeSchema;

export function registerShellRoutes(app: FastifyInstance, deps: ModuleDeps): void {
  const preHandler = deps.authenticate ? [deps.authenticate] : [];

  // 1. Rules Drawer (20-shared §1.4)
  if (!app.hasRoute({ method: 'GET', url: '/api/v1/settings/rules-drawer' })) {
    app.get(
      '/api/v1/settings/rules-drawer',
      { preHandler },
      async (req: FastifyRequest, reply: FastifyReply) => {
        const query = parseStrict(RulesDrawerQuerySchema, req.query ?? {});
        const identity = await resolveRequestIdentity(req, deps);
        const now = nowOf(deps);
        const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
          getRulesDrawer(tx, query.screen_id, query.store_id ?? null),
        );
        return replySuccess(req, reply, data, { serverTime: now });
      },
    );
  }

  // 2. s_tasks — List, Handover Offer/Decide, Complete Handed-Over Item, PM Ack, Vendor Supervisor
  app.get(
    '/api/v1/tasks',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const query = parseStrict(ListTasksQuerySchema, req.query ?? {});
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      const result = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
        listTasks(tx, identity, query, now),
      );
      const envelope = replyList(req, reply, result.items, result.page, { serverTime: now });
      return { ...envelope, summary: result.summary };
    },
  );

  app.post(
    '/api/v1/tasks/:taskId/handover/offer',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { taskId } = parseStrict(TaskIdParamSchema, req.params);
      const body = parseStrict(OfferTaskHandoverBodySchema, req.body ?? {});
      const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/tasks/${taskId}/handover/offer`,
          parsedBody: { ...body, expected_version: expectedVersion },
        },
        (tx, identity, now) =>
          offerTaskHandover(
            tx,
            identity,
            taskId,
            {
              to_user_id: body.to_user_id,
              expected_version: expectedVersion!,
              note: body.note,
            },
            now,
          ),
      );
    },
  );

  const handleDecideHandover = async (req: FastifyRequest, reply: FastifyReply) => {
    const { taskId } = parseStrict(TaskIdParamSchema, req.params);
    const body = parseStrict(DecideTaskHandoverBodySchema, req.body ?? {});
    const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/tasks/${taskId}/handover/decide`,
        parsedBody: { ...body, expected_version: expectedVersion },
      },
      (tx, identity, now) =>
        decideTaskHandover(
          tx,
          identity,
          taskId,
          {
            to_code: body.to_code,
            expected_version: expectedVersion!,
            reason: body.reason,
          },
          now,
        ),
    );
  };

  app.post('/api/v1/tasks/:taskId/handover/decide', { preHandler }, handleDecideHandover);
  app.post('/api/v1/tasks/:taskId/handover/respond', { preHandler }, handleDecideHandover);

  app.post(
    '/api/v1/tasks/:taskId/transitions',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { taskId } = parseStrict(TaskIdParamSchema, req.params);
      const body = parseStrict(TaskTransitionBodySchema, req.body ?? {});
      const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/tasks/${taskId}/transitions`,
          parsedBody: { ...body, expected_version: expectedVersion },
        },
        (tx, identity, now) =>
          completeHandedOverTask(
            tx,
            identity,
            taskId,
            {
              to_code: body.to_code,
              expected_version: expectedVersion!,
              payload: body.payload,
            },
            now,
          ),
      );
    },
  );

  app.post(
    '/api/v1/tasks/pm-measures-notice/ack',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const body = parseStrict(AckPmMeasuresBodySchema, req.body ?? {});
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: '/api/v1/tasks/pm-measures-notice/ack',
          parsedBody: body,
        },
        (tx, identity, now) => ackPmMeasuresNotice(tx, identity, body.master_version_id, now),
      );
    },
  );

  app.post(
    '/api/v1/stores/:storeId/vendor-supervisors',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const body = parseStrict(NominateVendorSupervisorBodySchema, req.body ?? {});
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/stores/${storeId}/vendor-supervisors`,
          parsedBody: body,
        },
        (tx, identity, now) => nominateVendorSupervisor(tx, identity, storeId, body, now),
      );
    },
  );

  // 3. s_board — Running Projects Board + CSV Export
  app.get(
    '/api/v1/stores',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const query = parseStrict(BoardQuerySchema, req.query ?? {});
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      const result = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
        listBoardStores(tx, identity, query, now),
      );
      const envelope = replyList(req, reply, result.items, result.page, { serverTime: now });
      return { ...envelope, summary: result.summary };
    },
  );

  app.get(
    '/api/v1/stores/export',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const query = parseStrict(BoardExportQuerySchema, req.query ?? {});
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      const exported = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
        exportBoardStoresCsv(tx, identity, query, now),
      );
      applyStandardHeaders(req, reply, { noStore: true, serverTime: now });
      reply.header('Content-Type', 'text/csv; charset=utf-8');
      reply.header('Content-Disposition', `attachment; filename="${exported.filename}"`);
      return reply.code(200).send(exported.csv);
    },
  );

  // 4. s_store — Detail, Baseline Stage Plan, Historical Dates, Lifecycle 1008/1009/Undo, Event Disputes
  app.get(
    '/api/v1/stores/:storeId',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
        getStoreDetail(tx, identity, storeId, now),
      );
      return replySuccess(req, reply, data, {
        etag: `W/"v${data.version}"`,
        serverTime: now,
      });
    },
  );

  app.post(
    '/api/v1/stores/:storeId/stage-plan/confirm',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const body = parseStrict(ConfirmStagePlanBodySchema, req.body ?? {});
      const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/stores/${storeId}/stage-plan/confirm`,
          parsedBody: { ...body, expected_version: expectedVersion },
        },
        (tx, identity, now) =>
          confirmStoreStagePlan(
            tx,
            identity,
            storeId,
            { expected_version: expectedVersion!, stages: body.stages },
            now,
          ),
      );
    },
  );

  app.patch(
    '/api/v1/stores/:storeId/historical-dates',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const body = parseStrict(CorrectStoreDatesBodySchema, req.body ?? {});
      const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'PATCH',
          routePath: `/api/v1/stores/${storeId}/historical-dates`,
          parsedBody: { ...body, expected_version: expectedVersion },
        },
        (tx, identity, now) =>
          correctStoreHistoricalDates(
            tx,
            identity,
            storeId,
            {
              expected_version: expectedVersion!,
              committed_handover_date: body.committed_handover_date,
              rent_free_start_date: body.rent_free_start_date,
              rent_free_days: body.rent_free_days,
              rent_start_date: body.rent_start_date,
              correction_reason: body.correction_reason,
            },
            now,
          ),
      );
    },
  );

  app.post(
    '/api/v1/stores/:storeId/transitions',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const body = parseStrict(StoreTransitionBodySchema, req.body ?? {});
      const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/stores/${storeId}/transitions`,
          parsedBody: { ...body, expected_version: expectedVersion },
        },
        (tx, identity, now) =>
          transitionStoreLifecycle(
            tx,
            identity,
            storeId,
            {
              to_code: body.to_code,
              expected_version: expectedVersion!,
              reason: body.reason,
              effective_at_utc: body.effective_at_utc,
            },
            now,
          ),
      );
    },
  );

  app.post(
    '/api/v1/stores/:storeId/events/:auditEventId/dispute',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { storeId, auditEventId } = parseStrict(StoreEventParamsSchema, req.params);
      const body = parseStrict(ReportDisputeBodySchema, req.body ?? {});
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/stores/${storeId}/events/${auditEventId}/dispute`,
          parsedBody: body,
        },
        (tx, identity, now) =>
          reportStoreEventDispute(tx, identity, storeId, auditEventId, body, now),
      );
    },
  );

  const handleDecideDispute = async (
    req: FastifyRequest,
    reply: FastifyReply,
    storeId?: string,
  ) => {
    const disputeId =
      storeId !== undefined
        ? parseStrict(StoreDisputeParamsSchema, req.params).disputeId
        : parseStrict(DisputeIdParamSchema, req.params).disputeId;
    const body = parseStrict(DecideDisputeBodySchema, req.body ?? {});
    const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
    const decisionNote = (body.decision_note ?? body.reason ?? '').trim();
    if (decisionNote.length < 5) {
      throw new AppError('VALIDATION_FAILED', 'Decision note (5..1000 chars) is required.', {
        details: {
          field_errors: [{ field: 'decision_note', reason: 'must be at least 5 characters' }],
        },
      });
    }
    const routePath =
      storeId !== undefined
        ? `/api/v1/stores/${storeId}/disputes/${disputeId}/transitions`
        : `/api/v1/insights/disputes/${disputeId}/decide`;

    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath,
        parsedBody: { ...body, expected_version: expectedVersion, decision_note: decisionNote },
      },
      (tx, identity, now) =>
        decideEventDispute(
          tx,
          identity,
          disputeId,
          {
            to_code: body.to_code,
            expected_version: expectedVersion!,
            decision_note: decisionNote,
            store_id: storeId,
          },
          now,
        ),
    );
  };

  app.post(
    '/api/v1/stores/:storeId/disputes/:disputeId/transitions',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { storeId } = parseStrict(StoreDisputeParamsSchema, req.params);
      return handleDecideDispute(req, reply, storeId);
    },
  );

  app.post(
    '/api/v1/insights/disputes/:disputeId/decide',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => handleDecideDispute(req, reply),
  );

  // 5. s_notifications — Delivery History & Implicit Seen
  app.get(
    '/api/v1/notifications',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const query = parseStrict(ListNotificationsQuerySchema, req.query ?? {});
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      const result = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
        listNotifications(tx, identity, query, now),
      );
      const envelope = replyList(req, reply, result.items, result.page, { serverTime: now });
      return { ...envelope, counts: result.counts };
    },
  );

  app.post(
    '/api/v1/notifications/:outboxId/seen',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { outboxId } = parseStrict(OutboxIdParamSchema, req.params);
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/notifications/${outboxId}/seen`,
          parsedBody: {},
        },
        (tx, identity, now) => markNotificationSeen(tx, identity, outboxId, now),
      );
    },
  );

  // 6. s_profile — Profile & Out-of-Office
  app.get(
    '/api/v1/profile',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
        getProfile(tx, identity, now),
      );
      return replySuccess(req, reply, data, {
        etag: `W/"v${data.user.version}"`,
        serverTime: now,
      });
    },
  );

  app.patch(
    '/api/v1/profile/ooo',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const body = parseStrict(SaveOooBodySchema, req.body ?? {});
      const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'PATCH',
          routePath: '/api/v1/profile/ooo',
          parsedBody: { ...body, expected_version: expectedVersion },
        },
        (tx, identity, now) =>
          saveProfileOoo(
            tx,
            identity,
            {
              ooo_active: body.ooo_active,
              ooo_from: body.ooo_from,
              ooo_until: body.ooo_until,
              expected_version: expectedVersion!,
            },
            now,
          ),
      );
    },
  );

  // 7. Tool admin replay (9020 / s_notifications) + review/revision items
  if (!app.hasRoute({ method: 'POST', url: '/api/v1/admin/notifications/:id/replay' })) {
    app.post(
      '/api/v1/admin/notifications/:id/replay',
      { preHandler },
      async (req: FastifyRequest, reply: FastifyReply) => {
        const { id } = parseStrict(NotificationIdParamSchema, req.params);
        const body = parseStrict(ReplayNotificationBodySchema, req.body ?? {});
        return runIdempotentWrite(
          req,
          reply,
          deps,
          {
            httpMethod: 'POST',
            routePath: `/api/v1/admin/notifications/${id}/replay`,
            parsedBody: body,
          },
          // Resets outbox 8440 -> 8410 (next_retry_at = now) and records audit event 9977.
          (tx, identity, now) => replayDeadLetterNotification(tx, identity, id, now),
        );
      },
    );
  }

  if (!app.hasRoute({ method: 'GET', url: '/api/v1/stores/:storeId/reviews/:itemId' })) {
    app.get(
      '/api/v1/stores/:storeId/reviews/:itemId',
      { preHandler },
      async (req: FastifyRequest, reply: FastifyReply) => {
        const { storeId, itemId } = parseStrict(StoreItemParamsSchema, req.params);
        const identity = await resolveRequestIdentity(req, deps);
        const now = nowOf(deps);
        const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
          loadReviewItem(tx, storeId, itemId),
        );
        return replySuccess(req, reply, data, { serverTime: now });
      },
    );
  }

  if (!app.hasRoute({ method: 'GET', url: '/api/v1/stores/:storeId/revisions/:itemId' })) {
    app.get(
      '/api/v1/stores/:storeId/revisions/:itemId',
      { preHandler },
      async (req: FastifyRequest, reply: FastifyReply) => {
        const { storeId, itemId } = parseStrict(StoreItemParamsSchema, req.params);
        const identity = await resolveRequestIdentity(req, deps);
        const now = nowOf(deps);
        const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
          loadRevisionItem(tx, storeId, itemId),
        );
        return replySuccess(req, reply, data, { serverTime: now });
      },
    );
  }

  if (!app.hasRoute({ method: 'POST', url: '/api/v1/stores/:storeId/revisions/:itemId/resubmit' })) {
    app.post(
      '/api/v1/stores/:storeId/revisions/:itemId/resubmit',
      { preHandler },
      async (req: FastifyRequest, reply: FastifyReply) => {
        const { storeId, itemId } = parseStrict(StoreItemParamsSchema, req.params);
        const body = parseStrict(ResubmitRevisionBodySchema, req.body ?? {});
        const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: true });
        return runIdempotentWrite(
          req,
          reply,
          deps,
          {
            httpMethod: 'POST',
            routePath: `/api/v1/stores/${storeId}/revisions/${itemId}/resubmit`,
            parsedBody: { ...body, expected_version: expectedVersion },
          },
          (tx, identity, now) =>
            resubmitRevision(tx, identity, storeId, itemId, body, expectedVersion!, now),
        );
      },
    );
  }

  // Store Master GPS Location Tagging (1-tap live GPS pin or Google Maps URL / "lat, lng" parser, DM-W402, N2)
  const TagStoreLocationBodySchema = z
    .object({
      gps_lat_e6: z.number().int().min(-90_000_000).max(90_000_000).optional(),
      gps_lng_e6: z.number().int().min(-180_000_000).max(180_000_000).optional(),
      gps_accuracy_m: z.number().int().min(0).max(100).optional(),
      maps_url: z.string().trim().max(2000).nullable().optional(),
      expected_version: z.number().int().positive().optional(),
    })
    .strict();

  function parseCoordsFromMapsInput(raw: string): { latE6: number; lngE6: number } | null {
    const patterns = [
      /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/,
      /@(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/,
      /[?&](?:q|ll|query)=(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/,
      /^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/,
    ];
    for (const pat of patterns) {
      const m = pat.exec(raw);
      if (m?.[1] && m[2]) {
        const lat = Number(m[1]);
        const lng = Number(m[2]);
        if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
          return { latE6: Math.round(lat * 1_000_000), lngE6: Math.round(lng * 1_000_000) };
        }
      }
    }
    return null;
  }

  if (!app.hasRoute({ method: 'PATCH', url: '/api/v1/stores/:storeId/location' })) {
    app.patch(
      '/api/v1/stores/:storeId/location',
      { preHandler },
      async (req: FastifyRequest, reply: FastifyReply) => {
        const { storeId } = parseStrict(StoreIdParamSchema, req.params);
        const body = parseStrict(TagStoreLocationBodySchema, req.body ?? {});
        const expectedVersion = extractExpectedVersion(req, body.expected_version, { required: false });

        let latE6 = body.gps_lat_e6;
        let lngE6 = body.gps_lng_e6;
        const rawMapsInput = typeof body.maps_url === 'string' ? body.maps_url.trim() : '';
        const parsedFromMaps = rawMapsInput.length > 0 ? parseCoordsFromMapsInput(rawMapsInput) : null;
        const ALLOWED_MAPS_HOSTS = new Set([
          'google.com',
          'www.google.com',
          'maps.google.com',
          'google.co.in',
          'www.google.co.in',
          'maps.google.co.in',
          'goo.gl',
          'maps.app.goo.gl',
        ]);
        if (rawMapsInput.length > 0 && /^https?:\/\//i.test(rawMapsInput)) {
          let parsedUrl: URL;
          try {
            parsedUrl = new URL(rawMapsInput);
          } catch {
            throw new AppError('VALIDATION_FAILED', 'Invalid Google Maps URL.', {
              details: { field_errors: [{ field: 'maps_url', reason: 'invalid_url' }] },
            });
          }
          const host = parsedUrl.hostname.toLowerCase();
          if (parsedUrl.protocol !== 'https:' || !ALLOWED_MAPS_HOSTS.has(host)) {
            throw new AppError('VALIDATION_FAILED', 'maps_url must be an https:// Google Maps URL.', {
              details: { field_errors: [{ field: 'maps_url', reason: 'unsupported_maps_host' }] },
            });
          }
        } else if (rawMapsInput.length > 0 && !parsedFromMaps) {
          throw new AppError('VALIDATION_FAILED', 'maps_url must be a Google Maps URL or "lat, lng" coordinate pair.', {
            details: { field_errors: [{ field: 'maps_url', reason: 'invalid_maps_input' }] },
          });
        }
        if ((latE6 === undefined || lngE6 === undefined) && parsedFromMaps) {
          latE6 = parsedFromMaps.latE6;
          lngE6 = parsedFromMaps.lngE6;
        } else if (
          latE6 !== undefined &&
          lngE6 !== undefined &&
          parsedFromMaps &&
          (Math.abs(latE6 - parsedFromMaps.latE6) > 5_000 || Math.abs(lngE6 - parsedFromMaps.lngE6) > 5_000)
        ) {
          throw new AppError('VALIDATION_FAILED', 'maps_url coordinates do not match submitted gps_lat_e6 / gps_lng_e6.', {
            details: { field_errors: [{ field: 'maps_url', reason: 'coordinate_mismatch' }] },
          });
        }
        if (latE6 === undefined || lngE6 === undefined) {
          throw new AppError(
            'VALIDATION_FAILED',
            'Provide gps_lat_e6 & gps_lng_e6 or a Google Maps link / "lat, lng" coordinate pair.',
            { details: { field_errors: [{ field: 'gps_lat_e6', reason: 'coordinates_required' }] } },
          );
        }

        const finalLatE6 = latE6;
        const finalLngE6 = lngE6;
        const normalizedMapsUrl =
          rawMapsInput.length > 0 && /^https?:\/\//i.test(rawMapsInput)
            ? rawMapsInput
            : `https://maps.google.com/?q=${(finalLatE6 / 1_000_000).toFixed(6)},${(finalLngE6 / 1_000_000).toFixed(6)}`;

        return runIdempotentWrite(
          req,
          reply,
          deps,
          {
            httpMethod: 'PATCH',
            routePath: `/api/v1/stores/${storeId}/location`,
            parsedBody: { gps_lat_e6: finalLatE6, gps_lng_e6: finalLngE6, maps_url: normalizedMapsUrl },
          },
          async (tx, identity, now) => {
            const allowed =
              identity.allowedActions.includes('store.location.pin') || identity.allowedActions.includes('*');
            if (!allowed) {
              throw new AppError('FORBIDDEN_ROLE', 'Your role cannot update a store master location pin.');
            }
            const curRes = await tx.query<{
              id: string;
              version: number | string;
              gps_lat_e6: number | null;
              gps_lng_e6: number | null;
            }>(
              `SELECT id::text AS id, version, gps_lat_e6, gps_lng_e6
                 FROM tvastar.store
                WHERE id = $1::bigint
                FOR UPDATE`,
              [storeId],
            );
            const cur = curRes.rows[0];
            if (!cur) {
              throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
            }
            if (expectedVersion !== undefined && Number(cur.version) !== expectedVersion) {
              throw new AppError('VERSION_CONFLICT', 'Store was modified concurrently.');
            }
            const upd = await tx.query<{ version: number | string }>(
              `UPDATE tvastar.store
                  SET gps_lat_e6 = $2::int,
                      gps_lng_e6 = $3::int,
                      maps_url = $4::text,
                      version = version + 1
                WHERE id = $1::bigint
                RETURNING version`,
              [storeId, finalLatE6, finalLngE6, normalizedMapsUrl],
            );
            const newVersion = Number(upd.rows[0]?.version ?? Number(cur.version) + 1);
            const auditEventId = await recordAuditEvent(tx, {
              storeId,
              actorUserId: identity.userId,
              originCode: AUDIT_ORIGIN_CODE.api,
              eventTypeCode: 9988,
              subjectTable: 'store',
              subjectId: storeId,
              delta: {
                before: {
                  gps_lat_e6: cur.gps_lat_e6,
                  gps_lng_e6: cur.gps_lng_e6,
                },
                after: {
                  gps_lat_e6: finalLatE6,
                  gps_lng_e6: finalLngE6,
                },
              },
              effectiveAt: now,
            });
            return {
              etag: `W/"v${newVersion}"`,
              data: {
                store_id: storeId,
                gps_lat_e6: finalLatE6,
                gps_lng_e6: finalLngE6,
                maps_url: normalizedMapsUrl,
                version: newVersion,
              },
              receipt: {
                receipt_id: auditEventId,
                received_at_utc: now.toISOString(),
                version: newVersion,
                next_holder: null,
              },
            };
          },
        );
      },
    );
  }

  // On-demand hrms_provider HR org-tree sync (DB-driven role_policy: admin.roster.upload / admin.user.upsert)
  if (!app.hasRoute({ method: 'POST', url: '/api/v1/admin/hrms_provider/sync' })) {
    app.post(
      '/api/v1/admin/hrms_provider/sync',
      { preHandler },
      async (req: FastifyRequest, reply: FastifyReply) => {
        const identity = await resolveRequestIdentity(req, deps);
        const now = nowOf(deps);
        const canSync =
          identity.allowedActions.includes('admin.roster.upload') ||
          identity.allowedActions.includes('admin.user.upsert') ||
          identity.allowedActions.includes('*');
        if (!canSync) {
          throw new AppError(
            'FORBIDDEN_ROLE',
            'Your role policy cannot trigger a hrms_provider roster sync.',
          );
        }
        const clientId = process.env['hrms_provider_CLIENT_ID']?.trim();
        const clientSecret = process.env['hrms_provider_CLIENT_SECRET']?.trim();
        const datasetKey = process.env['hrms_provider_DATASET_KEY']?.trim();
        if (!clientId || !clientSecret || !datasetKey) {
          throw new AppError(
            'DEPENDENCY_UNAVAILABLE',
            'hrms_provider credentials (hrms_provider_CLIENT_ID / hrms_provider_CLIENT_SECRET / hrms_provider_DATASET_KEY) are not configured.',
          );
        }
        const allowedDomains = (
          process.env['AUTH_ALLOWED_DOMAINS'] ?? 'tvastar.invalid,ops.example.invalid'
        )
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean);
        const summary = await pullAndSynchrms_providerToDb(
          deps.pool,
          {
            baseUrl:
              process.env['hrms_provider_BASE_URL']?.trim() || 'https://NorthstarOps.hrms_provider.in',
            clientId,
            clientSecret,
            datasetKey,
            allowedEmailDomains: allowedDomains,
          },
          {
            originCode: AUDIT_ORIGIN_CODE.api,
            actorUserId: identity.userId,
          },
        );
        return replySuccess(
          req,
          reply,
          {
            total_feed_rows: summary.totalFeedRows,
            active_feed_rows: summary.activeFeedRows,
            mapped_staff_count: summary.mappedStaffCount,
            upserted_users: summary.upsertedUsers,
            inserted_role_grants: summary.insertedRoleGrants,
            deactivated_users: summary.deactivatedUsers,
            breaker_skipped_deactivation: summary.breakerSkippedDeactivation,
            subtree_counts: summary.subtreeCounts,
            unprovisioned_personal_email_reportees: summary.unprovisionedPersonalEmailReportees,
          },
          { serverTime: now },
        );
      },
    );
  }
}
