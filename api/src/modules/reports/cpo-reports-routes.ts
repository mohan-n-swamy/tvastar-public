// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * C08 — ServiceHub analytics suite S6..S9 (016-tvastra-cpo-ticketing; CPO-10/11/13/14, DMW-185/186/192/232/233, DM-W307, DM-W343).
 *
 * Contracts honoured here (verified against db/migrations/0005_cpo_ticketing.up.sql):
 *   - Identity via `resolveRequestIdentity(req, deps)`, every query under `withRlsTx(pool, toRlsScope(identity), ...)`.
 *   - Screen access is DB-driven (`role_policy.allowed_screens`, DMW-459); write actions via `identity.allowedActions`.
 *   - Latency / TCO distributions use SQL PERCENTILE_CONT only (DM-W343, H26). No averaging aggregates, no TS percentile helpers.
 *   - Percentage cells backed by fewer than 12 closed issues return null (small-sample swings withheld).
 *   - Audit deltas use only allowlisted top-level keys (`meta`); no free text, no *_paise keys outside commercial tables (E19, E3).
 */
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { AppError } from '@tvastar/core';
import { BigIntIdSchema, IsoDateSchema } from '@tvastar/contracts';
import { AUDIT_ORIGIN_CODE, recordAuditEvent, withRlsTx } from '@tvastar/db';
import { replySuccess, replyWrite, zodErrorToAppError } from '../../http/error-handler.js';
import type { ModuleDeps } from '../shell/shell-routes.js';
import { nowOf, resolveRequestIdentity, toRlsScope, type NormalizedIdentity } from '../shell/store-spine-service.js';
import { enqueueNotifications, makeWriteReceipt } from '../settings/settings-helpers.js';

const MIN_CELL_SAMPLE = 12;

const ReportFilterQuerySchema = z
  .object({
    zone_id: BigIntIdSchema.optional(),
    city_id: BigIntIdSchema.optional(),
    cluster_id: BigIntIdSchema.optional(),
    store_id: BigIntIdSchema.optional(),
    site_kind_code: z.coerce.number().int().min(4710).max(4740).optional(),
    trade_code: z.coerce.number().int().min(3710).max(3790).optional(),
    axis_mode: z.enum(['month', 'trade', 'severity']).default('trade'),
    value_mode: z.enum(['incident_count', 'breach_count', 'repeat_count']).default('incident_count'),
  })
  .strict();
type ReportFilterQuery = z.infer<typeof ReportFilterQuerySchema>;

const FinanceHandoffBodySchema = z
  .object({
    cost_ids: z.array(BigIntIdSchema).min(1).max(200),
  })
  .strict();

const RecurrenceQuerySchema = z.object({ storeId: BigIntIdSchema, componentId: BigIntIdSchema }).strict();
const WeekParamsSchema = z.object({ weekStart: IsoDateSchema }).strict();

function parseStrict<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input ?? {});
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data;
}

type SqlParam = string | number | null;
type Row = Record<string, unknown>;

/** Positional params shared by every filtered CTE below: $1 city, $2 site kind, $3 trade, $4 zone, $5 cluster, $6 store. */
function filterParams(q: ReportFilterQuery): SqlParam[] {
  return [
    q.city_id ?? null,
    q.site_kind_code ?? null,
    q.trade_code ?? null,
    q.zone_id ?? null,
    q.cluster_id ?? null,
    q.store_id ?? null,
  ];
}

const STORE_FILTER = `
  ($1::bigint IS NULL OR s.city_id = $1::bigint)
  AND ($2::smallint IS NULL OR s.site_kind_code = $2::smallint)
  AND ($4::bigint IS NULL OR c.zone_id = $4::bigint)
  AND ($5::bigint IS NULL OR s.cluster_id = $5::bigint)
  AND ($6::bigint IS NULL OR s.id = $6::bigint)`;

const ISSUE_FILTER = `${STORE_FILTER}
  AND ($3::smallint IS NULL OR ci.trade_code = $3::smallint)`;

function num(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

function int(value: unknown): number {
  const n = num(value);
  return n === null ? 0 : Math.trunc(n);
}

function round1(value: unknown): number | null {
  const n = num(value);
  return n === null ? null : Number(n.toFixed(1));
}

/** Percentage withheld (null) when the denominator is under the minimum-sample floor. */
function samplePct(met: unknown, total: unknown): number | null {
  const t = int(total);
  if (t < MIN_CELL_SAMPLE) return null;
  return Number(((int(met) * 100) / t).toFixed(1));
}

async function assertScreen(tx: PoolClient, identity: NormalizedIdentity, screen: string): Promise<void> {
  if (identity.roleCodes.length === 0) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role cannot open this report.');
  }
  const found = await tx.query(
    `SELECT 1
       FROM tvastar.role_policy
      WHERE role_code = ANY($1::smallint[])
        AND $2::text = ANY(allowed_screens)
      LIMIT 1`,
    [identity.roleCodes, screen],
  );
  if ((found.rowCount ?? 0) === 0) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role cannot open this report.');
  }
}

function requireAction(identity: NormalizedIdentity, action: string, message: string): void {
  if (!identity.allowedActions.includes(action)) throw new AppError('FORBIDDEN_ROLE', message);
}

export function registerCpoReportsRoutes(app: FastifyInstance, deps: ModuleDeps): void {
  const preHandler = deps.authenticate ? [deps.authenticate] : [];

  const read = async <T>(
    req: FastifyRequest,
    screen: string,
    fn: (tx: PoolClient, identity: NormalizedIdentity) => Promise<T>,
  ): Promise<T> => {
    const identity = await resolveRequestIdentity(req, deps);
    return withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
      await assertScreen(tx, identity, screen);
      return fn(tx, identity);
    });
  };

  // 1. GET /api/v1/reports/cpo/sla-adherence (S6 / s_cpo_analytics)
  app.get('/api/v1/reports/cpo/sla-adherence', { preHandler }, async (req: FastifyRequest, reply: FastifyReply) => {
    const q = parseStrict(ReportFilterQuerySchema, req.query);
    const params = filterParams(q);
    const data = await read(req, 's_cpo_analytics', async (tx) => {
      const closedCte = `WITH closed AS (
           SELECT ci.entitlement_band_code,
                  ci.trade_code,
                  to_char(ci.first_closed_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM') AS month_key,
                  (ci.containment_met_at IS NOT NULL AND ci.sla_due_at IS NOT NULL AND ci.containment_met_at <= ci.sla_due_at) AS met_sla,
                  EXTRACT(EPOCH FROM (ci.first_closed_at - COALESCE(ct.osticket_created_at, ci.created_at))) / 3600.0 AS res_hours
             FROM tvastar.cpo_issue ci
             JOIN tvastar.cpo_ticket ct ON ct.id = ci.ticket_id
             JOIN tvastar.store s ON s.id = ci.store_id
             JOIN tvastar.city c ON c.id = s.city_id
            WHERE ci.status_code = 7460
              AND ci.first_closed_at IS NOT NULL
              AND ${ISSUE_FILTER}
         )`;

      const summaryRes = await tx.query<Row>(
        `${closedCte}
         SELECT COUNT(*)::int AS closed_total,
                COUNT(*) FILTER (WHERE entitlement_band_code = 4910 AND met_sla)::int AS e1_met,
                COUNT(*) FILTER (WHERE entitlement_band_code = 4910)::int AS e1_total,
                COUNT(*) FILTER (WHERE entitlement_band_code = 4920 AND met_sla)::int AS e2_met,
                COUNT(*) FILTER (WHERE entitlement_band_code = 4920)::int AS e2_total,
                COUNT(*) FILTER (WHERE entitlement_band_code = 4930 AND met_sla)::int AS e3_met,
                COUNT(*) FILTER (WHERE entitlement_band_code = 4930)::int AS e3_total,
                COUNT(*) FILTER (WHERE entitlement_band_code = 4940 AND met_sla)::int AS e4_met,
                COUNT(*) FILTER (WHERE entitlement_band_code = 4940)::int AS e4_total,
                COUNT(*) FILTER (WHERE entitlement_band_code = 4950 AND met_sla)::int AS e5_met,
                COUNT(*) FILTER (WHERE entitlement_band_code = 4950)::int AS e5_total,
                PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY res_hours) AS p50_resolution_hours,
                PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY res_hours) AS p90_resolution_hours,
                COUNT(*) FILTER (WHERE res_hours > 336.0)::int AS tail_gt_336h_count
           FROM closed`,
        params,
      );

      const matrixRes = await tx.query<Row>(
        `${closedCte}
         SELECT trade_code,
                entitlement_band_code,
                COUNT(*)::int AS closed_count,
                COUNT(*) FILTER (WHERE met_sla)::int AS met_count,
                PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY res_hours) AS p50_resolution_hours,
                PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY res_hours) AS p90_resolution_hours
           FROM closed
          GROUP BY trade_code, entitlement_band_code
          ORDER BY trade_code ASC, entitlement_band_code ASC`,
        params,
      );

      const trendRes = await tx.query<Row>(
        `${closedCte}
         SELECT month_key,
                entitlement_band_code,
                COUNT(*)::int AS closed_count,
                COUNT(*) FILTER (WHERE met_sla)::int AS met_count
           FROM closed
          GROUP BY month_key, entitlement_band_code
          ORDER BY month_key ASC, entitlement_band_code ASC`,
        params,
      );

      const breachesRes = await tx.query<Row>(
        `SELECT ci.id::text AS issue_id, ct.osticket_number, s.store_code, s.name AS store_name,
                s.site_kind_code, cc.component_name, cf.fault_name,
                ci.severity_code, ci.entitlement_band_code, ci.sla_due_at,
                ROUND((EXTRACT(EPOCH FROM (now() - ci.sla_due_at)) / 3600.0)::numeric, 1) AS overdue_hours
           FROM tvastar.cpo_issue ci
           JOIN tvastar.cpo_ticket ct ON ct.id = ci.ticket_id
           JOIN tvastar.store s ON s.id = ci.store_id
           JOIN tvastar.city c ON c.id = s.city_id
           JOIN tvastar.cpo_component cc ON cc.id = ci.component_id
           JOIN tvastar.cpo_fault cf ON cf.id = ci.fault_id
          WHERE ci.status_code IN (7410, 7420, 7470)
            AND ci.sla_due_at IS NOT NULL AND now() >= ci.sla_due_at
            AND ${ISSUE_FILTER}
          ORDER BY (now() - ci.sla_due_at) DESC
          LIMIT 20`,
        params,
      );

      const s = summaryRes.rows[0] ?? {};
      const closedTotal = int(s['closed_total']);
      return {
        closed_total: closedTotal,
        min_cell_sample: MIN_CELL_SAMPLE,
        band_adherence: {
          e1_pct: samplePct(s['e1_met'], s['e1_total']),
          e2_pct: samplePct(s['e2_met'], s['e2_total']),
          e3_pct: samplePct(s['e3_met'], s['e3_total']),
          e4_pct: samplePct(s['e4_met'], s['e4_total']),
          e5_pct: samplePct(s['e5_met'], s['e5_total']),
        },
        p50_resolution_hours: round1(s['p50_resolution_hours']),
        p90_resolution_hours: round1(s['p90_resolution_hours']),
        tail_gt_336h_pct: closedTotal === 0 ? 0 : Number(((int(s['tail_gt_336h_count']) * 100) / closedTotal).toFixed(1)),
        adherence_matrix_rows: matrixRes.rows.map((r) => ({
          trade_code: int(r['trade_code']),
          entitlement_band_code: int(r['entitlement_band_code']),
          closed_count: int(r['closed_count']),
          adherence_pct: samplePct(r['met_count'], r['closed_count']),
          p50_resolution_hours: int(r['closed_count']) < MIN_CELL_SAMPLE ? null : round1(r['p50_resolution_hours']),
          p90_resolution_hours: int(r['closed_count']) < MIN_CELL_SAMPLE ? null : round1(r['p90_resolution_hours']),
        })),
        monthly_band_trend: trendRes.rows.map((r) => ({
          month_key: String(r['month_key']),
          entitlement_band_code: int(r['entitlement_band_code']),
          closed_count: int(r['closed_count']),
          adherence_pct: samplePct(r['met_count'], r['closed_count']),
        })),
        worst_open_breaches: breachesRes.rows,
      };
    });
    return replySuccess(req, reply, data, { serverTime: nowOf(deps) });
  });

  // 2. GET /api/v1/reports/cpo/upkeep-tco (S7 / s_cpo_cost_tco)
  // upkeep.cost.read (DMW-185 City FM, DMW-186 Central FM) or commercial access; PO-linked repair costs (5750) are
  // counted once through the Upkeep PO (9111) so each rupee lands once (DMW-233).
  app.get('/api/v1/reports/cpo/upkeep-tco', { preHandler }, async (req: FastifyRequest, reply: FastifyReply) => {
    const q = parseStrict(ReportFilterQuerySchema, req.query);
    const params = filterParams(q);
    const data = await read(req, 's_cpo_cost_tco', async (tx, identity) => {
      if (!identity.commercialAllowed && !identity.allowedActions.includes('upkeep.cost.read')) {
        throw new AppError('FORBIDDEN_COMMERCIAL', 'Upkeep cost & TCO requires upkeep.cost.read or commercial access.');
      }
      const spendCte = `WITH store_spend AS (
           SELECT s.id AS store_id, s.store_code, s.name AS store_name, s.site_kind_code,
                  COALESCE((
                    SELECT SUM(cic.gross_paise)
                      FROM tvastar.cpo_issue_cost cic
                     WHERE cic.store_id = s.id
                       AND cic.status_code IN (5720, 5740, 5760)
                       AND cic.uploaded_po_line_id IS NULL
                  ), 0)
                  + COALESCE((
                    SELECT SUM(upc.base_amount_paise + upc.tax_paise)
                      FROM tvastar.uploaded_po up
                      JOIN tvastar.uploaded_po_commercial upc ON upc.uploaded_po_id = up.id
                     WHERE up.store_id = s.id AND up.po_type_code = 9111 AND up.status_code IN (3102, 3103)
                  ), 0) AS store_upkeep_paise
             FROM tvastar.store s
             JOIN tvastar.city c ON c.id = s.city_id
            WHERE s.status_code = 1005
              AND ${STORE_FILTER}
              AND ($3::smallint IS NULL OR TRUE) -- shared 6-param list: pg rejects an untyped unused $3
         )`;

      const tcoRes = await tx.query<Row>(
        `${spendCte}
         SELECT COALESCE(SUM(store_upkeep_paise), 0)::text AS verified_upkeep_paise,
                ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY store_upkeep_paise::float8)::numeric)::bigint::text AS median_store_tco_paise,
                ROUND(PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY store_upkeep_paise::float8)::numeric)::bigint::text AS p90_store_tco_paise,
                COUNT(*)::int AS store_count
           FROM store_spend`,
        params,
      );

      const countsRes = await tx.query<Row>(
        `SELECT COUNT(*)::int AS closed_maintenance_total,
                COUNT(*) FILTER (WHERE EXISTS (
                  SELECT 1 FROM tvastar.cpo_issue_cost cic
                   WHERE cic.issue_id = ci.id AND cic.status_code IN (5720, 5740, 5750, 5760)
                ))::int AS cost_known_closed_count
           FROM tvastar.cpo_issue ci
           JOIN tvastar.store s ON s.id = ci.store_id
           JOIN tvastar.city c ON c.id = s.city_id
          WHERE ci.status_code = 7460
            AND ${ISSUE_FILTER}`,
        params,
      );

      const dlpRes = await tx.query<Row>(
        `SELECT COALESCE(SUM(COALESCE(rrc.repair_rate_paise, rrc.boq_ceiling_paise, 0)), 0)::text AS dlp_warranty_saved_paise
           FROM tvastar.cpo_issue_cost cic
           JOIN tvastar.cpo_issue ci ON ci.id = cic.issue_id
           JOIN tvastar.store s ON s.id = ci.store_id
           JOIN tvastar.city c ON c.id = s.city_id
           LEFT JOIN tvastar.cpo_repair_rate_card_row rrc ON rrc.id = cic.rate_card_row_id
          WHERE cic.zero_cost_reason_code IN (5781, 5782)
            AND cic.status_code <> 5770
            AND ${ISSUE_FILTER}`,
        params,
      );

      const tradeRes = await tx.query<Row>(
        `SELECT ci.trade_code,
                COUNT(DISTINCT ci.id)::int AS issue_count,
                COALESCE(SUM(cic.gross_paise), 0)::text AS spend_paise
           FROM tvastar.cpo_issue_cost cic
           JOIN tvastar.cpo_issue ci ON ci.id = cic.issue_id
           JOIN tvastar.store s ON s.id = ci.store_id
           JOIN tvastar.city c ON c.id = s.city_id
          WHERE cic.status_code IN (5720, 5740, 5760)
            AND cic.uploaded_po_line_id IS NULL
            AND ${ISSUE_FILTER}
          GROUP BY ci.trade_code
          ORDER BY ci.trade_code ASC`,
        params,
      );

      const storeRes = await tx.query<Row>(
        `${spendCte}
         SELECT store_id::text AS store_id, store_code, store_name, site_kind_code, store_upkeep_paise::text AS store_upkeep_paise
           FROM store_spend
          ORDER BY store_upkeep_paise DESC, store_id ASC
          LIMIT 50`,
        params,
      );

      const varianceRes = await tx.query<Row>(
        `SELECT cic.id::text AS cost_id, ci.id::text AS issue_id, s.store_code,
                cic.gross_paise::text AS gross_paise,
                rrc.repair_rate_paise::text AS repair_rate_paise,
                rrc.boq_ceiling_paise::text AS boq_ceiling_paise,
                cic.benchmark_delta_bp, cic.status_code
           FROM tvastar.cpo_issue_cost cic
           JOIN tvastar.cpo_issue ci ON ci.id = cic.issue_id
           JOIN tvastar.store s ON s.id = ci.store_id
           JOIN tvastar.city c ON c.id = s.city_id
           JOIN tvastar.cpo_repair_rate_card_row rrc ON rrc.id = cic.rate_card_row_id
          WHERE cic.status_code IN (5720, 5730, 5740)
            AND ${ISSUE_FILTER}
          ORDER BY cic.benchmark_delta_bp DESC NULLS LAST, cic.id DESC
          LIMIT 50`,
        params,
      );

      const missingRes = await tx.query<Row>(
        `SELECT ci.id::text AS issue_id, ct.osticket_number, s.store_code, ci.trade_code
           FROM tvastar.cpo_issue ci
           JOIN tvastar.cpo_ticket ct ON ct.id = ci.ticket_id
           JOIN tvastar.store s ON s.id = ci.store_id
           JOIN tvastar.city c ON c.id = s.city_id
          WHERE ci.status_code = 7460
            AND NOT EXISTS (
              SELECT 1 FROM tvastar.cpo_issue_cost cic
               WHERE cic.issue_id = ci.id AND cic.status_code <> 5770
            )
            AND ${ISSUE_FILTER}
          ORDER BY ci.last_closed_at DESC NULLS LAST, ci.id DESC
          LIMIT 50`,
        params,
      );

      const handoffRes = await tx.query<Row>(
        `SELECT cic.id::text AS cost_id, ci.id::text AS issue_id, s.store_code,
                cic.gross_paise::text AS gross_paise, cic.status_code
           FROM tvastar.cpo_issue_cost cic
           JOIN tvastar.cpo_issue ci ON ci.id = cic.issue_id
           JOIN tvastar.store s ON s.id = ci.store_id
           JOIN tvastar.city c ON c.id = s.city_id
          WHERE cic.status_code IN (5720, 5740)
            AND ${ISSUE_FILTER}
          ORDER BY cic.id ASC
          LIMIT 200`,
        params,
      );

      const t = tcoRes.rows[0] ?? {};
      const counts = countsRes.rows[0] ?? {};
      return {
        verified_upkeep_paise: String(t['verified_upkeep_paise'] ?? '0'),
        median_store_tco_paise: String(t['median_store_tco_paise'] ?? '0'),
        p90_store_tco_paise: String(t['p90_store_tco_paise'] ?? '0'),
        dlp_warranty_saved_paise: identity.commercialAllowed ? String(dlpRes.rows[0]?.['dlp_warranty_saved_paise'] ?? '0') : null,
        cost_known_closed_count: int(counts['cost_known_closed_count']),
        closed_maintenance_total: int(counts['closed_maintenance_total']),
        spend_by_trade: tradeRes.rows,
        store_tco_rows: storeRes.rows,
        rate_card_variance_rows: varianceRes.rows,
        missing_cost_reason_rows: missingRes.rows,
        finance_handoff_ready_rows: handoffRes.rows,
      };
    });
    return replySuccess(req, reply, data, { serverTime: nowOf(deps) });
  });

  // POST /api/v1/costs/hand-off-finance — verified repair bills (5720/5740) -> Finance tracker (5760, kind 9790).
  app.post('/api/v1/costs/hand-off-finance', { preHandler }, async (req: FastifyRequest, reply: FastifyReply) => {
    const body = parseStrict(FinanceHandoffBodySchema, req.body);
    const identity = await resolveRequestIdentity(req, deps);
    return withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
      requireAction(identity, 'cpo.cost.handoff_finance', 'Role cannot hand off verified repair bills to Finance.');
      const upd = await tx.query<{ id: string }>(
        `WITH eligible AS (
           SELECT cic.id, cic.store_id, cic.vendor_company_id
             FROM tvastar.cpo_issue_cost cic
            WHERE cic.id = ANY($1::bigint[]) AND cic.status_code IN (5720, 5740)
            ORDER BY cic.id
              FOR UPDATE
         ),
         handoffs AS (
           INSERT INTO tvastar.finance_tracker_handoff (
             idempotency_key, store_id, vendor_company_id, handoff_kind_code, subject_table, subject_id, status_code
           )
           SELECT 'fin:cpo_cost:' || e.id::text, e.store_id, e.vendor_company_id, 9790, 'cpo_issue_cost', e.id, 8810
             FROM eligible e
           ON CONFLICT (idempotency_key) DO UPDATE SET idempotency_key = EXCLUDED.idempotency_key
           RETURNING id, subject_id
         )
         UPDATE tvastar.cpo_issue_cost cic
            SET status_code = 5760,
                finance_tracker_handoff_id = h.id,
                version = cic.version + 1
           FROM handoffs h
          WHERE cic.id = h.subject_id
          RETURNING cic.id::text AS id`,
        [body.cost_ids],
      );
      const first = upd.rows[0];
      if (!first) {
        throw new AppError('NOT_FOUND', 'No verified repair bills (5720/5740) were eligible for Finance hand-off.');
      }
      const auditId = await recordAuditEvent(tx, {
        actorUserId: identity.userId,
        originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: 9944,
        subjectTable: 'cpo_issue_cost',
        subjectId: first.id,
        toCode: 5760,
        delta: { meta: { handed_off_count: upd.rows.length, requested_count: body.cost_ids.length } },
      });
      return replyWrite(
        req,
        reply,
        { handed_off_count: upd.rows.length, status_code: 5760 },
        makeWriteReceipt(auditId, 1),
      );
    });
  });

  // 3. GET /api/v1/reports/cpo/facility-health-matrix (S8 / s_cpo_health_matrix)
  // Site Kind -> Store x Month/Trade/Severity cells, chronic >=3 site-component pairs, failed_fix + 30-day recurrence drill
  // (DMW-192, DMW-232) and Store Downtime Scorecards (CPO-11).
  app.get('/api/v1/reports/cpo/facility-health-matrix', { preHandler }, async (req: FastifyRequest, reply: FastifyReply) => {
    const q = parseStrict(ReportFilterQuerySchema, req.query);
    const params = filterParams(q);
    const data = await read(req, 's_cpo_health_matrix', async (tx) => {
      // Axis expression is chosen from a closed enum (never interpolated from input).
      const axisSql =
        q.axis_mode === 'month'
          ? `to_char(ci.created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM')`
          : q.axis_mode === 'severity'
            ? `ci.severity_code::text`
            : `ci.trade_code::text`;
      const valueSql =
        q.value_mode === 'breach_count'
          ? `COUNT(*) FILTER (WHERE ci.sla_due_at IS NOT NULL AND COALESCE(ci.containment_met_at, now()) > ci.sla_due_at)::int`
          : q.value_mode === 'repeat_count'
            ? `COUNT(*) FILTER (WHERE ci.reopen_count > 0 OR EXISTS (
                 SELECT 1 FROM tvastar.cpo_issue_link cil WHERE cil.child_issue_id = ci.id
               ))::int`
            : `COUNT(*)::int`;

      const cellsRes = await tx.query<Row>(
        `SELECT s.site_kind_code, s.city_id::text AS city_id, s.id::text AS store_id, s.store_code, s.name AS store_name,
                ${axisSql} AS axis_key,
                ${valueSql} AS cell_value
           FROM tvastar.cpo_issue ci
           JOIN tvastar.store s ON s.id = ci.store_id
           JOIN tvastar.city c ON c.id = s.city_id
          WHERE ci.status_code <> 7480
            AND ${ISSUE_FILTER}
          GROUP BY s.site_kind_code, s.city_id, s.id, s.store_code, s.name, ${axisSql}
          ORDER BY s.site_kind_code ASC, s.city_id ASC, s.id ASC, axis_key ASC
          LIMIT 2000`,
        params,
      );

      const chronicRes = await tx.query<Row>(
        `SELECT COUNT(*)::int AS chronic_pair_count FROM (
           SELECT ci.store_id, ci.component_id
             FROM tvastar.cpo_issue ci
             JOIN tvastar.store s ON s.id = ci.store_id
             JOIN tvastar.city c ON c.id = s.city_id
            WHERE ci.status_code <> 7480
              AND ${ISSUE_FILTER}
            GROUP BY ci.store_id, ci.component_id
           HAVING COUNT(*) >= 3
         ) pairs`,
        params,
      );

      const failedRes = await tx.query<Row>(
        `SELECT ci.id::text AS issue_id, ci.store_id::text AS store_id, ci.component_id::text AS component_id,
                ct.osticket_number, s.store_code, s.name AS store_name,
                cc.component_name, cf.fault_name, ci.reopen_count, ci.status_code
           FROM tvastar.cpo_issue ci
           JOIN tvastar.cpo_ticket ct ON ct.id = ci.ticket_id
           JOIN tvastar.store s ON s.id = ci.store_id
           JOIN tvastar.city c ON c.id = s.city_id
           JOIN tvastar.cpo_component cc ON cc.id = ci.component_id
           JOIN tvastar.cpo_fault cf ON cf.id = ci.fault_id
          WHERE (ci.reopen_count > 0 OR ci.status_code = 7470)
            AND ${ISSUE_FILTER}
          ORDER BY ci.reopen_count DESC, ci.id DESC
          LIMIT 50`,
        params,
      );

      const scoreRes = await tx.query<Row>(
        `WITH per_issue AS (
           SELECT ci.store_id,
                  EXTRACT(EPOCH FROM (COALESCE(ci.last_closed_at, now()) - ci.created_at)) / 3600.0 AS open_hours,
                  (ci.status_code NOT IN (7460, 7480)) AS is_open
             FROM tvastar.cpo_issue ci
             JOIN tvastar.store s ON s.id = ci.store_id
             JOIN tvastar.city c ON c.id = s.city_id
            WHERE ci.status_code <> 7480
              AND ${ISSUE_FILTER}
         )
         SELECT p.store_id::text AS store_id, s.store_code, s.name AS store_name,
                COUNT(*)::int AS issue_count,
                COUNT(*) FILTER (WHERE p.is_open)::int AS open_count,
                PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY p.open_hours) AS p50_open_hours,
                PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY p.open_hours) AS p90_open_hours
           FROM per_issue p
           JOIN tvastar.store s ON s.id = p.store_id
          GROUP BY p.store_id, s.store_code, s.name
          ORDER BY open_count DESC, issue_count DESC, p.store_id ASC
          LIMIT 50`,
        params,
      );

      return {
        matrix_axis_mode: q.axis_mode,
        matrix_value_mode: q.value_mode,
        site_matrix_rows: cellsRes.rows.map((r) => ({
          site_kind_code: int(r['site_kind_code']),
          city_id: String(r['city_id']),
          store_id: String(r['store_id']),
          store_code: r['store_code'] ?? null,
          store_name: r['store_name'],
          axis_key: String(r['axis_key']),
          value: int(r['cell_value']),
        })),
        chronic_pair_count: int(chronicRes.rows[0]?.['chronic_pair_count']),
        failed_fix_rows: failedRes.rows,
        selected_recurrence_chain: [],
        store_downtime_scorecards: scoreRes.rows.map((r) => ({
          store_id: String(r['store_id']),
          store_code: r['store_code'] ?? null,
          store_name: r['store_name'],
          issue_count: int(r['issue_count']),
          open_count: int(r['open_count']),
          p50_open_hours: int(r['issue_count']) < MIN_CELL_SAMPLE ? null : round1(r['p50_open_hours']),
          p90_open_hours: int(r['issue_count']) < MIN_CELL_SAMPLE ? null : round1(r['p90_open_hours']),
        })),
      };
    });
    return replySuccess(req, reply, data, { serverTime: nowOf(deps) });
  });

  // GET /api/v1/reports/cpo/recurrence-chain?storeId&componentId — parent -> child chain drill (S8)
  app.get('/api/v1/reports/cpo/recurrence-chain', { preHandler }, async (req: FastifyRequest, reply: FastifyReply) => {
    const { storeId, componentId } = parseStrict(RecurrenceQuerySchema, req.query);
    const data = await read(req, 's_cpo_health_matrix', async (tx) => {
      const chain = await tx.query<Row>(
        `SELECT ci.id::text AS issue_id, ct.osticket_number, ci.status_code,
                ci.created_at, ci.last_closed_at, ci.reopen_count,
                cil.link_kind_code, cil.days_since_parent_close
           FROM tvastar.cpo_issue ci
           JOIN tvastar.cpo_ticket ct ON ct.id = ci.ticket_id
           LEFT JOIN tvastar.cpo_issue_link cil ON cil.child_issue_id = ci.id
          WHERE ci.store_id = $1::bigint AND ci.component_id = $2::bigint AND ci.status_code <> 7480
          ORDER BY ci.created_at ASC, ci.id ASC`,
        [storeId, componentId],
      );
      return { chain: chain.rows };
    });
    return replySuccess(req, reply, data, { serverTime: nowOf(deps) });
  });

  // 4. Weekly Monday 7-section digest (S9 / s_cpo_weekly_digest, CPO-13)
  app.get('/api/v1/reports/cpo/weekly-digests', { preHandler }, async (req: FastifyRequest, reply: FastifyReply) => {
    parseStrict(z.object({}).strict(), req.query);
    const data = await read(req, 's_cpo_weekly_digest', async (tx) => {
      const res = await tx.query<Row>(
        `SELECT id::text AS id, week_start_ist::text AS week_start_ist,
                status_code AS weekly_report_status_code,
                slack_sent_at, email_sent_at, summary_payload_json
           FROM tvastar.cpo_weekly_report
          ORDER BY week_start_ist DESC
          LIMIT 12`,
      );
      return { digests: res.rows };
    });
    return replySuccess(req, reply, data, { serverTime: nowOf(deps) });
  });

  app.post(
    '/api/v1/reports/cpo/weekly-digests/:weekStart/send-test',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { weekStart } = parseStrict(WeekParamsSchema, req.params);
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      return withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
        await assertScreen(tx, identity, 's_cpo_weekly_digest');
        const report = await tx.query<{ id: string }>(
          `SELECT id::text AS id FROM tvastar.cpo_weekly_report WHERE week_start_ist = $1::date`,
          [weekStart],
        );
        const reportId = report.rows[0]?.id;
        if (!reportId) throw new AppError('NOT_FOUND', 'No generated weekly digest exists for that week.');
        const outboxIds = await enqueueNotifications(tx, {
          dedupePrefix: `cpo_digest_test:${weekStart}:${now.getTime()}`,
          recipientUserIds: [identity.userId],
          channelCodes: [9751, 9752],
          noticeKindCode: 9525,
          stepKey: 'cpo.weekly_digest.test',
          targetScreenId: 's_cpo_weekly_digest',
          payload: { week_start_ist: weekStart },
        });
        const auditId = await recordAuditEvent(tx, {
          actorUserId: identity.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: 9948,
          subjectTable: 'cpo_weekly_report',
          subjectId: reportId,
          delta: { meta: { action: 'send_test', week_start_ist: weekStart, queued_count: outboxIds.length } },
        });
        return replyWrite(
          req,
          reply,
          { queued_count: outboxIds.length, week_start_ist: weekStart },
          makeWriteReceipt(auditId, 1, null, now),
        );
      });
    },
  );

  app.post(
    '/api/v1/reports/cpo/weekly-digests/:weekStart/resend',
    { preHandler },
    async (req: FastifyRequest, reply: FastifyReply) => {
      const { weekStart } = parseStrict(WeekParamsSchema, req.params);
      const identity = await resolveRequestIdentity(req, deps);
      const now = nowOf(deps);
      return withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
        requireAction(identity, 'cpo.digest.resend', 'Role cannot resend the Monday facility digest.');
        const upd = await tx.query<{ id: string }>(
          `UPDATE tvastar.cpo_weekly_report
              SET status_code = 6930, updated_at = now(), version = version + 1
            WHERE week_start_ist = $1::date AND status_code IN (6910, 6930, 6940)
            RETURNING id::text AS id`,
          [weekStart],
        );
        const reportId = upd.rows[0]?.id;
        if (!reportId) throw new AppError('NOT_FOUND', 'Weekly digest not found or already fully dispatched (6920).');
        const auditId = await recordAuditEvent(tx, {
          actorUserId: identity.userId,
          originCode: AUDIT_ORIGIN_CODE.api,
          eventTypeCode: 9948,
          subjectTable: 'cpo_weekly_report',
          subjectId: reportId,
          toCode: 6930,
          delta: { meta: { action: 'resend_failed_channels', week_start_ist: weekStart } },
        });
        return replyWrite(
          req,
          reply,
          { report_id: reportId, status_code: 6930 },
          makeWriteReceipt(auditId, 1, null, now),
        );
      });
    },
  );
}
