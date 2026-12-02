// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * C07 — Ops Triage Cockpit, Issue Dossier, Dual Clocks, DLP Hold 6303, Sticky Overrides and Upkeep
 * PO-deduplicated repair costing (016-tvastra-cpo-ticketing; CPO-06/09/10/12, DMW-189/231/233/457..465,
 * R05/R10/R11/R13).
 *
 * Contracts honoured here (checked against db/migrations/0005_cpo_ticketing.up.sql + C01 core + packages/db):
 *   - Every route authenticates, resolves identity via `resolveRequestIdentity` and runs under `withRlsTx`
 *     (writes via `runIdempotentWrite`, body `idempotency_key`/header optional). Geography filters rely on open
 *     Zone -> City -> Cluster -> Store RLS (DMW-460); vendors (9019/9021) are limited by `cpo_issue_scope`.
 *   - Issue status moves go through `executeStateTransition` (DB `state_transition` role graph + guard registry),
 *     never a bare status UPDATE.
 *   - Role gating uses DB-driven `allowedActions` (role_policy, DMW-459); there are no role maps here.
 *   - Commercial values (`boq_ceiling_paise`, `rate_card_row_id`, `benchmark_delta_bp`) are only selected when
 *     `commercialAllowed` and the caller is not a vendor (DM-W307). Cost rows themselves are RLS-gated by
 *     `app_upkeep_cost_allowed()` (9012/9013 `upkeep.cost.read`) or own-vendor.
 *   - Audit deltas use only allowlisted top-level keys (`meta`/`before`/`after`/`reason_code`); free text, reasons,
 *     reporter emails and raw paise are never written to `audit_event` (E19, DM-W307).
 *   - Policy clocks are never recomputed here; benchmark maths is the pure `evaluateRepairCostBenchmark`.
 */
import type { PoolClient } from 'pg';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  AppError,
  evaluateRepairCostBenchmark,
  type CpoRateCardCandidateRow,
  type RepairCostBenchmarkVerdict,
} from '@tvastar/core';
import { BigIntIdSchema, UuidV7Schema } from '@tvastar/contracts';
import { AUDIT_ORIGIN_CODE, executeStateTransition, recordAuditEvent, withRlsTx } from '@tvastar/db';
import { replySuccess, zodErrorToAppError } from '../../http/error-handler.js';
import type { ModuleDeps } from '../shell/shell-routes.js';
import {
  buildVersionConflictError,
  fetchStateAlias,
  mapTransitionErrorToAppError,
  resolveRequestIdentity,
  runIdempotentWrite,
  toRlsScope,
  type NormalizedIdentity,
  type WriteExecutionResult,
} from '../shell/store-spine-service.js';
import {
  loadActiveMasterVersion,
  makeWriteReceipt,
  sanitizeExtraFields,
} from '../settings/settings-helpers.js';

// ---------------------------------------------------------------------------
// Schemas (C07 §1)
// ---------------------------------------------------------------------------

const CockpitQuerySchema = z
  .object({
    clock_mode: z.enum(['containment', 'restoration']).default('containment'),
    zone_id: BigIntIdSchema.optional(),
    city_id: BigIntIdSchema.optional(),
    cluster_id: BigIntIdSchema.optional(),
    store_id: BigIntIdSchema.optional(),
    site_kind_code: z.coerce.number().int().min(4710).max(4740).optional(),
    trade_code: z.coerce.number().int().min(3710).max(3790).optional(),
    entitlement_band_code: z.coerce.number().int().min(4910).max(4950).optional(),
    status_code: z.coerce.number().int().min(7410).max(7480).optional(),
    subfilter: z.enum(['all', 'over_ceiling_5730', 'dlp_warranty_active', 'closed_cost_unknown']).default('all'),
    q: z.string().trim().max(100).optional(),
    limit: z.coerce.number().int().min(1).max(200).default(100),
    cursor: z.string().regex(/^\d+$/).optional(),
  })
  .strict();

const IssueParamsSchema = z.object({ issueId: BigIntIdSchema }).strict();
const CostParamsSchema = z.object({ issueId: BigIntIdSchema, costId: BigIntIdSchema }).strict();

const AssignBodySchema = z
  .object({
    assigned_to_user_id: BigIntIdSchema.nullable().optional(),
    assigned_vendor_company_id: BigIntIdSchema.nullable().optional(),
    promised_visit_at: z.string().datetime().nullable().optional(),
    expected_version: z.number().int().positive(),
  })
  .strict();

const BatchAcceptCloseBodySchema = z
  .object({
    action: z.enum(['accept_close', 'return_rework']),
    items: z
      .array(z.object({ issue_id: BigIntIdSchema, expected_version: z.number().int().positive() }).strict())
      .min(1)
      .max(50),
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

const PromiseVisitBodySchema = z
  .object({ promised_visit_at: z.string().datetime(), expected_version: z.number().int().positive() })
  .strict();

const MarkContainedBodySchema = z
  .object({ containment_proof_file_id: UuidV7Schema, expected_version: z.number().int().positive() })
  .strict();

const RecordProofBodySchema = z
  .object({ repair_proof_file_id: UuidV7Schema, expected_version: z.number().int().positive() })
  .strict();

const FlagRetentionBodySchema = z
  .object({ retention_record_id: BigIntIdSchema, reason: z.string().trim().min(10).max(500) })
  .strict();

const OverrideBodySchema = z
  .object({
    overridden_trade_code: z.number().int().min(3710).max(3790).nullable().optional(),
    overridden_component_id: BigIntIdSchema.nullable().optional(),
    overridden_fault_id: BigIntIdSchema.nullable().optional(),
    overridden_affected_code: z.number().int().min(5910).max(5925).nullable().optional(),
    overridden_extent_code: z.number().int().min(5981).max(5983).nullable().optional(),
    overridden_severity_code: z.number().int().min(4810).max(4850).nullable().optional(),
    overridden_safety_risk: z.boolean().nullable().optional(),
    reason: z.string().trim().min(10).max(500),
  })
  .strict();

const RecordCostBodySchema = z
  .object({
    cost_kind_code: z.union([z.literal(5791), z.literal(5792), z.literal(5793)]),
    uploaded_po_id: BigIntIdSchema.nullable().optional(),
    uploaded_po_line_id: BigIntIdSchema.nullable().optional(),
    invoice_file_id: UuidV7Schema.nullable().optional(),
    parsed_document_id: BigIntIdSchema.nullable().optional(),
    vendor_company_id: BigIntIdSchema.nullable().optional(),
    unit_code: z.number().int().min(9161).max(9174).optional(),
    taxable_paise: z.number().int().min(0).nullable().optional(),
    gst_paise: z.number().int().min(0).nullable().optional(),
    gross_paise: z.number().int().min(0),
    zero_cost_reason_code: z
      .union([z.literal(5781), z.literal(5782), z.literal(5783)])
      .nullable()
      .optional(),
    warranty_exception_reason: z.string().trim().min(10).max(500).nullable().optional(),
    incurred_at: z.string().datetime(),
    extra_fields_json: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

const DecideCeilingBodySchema = z
  .object({
    decision: z.enum(['approve', 'refuse']),
    reason: z.string().trim().min(10).max(500),
    expected_version: z.number().int().positive(),
  })
  .strict();

function parse<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data;
}

function hasAction(identity: NormalizedIdentity, action: string): boolean {
  return identity.allowedActions.includes(action);
}

/** Commercial rate-card/ceiling values are visible only to commercial-allowed internal callers (DM-W307). */
function seesCommercial(identity: NormalizedIdentity): boolean {
  return identity.commercialAllowed === true && identity.vendorCompanyId === null;
}

/** Upkeep repair cost totals: `upkeep.cost.read` (9012/9013) or commercial access; vendors read only via own-vendor RLS. */
function seesCostTotals(identity: NormalizedIdentity): boolean {
  return identity.vendorCompanyId === null && (identity.commercialAllowed === true || hasAction(identity, 'upkeep.cost.read'));
}

const OPEN_STATUSES_SQL = '7410, 7420, 7430, 7440, 7450, 7470';

// ---------------------------------------------------------------------------
// Issue row lock + guarded transition helpers
// ---------------------------------------------------------------------------

interface LockedIssueRow {
  readonly store_id: string;
  readonly status_code: number;
  readonly version: number;
  readonly site_kind_code: number;
  readonly assigned_to_user_id: string | null;
  readonly promised_visit_at: string | null;
  readonly retention_record_id: string | null;
  readonly repair_proof_file_id: string | null;
  readonly containment_met_at: Date | string | null;
  readonly needs_restoration: boolean;
  readonly restoration_hours: number | null;
  readonly reporter_user_id: string | null;
}

async function lockIssue(tx: PoolClient, issueId: string): Promise<LockedIssueRow> {
  const res = await tx.query<LockedIssueRow>(
    `SELECT ci.store_id::text AS store_id, ci.status_code, ci.version, s.site_kind_code,
            ci.assigned_to_user_id::text AS assigned_to_user_id, ci.promised_visit_at::text AS promised_visit_at,
            ci.retention_record_id::text AS retention_record_id, ci.repair_proof_file_id::text AS repair_proof_file_id,
            ci.containment_met_at, ci.needs_restoration, ci.restoration_hours,
            ct.reporter_user_id::text AS reporter_user_id
       FROM tvastar.cpo_issue ci
       JOIN tvastar.cpo_ticket ct ON ct.id = ci.ticket_id
       JOIN tvastar.store s ON s.id = ci.store_id
      WHERE ci.id = $1::bigint
      FOR UPDATE OF ci`,
    [issueId],
  );
  const row = res.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Issue not found in caller scope.');
  return row;
}

async function assertVersion(tx: PoolClient, row: LockedIssueRow, expected: number): Promise<void> {
  if (row.version !== expected) {
    throw buildVersionConflictError({
      currentVersion: row.version,
      currentStatusCode: row.status_code,
      currentStatusAlias: await fetchStateAlias(tx, row.status_code),
      message: 'Issue changed since you loaded it. Refresh and retry.',
    });
  }
}

interface TransitionOptions {
  readonly reasonText?: string | null;
  readonly guardContext?: Record<string, unknown>;
  readonly meta?: Record<string, unknown>;
}

async function runIssueTransition(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  issueId: string,
  row: LockedIssueRow,
  to: number,
  opts: TransitionOptions = {},
): Promise<string> {
  try {
    const result = await executeStateTransition(tx, {
      fromCode: row.status_code,
      toCode: to,
      roleCodes: identity.roleCodes,
      subjectTable: 'cpo_issue',
      subjectId: issueId,
      storeId: row.store_id,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9943,
      effectiveAt: now,
      guardContext: {
        siteKindCode: row.site_kind_code,
        reporterUserId: row.reporter_user_id,
        assignedToUserId: row.assigned_to_user_id,
        repairProofFileId: row.repair_proof_file_id,
        reasonText: opts.reasonText ?? null,
        nowUtc: now,
        ...(opts.guardContext ?? {}),
      },
      delta: {
        before: { status_code: row.status_code },
        after: { status_code: to },
        ...(opts.meta ? { meta: opts.meta as Record<string, never> } : {}),
      },
    });
    return result.auditEventId;
  } catch (err) {
    mapTransitionErrorToAppError(err, {
      subjectTable: 'cpo_issue',
      subjectId: issueId,
      currentVersion: row.version,
      currentStatusCode: row.status_code,
      currentStatusAlias: await fetchStateAlias(tx, row.status_code),
    });
  }
}

/** Camera-first proof (DMW-462/464): the file must exist in caller scope and be a live rear-camera capture (9301). */
async function assertCameraCapture(tx: PoolClient, fileId: string, label: string): Promise<void> {
  const cam = await tx.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.file_blob WHERE id = $1::uuid AND capture_source_code = 9301`,
    [fileId],
  );
  if (!cam.rows[0]) {
    throw new AppError(
      'CAMERA_PROOF_REQUIRED',
      `${label} requires a live rear-camera photo (capture_source_code = 9301).`,
    );
  }
}

// ---------------------------------------------------------------------------
// Route registration
// ---------------------------------------------------------------------------

const CPO_COCKPIT_DOSSIER_ROUTES_REGISTERED = Symbol.for('tvastar.cpo.cockpitDossierRoutes');

export function registerCpoCockpitDossierRoutes(app: FastifyInstance, deps: ModuleDeps): void {
  const bag = app as unknown as Record<symbol, boolean>;
  if (bag[CPO_COCKPIT_DOSSIER_ROUTES_REGISTERED]) return;
  bag[CPO_COCKPIT_DOSSIER_ROUTES_REGISTERED] = true;
  const preHandler = deps.authenticate ? [deps.authenticate] : [];

  const read = (
    url: string,
    run: (tx: PoolClient, identity: NormalizedIdentity, req: FastifyRequest) => Promise<unknown>,
  ): void => {
    app.get(url, { preHandler }, async (req, reply) => {
      const identity = await resolveRequestIdentity(req, deps);
      const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => run(tx, identity, req));
      return replySuccess(req, reply, data);
    });
  };

  const write = (
    url: string,
    run: (
      tx: PoolClient,
      identity: NormalizedIdentity,
      now: Date,
      req: FastifyRequest,
    ) => Promise<WriteExecutionResult<unknown>>,
  ): void => {
    app.route({
      method: 'POST',
      url,
      preHandler,
      handler: async (req, reply) =>
        runIdempotentWrite(
          req,
          reply,
          deps,
          { httpMethod: 'POST', routePath: url, parsedBody: req.body ?? {}, requireIdempotencyKey: false },
          async (tx, identity, now) => run(tx, identity, now, req),
        ),
    });
  };

  // 1. GET /api/v1/issues/cockpit (7 tiles + 14-column ledger + coverage footer, CPO-06/CPO-09, DMW-457/458)
  read('/api/v1/issues/cockpit', async (tx, identity, req) => {
    const q = parse(CockpitQuerySchema, req.query);
    const offset = q.cursor ? Number(q.cursor) : 0;
    const showCost = seesCostTotals(identity);

    // Tiles honour the selected dual clock (containment vs restoration); the rest of the tiles are clock-independent.
    const tilesRes = await tx.query<{
      breached: number; at_risk: number; sev_1_2_open: number; awaiting_closure_7450: number;
      pending_5820: number; underivable_5830: number; quarantined_5840: number;
      over_ceiling_5730: number; dlp_warranty_active: number; closed_cost_unknown: number;
      cost_known_count: number; closed_total: number; vendor_assigned_count: number; open_total: number;
    }>(
      `WITH c AS (
         SELECT ci.*,
                CASE WHEN $1::text = 'restoration' THEN ci.restoration_due_at ELSE ci.sla_due_at END AS due_at,
                CASE WHEN $1::text = 'restoration' THEN ci.restoration_hours ELSE ci.containment_hours END AS clock_hours,
                (ci.status_code = ANY (CASE WHEN $1::text = 'restoration'
                                            THEN ARRAY[7410, 7420, 7430, 7470]::smallint[]
                                            ELSE ARRAY[7410, 7420, 7470]::smallint[] END)) AS clock_running
           FROM tvastar.cpo_issue ci
       )
       SELECT
         COUNT(*) FILTER (WHERE c.clock_running AND c.due_at IS NOT NULL AND now() >= c.due_at)::int AS breached,
         COUNT(*) FILTER (WHERE c.clock_running AND c.due_at IS NOT NULL AND now() < c.due_at
                          AND EXTRACT(EPOCH FROM (c.due_at - now())) <= 0.25 * c.clock_hours * 3600)::int AS at_risk,
         COUNT(*) FILTER (WHERE c.status_code IN (7410, 7420, 7430, 7440, 7470) AND c.severity_code IN (4810, 4820))::int AS sev_1_2_open,
         COUNT(*) FILTER (WHERE c.status_code = 7450)::int AS awaiting_closure_7450,
         (SELECT COUNT(*)::int FROM tvastar.cpo_ticket WHERE triage_state_code = 5820) AS pending_5820,
         (SELECT COUNT(*)::int FROM tvastar.cpo_ticket WHERE triage_state_code = 5830) AS underivable_5830,
         (SELECT COUNT(*)::int FROM tvastar.cpo_ticket WHERE triage_state_code = 5840) AS quarantined_5840,
         (SELECT COUNT(DISTINCT cic.issue_id)::int FROM tvastar.cpo_issue_cost cic WHERE cic.status_code = 5730) AS over_ceiling_5730,
         COUNT(*) FILTER (WHERE c.status_code IN (${OPEN_STATUSES_SQL}) AND c.retention_record_id IS NOT NULL)::int AS dlp_warranty_active,
         COUNT(*) FILTER (WHERE c.status_code = 7460 AND NOT EXISTS (
           SELECT 1 FROM tvastar.cpo_issue_cost cic WHERE cic.issue_id = c.id AND cic.status_code IN (5720, 5740, 5750, 5760)
         ))::int AS closed_cost_unknown,
         COUNT(*) FILTER (WHERE c.status_code = 7460 AND EXISTS (
           SELECT 1 FROM tvastar.cpo_issue_cost cic WHERE cic.issue_id = c.id AND cic.status_code IN (5720, 5740, 5750, 5760)
         ))::int AS cost_known_count,
         COUNT(*) FILTER (WHERE c.status_code = 7460)::int AS closed_total,
         COUNT(*) FILTER (WHERE c.status_code IN (${OPEN_STATUSES_SQL})
                          AND (c.assigned_vendor_company_id IS NOT NULL OR c.assigned_to_user_id IS NOT NULL))::int AS vendor_assigned_count,
         COUNT(*) FILTER (WHERE c.status_code IN (${OPEN_STATUSES_SQL}))::int AS open_total
       FROM c`,
      [q.clock_mode],
    );

    const rowsRes = await tx.query(
      `SELECT ci.id::text AS issue_id, ct.osticket_number, s.store_code, s.name AS store_name,
              s.site_kind_code, ci.zone_3d_code, sbl.item_code AS boq_item_code,
              ci.trade_code, cc.component_name, cf.fault_name,
              COALESCE(ov.overridden_severity_code, ci.severity_code) AS severity_code,
              ci.entitlement_band_code, ci.sla_due_at, ci.containment_met_at,
              ci.restoration_due_at, ci.status_code, ci.promised_visit_at,
              ci.sm_confirmed_at, ci.reopen_count, ci.source_fm_action_id::text AS source_fm_action_id,
              rr.status_code AS retention_status_code,
              CASE WHEN $9::boolean THEN cost_lat.gross_paise::text ELSE NULL END AS verified_gross_paise,
              CASE WHEN $9::boolean THEN cost_lat.uploaded_po_line_id::text ELSE NULL END AS uploaded_po_line_id,
              ci.version
         FROM tvastar.cpo_issue ci
         JOIN tvastar.cpo_ticket ct ON ct.id = ci.ticket_id
         JOIN tvastar.store s ON s.id = ci.store_id
         LEFT JOIN tvastar.city cty ON cty.id = s.city_id
         JOIN tvastar.cpo_component cc ON cc.id = ci.component_id
         JOIN tvastar.cpo_fault cf ON cf.id = ci.fault_id
         LEFT JOIN tvastar.store_boq_line sbl ON sbl.id = ci.store_boq_line_id
         LEFT JOIN tvastar.retention_record rr ON rr.id = ci.retention_record_id
         LEFT JOIN LATERAL (
           SELECT overridden_severity_code FROM tvastar.cpo_issue_override
            WHERE issue_id = ci.id AND overridden_severity_code IS NOT NULL ORDER BY id DESC LIMIT 1
         ) ov ON true
         LEFT JOIN LATERAL (
           SELECT gross_paise, uploaded_po_line_id FROM tvastar.cpo_issue_cost
            WHERE issue_id = ci.id AND status_code <> 5770 ORDER BY id DESC LIMIT 1
         ) cost_lat ON true
        WHERE ($2::bigint IS NULL OR cty.zone_id = $2::bigint)
          AND ($3::bigint IS NULL OR s.city_id = $3::bigint)
          AND ($4::bigint IS NULL OR s.cluster_id = $4::bigint)
          AND ($5::bigint IS NULL OR ci.store_id = $5::bigint)
          AND ($6::smallint IS NULL OR s.site_kind_code = $6::smallint)
          AND ($7::smallint IS NULL OR ci.trade_code = $7::smallint)
          AND ($8::smallint IS NULL OR ci.entitlement_band_code = $8::smallint)
          AND ($10::smallint IS NULL OR ci.status_code = $10::smallint)
          AND (
            $11::text = 'all'
            OR ($11::text = 'over_ceiling_5730' AND EXISTS (
                  SELECT 1 FROM tvastar.cpo_issue_cost x WHERE x.issue_id = ci.id AND x.status_code = 5730))
            OR ($11::text = 'dlp_warranty_active' AND ci.status_code IN (${OPEN_STATUSES_SQL}) AND ci.retention_record_id IS NOT NULL)
            OR ($11::text = 'closed_cost_unknown' AND ci.status_code = 7460 AND NOT EXISTS (
                  SELECT 1 FROM tvastar.cpo_issue_cost x WHERE x.issue_id = ci.id AND x.status_code IN (5720, 5740, 5750, 5760)))
          )
          AND ($12::text IS NULL OR position(lower($12::text) IN lower(
                concat_ws(' ', ct.osticket_number, s.store_code, s.name, cc.component_name, cf.fault_name))) > 0)
        ORDER BY
          CASE WHEN $1::text = 'restoration' THEN ci.restoration_due_at ELSE ci.sla_due_at END ASC NULLS LAST,
          ci.id DESC
        OFFSET $13::int LIMIT $14::int`,
      [
        q.clock_mode, q.zone_id ?? null, q.city_id ?? null, q.cluster_id ?? null, q.store_id ?? null,
        q.site_kind_code ?? null, q.trade_code ?? null, q.entitlement_band_code ?? null,
        showCost, q.status_code ?? null, q.subfilter, q.q && q.q.length > 0 ? q.q : null,
        offset, q.limit,
      ],
    );

    const t = tilesRes.rows[0];
    if (!t) throw new AppError('INTERNAL_ERROR', 'Cockpit tile aggregation returned no row.');
    return {
      clock_mode: q.clock_mode,
      tile_counts: {
        breached: t.breached,
        at_risk: t.at_risk,
        sev_1_2_open: t.sev_1_2_open,
        awaiting_closure_7450: t.awaiting_closure_7450,
        pending_5820: t.pending_5820,
        underivable_5830: t.underivable_5830,
        quarantined_5840: t.quarantined_5840,
      },
      subfilter_counts: {
        over_ceiling_5730: t.over_ceiling_5730,
        dlp_warranty_active: t.dlp_warranty_active,
        closed_cost_unknown: t.closed_cost_unknown,
      },
      coverage: {
        cost_known_count: t.cost_known_count,
        closed_total: t.closed_total,
        vendor_assigned_count: t.vendor_assigned_count,
        open_total: t.open_total,
      },
      rows: rowsRes.rows,
      next_cursor: rowsRes.rows.length === q.limit ? String(offset + q.limit) : null,
    };
  });

  // 2. POST /api/v1/issues/:issueId/assign (7410 -> 7420 quick dispatch; reassign keeps status; DLP/warranty alert)
  write('/api/v1/issues/:issueId/assign', async (tx, identity, now, req) => {
    const { issueId } = parse(IssueParamsSchema, req.params);
    const body = parse(AssignBodySchema, req.body);
    if (!hasAction(identity, 'cpo.issue.assign')) {
      throw new AppError('FORBIDDEN_ROLE', 'Role cannot dispatch facility issues.');
    }
    if (!body.assigned_to_user_id && !body.assigned_vendor_company_id) {
      throw new AppError('VALIDATION_FAILED', 'Assignment requires assigned_to_user_id or assigned_vendor_company_id.');
    }
    const row = await lockIssue(tx, issueId);
    await assertVersion(tx, row, body.expected_version);
    if (![7410, 7420, 7470].includes(row.status_code)) {
      throw new AppError('ILLEGAL_TRANSITION', 'Issue cannot be assigned in its current state.');
    }
    const nextStatus = row.status_code === 7410 ? 7420 : row.status_code;
    const meta = {
      assigned_to_user_id: body.assigned_to_user_id ?? null,
      assigned_vendor_company_id: body.assigned_vendor_company_id ?? null,
      active_dlp_retention_id: row.retention_record_id,
    };
    let auditId: string;
    if (nextStatus !== row.status_code) {
      auditId = await runIssueTransition(tx, identity, now, issueId, row, nextStatus, { meta });
    } else {
      auditId = await recordAuditEvent(tx, {
        actorUserId: identity.userId,
        storeId: row.store_id,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: 9943,
        subjectTable: 'cpo_issue',
        subjectId: issueId,
        effectiveAt: now,
        delta: { meta },
      });
    }
    const upd = await tx.query<{ version: number }>(
      `UPDATE tvastar.cpo_issue
          SET status_code = $2::smallint,
              assigned_to_user_id = $3::bigint,
              assigned_vendor_company_id = $4::bigint,
              promised_visit_at = COALESCE($5::timestamptz, promised_visit_at),
              handover_reconfirm_required = (assigned_to_user_id IS DISTINCT FROM $3::bigint AND promised_visit_at IS NOT NULL),
              updated_at = now(), version = version + 1
        WHERE id = $1::bigint AND status_code = $6::smallint AND version = $7::int
        RETURNING version`,
      [
        issueId, nextStatus, body.assigned_to_user_id ?? null, body.assigned_vendor_company_id ?? null,
        body.promised_visit_at ?? null, row.status_code, body.expected_version,
      ],
    );
    const after = upd.rows[0];
    if (!after) throw new AppError('VERSION_CONFLICT', 'Issue changed since you loaded it. Refresh and retry.');
    return {
      data: { issue_id: issueId, status_code: nextStatus, active_dlp_retention_id: row.retention_record_id },
      receipt: makeWriteReceipt(auditId, after.version, null, now),
    };
  });

  // 3. POST /api/v1/issues/batch-accept-close (DMW-231: atomic <=50 batch 7450 -> 7460 or 7450 -> 7420)
  write('/api/v1/issues/batch-accept-close', async (tx, identity, now, req) => {
    const body = parse(BatchAcceptCloseBodySchema, req.body);
    if (!hasAction(identity, 'cpo.issue.accept_close')) {
      throw new AppError('FORBIDDEN_ROLE', 'Only Central FM or CPO may batch accept or return 7450 issues.');
    }
    if (body.action === 'return_rework' && (body.reason ?? '').length < 10) {
      throw new AppError('VALIDATION_FAILED', 'Returning for rework requires a reason of at least 10 characters.');
    }
    const ids = body.items.map((i) => i.issue_id);
    if (new Set(ids).size !== ids.length) {
      throw new AppError('VALIDATION_FAILED', 'Batch contains the same issue more than once.');
    }
    const nextStatus = body.action === 'accept_close' ? 7460 : 7420;
    // Ascending id order keeps row-lock order deterministic across concurrent batches; any failure rolls back the whole tx.
    const items = [...body.items].sort((a, b) => (BigInt(a.issue_id) < BigInt(b.issue_id) ? -1 : 1));
    let lastAuditId = '';
    for (const item of items) {
      const row = await lockIssue(tx, item.issue_id);
      if (row.version !== item.expected_version || row.status_code !== 7450) {
        throw buildVersionConflictError({
          currentVersion: row.version,
          currentStatusCode: row.status_code,
          currentStatusAlias: await fetchStateAlias(tx, row.status_code),
          message: `Issue ${item.issue_id} is not in 7450 or its version changed; the whole batch was rolled back.`,
        });
      }
      lastAuditId = await runIssueTransition(tx, identity, now, item.issue_id, row, nextStatus, {
        reasonText: body.reason ?? null,
        meta: { batch_size: body.items.length, action: body.action },
      });
      const upd = await tx.query<{ version: number }>(
        `UPDATE tvastar.cpo_issue
            SET status_code = $2::smallint,
                closed_by = CASE WHEN $2::smallint = 7460 THEN $3::bigint ELSE closed_by END,
                first_closed_at = CASE WHEN $2::smallint = 7460 THEN COALESCE(first_closed_at, now()) ELSE first_closed_at END,
                last_closed_at = CASE WHEN $2::smallint = 7460 THEN now() ELSE last_closed_at END,
                sm_confirmed_by = CASE WHEN $2::smallint = 7420 THEN NULL ELSE sm_confirmed_by END,
                sm_confirmed_at = CASE WHEN $2::smallint = 7420 THEN NULL ELSE sm_confirmed_at END,
                refusal_or_rework_reason = CASE WHEN $2::smallint = 7420 THEN $5::text ELSE refusal_or_rework_reason END,
                updated_at = now(), version = version + 1
          WHERE id = $1::bigint AND status_code = 7450 AND version = $4::int
          RETURNING version`,
        [item.issue_id, nextStatus, identity.userId, item.expected_version, body.reason ?? null],
      );
      if (!upd.rows[0]) {
        throw new AppError('VERSION_CONFLICT', `Issue ${item.issue_id} changed during the batch; rolled back.`);
      }
    }
    return {
      data: { updated_count: items.length, status_code: nextStatus },
      receipt: makeWriteReceipt(lastAuditId, 1, null, now),
    };
  });

  // 4. GET /api/v1/issues/:issueId (Dossier: 3D pin + stamped photos + Store BOQ & DLP card + overrides + costs)
  read('/api/v1/issues/:issueId', async (tx, identity, req) => {
    const { issueId } = parse(IssueParamsSchema, req.params);
    const commercial = seesCommercial(identity);
    const issRes = await tx.query<Record<string, unknown>>(
      `SELECT ci.id::text AS issue_id, ci.ticket_id::text AS ticket_id, ct.osticket_number,
              ci.store_id::text AS store_id, s.store_code, s.name AS store_name, s.site_kind_code,
              ci.intake_source_code, ci.source_fm_action_id::text AS source_fm_action_id,
              ci.walkthrough_photo_pair_id::text AS walkthrough_photo_pair_id,
              ci.zone_3d_code, ci.pin_x_bp, ci.pin_y_bp,
              ci.store_boq_line_id::text AS store_boq_line_id, sbl.item_code AS boq_item_code,
              sbl.title AS boq_title, sbl.specification AS boq_specification,
              CASE WHEN $2::boolean THEN sblc.effective_rate_paise::text ELSE NULL END AS boq_ceiling_paise,
              ci.retention_record_id::text AS retention_record_id, rr.status_code AS retention_status_code,
              rr.release_due_date::text AS retention_release_due_date,
              ci.trade_code, ci.component_id::text AS component_id, cc.component_name,
              ci.fault_id::text AS fault_id, cf.fault_name,
              ci.asset_id::text AS asset_id, a.asset_tag_code, a.warranty_expiry_on::text AS warranty_expiry_on,
              ci.affected_code, ci.extent_code, ci.safety_risk, ci.needs_restoration,
              ci.note_text, ci.photo_file_ids, ci.evidence_span,
              ci.severity_code, ci.entitlement_band_code, ci.is_clock_ratified,
              ci.containment_hours, ci.sla_due_at, ci.containment_met_at,
              ci.restoration_hours, ci.restoration_due_at,
              ci.status_code, ci.assigned_to_user_id::text AS assigned_to_user_id,
              ci.assigned_vendor_company_id::text AS assigned_vendor_company_id,
              ci.promised_visit_at, ci.handover_reconfirm_required, ci.missed_promise_escalated_at,
              ci.containment_proof_file_id::text AS containment_proof_file_id,
              ci.repair_proof_file_id::text AS repair_proof_file_id,
              ci.sm_confirmed_by::text AS sm_confirmed_by, ci.sm_confirmed_at,
              ci.refusal_or_rework_reason, ci.reopen_count, ci.duplicate_report_count,
              ct.thread_sanitized_html, ci.version
         FROM tvastar.cpo_issue ci
         JOIN tvastar.cpo_ticket ct ON ct.id = ci.ticket_id
         JOIN tvastar.store s ON s.id = ci.store_id
         JOIN tvastar.cpo_component cc ON cc.id = ci.component_id
         JOIN tvastar.cpo_fault cf ON cf.id = ci.fault_id
         LEFT JOIN tvastar.store_boq_line sbl ON sbl.id = ci.store_boq_line_id
         LEFT JOIN tvastar.store_boq_line_commercial sblc ON sblc.store_boq_line_id = sbl.id
         LEFT JOIN tvastar.retention_record rr ON rr.id = ci.retention_record_id
         LEFT JOIN tvastar.asset a ON a.id = ci.asset_id
        WHERE ci.id = $1::bigint`,
      [issueId, commercial],
    );
    const issue = issRes.rows[0];
    if (!issue) throw new AppError('NOT_FOUND', 'Issue not found in caller scope.');

    // Reporter e-mails are never selected (E19); the reporter user id is enough for the thread view.
    const reports = await tx.query(
      `SELECT id::text AS report_id, reporter_user_id::text AS reporter_user_id, safety_risk, note_text,
              photo_file_ids, is_component_level_match, created_at
         FROM tvastar.cpo_issue_report WHERE issue_id = $1::bigint ORDER BY id ASC`,
      [issueId],
    );
    const overrides = await tx.query(
      `SELECT id::text AS override_id, overridden_trade_code, overridden_component_id::text AS overridden_component_id,
              overridden_fault_id::text AS overridden_fault_id, overridden_affected_code, overridden_extent_code,
              overridden_severity_code, overridden_safety_risk, reason, actor_user_id::text AS actor_user_id,
              supersedes_override_id::text AS supersedes_override_id, created_at
         FROM tvastar.cpo_issue_override WHERE issue_id = $1::bigint ORDER BY id DESC`,
      [issueId],
    );
    const links = await tx.query(
      `SELECT id::text AS link_id, parent_issue_id::text AS parent_issue_id, child_issue_id::text AS child_issue_id,
              link_kind_code, days_since_parent_close, reason, created_at
         FROM tvastar.cpo_issue_link
        WHERE parent_issue_id = $1::bigint OR child_issue_id = $1::bigint ORDER BY id DESC`,
      [issueId],
    );
    // cpo_issue_cost RLS already limits rows to app_upkeep_cost_allowed() or own-vendor; rate-card fields need commercial.
    const costs = await tx.query<{
      cost_id: string; gross_paise: string | null; zero_cost_reason_code: number | null;
      uploaded_po_line_id: string | null; benchmark_delta_bp: number | null; status_code: number;
    }>(
      `SELECT id::text AS cost_id, cost_kind_code, uploaded_po_id::text AS uploaded_po_id,
              uploaded_po_line_id::text AS uploaded_po_line_id, invoice_file_id::text AS invoice_file_id,
              vendor_company_id::text AS vendor_company_id, unit_code,
              taxable_paise::text AS taxable_paise, gst_paise::text AS gst_paise, gross_paise::text AS gross_paise,
              zero_cost_reason_code,
              CASE WHEN $2::boolean THEN rate_card_row_id::text ELSE NULL END AS rate_card_row_id,
              CASE WHEN $2::boolean THEN benchmark_delta_bp ELSE NULL END AS benchmark_delta_bp,
              status_code, finance_tracker_handoff_id::text AS finance_tracker_handoff_id, incurred_at, version
         FROM tvastar.cpo_issue_cost
        WHERE issue_id = $1::bigint AND status_code <> 5770
        ORDER BY id DESC`,
      [issueId, commercial],
    );
    const latestCost = costs.rows[0];
    return {
      ...issue,
      gross_paise: latestCost?.gross_paise ?? null,
      zero_cost_reason_code: latestCost?.zero_cost_reason_code ?? null,
      uploaded_po_line_id: latestCost?.uploaded_po_line_id ?? null,
      benchmark_delta_bp: latestCost?.benchmark_delta_bp ?? null,
      cost_status_code: latestCost?.status_code ?? null,
      reports: reports.rows,
      overrides: overrides.rows,
      links: links.rows,
      costs: costs.rows,
    };
  });

  // 5. POST /api/v1/issues/:issueId/promise-visit (DMW-189)
  write('/api/v1/issues/:issueId/promise-visit', async (tx, identity, now, req) => {
    const { issueId } = parse(IssueParamsSchema, req.params);
    const body = parse(PromiseVisitBodySchema, req.body);
    if (!hasAction(identity, 'cpo.issue.promise_visit')) {
      throw new AppError('FORBIDDEN_ROLE', 'Role cannot set a promised visit time.');
    }
    const row = await lockIssue(tx, issueId);
    await assertVersion(tx, row, body.expected_version);
    if (![7420, 7430, 7470].includes(row.status_code)) {
      throw new AppError('ILLEGAL_TRANSITION', 'Issue must be in 7420/7430/7470 to set a promised visit.');
    }
    const upd = await tx.query<{ version: number }>(
      `UPDATE tvastar.cpo_issue
          SET promised_visit_at = $2::timestamptz, handover_reconfirm_required = false,
              missed_promise_escalated_at = NULL, updated_at = now(), version = version + 1
        WHERE id = $1::bigint AND status_code IN (7420, 7430, 7470) AND version = $3::int
        RETURNING version`,
      [issueId, body.promised_visit_at, body.expected_version],
    );
    const after = upd.rows[0];
    if (!after) throw new AppError('VERSION_CONFLICT', 'Issue changed since you loaded it. Refresh and retry.');
    const auditId = await recordAuditEvent(tx, {
      actorUserId: identity.userId,
      storeId: row.store_id,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9943,
      subjectTable: 'cpo_issue',
      subjectId: issueId,
      effectiveAt: now,
      delta: { meta: { promised_visit_at: body.promised_visit_at } },
    });
    return {
      data: { issue_id: issueId, promised_visit_at: body.promised_visit_at },
      receipt: makeWriteReceipt(auditId, after.version, null, now),
    };
  });

  // 6. POST /api/v1/issues/:issueId/mark-contained (7420/7470 -> 7430, immutable containment_met_at, camera proof)
  write('/api/v1/issues/:issueId/mark-contained', async (tx, identity, now, req) => {
    const { issueId } = parse(IssueParamsSchema, req.params);
    const body = parse(MarkContainedBodySchema, req.body);
    if (!hasAction(identity, 'cpo.issue.mark_contained')) {
      throw new AppError('FORBIDDEN_ROLE', 'Role cannot mark an issue contained.');
    }
    const row = await lockIssue(tx, issueId);
    await assertVersion(tx, row, body.expected_version);
    await assertCameraCapture(tx, body.containment_proof_file_id, 'Containment proof');
    const auditId = await runIssueTransition(tx, identity, now, issueId, row, 7430, {
      guardContext: { cameraPhotoPresent: true, captureSourceCode: 9301 },
      meta: { containment_proof_file_id: body.containment_proof_file_id },
    });
    const upd = await tx.query<{ version: number; containment_met_at: string }>(
      `UPDATE tvastar.cpo_issue
          SET status_code = 7430, containment_proof_file_id = $2::uuid,
              containment_met_at = COALESCE(containment_met_at, now()),
              updated_at = now(), version = version + 1
        WHERE id = $1::bigint AND status_code IN (7420, 7470) AND version = $3::int
        RETURNING version, containment_met_at::text AS containment_met_at`,
      [issueId, body.containment_proof_file_id, body.expected_version],
    );
    const after = upd.rows[0];
    if (!after) throw new AppError('VERSION_CONFLICT', 'Issue must be in 7420 or 7470 with a matching version to mark contained.');
    return {
      data: { issue_id: issueId, status_code: 7430, containment_met_at: after.containment_met_at },
      receipt: makeWriteReceipt(auditId, after.version, null, now),
    };
  });

  // 7. POST /api/v1/issues/:issueId/record-proof (7420/7430/7470 -> 7440, camera-first DMW-462/DMW-464)
  write('/api/v1/issues/:issueId/record-proof', async (tx, identity, now, req) => {
    const { issueId } = parse(IssueParamsSchema, req.params);
    const body = parse(RecordProofBodySchema, req.body);
    if (!hasAction(identity, 'cpo.issue.record_proof')) {
      throw new AppError('FORBIDDEN_ROLE', 'Role cannot record repair completion proof.');
    }
    const row = await lockIssue(tx, issueId);
    await assertVersion(tx, row, body.expected_version);
    await assertCameraCapture(tx, body.repair_proof_file_id, 'Repair completion proof');
    const auditId = await runIssueTransition(tx, identity, now, issueId, row, 7440, {
      guardContext: {
        cameraPhotoPresent: true,
        captureSourceCode: 9301,
        repairProofFileId: body.repair_proof_file_id,
        priorRepairProofFileId: row.repair_proof_file_id,
        needsRestoration: row.needs_restoration,
        restorationFloorHours: row.needs_restoration ? row.restoration_hours : null,
        containedAtUtc: row.containment_met_at,
      },
      meta: { repair_proof_file_id: body.repair_proof_file_id },
    });
    const upd = await tx.query<{ version: number }>(
      `UPDATE tvastar.cpo_issue
          SET status_code = 7440, repair_proof_file_id = $2::uuid,
              containment_met_at = COALESCE(containment_met_at, now()),
              updated_at = now(), version = version + 1
        WHERE id = $1::bigint AND status_code IN (7420, 7430, 7470) AND version = $3::int
        RETURNING version`,
      [issueId, body.repair_proof_file_id, body.expected_version],
    );
    const after = upd.rows[0];
    if (!after) throw new AppError('VERSION_CONFLICT', 'Issue must be in 7420/7430/7470 with a matching version to record proof.');
    return {
      data: { issue_id: issueId, status_code: 7440 },
      receipt: makeWriteReceipt(auditId, after.version, null, now),
    };
  });

  // 8. POST /api/v1/issues/:issueId/flag-retention-defect (R10: Ch 6 retention_record -> 6303 via SECURITY DEFINER helper)
  write('/api/v1/issues/:issueId/flag-retention-defect', async (tx, identity, now, req) => {
    const { issueId } = parse(IssueParamsSchema, req.params);
    const body = parse(FlagRetentionBodySchema, req.body);
    if (!hasAction(identity, 'cpo.retention.hold')) {
      throw new AppError('FORBIDDEN_ROLE', 'Role cannot place a Ch 6 DLP retention defect hold.');
    }
    // The helper enforces 9013/9016, caller store scope and a >=10 char reason; held_amount_paise is never returned.
    const hold = await tx.query<{ store_id: string; status_code: number }>(
      `SELECT store_id::text AS store_id, status_code
         FROM tvastar.flag_cpo_retention_defect($1::bigint, $2::bigint, $3::text)`,
      [issueId, body.retention_record_id, body.reason],
    );
    const held = hold.rows[0];
    if (!held) {
      throw new AppError('ILLEGAL_TRANSITION', 'Retention record is already released (6304), missing, or belongs to another store.');
    }
    const upd = await tx.query<{ version: number }>(
      `UPDATE tvastar.cpo_issue
          SET retention_record_id = $2::bigint, updated_at = now(), version = version + 1
        WHERE id = $1::bigint RETURNING version`,
      [issueId, body.retention_record_id],
    );
    const after = upd.rows[0];
    if (!after) throw new AppError('NOT_FOUND', 'Issue not found in caller scope.');
    const auditId = await recordAuditEvent(tx, {
      actorUserId: identity.userId,
      storeId: held.store_id,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9944,
      subjectTable: 'retention_record',
      subjectId: body.retention_record_id,
      toCode: 6303,
      effectiveAt: now,
      delta: { reason_code: 'dlp_defect_hold', meta: { issue_id: issueId } },
    });
    return {
      data: { issue_id: issueId, retention_record_id: body.retention_record_id, retention_status_code: 6303 },
      receipt: makeWriteReceipt(auditId, after.version, null, now),
    };
  });

  // 9. POST /api/v1/issues/:issueId/overrides (CPO-12, E5: append-only cpo_issue_override + 4820 safety floor)
  write('/api/v1/issues/:issueId/overrides', async (tx, identity, now, req) => {
    const { issueId } = parse(IssueParamsSchema, req.params);
    const body = parse(OverrideBodySchema, req.body);
    if (!hasAction(identity, 'cpo.issue.override')) {
      throw new AppError('FORBIDDEN_ROLE', 'Role cannot append sticky policy overrides.');
    }
    const iss = await tx.query<{ store_id: string; safety_risk: boolean; severity_code: number }>(
      `SELECT store_id::text AS store_id, safety_risk, severity_code FROM tvastar.cpo_issue WHERE id = $1::bigint`,
      [issueId],
    );
    const issRow = iss.rows[0];
    if (!issRow) throw new AppError('NOT_FOUND', 'Issue not found in caller scope.');
    const prior = await tx.query<{ id: string }>(
      `SELECT id::text AS id FROM tvastar.cpo_issue_override WHERE issue_id = $1::bigint ORDER BY id DESC LIMIT 1`,
      [issueId],
    );
    // Safety floor (CPO-07): a safety-risk override can never end up weaker than Sev 2 (4820).
    const effectiveSafety = body.overridden_safety_risk ?? null;
    const effectiveSev =
      effectiveSafety === true
        ? Math.min(body.overridden_severity_code ?? 4820, 4820)
        : body.overridden_severity_code ?? null;
    const ins = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.cpo_issue_override (
         issue_id, store_id, overridden_trade_code, overridden_component_id, overridden_fault_id,
         overridden_affected_code, overridden_extent_code, overridden_severity_code, overridden_safety_risk,
         reason, actor_user_id, supersedes_override_id
       ) VALUES ($1::bigint, $2::bigint, $3::smallint, $4::bigint, $5::bigint, $6::smallint, $7::smallint,
                 $8::smallint, $9::boolean, $10::text, $11::bigint, $12::bigint)
       RETURNING id::text AS id`,
      [
        issueId, issRow.store_id, body.overridden_trade_code ?? null, body.overridden_component_id ?? null,
        body.overridden_fault_id ?? null, body.overridden_affected_code ?? null, body.overridden_extent_code ?? null,
        effectiveSev, effectiveSafety, body.reason, identity.userId, prior.rows[0]?.id ?? null,
      ],
    );
    const overrideId = ins.rows[0]?.id;
    if (!overrideId) throw new AppError('INTERNAL_ERROR', 'Override insert returned no id.');
    const auditId = await recordAuditEvent(tx, {
      actorUserId: identity.userId,
      storeId: issRow.store_id,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9943,
      subjectTable: 'cpo_issue_override',
      subjectId: overrideId,
      effectiveAt: now,
      delta: {
        reason_code: 'sticky_override',
        meta: { issue_id: issueId, supersedes_override_id: prior.rows[0]?.id ?? null },
      },
    });
    return { data: { override_id: overrideId }, receipt: makeWriteReceipt(auditId, 1, null, now) };
  });

  // 10a. POST /api/v1/issues/:issueId/costs (CPO-10, DMW-233: paise-exact, zero-cost reason, Upkeep PO-line dedup, 9756 benchmark)
  write('/api/v1/issues/:issueId/costs', async (tx, identity, now, req) => {
    const { issueId } = parse(IssueParamsSchema, req.params);
    const body = parse(RecordCostBodySchema, req.body);
    const requiredAction = body.cost_kind_code === 5792 ? 'cpo.cost.link_po' : 'cpo.cost.upload';
    if (!hasAction(identity, requiredAction)) {
      throw new AppError('FORBIDDEN_ROLE', 'Role cannot record repair costs for this issue.');
    }
    if (body.gross_paise === 0 && !body.zero_cost_reason_code) {
      throw new AppError('VALIDATION_FAILED', 'zero_cost_reason_code (5781..5783) is required when gross_paise is 0.');
    }
    if (body.cost_kind_code === 5793 && body.gross_paise !== 0) {
      throw new AppError('VALIDATION_FAILED', 'A zero-cost declaration (5793) must have gross_paise = 0.');
    }
    if (body.cost_kind_code === 5792 && (!body.uploaded_po_id || !body.uploaded_po_line_id)) {
      throw new AppError('VALIDATION_FAILED', 'An Upkeep PO allocation (5792) requires uploaded_po_id and uploaded_po_line_id.');
    }
    const issRes = await tx.query<{
      store_id: string; city_id: string; component_id: string; fault_id: string; fault_name: string;
    }>(
      `SELECT ci.store_id::text AS store_id, s.city_id::text AS city_id, ci.component_id::text AS component_id,
              ci.fault_id::text AS fault_id, cf.fault_name
         FROM tvastar.cpo_issue ci
         JOIN tvastar.store s ON s.id = ci.store_id
         JOIN tvastar.cpo_fault cf ON cf.id = ci.fault_id
        WHERE ci.id = $1::bigint`,
      [issueId],
    );
    const iss = issRes.rows[0];
    if (!iss) throw new AppError('NOT_FOUND', 'Issue not found in caller scope.');

    // Vendors (9019/9021) only file own-vendor drafts (5710); they never read the commercial rate card (DM-W307).
    const isVendor = identity.vendorCompanyId !== null;
    const vendorCompanyId = isVendor ? identity.vendorCompanyId : body.vendor_company_id ?? null;

    let bench: RepairCostBenchmarkVerdict | null = null;
    if (!isVendor) {
      const version = await loadActiveMasterVersion(tx, 9756);
      let candidates: CpoRateCardCandidateRow[] = [];
      if (version) {
        const rateRes = await tx.query<{
          id: string; city_id: string | null; vendor_company_id: string | null; component_id: string;
          fault_id: string; fault_subtype: string; unit_code: number;
          repair_rate_paise: string | null; boq_ceiling_paise: string | null; is_plausible: boolean;
        }>(
          `SELECT id::text AS id, city_id::text AS city_id, vendor_company_id::text AS vendor_company_id,
                  component_id::text AS component_id, fault_id::text AS fault_id, fault_subtype, unit_code,
                  repair_rate_paise::text AS repair_rate_paise, boq_ceiling_paise::text AS boq_ceiling_paise, is_plausible
             FROM tvastar.cpo_repair_rate_card_row
            WHERE master_version_id = $1::bigint AND component_id = $2::bigint AND fault_id = $3::bigint
              AND (city_id IS NULL OR city_id = $4::bigint)
              AND (vendor_company_id IS NULL OR vendor_company_id = $5::bigint)`,
          [version.id, iss.component_id, iss.fault_id, iss.city_id, vendorCompanyId],
        );
        candidates = rateRes.rows.map((r) => ({
          id: r.id,
          cityId: r.city_id,
          vendorCompanyId: r.vendor_company_id,
          componentId: r.component_id,
          faultId: r.fault_id,
          faultSubtype: r.fault_subtype,
          unitCode: r.unit_code,
          repairRatePaise: r.repair_rate_paise !== null ? BigInt(r.repair_rate_paise) : null,
          boqCeilingPaise: r.boq_ceiling_paise !== null ? BigInt(r.boq_ceiling_paise) : null,
          isPlausible: r.is_plausible,
        }));
      }
      // Exact-unit guard lives in core: INR_EACH/INR_SQFT BOQ ceilings never match INR_JOB servicing faults.
      bench = evaluateRepairCostBenchmark({
        grossPaise: BigInt(body.gross_paise),
        cityId: iss.city_id,
        vendorCompanyId,
        componentId: iss.component_id,
        faultId: iss.fault_id,
        faultName: iss.fault_name,
        invoiceUnitCode: body.unit_code ?? null,
        candidates,
        hasUploadedPoLine: Boolean(body.uploaded_po_line_id),
      });
    }
    // PRD DMW-233: linking an Upkeep PO line single-counts as 5750 `linked_upkeep_po`, unless it breaches the ceiling (5730).
    const benchStatus = bench ? bench.statusCode : 5710;
    const statusCode = body.uploaded_po_line_id && benchStatus === 5720 ? 5750 : benchStatus;

    // A second link of the same uploaded_po_line_id raises PG 23505 -> 409 DUPLICATE_CONFLICT (partial unique index, DMW-233).
    const ins = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.cpo_issue_cost (
         issue_id, store_id, cost_kind_code, uploaded_po_id, uploaded_po_line_id, invoice_file_id,
         parsed_document_id, vendor_company_id, unit_code, taxable_paise, gst_paise, gross_paise,
         zero_cost_reason_code, warranty_exception_reason, rate_card_row_id, benchmark_delta_bp, status_code,
         incurred_at, recorded_by, extra_fields_json
       ) VALUES (
         $1::bigint, $2::bigint, $3::smallint, $4::bigint, $5::bigint, $6::uuid,
         $7::bigint, $8::bigint, $9::smallint, $10::bigint, $11::bigint, $12::bigint,
         $13::smallint, $14::text, $15::bigint, $16::int, $17::smallint,
         $18::timestamptz, $19::bigint, $20::jsonb
       ) RETURNING id::text AS id`,
      [
        issueId, iss.store_id, body.cost_kind_code, body.uploaded_po_id ?? null, body.uploaded_po_line_id ?? null,
        body.invoice_file_id ?? null, body.parsed_document_id ?? null, vendorCompanyId,
        body.unit_code ?? 9164, body.taxable_paise ?? null, body.gst_paise ?? null, body.gross_paise,
        body.zero_cost_reason_code ?? null, body.warranty_exception_reason ?? null,
        bench?.rateCardRowId ?? null, bench?.benchmarkDeltaBp ?? null, statusCode,
        body.incurred_at, identity.userId, JSON.stringify(sanitizeExtraFields(body.extra_fields_json)),
      ],
    );
    const costId = ins.rows[0]?.id;
    if (!costId) throw new AppError('INTERNAL_ERROR', 'Cost insert returned no id.');
    const auditId = await recordAuditEvent(tx, {
      actorUserId: identity.userId,
      storeId: iss.store_id,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9944,
      subjectTable: 'cpo_issue_cost',
      subjectId: costId,
      toCode: statusCode,
      effectiveAt: now,
      // No paise/bps amounts are audited (DM-W307): only the structural facts.
      delta: { meta: { issue_id: issueId, has_po_link: Boolean(body.uploaded_po_line_id), cost_kind_code: body.cost_kind_code } },
    });
    return {
      data: { cost_id: costId, status_code: statusCode },
      receipt: makeWriteReceipt(auditId, 1, null, now),
      httpStatus: 201,
    };
  });

  // 10b. POST /api/v1/issues/:issueId/costs/:costId/decide-ceiling (5730 -> 5740 approve | 5770 refuse)
  write('/api/v1/issues/:issueId/costs/:costId/decide-ceiling', async (tx, identity, now, req) => {
    const { issueId, costId } = parse(CostParamsSchema, req.params);
    const body = parse(DecideCeilingBodySchema, req.body);
    if (!hasAction(identity, 'cpo.cost.decide_ceiling')) {
      throw new AppError('FORBIDDEN_ROLE', 'Role cannot approve or refuse over-ceiling repair costs.');
    }
    const nextStatus = body.decision === 'approve' ? 5740 : 5770;
    const cur = await tx.query<{ store_id: string; version: number }>(
      `SELECT store_id::text AS store_id, version FROM tvastar.cpo_issue_cost
        WHERE id = $1::bigint AND issue_id = $2::bigint AND status_code = 5730 FOR UPDATE`,
      [costId, issueId],
    );
    const curRow = cur.rows[0];
    if (!curRow) throw new AppError('NOT_FOUND', 'Over-ceiling cost row (5730) not found for this issue.');
    if (curRow.version !== body.expected_version) {
      throw buildVersionConflictError({
        currentVersion: curRow.version,
        currentStatusCode: 5730,
        currentStatusAlias: await fetchStateAlias(tx, 5730),
        message: 'Cost row changed since you loaded it. Refresh and retry.',
      });
    }
    let auditId: string;
    try {
      const result = await executeStateTransition(tx, {
        fromCode: 5730,
        toCode: nextStatus,
        roleCodes: identity.roleCodes,
        subjectTable: 'cpo_issue_cost',
        subjectId: costId,
        storeId: curRow.store_id,
        actorUserId: identity.userId,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: 9944,
        effectiveAt: now,
        // Fail-closed registry guard: the 10..500 char reason is enforced by DecideCeilingBodySchema above.
        guardContext: { reasonText: body.reason, flags: { cpo_over_ceiling_decision_reason: body.reason.trim().length >= 10 } },
        delta: { before: { status_code: 5730 }, after: { status_code: nextStatus }, meta: { issue_id: issueId, decision: body.decision } },
      });
      auditId = result.auditEventId;
    } catch (err) {
      mapTransitionErrorToAppError(err, {
        subjectTable: 'cpo_issue_cost',
        subjectId: costId,
        currentVersion: curRow.version,
        currentStatusCode: 5730,
        currentStatusAlias: await fetchStateAlias(tx, 5730),
      });
    }
    const upd = await tx.query<{ version: number }>(
      `UPDATE tvastar.cpo_issue_cost
          SET status_code = $3::smallint, ceiling_decided_by = $4::bigint, ceiling_decided_at = now(),
              ceiling_decision_reason = $5::text, version = version + 1
        WHERE id = $1::bigint AND issue_id = $2::bigint AND status_code = 5730 AND version = $6::int
        RETURNING version`,
      [costId, issueId, nextStatus, identity.userId, body.reason, body.expected_version],
    );
    const after = upd.rows[0];
    if (!after) throw new AppError('VERSION_CONFLICT', 'Over-ceiling cost row changed; refresh and retry.');
    return {
      data: { cost_id: costId, status_code: nextStatus },
      receipt: makeWriteReceipt(auditId, after.version, null, now),
    };
  });

}
