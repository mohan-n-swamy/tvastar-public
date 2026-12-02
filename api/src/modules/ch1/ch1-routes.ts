// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 1 HTTP routes. Zod here mirrors packages/contracts/src/api/ch1.ts
 * until the package barrel is rebuilt after this wave.
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { BigIntIdSchema, IsoDateSchema, UtcInstantSchema, UuidV7Schema } from '@tvastar/contracts';
import { AppError, ROLE_CODE } from '@tvastar/core';
import { withRlsTx } from '@tvastar/db';
import { replyList, replySuccess, zodErrorToAppError } from '../../http/error-handler.js';
import type { ModuleDeps } from '../shell/shell-routes.js';
import {
  APPROVAL_CYCLE_KIND,
  UnifiedApprovalTurnBodySchema,
  decideGenericApprovalTurn,
  readTurnCycleKind,
} from '../shell/approval-turns.js';
import { decideVirtualSignoffTurn } from '../ch5/ch5-service.js';
import {
  nowOf,
  resolveRequestIdentity,
  runIdempotentWrite,
  toRlsScope,
  type NormalizedIdentity,
} from '../shell/store-spine-service.js';
import {
  addHandoverCondition,
  assignPm,
  confirmRiskNote,
  createHandoverClaim,
  decideApprovalTurn,
  decideConditionGoAhead,
  getPartC,
  getTddDraft,
  listUnmetEstimates,
  redactCommercial,
  saveTddDraft,
  submitUnmetEstimate,
  listHandoverConditions,
  listHardBlockers,
  raiseHardBlocker,
  recordAgreement,
  submitPartA,
  submitPartB,
  transitionHandoverClaim,
  transitionHardBlocker,
} from './ch1-service.js';

const Ch1FileProofSchema = z
  .object({
    file_id: UuidV7Schema,
    sha256: z.string().regex(/^[0-9a-f]{64}$/),
    mime: z.string().trim().min(1).max(180),
    size_bytes: z.number().int().positive(),
    capture_source_code: z.union([z.literal(9301), z.literal(9302)]),
    captured_at_utc: UtcInstantSchema.optional(),
    gps_lat_e6: z.number().int().min(-90_000_000).max(90_000_000).nullable().optional(),
    gps_lng_e6: z.number().int().min(-180_000_000).max(180_000_000).nullable().optional(),
    gps_accuracy_m: z.number().int().nonnegative().nullable().optional(),
    gps_signal_unavailable: z.boolean().optional(),
    gps_signal_received_at_utc: UtcInstantSchema.nullable().optional(),
    artifact_kind_code: z.number().int().min(9301).max(9399).optional(),
  })
  .strict();

const SubmitTddARequestSchema = z
  .object({
    city_id: BigIntIdSchema,
    name: z.string().trim().min(1).max(200),
    address: z.string().trim().min(1).max(500),
    monthly_rent_paise: z.number().int().nonnegative(),
    carpet_area_sqft: z.number().positive(),
    rent_free_days: z.number().int().nonnegative(),
    landlord_name: z.string().trim().min(1).max(200).optional(),
    broker_name: z.string().trim().min(1).max(200).optional(),
    cluster_id: BigIntIdSchema.optional(),
    submitted_at_utc: UtcInstantSchema,
    camera_proofs: z.array(Ch1FileProofSchema).min(1).max(40),
  })
  .strict();

const AssignPmRequestSchema = z
  .object({
    pm_user_id: BigIntIdSchema,
    expected_version: z.number().int().min(1),
  })
  .strict();

const SubmitTddBRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
    submitted_at_utc: UtcInstantSchema,
    power_load_kw: z.number().nonnegative(),
    ceiling_height_ft: z.number().nonnegative(),
    carpet_area_sqft: z.number().positive(),
    frontage_ft: z.number().nonnegative(),
    fitment_score: z.number().min(0).max(9999).optional(),
    camera_proofs: z.array(Ch1FileProofSchema).min(1).max(40),
  })
  .strict();

const ConfirmRiskNoteRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
    risk_treatment_text: z.string().trim().min(1).max(2000),
    remaining_exposure_text: z.string().trim().min(1).max(2000),
  })
  .strict();

const RaiseHardBlockerRequestSchema = z
  .object({
    description: z.string().trim().min(1).max(2000),
    source_item_ref: z.string().trim().min(1).max(80).optional(),
    expected_version: z.number().int().min(1),
  })
  .strict();

const HardBlockerTransitionRequestSchema = z
  .object({
    to_code: z.number().int().min(1000).max(9999),
    expected_version: z.number().int().min(1),
    camera_proof: Ch1FileProofSchema.optional(),
  })
  .strict();

const RecordAgreementRequestSchema = z
  .object({
    expected_version: z.number().int().min(1),
    signed_on: IsoDateSchema,
    committed_handover_date: IsoDateSchema,
    rent_free_start_date: IsoDateSchema,
    rent_free_days: z.number().int().nonnegative(),
    rent_start_date: IsoDateSchema,
    melento_ref: z.string().trim().min(1).max(80).optional(),
    signed_file: Ch1FileProofSchema,
  })
  .strict();

const CreateHandoverClaimRequestSchema = z
  .object({
    claimed_date: IsoDateSchema,
    claim_note: z.string().trim().max(500).optional(),
  })
  .strict();

const HandoverClaimTransitionRequestSchema = z
  .object({
    to_code: z.number().int().min(1000).max(9999),
    expected_version: z.number().int().min(1),
    reason: z.string().trim().max(2000).optional(),
    camera_proofs: z.array(Ch1FileProofSchema).min(1).max(20),
  })
  .strict();

const AddHandoverConditionRequestSchema = z
  .object({
    condition_text: z.string().trim().min(1).max(2000),
  })
  .strict();

const StoreIdParamSchema = z.object({ storeId: BigIntIdSchema }).strict();
const TurnParamSchema = z.object({ storeId: BigIntIdSchema, turnId: BigIntIdSchema }).strict();
const BlockerParamSchema = z.object({ storeId: BigIntIdSchema, blockerId: BigIntIdSchema }).strict();
const ClaimParamSchema = z.object({ storeId: BigIntIdSchema, claimId: BigIntIdSchema }).strict();

function parseStrict<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data;
}


// ---------------------------------------------------------------------------
// Read-model helpers for the web Ch 1 screens (parameterized SQL only; RLS applies via withRlsTx).
// ---------------------------------------------------------------------------
type Row = Record<string, unknown>;

const CLOSED_STORE_CODES_SQL = '(1006, 1008, 1009)';

const AssignmentsQuerySchema = z
  .object({
    zone_id: BigIntIdSchema.optional(),
    city_id: BigIntIdSchema.optional(),
    cluster_id: BigIntIdSchema.optional(),
    sort: z.enum(['received_at:asc', 'received_at:desc']).optional(),
  })
  .passthrough();

const PastRejectionsQuerySchema = z
  .object({
    city_id: BigIntIdSchema.optional(),
    address: z.string().trim().max(500).optional(),
    landlord_name: z.string().trim().max(200).optional(),
  })
  .passthrough();

const RevisionsQuerySchema = z
  .object({
    subject_table: z.string().trim().min(1).max(80).optional(),
    subject_id: z.string().trim().min(1).max(80).optional(),
  })
  .passthrough();

function numOf(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

function assertInternalCaller(identity: NormalizedIdentity): void {
  if (identity.isOutside === true) {
    throw new AppError('FORBIDDEN_ROLE', 'Chapter 1 screens are not available to outside parties.');
  }
}

async function loadStoreHeader(tx: PoolClient, storeId: string): Promise<Row> {
  const res = await tx.query<Row>(
    `SELECT s.id::text AS id, s.property_ref, s.store_code, s.name, s.address, s.landlord_name,
            s.city_id::text AS city_id, c.name AS city_name, s.cluster_id::text AS cluster_id,
            s.status_code, sc.alias AS status_alias, s.pm_user_id::text AS pm_user_id,
            s.monthly_rent_paise::text AS monthly_rent_paise, s.carpet_area_sqft::text AS carpet_area_sqft,
            s.committed_handover_date::text AS committed_handover_date, s.version
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
       LEFT JOIN tvastar.state_codes sc ON sc.code = s.status_code
      WHERE s.id = $1::bigint`,
    [storeId],
  );
  const row = res.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Store not found or outside your scope.');
  return {
    ...row,
    status_code: numOf(row['status_code']),
    monthly_rent_paise: numOf(row['monthly_rent_paise']),
    version: numOf(row['version']) ?? 1,
  };
}

async function loadTemplateItems(tx: PoolClient, checklistKey: string, now: Date): Promise<Row[]> {
  const res = await tx.query<Row>(
    `SELECT i.item_code, i.section, i.zone, i.prompt, i.severity_code, i.is_critical, i.is_blocker_item,
            i.requires_photo, i.na_allowed, i.cost_or_problem_impact, i.filled_by_hint,
            i.threshold_json, i.extra_fields_json, i.sort_order
       FROM tvastar.checklist_template_item i
      WHERE i.checklist_template_id = (
              SELECT t.id
                FROM tvastar.checklist_template t
                JOIN tvastar.master_version mv ON mv.id = t.master_version_id
               WHERE t.checklist_key = $1::text
                 AND mv.effective_from <= $2::timestamptz
                 AND (mv.effective_to IS NULL OR mv.effective_to > $2::timestamptz)
               ORDER BY mv.version_no DESC
               LIMIT 1
            )
      ORDER BY i.sort_order`,
    [checklistKey, now.toISOString()],
  );
  return res.rows;
}

async function loadRevisionPoints(
  tx: PoolClient,
  storeId: string,
  subjectTable: string | null,
  subjectId: string | null,
): Promise<Row[]> {
  const res = await tx.query<Row>(
    `SELECT r.id::text AS id, r.round_no, r.subject_table, r.subject_id, r.target_part_code,
            tc.alias AS target_part_alias, r.part_ref, r.point_text, u.display_name AS raised_by_name,
            r.raised_at, r.reply_text, r.reply_file_id::text AS reply_file_id, r.resolved_at, r.version
       FROM tvastar.revision_point r
       JOIN tvastar.app_user u ON u.id = r.raised_by
       LEFT JOIN tvastar.state_codes tc ON tc.code = r.target_part_code
      WHERE r.store_id = $1::bigint
        AND ($2::text IS NULL OR r.subject_table = $2::text)
        AND ($3::text IS NULL OR r.subject_id = $3::text)
      ORDER BY r.raised_at DESC, r.id DESC
      LIMIT 500`,
    [storeId, subjectTable, subjectId],
  );
  return res.rows.map((r) => ({
    id: r['id'],
    round_no: numOf(r['round_no']) ?? 1,
    subject_table: r['subject_table'],
    subject_id: r['subject_id'],
    target_part_code: numOf(r['target_part_code']),
    target_part_alias: r['target_part_alias'] ?? null,
    part_ref: r['part_ref'],
    point_text: r['point_text'],
    raised_by: { display_name: r['raised_by_name'] },
    raised_at_utc: r['raised_at'] instanceof Date ? r['raised_at'].toISOString() : r['raised_at'],
    reply_text: r['reply_text'] ?? null,
    reply_file: r['reply_file_id'] ? { file_id: r['reply_file_id'] } : null,
    resolved_at_utc:
      r['resolved_at'] instanceof Date ? r['resolved_at'].toISOString() : (r['resolved_at'] ?? null),
    version: numOf(r['version']) ?? 1,
  }));
}

async function latestAssessment(tx: PoolClient, storeId: string, partCode: 9761 | 9762): Promise<Row | null> {
  const res = await tx.query<Row>(
    `SELECT id::text AS id, version_no, fitment_score::text AS fitment_score, has_risk, risk_summary,
            photo_report_file_id::text AS photo_report_file_id, submitted_at, server_received_at
       FROM tvastar.tdd_assessment
      WHERE store_id = $1::bigint AND part_code = $2::smallint
      ORDER BY version_no DESC
      LIMIT 1`,
    [storeId, partCode],
  );
  return res.rows[0] ?? null;
}

const CH1_ROUTES_REGISTERED = Symbol.for('tvastar.routes.ch1');

export function registerCh1Routes(app: FastifyInstance, deps: ModuleDeps): void {
  const bag = app as unknown as Record<symbol, boolean>;
  if (bag[CH1_ROUTES_REGISTERED]) return;
  bag[CH1_ROUTES_REGISTERED] = true;

  app.post('/api/v1/stores', async (req, reply) => {
    await deps.authenticate?.(req);
    const body = parseStrict(SubmitTddARequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: '/api/v1/stores', parsedBody: body },
      (tx, identity, now) => submitPartA(tx, identity, body, now),
    );
  });

  app.post('/api/v1/stores/:storeId/ch1/assign-pm', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreIdParamSchema, req.params);
    const body = parseStrict(AssignPmRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/ch1/assign-pm`, parsedBody: body },
      (tx, identity, now) => assignPm(tx, identity, storeId, body, now),
    );
  });

  app.post('/api/v1/stores/:storeId/ch1/tdd-b/submit', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreIdParamSchema, req.params);
    const body = parseStrict(SubmitTddBRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/ch1/tdd-b/submit`, parsedBody: body },
      (tx, identity, now) => submitPartB(tx, identity, storeId, body, now),
    );
  });

  app.post('/api/v1/stores/:storeId/ch1/risk-note/confirm', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreIdParamSchema, req.params);
    const body = parseStrict(ConfirmRiskNoteRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/ch1/risk-note/confirm`, parsedBody: body },
      (tx, identity, now) => confirmRiskNote(tx, identity, storeId, body, now),
    );
  });

  app.get('/api/v1/stores/:storeId/ch1/tdd-c', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreIdParamSchema, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => getPartC(tx, identity, storeId));
    return replySuccess(req, reply, data, { serverTime: nowOf(deps) });
  });

  // Unified approval-turn decision dispatcher (C2): Part C -> Ch1 engine, virtual sign-off -> Ch5 engine,
  // every other cycle kind (Ch2 design/deviation/rule exception, Ch3 estimate, Ch6 over-PO bill, ...) -> generic engine.
  app.post('/api/v1/stores/:storeId/approval-turns/:turnId/transitions', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId, turnId } = parseStrict(TurnParamSchema, req.params);
    const body = parseStrict(UnifiedApprovalTurnBodySchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/approval-turns/${turnId}/transitions`,
        parsedBody: body,
      },
      async (tx, identity, now) => {
        const expectedVersion = body.expected_version;
        const head = await readTurnCycleKind(tx, storeId, turnId);
        if (!head) {
          // Not visible under RLS: preserve the Part C engine's FORBIDDEN_SCOPE / NOT_FOUND semantics for approvals.
          if (body.to_code === 1102) {
            return decideApprovalTurn(
              tx,
              identity,
              storeId,
              turnId,
              { to_code: body.to_code, expected_version: expectedVersion },
              now,
            );
          }
          throw new AppError('NOT_FOUND', 'Approval turn not found or outside your scope.');
        }
        if (head.kindCode === APPROVAL_CYCLE_KIND.PART_C && body.to_code === 1102) {
          return decideApprovalTurn(
            tx,
            identity,
            storeId,
            turnId,
            { to_code: body.to_code, expected_version: expectedVersion },
            now,
          );
        }
        if (head.kindCode === APPROVAL_CYCLE_KIND.VIRTUAL_SIGNOFF) {
          if (body.to_code !== 1102 && body.to_code !== 1103) {
            throw new AppError('ILLEGAL_TRANSITION', 'Virtual sign-off turns accept 1102 or 1103.');
          }
          const p = body.payload ?? {};
          const payload: Record<string, unknown> =
            body.to_code === 1102
              ? { to_code: 1102, ...((p.note ?? body.note) ? { note: p.note ?? body.note } : {}) }
              : { to_code: 1103, points: p.points ?? [] };
          return decideVirtualSignoffTurn({ tx, identity, now }, storeId, turnId, {
            to_code: body.to_code,
            expected_version: expectedVersion,
            payload,
          });
        }
        return decideGenericApprovalTurn(tx, identity, storeId, turnId, body, now);
      },
    );
  });

  app.get('/api/v1/stores/:storeId/hard-blockers', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreIdParamSchema, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const rows = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      listHardBlockers(tx, identity, storeId),
    );
    return replyList(req, reply, rows, {
      limit: rows.length,
      has_more: false,
      next_cursor: null,
      total_count: rows.length,
    }, { serverTime: nowOf(deps) });
  });

  app.post('/api/v1/stores/:storeId/hard-blockers', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreIdParamSchema, req.params);
    const body = parseStrict(RaiseHardBlockerRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/hard-blockers`, parsedBody: body },
      (tx, identity, now) => raiseHardBlocker(tx, identity, storeId, body, now),
    );
  });

  app.post('/api/v1/stores/:storeId/hard-blockers/:blockerId/transitions', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId, blockerId } = parseStrict(BlockerParamSchema, req.params);
    const body = parseStrict(HardBlockerTransitionRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/hard-blockers/${blockerId}/transitions`,
        parsedBody: body,
      },
      (tx, identity, now) => transitionHardBlocker(tx, identity, storeId, blockerId, body, now),
    );
  });

  app.post('/api/v1/stores/:storeId/agreements', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreIdParamSchema, req.params);
    const body = parseStrict(RecordAgreementRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/agreements`, parsedBody: body },
      (tx, identity, now) => recordAgreement(tx, identity, storeId, body, now),
    );
  });

  app.post('/api/v1/stores/:storeId/handover-claims', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreIdParamSchema, req.params);
    const body = parseStrict(CreateHandoverClaimRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/handover-claims`, parsedBody: body },
      (tx, identity, now) => createHandoverClaim(tx, identity, storeId, body, now),
    );
  });

  app.post('/api/v1/stores/:storeId/handover-claims/:claimId/transitions', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId, claimId } = parseStrict(ClaimParamSchema, req.params);
    const body = parseStrict(HandoverClaimTransitionRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      {
        httpMethod: 'POST',
        routePath: `/api/v1/stores/${storeId}/handover-claims/${claimId}/transitions`,
        parsedBody: body,
      },
      (tx, identity, now) => transitionHandoverClaim(tx, identity, storeId, claimId, body, now),
    );
  });

  app.get('/api/v1/stores/:storeId/handover-conditions', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreIdParamSchema, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const rows = await withRlsTx(deps.pool, toRlsScope(identity), (tx) =>
      listHandoverConditions(tx, identity, storeId),
    );
    return replyList(req, reply, rows, {
      limit: rows.length,
      has_more: false,
      next_cursor: null,
      total_count: rows.length,
    }, { serverTime: nowOf(deps) });
  });

  app.post('/api/v1/stores/:storeId/handover-conditions', async (req, reply) => {
    await deps.authenticate?.(req);
    const { storeId } = parseStrict(StoreIdParamSchema, req.params);
    const body = parseStrict(AddHandoverConditionRequestSchema, req.body ?? {});
    return runIdempotentWrite(
      req,
      reply,
      deps,
      { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/handover-conditions`, parsedBody: body },
      (tx, identity, now) => addHandoverCondition(tx, identity, storeId, body.condition_text, now),
    );
  });

  // -------------------------------------------------------------------------
  // Web read models and aliases (guarded so a sibling module owning the path wins).
  // -------------------------------------------------------------------------
  const readRoute = (
    url: string,
    handler: (ctx: {
      tx: PoolClient;
      identity: NormalizedIdentity;
      req: FastifyRequest;
      now: Date;
    }) => Promise<Row | Row[]>,
    asList: boolean,
  ): void => {
    if (app.hasRoute({ method: 'GET', url })) return;
    app.get(url, async (req: FastifyRequest, reply: FastifyReply) => {
      await deps.authenticate?.(req);
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      const raw = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => handler({ tx, identity, req, now }));
      const out = redactCommercial(identity, raw);
      if (asList && Array.isArray(out)) {
        return replyList(
          req,
          reply,
          out,
          { limit: out.length, has_more: false, next_cursor: null, total_count: out.length },
          { serverTime: now },
        );
      }
      return replySuccess(req, reply, out, { serverTime: now });
    });
  };

  readRoute(
    '/api/v1/ch1/assignments',
    async ({ tx, identity, req }) => {
      assertInternalCaller(identity);
      const q = parseStrict(AssignmentsQuerySchema, req.query ?? {});
      const orderSql =
        q.sort === 'received_at:desc' ? 's.created_at DESC, s.id DESC' : 's.created_at ASC, s.id ASC';
      const res = await tx.query<Row>(
        `SELECT s.id::text AS id, s.property_ref, s.name, z.name AS zone_name, s.city_id::text AS city_id,
                c.name AS city_name, cl.name AS cluster_name, s.status_code, sc.alias AS status_alias,
                s.address, s.monthly_rent_paise::text AS monthly_rent_paise, s.extra_fields_json, s.version
           FROM tvastar.store s
           JOIN tvastar.city c ON c.id = s.city_id
           LEFT JOIN tvastar.zone z ON z.id = c.zone_id
           LEFT JOIN tvastar.cluster cl ON cl.id = s.cluster_id
           LEFT JOIN tvastar.state_codes sc ON sc.code = s.status_code
          WHERE s.pm_user_id IS NULL
            AND s.status_code NOT IN ${CLOSED_STORE_CODES_SQL}
            AND ($1::bigint IS NULL OR c.zone_id = $1::bigint)
            AND ($2::bigint IS NULL OR s.city_id = $2::bigint)
            AND ($3::bigint IS NULL OR s.cluster_id = $3::bigint)
          ORDER BY ${orderSql}
          LIMIT 200`,
        [q.zone_id ?? null, q.city_id ?? null, q.cluster_id ?? null],
      );
      return res.rows.map((r) => ({
        ...r,
        status_code: numOf(r['status_code']),
        monthly_rent_paise: numOf(r['monthly_rent_paise']),
        version: numOf(r['version']) ?? 1,
      }));
    },
    true,
  );

  readRoute(
    '/api/v1/stores/:storeId/ch1/assignment',
    async ({ tx, identity, req }) => {
      assertInternalCaller(identity);
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const store = await loadStoreHeader(tx, storeId);
      const pms = await tx.query<Row>(
        `SELECT u.id::text AS id, u.display_name, u.ooo_until::text AS ooo_until,
                (SELECT count(*)::int
                   FROM tvastar.store s2
                  WHERE s2.pm_user_id = u.id AND s2.status_code NOT IN ${CLOSED_STORE_CODES_SQL}) AS open_sites_count
           FROM tvastar.app_user u
          WHERE u.active
            AND EXISTS (
              SELECT 1
                FROM tvastar.user_role_grant g
                JOIN tvastar.city c ON c.id = $1::bigint
               WHERE g.user_id = u.id
                 AND g.role_code = $2::smallint
                 AND g.revoked_at IS NULL
                 AND (g.city_id = c.id OR (g.zone_id IS NOT NULL AND g.zone_id = c.zone_id))
            )
          ORDER BY u.display_name ASC, u.id ASC
          LIMIT 200`,
        [store['city_id'], ROLE_CODE.PM],
      );
      return {
        store,
        city: { id: store['city_id'], name: store['city_name'] },
        pm_options: pms.rows.map((r) => ({
          id: r['id'],
          display_name: r['display_name'],
          ooo_until: r['ooo_until'] ?? null,
          open_sites_count: numOf(r['open_sites_count']) ?? 0,
          week_visits_count: null,
        })),
      };
    },
    false,
  );

  readRoute(
    '/api/v1/ch1/tdd-a/template',
    async ({ tx, identity, now }) => {
      assertInternalCaller(identity);
      const items = await loadTemplateItems(tx, 'tdd_a', now);
      const documents = await loadTemplateItems(tx, 'tdd_a_docs', now);
      return { store: null, template_loaded: items.length > 0, items, documents, revision_points: [] };
    },
    false,
  );

  readRoute(
    '/api/v1/stores/:storeId/ch1/tdd-a',
    async ({ tx, identity, req, now }) => {
      assertInternalCaller(identity);
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const store = await loadStoreHeader(tx, storeId);
      const items = await loadTemplateItems(tx, 'tdd_a', now);
      const documents = await loadTemplateItems(tx, 'tdd_a_docs', now);
      const assessment = await latestAssessment(tx, storeId, 9761);
      const revisions = await loadRevisionPoints(tx, storeId, null, null);
      return {
        store,
        template_loaded: items.length > 0,
        items,
        documents,
        latest_assessment: assessment,
        revision_points: revisions,
      };
    },
    false,
  );

  readRoute(
    '/api/v1/ch1/past-rejections',
    async ({ tx, identity, req }) => {
      assertInternalCaller(identity);
      const q = parseStrict(PastRejectionsQuerySchema, req.query ?? {});
      const address = q.address ?? '';
      const landlord = q.landlord_name ?? '';
      if (address === '' && landlord === '') return [];
      const res = await tx.query<Row>(
        `SELECT s.id::text AS id, s.property_ref, s.name, s.city_id::text AS city_id,
                s.drop_or_reject_reason,
                (CASE WHEN $2::text <> '' AND s.normalized_address = lower(regexp_replace(btrim($2::text), '\\s+', ' ', 'g'))
                      THEN 'address' ELSE 'landlord' END) AS matched_on
           FROM tvastar.store s
          WHERE s.status_code = 1006
            AND ($1::bigint IS NULL OR s.city_id = $1::bigint)
            AND (
              ($2::text <> '' AND s.normalized_address = lower(regexp_replace(btrim($2::text), '\\s+', ' ', 'g')))
              OR ($3::text <> '' AND s.normalized_landlord = lower(regexp_replace(btrim($3::text), '\\s+', ' ', 'g')))
            )
          ORDER BY s.id DESC
          LIMIT 20`,
        [q.city_id ?? null, address, landlord],
      );
      return res.rows;
    },
    true,
  );

  readRoute(
    '/api/v1/stores/:storeId/ch1/tdd-b',
    async ({ tx, identity, req, now }) => {
      assertInternalCaller(identity);
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const store = await loadStoreHeader(tx, storeId);
      const items = await loadTemplateItems(tx, 'tdd_b', now);
      const assessment = await latestAssessment(tx, storeId, 9762);
      const confirmation = await tx.query<Row>(
        `SELECT id::text AS id, tdd_assessment_id::text AS tdd_assessment_id, risk_treatment_text,
                remaining_exposure_text, confirmed_at
           FROM tvastar.tdd_risk_note_confirmation
          WHERE store_id = $1::bigint
          ORDER BY id DESC
          LIMIT 1`,
        [storeId],
      );
      const revisions = await loadRevisionPoints(tx, storeId, null, null);
      const photoFileId = assessment ? (assessment['photo_report_file_id'] as string | null) : null;
      return {
        store,
        template_loaded: items.length > 0,
        items,
        has_risk: assessment ? assessment['has_risk'] === true : false,
        risk_summary: assessment ? (assessment['risk_summary'] ?? null) : null,
        latest_assessment: assessment,
        latest_risk_note_confirmation: confirmation.rows[0] ?? null,
        photo_report: photoFileId ? { file_id: photoFileId } : null,
        revision_points: revisions,
      };
    },
    false,
  );

  // Alias of POST /ch1/risk-note/confirm used by the web Part B screen (same engine, same body).
  if (!app.hasRoute({ method: 'POST', url: '/api/v1/stores/:storeId/ch1/tdd-b/risk-note/confirm' })) {
    app.post('/api/v1/stores/:storeId/ch1/tdd-b/risk-note/confirm', async (req, reply) => {
      await deps.authenticate?.(req);
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const body = parseStrict(ConfirmRiskNoteRequestSchema, req.body ?? {});
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/stores/${storeId}/ch1/tdd-b/risk-note/confirm`,
          parsedBody: body,
        },
        (tx, identity, now) => confirmRiskNote(tx, identity, storeId, body, now),
      );
    });
  }

  readRoute(
    '/api/v1/stores/:storeId/agreements',
    async ({ tx, identity, req }) => {
      assertInternalCaller(identity);
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const store = await loadStoreHeader(tx, storeId);
      const res = await tx.query<Row>(
        `SELECT a.id::text AS id, a.version_no, a.status_code, sc.alias AS status_alias,
                a.signed_file_id::text AS signed_file_id, a.is_signed_confirmed,
                a.signed_on::text AS signed_on, a.committed_handover_date::text AS committed_handover_date,
                a.rent_free_start_date::text AS rent_free_start_date, a.rent_free_days,
                a.rent_start_date::text AS rent_start_date, a.melento_ref, a.recorded_at,
                a.finance_seen_at, a.finance_returned_at, a.finance_returned_reason, a.correction_reason
           FROM tvastar.agreement_record a
           LEFT JOIN tvastar.state_codes sc ON sc.code = a.status_code
          WHERE a.store_id = $1::bigint
          ORDER BY a.version_no DESC`,
        [storeId],
      );
      const agreements = res.rows.map((r) => ({
        ...r,
        status_code: numOf(r['status_code']),
        version_no: numOf(r['version_no']) ?? 1,
        rent_free_days: numOf(r['rent_free_days']),
      }));
      return {
        store,
        agreements,
        latest: agreements[0] ?? null,
        m2_hold_reason: null,
        latest_ai_run: null,
        step_15_summary: null,
      };
    },
    false,
  );

  readRoute(
    '/api/v1/stores/:storeId/handover-claims',
    async ({ tx, identity, req }) => {
      assertInternalCaller(identity);
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const store = await loadStoreHeader(tx, storeId);
      const claims = await tx.query<Row>(
        `SELECT h.id::text AS id, h.claim_no, h.claimed_date::text AS claimed_date, h.claimed_at,
                h.claim_note, h.pm_due_usual_at, h.pm_due_max_at, h.status_code, sc.alias AS status_alias,
                h.decided_at, h.refusal_reason, h.version
           FROM tvastar.site_handover_claim h
           LEFT JOIN tvastar.state_codes sc ON sc.code = h.status_code
          WHERE h.store_id = $1::bigint
          ORDER BY h.claim_no DESC`,
        [storeId],
      );
      const rows = claims.rows.map((r) => ({
        ...r,
        claim_no: numOf(r['claim_no']) ?? 1,
        status_code: numOf(r['status_code']),
        version: numOf(r['version']) ?? 1,
      }));
      const live = rows.find((r) => r['status_code'] === 1401 || r['status_code'] === 1402) ?? null;
      const conditions = await tx.query<Row>(
        `SELECT id::text AS id, condition_text, root_cause, cost_or_problem_impact, status_code
           FROM tvastar.handover_condition
          WHERE store_id = $1::bigint
          ORDER BY id`,
        [storeId],
      );
      return {
        store,
        live_claim: live,
        claims: rows,
        conditions: conditions.rows.map((r) => ({ ...r, status_code: numOf(r['status_code']) })),
        photos: [],
      };
    },
    false,
  );


  // Orphan-table routes: TDD drafts, unmet-condition estimates, handover-condition go-ahead.
  const DraftBodySchema = z
    .object({
      part_code: z.union([z.literal(9761), z.literal(9762)]),
      payload: z.record(z.unknown()),
      expected_version: z.number().int().min(1).optional(),
    })
    .strict();
  const DraftQuerySchema = z.object({ part_code: z.coerce.number().int().pipe(z.union([z.literal(9761), z.literal(9762)])) });
  const UnmetEstimateBodySchema = z
    .object({
      handover_condition_id: BigIntIdSchema,
      lines: z
        .array(
          z
            .object({
              description: z.string().trim().min(1).max(500),
              amount_paise: z.number().int().nonnegative(),
              tax_paise: z.number().int().nonnegative(),
            })
            .strict(),
        )
        .min(1)
        .max(100),
      currency_code: z.string().length(3).optional(),
      timing_consequence_note: z.string().trim().max(2000).optional(),
    })
    .strict();
  const GoAheadBodySchema = z
    .object({
      go_ahead_status_code: z.number().int().min(9481).max(9484),
      reason: z.string().trim().min(1).max(2000),
    })
    .strict();
  const ConditionParamsSchema = z.object({ storeId: BigIntIdSchema, conditionId: BigIntIdSchema });

  if (!app.hasRoute({ method: 'POST', url: '/api/v1/stores/:storeId/ch1/tdd-draft' })) {
    app.post('/api/v1/stores/:storeId/ch1/tdd-draft', async (req, reply) => {
      await deps.authenticate?.(req);
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const body = parseStrict(DraftBodySchema, req.body ?? {});
      return runIdempotentWrite(
        req,
        reply,
        deps,
        { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/ch1/tdd-draft`, parsedBody: body },
        (tx, identity, now) => saveTddDraft(tx, identity, storeId, body, now),
      );
    });
  }
  readRoute(
    '/api/v1/stores/:storeId/ch1/tdd-draft',
    async ({ tx, identity, req }) => {
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const q = parseStrict(DraftQuerySchema, req.query ?? {});
      const draft = await getTddDraft(tx, identity, storeId, q.part_code);
      return { store_id: storeId, part_code: q.part_code, draft };
    },
    false,
  );
  if (!app.hasRoute({ method: 'POST', url: '/api/v1/stores/:storeId/ch1/unmet-estimates' })) {
    app.post('/api/v1/stores/:storeId/ch1/unmet-estimates', async (req, reply) => {
      await deps.authenticate?.(req);
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const body = parseStrict(UnmetEstimateBodySchema, req.body ?? {});
      return runIdempotentWrite(
        req,
        reply,
        deps,
        { httpMethod: 'POST', routePath: `/api/v1/stores/${storeId}/ch1/unmet-estimates`, parsedBody: body },
        (tx, identity, now) => submitUnmetEstimate(tx, identity, storeId, body, now),
      );
    });
  }
  readRoute(
    '/api/v1/stores/:storeId/ch1/unmet-estimates',
    async ({ tx, identity, req }) => {
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      return listUnmetEstimates(tx, identity, storeId);
    },
    true,
  );
  if (!app.hasRoute({ method: 'POST', url: '/api/v1/stores/:storeId/handover-conditions/:conditionId/go-ahead' })) {
    app.post('/api/v1/stores/:storeId/handover-conditions/:conditionId/go-ahead', async (req, reply) => {
      await deps.authenticate?.(req);
      const { storeId, conditionId } = parseStrict(ConditionParamsSchema, req.params);
      const body = parseStrict(GoAheadBodySchema, req.body ?? {});
      return runIdempotentWrite(
        req,
        reply,
        deps,
        {
          httpMethod: 'POST',
          routePath: `/api/v1/stores/${storeId}/handover-conditions/${conditionId}/go-ahead`,
          parsedBody: body,
        },
        (tx, identity, now) => decideConditionGoAhead(tx, identity, storeId, conditionId, body, now),
      );
    });
  }

  readRoute(
    '/api/v1/stores/:storeId/revisions',
    async ({ tx, identity, req }) => {
      assertInternalCaller(identity);
      const { storeId } = parseStrict(StoreIdParamSchema, req.params);
      const q = parseStrict(RevisionsQuerySchema, req.query ?? {});
      return loadRevisionPoints(tx, storeId, q.subject_table ?? null, q.subject_id ?? null);
    },
    true,
  );
}
