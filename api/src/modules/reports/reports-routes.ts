// rigor: small (leaf worker under repo-root .rigor.md)
// Slice 013 reports. P50/P90 are SQL PERCENTILE_CONT only (DM-W343). Screen access is role_policy (DM-W459).
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PoolClient } from 'pg';
import {
  AppError,
  ReportPeriodError,
  addCalendarDays,
  buildReportCsv,
  evaluateThresholdTone,
  indiaDateFromInstant,
  reportCsvFilename,
  resolveReportPeriod,
  type ReportCsvColumn,
  type ReportPeriodKey,
  type ResolvedReportPeriod,
  type ThresholdTone,
} from '@tvastar/core';
import { AUDIT_ORIGIN_CODE, recordAuditEvent, withRlsTx } from '@tvastar/db';
import { replyList, replySuccess, zodErrorToAppError } from '../../http/error-handler.js';
import type { ModuleDeps } from '../shell/shell-routes.js';
import { nowOf, resolveRequestIdentity, toRlsScope, type NormalizedIdentity } from '../shell/store-spine-service.js';
import {
  BottlenecksQuerySchema,
  DailyPhotosQuerySchema,
  PaymentsReportQuerySchema,
  ProgrammeProgressQuerySchema,
  ReportFiltersQuerySchema,
  RiskRegisterQuerySchema,
  StoreReportParamsSchema,
  type BottlenecksQuery,
  type DailyPhotosQuery,
  type PaymentsReportQuery,
  type ProgrammeProgressQuery,
  type ReportFiltersQuery,
  type ReportScreenIdValue,
  type RiskRegisterQuery,
} from '@tvastar/contracts';

const CAPEX_DEFAULT_PAISE = 120_000_000;
const SITE_TO_RETAIL_FALLBACK_DAYS = 30;
const RISK_KINDS = [
  ['tdd_risk', 'TDD risk'],
  ['hard_blocker', 'Hard blocker'],
  ['late_store', 'Late store'],
  ['unfit_store', 'Unfit store'],
  ['bill_over_po', 'Bills above PO'],
  ['compliance_gap', 'Compliance gap'],
] as const;

const COHORT_PREDICATE = `
  s.status_code NOT IN (1006, 1008, 1009)
  AND NOT s.is_historical_import
  AND ($1::smallint IS NULL OR s.project_type_code = $1)
  AND ($2::bigint IS NULL OR s.city_id = $2)
  AND ($3::bigint IS NULL OR s.pm_user_id = $3)
  AND ($4::bigint IS NULL OR EXISTS (
        SELECT 1 FROM tvastar.vendor_allocation va_f
         WHERE va_f.store_id = s.id AND va_f.vendor_company_id = $4 AND va_f.active
      ) OR EXISTS (
        SELECT 1 FROM tvastar.uploaded_po po_f
         WHERE po_f.store_id = s.id AND po_f.vendor_company_id = $4 AND po_f.status_code <> 3104
      ))
  AND ($5::date IS NULL OR TRUE)
  AND ($6::date IS NULL OR TRUE)
  AND ($7::bigint IS NULL OR c.zone_id = $7)
  AND ($8::bigint IS NULL OR s.cluster_id = $8)`;

const IN_PERIOD = (columnSql: string): string =>
  `($5::date IS NULL OR ${columnSql} >= $5::date) AND ($6::date IS NULL OR ${columnSql} <= $6::date)`;

type SqlParam = string | number | null;
type Row = Record<string, unknown>;

function parseStrict<T extends { safeParse(input: unknown): { success: true; data: unknown } | { success: false; error: import('zod').ZodError } }>(
  schema: T,
  input: unknown,
): T extends { safeParse(input: unknown): { success: true; data: infer D } } ? D : never {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data as never;
}

function periodOrThrow(
  period: ReportPeriodKey | undefined,
  from: string | undefined,
  to: string | undefined,
  now: Date,
  defaultPeriod: ReportPeriodKey,
): ResolvedReportPeriod {
  try {
    return resolveReportPeriod({
      period,
      from_date: from,
      to_date: to,
      now,
      defaultPeriod,
    });
  } catch (err) {
    if (err instanceof ReportPeriodError) {
      throw new AppError('VALIDATION_FAILED', err.message, {
        details: { field_errors: [{ field: err.field, reason: 'invalid_period' }] },
      });
    }
    throw err;
  }
}

function num(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

function int(value: unknown): number {
  const n = num(value);
  return n === null ? 0 : Math.trunc(n);
}

function intOrNull(value: unknown): number | null {
  const n = num(value);
  return n === null ? null : Math.trunc(n);
}

function textId(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  return String(value);
}

function isoInstant(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  const raw = String(value);
  if (/Z$/.test(raw) || /[+-]\d{2}:\d{2}$/.test(raw)) {
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function extraMap(value: unknown): Record<string, string | number | boolean | null> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: Record<string, string | number | boolean | null> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (item === null || typeof item === 'string' || typeof item === 'boolean') out[key] = item;
    else if (typeof item === 'number' && Number.isFinite(item)) out[key] = item;
  }
  return out;
}

function one(rows: readonly Row[]): Row {
  return rows[0] ?? {};
}

interface Triplet {
  p50_days: number | null;
  p90_days: number | null;
  store_count: number;
  unit: 'calendar_days';
  limit_days: number | null;
  tone: ThresholdTone;
}

function triplet(p50: unknown, p90: unknown, count: unknown, limit: number | null, tone: ThresholdTone = null): Triplet {
  const storeCount = int(count);
  return {
    p50_days: storeCount === 0 ? null : num(p50),
    p90_days: storeCount === 0 ? null : num(p90),
    store_count: storeCount,
    unit: 'calendar_days',
    limit_days: limit,
    tone: storeCount === 0 ? null : tone,
  };
}

interface AppliedFilters {
  project_type_code: number | null;
  zone_id: string | null;
  city_id: string | null;
  cluster_id: string | null;
  pm_user_id: string | null;
  vendor_company_id: string | null;
  store_id: string | null;
  period: ReportPeriodKey;
  from_date: string | null;
  to_date: string | null;
}

function appliedOf(
  input: {
    project_type_code?: number;
    zone_id?: string;
    city_id?: string;
    cluster_id?: string;
    pm_user_id?: string;
    vendor_company_id?: string;
    store_id?: string;
  },
  period: ResolvedReportPeriod,
  storeId: string | null = null,
): AppliedFilters {
  return {
    project_type_code: input.project_type_code ?? null,
    zone_id: input.zone_id ?? null,
    city_id: input.city_id ?? null,
    cluster_id: input.cluster_id ?? null,
    pm_user_id: input.pm_user_id ?? null,
    vendor_company_id: input.vendor_company_id ?? null,
    store_id: storeId ?? input.store_id ?? null,
    period: period.period,
    from_date: period.from_date,
    to_date: period.to_date,
  };
}

function cohortParams(
  input: {
    project_type_code?: number;
    city_id?: string;
    pm_user_id?: string;
    vendor_company_id?: string;
    zone_id?: string;
    cluster_id?: string;
  },
  period: ResolvedReportPeriod,
): SqlParam[] {
  return [
    input.project_type_code ?? null,
    input.city_id ?? null,
    input.pm_user_id ?? null,
    input.vendor_company_id ?? null,
    period.from_date,
    period.to_date,
    input.zone_id ?? null,
    input.cluster_id ?? null,
  ];
}

async function assertScreen(tx: PoolClient, roleCodes: readonly number[], screen: string): Promise<void> {
  if (roleCodes.length === 0) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role cannot open this report.');
  }
  const found = await tx.query(
    `SELECT 1
       FROM tvastar.role_policy
      WHERE role_code = ANY($1::smallint[])
        AND $2::text = ANY(allowed_screens)
      LIMIT 1`,
    [roleCodes, screen],
  );
  if ((found.rowCount ?? 0) === 0) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role cannot open this report.');
  }
}

async function audienceRoles(tx: PoolClient, screen: string): Promise<Array<{ code: number; alias: string }>> {
  const res = await tx.query<{ code: number | string; alias: string }>(
    `SELECT rp.role_code AS code, sc.alias
       FROM tvastar.role_policy rp
       JOIN tvastar.state_codes sc ON sc.code = rp.role_code
      WHERE $1::text = ANY(rp.allowed_screens)
      ORDER BY rp.role_code ASC`,
    [screen],
  );
  return res.rows.map((row) => ({ code: int(row.code), alias: row.alias }));
}

async function masterVersions(
  tx: PoolClient,
  kinds: readonly number[],
): Promise<Array<{ kind_code: number; kind_alias: string; version_id: string; version_no: number; effective_from_utc: string }>> {
  const res = await tx.query<{
    version_id: string;
    kind_code: number | string;
    kind_alias: string;
    version_no: number | string;
    effective_from: Date | string;
  }>(
    `SELECT DISTINCT ON (mv.kind_code)
            mv.id::text AS version_id,
            mv.kind_code,
            sc.alias AS kind_alias,
            mv.version_no,
            mv.effective_from
       FROM tvastar.master_version mv
       JOIN tvastar.state_codes sc ON sc.code = mv.kind_code
      WHERE mv.kind_code = ANY($1::smallint[])
        AND mv.sub_key = ''
        AND mv.effective_from <= now()
        AND (mv.effective_to IS NULL OR mv.effective_to > now())
      ORDER BY mv.kind_code, mv.effective_from DESC, mv.version_no DESC`,
    [kinds],
  );
  const out = [];
  for (const row of res.rows) {
    const at = isoInstant(row.effective_from);
    if (!at) continue;
    out.push({
      kind_code: int(row.kind_code),
      kind_alias: row.kind_alias,
      version_id: row.version_id,
      version_no: int(row.version_no),
      effective_from_utc: at,
    });
  }
  return out;
}

function omission(code: string, count: number, message: string): { code: string; count: number; message: string } {
  return { code, count, message };
}

async function reportMeta(
  tx: PoolClient,
  screen: ReportScreenIdValue,
  now: Date,
  filters: AppliedFilters,
  periodLabel: string,
  commercialVisible: boolean,
  omissions: Array<{ code: string; count: number; message: string }>,
  masterKinds: readonly number[],
): Promise<Row> {
  return {
    screen_id: screen,
    data_as_of_utc: now.toISOString(),
    period_label: periodLabel,
    applied_filters: filters,
    audience_roles: await audienceRoles(tx, screen),
    master_versions: await masterVersions(tx, masterKinds),
    omissions,
    commercial_visible: commercialVisible,
  };
}

async function toneFor(tx: PoolClient, measureKey: string, value: number | null): Promise<ThresholdTone> {
  const res = await tx.query<{ amber_at: number | string | null; red_at: number | string | null }>(
    `SELECT w.amber_at, w.red_at
       FROM tvastar.watched_threshold_row w
       JOIN tvastar.master_version mv ON mv.id = w.master_version_id
      WHERE mv.kind_code = 9702
        AND w.measure_key = $1
      ORDER BY mv.effective_from DESC, mv.version_no DESC
      LIMIT 1`,
    [measureKey],
  );
  const row = res.rows[0];
  if (!row) return null;
  return evaluateThresholdTone(value, row);
}

async function siteToRetailLimit(tx: PoolClient): Promise<number> {
  const res = await tx.query<{ max_days: number | string | null }>(
    `SELECT dl.max_days
       FROM tvastar.day_limit_row dl
       JOIN tvastar.master_version mv ON mv.id = dl.master_version_id
      WHERE mv.kind_code = 9701
        AND dl.step_key IN ('site_to_retail', 'm_site_to_retail')
      ORDER BY mv.effective_from DESC, mv.version_no DESC
      LIMIT 1`,
  );
  return int(res.rows[0]?.max_days) || SITE_TO_RETAIL_FALLBACK_DAYS;
}

const S2R_CTE = `
WITH s2r AS (
  SELECT s.id AS store_id,
         s.city_id,
         c.name AS city_name,
         s.pm_user_id,
         pm.display_name AS pm_name,
         va.vendor_company_id AS gc_vendor_id,
         vc.legal_name AS gc_vendor_name,
         (s.retail_handover_date - GREATEST(s.effective_handover_date, s.design_ready_date))::integer AS days_taken
    FROM tvastar.store s
    JOIN tvastar.city c ON c.id = s.city_id
    LEFT JOIN tvastar.app_user pm ON pm.id = s.pm_user_id
    LEFT JOIN tvastar.vendor_allocation va
           ON va.store_id = s.id AND va.po_type_code = 9101 AND va.active
    LEFT JOIN tvastar.vendor_company vc ON vc.id = va.vendor_company_id
   WHERE ${COHORT_PREDICATE}
     AND ${IN_PERIOD('s.retail_handover_date')}
     AND s.effective_handover_date IS NOT NULL
     AND s.design_ready_date IS NOT NULL
)`;

async function loadSiteToRetail(tx: PoolClient, params: SqlParam[], limitDays: number): Promise<{
  overall: Triplet;
  by_city: Row[];
  by_pm: Row[];
  by_vendor: Row[];
}> {
  const overallRes = await tx.query(
    `${S2R_CTE}
     SELECT ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY days_taken::float8)::numeric, 1) AS p50_days,
            ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY days_taken::float8)::numeric, 1) AS p90_days,
            COUNT(*)::integer AS store_count
       FROM s2r`,
    params,
  );
  const byCity = await tx.query(
    `${S2R_CTE}
     SELECT city_id::text AS city_id, city_name,
            ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY days_taken::float8)::numeric, 1) AS p50_days,
            ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY days_taken::float8)::numeric, 1) AS p90_days,
            COUNT(*)::integer AS store_count
       FROM s2r
      GROUP BY city_id, city_name
      ORDER BY city_name ASC`,
    params,
  );
  const byPm = await tx.query(
    `${S2R_CTE}
     SELECT pm_user_id::text AS pm_user_id, pm_name,
            ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY days_taken::float8)::numeric, 1) AS p50_days,
            ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY days_taken::float8)::numeric, 1) AS p90_days,
            COUNT(*)::integer AS store_count
       FROM s2r
      GROUP BY pm_user_id, pm_name
      ORDER BY store_count DESC, pm_user_id ASC`,
    params,
  );
  const byVendor = await tx.query(
    `${S2R_CTE}
     SELECT gc_vendor_id::text AS vendor_company_id, gc_vendor_name,
            ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY days_taken::float8)::numeric, 1) AS p50_days,
            ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY days_taken::float8)::numeric, 1) AS p90_days,
            COUNT(*)::integer AS store_count
       FROM s2r
      WHERE gc_vendor_id IS NOT NULL
      GROUP BY gc_vendor_id, gc_vendor_name
      ORDER BY store_count DESC, gc_vendor_id ASC`,
    params,
  );
  const mapGroup = (rows: readonly Row[]): Row[] =>
    rows.map((row) => ({
      ...row,
      p50_days: num(row['p50_days']),
      p90_days: num(row['p90_days']),
      store_count: int(row['store_count']),
    }));
  const head = one(overallRes.rows as Row[]);
  return {
    overall: triplet(head['p50_days'], head['p90_days'], head['store_count'], limitDays),
    by_city: mapGroup(byCity.rows as Row[]),
    by_pm: mapGroup(byPm.rows as Row[]),
    by_vendor: mapGroup(byVendor.rows as Row[]),
  };
}

async function loadProgress(tx: PoolClient, identity: NormalizedIdentity, query: ProgrammeProgressQuery, now: Date): Promise<Row> {
  await assertScreen(tx, identity.roleCodes, 's_rep_progress');
  const period = periodOrThrow(query.period, query.from_date, query.to_date, now, 'this_quarter');
  const params = cohortParams(query, period);
  const commercial = identity.commercialAllowed;
  const limitDays = await siteToRetailLimit(tx);
  const omissions: Array<{ code: string; count: number; message: string }> = [];
  if (!commercial) omissions.push(omission('COMMERCIAL_HIDDEN', 1, 'Commercial figures are hidden for this role.'));

  const healthRes = await tx.query(
    `SELECT
        COUNT(*) FILTER (WHERE s.go_live_date IS NULL AND s.board_health_code = 8001)::integer AS green_count,
        COUNT(*) FILTER (WHERE s.go_live_date IS NULL AND s.board_health_code = 8002)::integer AS amber_count,
        COUNT(*) FILTER (WHERE s.go_live_date IS NULL AND s.board_health_code = 8003)::integer AS red_count,
        COUNT(*) FILTER (WHERE gl.status_code = 5104 AND ${IN_PERIOD('s.go_live_date')})::integer AS opened_count,
        COUNT(*) FILTER (
          WHERE s.go_live_date IS NULL
            AND $6::date IS NOT NULL
            AND s.construction_end_date IS NOT NULL
            AND s.construction_end_date > $6::date
        )::integer AS slipping_count
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
       LEFT JOIN LATERAL (
         SELECT g.status_code
           FROM tvastar.go_live_record g
          WHERE g.store_id = s.id
          ORDER BY g.decision_no DESC
          LIMIT 1
       ) gl ON true
      WHERE ${COHORT_PREDICATE}`,
    params,
  );
  const health = one(healthRes.rows as Row[]);
  const green = int(health['green_count']);
  const amber = int(health['amber_count']);
  const red = int(health['red_count']);
  const slippingCount = int(health['slipping_count']);

  const targetMv = await tx.query<{ id: string; version_no: number | string; effective_from: Date | string }>(
    `SELECT mv.id::text AS id, mv.version_no, mv.effective_from
       FROM tvastar.master_version mv
      WHERE mv.kind_code = 9704
        AND mv.sub_key = ''
        AND mv.effective_from <= now()
        AND (mv.effective_to IS NULL OR mv.effective_to > now())
      ORDER BY mv.effective_from DESC, mv.version_no DESC
      LIMIT 1`,
  );
  let targetCount = 0;
  const targetRow = targetMv.rows[0];
  if (targetRow) {
    const summed = await tx.query<{ target_count: number | string }>(
      `SELECT COALESCE(SUM(ot.target_count), 0)::integer AS target_count
         FROM tvastar.opening_target ot
         JOIN tvastar.city c ON c.id = ot.city_id
        WHERE ot.master_version_id = $1::bigint
          AND ($2::date IS NULL OR ot.quarter_start >= date_trunc('quarter', $2::date)::date)
          AND ($3::date IS NULL OR ot.quarter_start <= date_trunc('quarter', $3::date)::date)
          AND (
            tvastar.app_scope_all()
            OR ot.city_id = ANY (tvastar.app_city_ids())
            OR (c.zone_id IS NOT NULL AND c.zone_id = ANY (tvastar.app_zone_ids()))
          )
          AND ($4::bigint IS NULL OR c.zone_id = $4)
          AND ($5::bigint IS NULL OR ot.city_id = $5)`,
      [targetRow.id, period.from_date, period.to_date, query.zone_id ?? null, query.city_id ?? null],
    );
    targetCount = int(summed.rows[0]?.target_count);
  }

  const site = await loadSiteToRetail(tx, params, limitDays);
  const siteTone = await toneFor(tx, 'site_to_retail', site.overall.p50_days);
  site.overall.tone = siteTone;

  const rentRes = await tx.query(
    `WITH rent_rows AS (
       SELECT CASE
                WHEN s.rent_free_start_date IS NOT NULL AND s.effective_handover_date IS NOT NULL
                THEN GREATEST(0, (s.effective_handover_date - s.rent_free_start_date))::integer
                ELSE NULL
              END AS rent_free_lost_days,
              CASE
                WHEN s.rent_start_date IS NOT NULL
                THEN GREATEST(0, (COALESCE(s.go_live_date, (now() AT TIME ZONE 'Asia/Kolkata')::date) - s.rent_start_date))::integer
                ELSE NULL
              END AS rent_paid_pre_golive_days
         FROM tvastar.store s
         JOIN tvastar.city c ON c.id = s.city_id
        WHERE ${COHORT_PREDICATE}
     )
     SELECT ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY rent_free_lost_days::float8) FILTER (WHERE rent_free_lost_days IS NOT NULL)::numeric, 1) AS rf_p50,
            ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY rent_free_lost_days::float8) FILTER (WHERE rent_free_lost_days IS NOT NULL)::numeric, 1) AS rf_p90,
            COUNT(rent_free_lost_days)::integer AS rf_n,
            ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY rent_paid_pre_golive_days::float8) FILTER (WHERE rent_paid_pre_golive_days IS NOT NULL)::numeric, 1) AS paid_p50,
            ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY rent_paid_pre_golive_days::float8) FILTER (WHERE rent_paid_pre_golive_days IS NOT NULL)::numeric, 1) AS paid_p90,
            COUNT(rent_paid_pre_golive_days)::integer AS paid_n,
            COUNT(*) FILTER (WHERE rent_paid_pre_golive_days IS NULL)::integer AS missing_rent_start
       FROM rent_rows`,
    params,
  );
  const rent = one(rentRes.rows as Row[]);
  if (int(rent['missing_rent_start']) > 0) {
    omissions.push(omission('MISSING_RENT_START', int(rent['missing_rent_start']), 'Rent start date is missing on some stores.'));
  }

  const speedRes = await tx.query(
    `WITH live_cohort AS (
       SELECT s.id AS store_id, s.go_live_date, s.construction_end_date,
              (SELECT MAX(ae.effective_at)
                 FROM tvastar.audit_event ae
                WHERE ae.store_id = s.id
                  AND ae.subject_table = 'store'
                  AND ae.event_type_code = 9911
                  AND ae.from_code IN (1004, 1006)
                  AND ae.to_code = 1005) AS m1_signed_off_at
         FROM tvastar.store s
         JOIN tvastar.city c ON c.id = s.city_id
        WHERE ${COHORT_PREDICATE}
          AND ${IN_PERIOD('s.go_live_date')}
          AND (SELECT gl.status_code FROM tvastar.go_live_record gl WHERE gl.store_id = s.id ORDER BY gl.decision_no DESC LIMIT 1) = 5104
     ),
     live_diffs AS (
       SELECT CASE
                WHEN m1_signed_off_at IS NOT NULL
                THEN GREATEST(0, (go_live_date - (m1_signed_off_at AT TIME ZONE 'Asia/Kolkata')::date))::integer
                ELSE NULL
              END AS signoff_to_golive_days,
              CASE
                WHEN construction_end_date IS NOT NULL
                THEN GREATEST(0, (go_live_date - construction_end_date))::integer
                ELSE NULL
              END AS day16_to_golive_days
         FROM live_cohort
     )
     SELECT ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY signoff_to_golive_days::float8) FILTER (WHERE signoff_to_golive_days IS NOT NULL)::numeric, 1) AS m1_p50,
            ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY signoff_to_golive_days::float8) FILTER (WHERE signoff_to_golive_days IS NOT NULL)::numeric, 1) AS m1_p90,
            COUNT(signoff_to_golive_days)::integer AS m1_n,
            COUNT(*) FILTER (WHERE signoff_to_golive_days IS NULL)::integer AS missing_m1,
            ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY day16_to_golive_days::float8) FILTER (WHERE day16_to_golive_days IS NOT NULL)::numeric, 1) AS d16_p50,
            ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY day16_to_golive_days::float8) FILTER (WHERE day16_to_golive_days IS NOT NULL)::numeric, 1) AS d16_p90,
            COUNT(day16_to_golive_days)::integer AS d16_n,
            COUNT(*) FILTER (WHERE day16_to_golive_days IS NULL)::integer AS missing_end
       FROM live_diffs`,
    params,
  );
  const speed = one(speedRes.rows as Row[]);
  if (int(speed['missing_m1']) > 0) omissions.push(omission('MISSING_M1_SIGNOFF', int(speed['missing_m1']), 'Property sign-off is missing.'));
  if (int(speed['missing_end']) > 0) omissions.push(omission('MISSING_CONSTRUCTION_END', int(speed['missing_end']), 'Construction end date is missing.'));

  const withinRes = await tx.query(
    `WITH completed_builds AS (
       SELECT s.project_type_code,
              ((s.construction_end_date - s.construction_start_date) + 1)::integer AS build_days,
              CASE
                WHEN s.project_type_code = 9736 THEN 16
                WHEN tpl.payload_json IS NOT NULL AND tpl.payload_json ? 'max_duration_days'
                  THEN (tpl.payload_json->>'max_duration_days')::integer
                ELSE NULL
              END AS cap_days
         FROM tvastar.store s
         JOIN tvastar.city c ON c.id = s.city_id
         LEFT JOIN LATERAL (
           SELECT mv.payload_json
             FROM tvastar.master_version mv
            WHERE mv.kind_code = 9707
              AND mv.id = COALESCE(
                (SELECT sa.schedule_master_version_id FROM tvastar.schedule_activity sa WHERE sa.store_id = s.id ORDER BY sa.id ASC LIMIT 1),
                (SELECT mv_act.id
                   FROM tvastar.master_version mv_act
                  WHERE mv_act.kind_code = 9707
                    AND mv_act.effective_from <= now()
                    AND (mv_act.effective_to IS NULL OR mv_act.effective_to > now())
                    AND (
                      mv_act.sub_key = 'project_type:' || s.project_type_code::text
                      OR COALESCE((mv_act.payload_json->>'project_type_code')::integer, 0) = s.project_type_code
                    )
                  ORDER BY mv_act.effective_from DESC, mv_act.version_no DESC
                  LIMIT 1)
              )
         ) tpl ON s.project_type_code <> 9736
        WHERE ${COHORT_PREDICATE}
          AND s.construction_start_date IS NOT NULL
          AND ${IN_PERIOD('s.construction_end_date')}
          AND s.construction_end_date >= s.construction_start_date
     )
     SELECT COUNT(*)::integer AS completed_count,
            COUNT(*) FILTER (WHERE cap_days IS NOT NULL)::integer AS cap_evaluated_count,
            COUNT(*) FILTER (WHERE cap_days IS NULL)::integer AS missing_cap,
            COUNT(*) FILTER (WHERE cap_days IS NOT NULL AND build_days <= cap_days)::integer AS delivered_within_cap_count,
            COUNT(*) FILTER (WHERE project_type_code = 9736)::integer AS occ_completed_count,
            COUNT(*) FILTER (WHERE project_type_code = 9736 AND build_days <= 16)::integer AS occ_within_16_days_count,
            ROUND((COUNT(*) FILTER (WHERE cap_days IS NOT NULL AND build_days <= cap_days)::numeric * 100.0)
                  / NULLIF(COUNT(*) FILTER (WHERE cap_days IS NOT NULL), 0), 1) AS share_pct,
            ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY build_days::float8)::numeric, 1) AS p50_build_days,
            ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY build_days::float8)::numeric, 1) AS p90_build_days
       FROM completed_builds`,
    params,
  );
  const within = one(withinRes.rows as Row[]);
  if (int(within['missing_cap']) > 0) {
    omissions.push(omission('MISSING_SCHEDULE_TEMPLATE_CAP', int(within['missing_cap']), 'Non-ServiceHub schedule cap is missing.'));
  }

  const funnelRes = await tx.query(
    `WITH funnel_stores AS (
       SELECT s.id AS store_id, s.status_code, s.created_at
         FROM tvastar.store s
         JOIN tvastar.city c ON c.id = s.city_id
        WHERE NOT s.is_historical_import
          AND ($1::smallint IS NULL OR s.project_type_code = $1)
          AND ($2::bigint IS NULL OR s.city_id = $2)
          AND ($3::bigint IS NULL OR s.pm_user_id = $3)
          AND ($4::bigint IS NULL OR TRUE)
          AND ($7::bigint IS NULL OR c.zone_id = $7)
          AND ($8::bigint IS NULL OR s.cluster_id = $8)
     )
     SELECT COUNT(*) FILTER (WHERE ${IN_PERIOD("(fs.created_at AT TIME ZONE 'Asia/Kolkata')::date")})::integer AS shortlisted_count,
            (SELECT COUNT(DISTINCT ae.store_id)::integer
               FROM tvastar.audit_event ae
               JOIN funnel_stores fs2 ON fs2.store_id = ae.store_id
              WHERE ae.subject_table = 'store'
                AND ae.event_type_code = 9911
                AND ae.from_code IN (1004, 1006)
                AND ae.to_code = 1005
                AND ${IN_PERIOD("(ae.effective_at AT TIME ZONE 'Asia/Kolkata')::date")}) AS approved_count,
            (SELECT COUNT(DISTINCT ae.store_id)::integer
               FROM tvastar.audit_event ae
               JOIN funnel_stores fs3 ON fs3.store_id = ae.store_id
              WHERE ae.subject_table = 'store'
                AND ae.event_type_code = 9911
                AND ae.from_code IN (1002, 1003, 1004)
                AND ae.to_code = 1006
                AND ${IN_PERIOD("(ae.effective_at AT TIME ZONE 'Asia/Kolkata')::date")}) AS rejected_count,
            COUNT(*) FILTER (WHERE fs.status_code IN (1001, 1002, 1003, 1004))::integer AS in_evaluation_count
       FROM funnel_stores fs`,
    params,
  );
  const funnel = one(funnelRes.rows as Row[]);
  const approvedFunnel = int(funnel['approved_count']);
  const rejectedFunnel = int(funnel['rejected_count']);
  const funnelDenom = approvedFunnel + rejectedFunnel;

  const deviationRes = await tx.query(
    `SELECT COUNT(*) FILTER (WHERE dd.status_code <> 2360)::integer AS raised_count,
            COUNT(*) FILTER (WHERE dd.status_code = 2340)::integer AS approved_count,
            COUNT(*) FILTER (WHERE dd.status_code = 2350)::integer AS rejected_count,
            COUNT(*) FILTER (WHERE dd.status_code IN (2310, 2320, 2330))::integer AS open_count,
            COUNT(*) FILTER (WHERE dd.status_code = 2360)::integer AS superseded_count,
            COUNT(DISTINCT dd.store_id) FILTER (WHERE dd.status_code <> 2360)::integer AS affected_stores_count,
            COALESCE(SUM(dd.days_delta) FILTER (WHERE dd.status_code = 2340), 0)::integer AS approved_days_delta_total,
            ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY dd.days_delta::float8)
                  FILTER (WHERE dd.status_code = 2340 AND dd.days_delta IS NOT NULL)::numeric, 1) AS approved_days_delta_p50,
            ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY dd.days_delta::float8)
                  FILTER (WHERE dd.status_code = 2340 AND dd.days_delta IS NOT NULL)::numeric, 1) AS approved_days_delta_p90
       FROM tvastar.design_deviation dd
       JOIN tvastar.store s ON s.id = dd.store_id
       JOIN tvastar.city c ON c.id = s.city_id
      WHERE NOT s.is_historical_import
        AND s.status_code NOT IN (1006, 1008, 1009)
        AND ${IN_PERIOD("(dd.requested_at AT TIME ZONE 'Asia/Kolkata')::date")}
        AND ($1::smallint IS NULL OR s.project_type_code = $1)
        AND ($2::bigint IS NULL OR s.city_id = $2)
        AND ($3::bigint IS NULL OR s.pm_user_id = $3)
        AND ($4::bigint IS NULL OR TRUE)
        AND ($7::bigint IS NULL OR c.zone_id = $7)
        AND ($8::bigint IS NULL OR s.cluster_id = $8)`,
    params,
  );
  const deviation = one(deviationRes.rows as Row[]);

  const snagRes = await tx.query(
    `WITH takeover_stores AS (
       SELECT DISTINCT s.id AS store_id
         FROM tvastar.store s
         JOIN tvastar.city c ON c.id = s.city_id
        WHERE ${COHORT_PREDICATE}
          AND (
            ${IN_PERIOD('s.retail_handover_date')}
            OR EXISTS (
              SELECT 1
                FROM tvastar.checklist_run cr
                JOIN tvastar.checklist_template ct ON ct.id = cr.checklist_template_id
               WHERE cr.store_id = s.id
                 AND ct.checklist_key IN ('takeover_admin', 'takeover_retail')
                 AND cr.submitted_at IS NOT NULL
                 AND ${IN_PERIOD("(cr.submitted_at AT TIME ZONE 'Asia/Kolkata')::date")}
            )
          )
     ),
     per_store_snags AS (
       SELECT ts.store_id,
              COUNT(sn.id) FILTER (WHERE sn.is_critical)::integer AS critical_count,
              COUNT(sn.id) FILTER (WHERE NOT sn.is_critical)::integer AS non_critical_count,
              COUNT(sn.id) FILTER (WHERE sn.is_critical AND sn.status_code <> 5003)::integer AS open_critical_count,
              COUNT(sn.id) FILTER (WHERE NOT sn.is_critical AND sn.status_code <> 5003)::integer AS open_non_critical_count,
              COUNT(sn.id) FILTER (WHERE sn.source_kind_code = 9521)::integer AS admin_snags_count,
              COUNT(sn.id) FILTER (WHERE sn.source_kind_code = 9522)::integer AS retail_snags_count
         FROM takeover_stores ts
         LEFT JOIN tvastar.snag sn ON sn.store_id = ts.store_id AND sn.status_code <> 5006
        GROUP BY ts.store_id
     )
     SELECT COUNT(*)::integer AS store_count,
            ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY critical_count::float8)::numeric, 1) AS critical_p50,
            ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY critical_count::float8)::numeric, 1) AS critical_p90,
            COALESCE(SUM(critical_count), 0)::integer AS critical_total,
            COALESCE(SUM(open_critical_count), 0)::integer AS critical_open,
            ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY non_critical_count::float8)::numeric, 1) AS non_critical_p50,
            ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY non_critical_count::float8)::numeric, 1) AS non_critical_p90,
            COALESCE(SUM(non_critical_count), 0)::integer AS non_critical_total,
            COALESCE(SUM(open_non_critical_count), 0)::integer AS non_critical_open,
            COALESCE(SUM(admin_snags_count), 0)::integer AS admin_snags_total,
            COALESCE(SUM(retail_snags_count), 0)::integer AS retail_snags_total
       FROM per_store_snags`,
    params,
  );
  const snag = one(snagRes.rows as Row[]);
  const snagN = int(snag['store_count']);

  let costSummary: Row | null = null;
  let commercialCost: Row | null = null;
  let costPerSqft: Row | null = null;
  let aboveCapex: Row | null = null;
  if (commercial) {
    const costRes = await tx.query(
      `WITH latest_est AS (
         SELECT DISTINCT ON (se.store_id) se.store_id, se.grand_total_paise
           FROM tvastar.store_estimate se
           JOIN tvastar.store s ON s.id = se.store_id
           JOIN tvastar.city c ON c.id = s.city_id
          WHERE se.status_code = 3003
            AND ${COHORT_PREDICATE}
          ORDER BY se.store_id, se.version_no DESC
       )
       SELECT COALESCE((SELECT SUM(grand_total_paise) FROM latest_est), 0)::bigint AS approved_estimate_paise,
              COALESCE((SELECT SUM(upc.base_amount_paise)
                          FROM tvastar.uploaded_po p
                          JOIN tvastar.uploaded_po_commercial upc ON upc.uploaded_po_id = p.id
                          JOIN tvastar.store s ON s.id = p.store_id
                          JOIN tvastar.city c ON c.id = s.city_id
                         WHERE p.status_code IN (3102, 3103)
                           AND ${COHORT_PREDICATE}), 0)::bigint AS committed_po_paise,
              COALESCE((SELECT SUM(CASE WHEN pr.is_reversal THEN -pr.amount_paise ELSE pr.amount_paise END)
                          FROM tvastar.payment_record pr
                          JOIN tvastar.store s ON s.id = pr.store_id
                          JOIN tvastar.city c ON c.id = s.city_id
                         WHERE ${COHORT_PREDICATE}), 0)::bigint AS paid_paise`,
      params,
    );
    const cost = one(costRes.rows as Row[]);
    const estimate = int(cost['approved_estimate_paise']);
    const committed = int(cost['committed_po_paise']);
    const paid = int(cost['paid_paise']);
    const variance = committed - estimate;
    costSummary = {
      currency_code: 'INR',
      approved_estimate_paise: estimate,
      committed_po_paise: committed,
      paid_paise: paid,
      variance_paise: variance,
      variance_pct: estimate === 0 ? null : Math.round((variance * 1000) / estimate) / 10,
      tone: null,
      drilldown_href: '/reports/payments',
    };

    const deltaRes = await tx.query(
      `SELECT COALESCE(SUM(ddc.cost_delta_paise), 0)::bigint AS total_paise,
              ROUND((PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY ddc.cost_delta_paise::float8))::numeric)::bigint AS p50_paise,
              ROUND((PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY ddc.cost_delta_paise::float8))::numeric)::bigint AS p90_paise,
              COUNT(*)::integer AS assessed_approved_count
         FROM tvastar.design_deviation dd
         JOIN tvastar.design_deviation_commercial ddc ON ddc.design_deviation_id = dd.id
         JOIN tvastar.store s ON s.id = dd.store_id
         JOIN tvastar.city c ON c.id = s.city_id
        WHERE dd.status_code = 2340
          AND NOT s.is_historical_import
          AND s.status_code NOT IN (1006, 1008, 1009)
          AND ${IN_PERIOD("(dd.requested_at AT TIME ZONE 'Asia/Kolkata')::date")}
          AND ($1::smallint IS NULL OR s.project_type_code = $1)
          AND ($2::bigint IS NULL OR s.city_id = $2)
          AND ($3::bigint IS NULL OR s.pm_user_id = $3)
          AND ($4::bigint IS NULL OR TRUE)
          AND ($7::bigint IS NULL OR c.zone_id = $7)
          AND ($8::bigint IS NULL OR s.cluster_id = $8)`,
      params,
    );
    const delta = one(deltaRes.rows as Row[]);
    const assessed = int(delta['assessed_approved_count']);
    commercialCost = {
      currency_code: 'INR',
      approved_cost_delta_total_paise: int(delta['total_paise']),
      approved_cost_delta_p50_paise: assessed === 0 ? null : intOrNull(delta['p50_paise']),
      approved_cost_delta_p90_paise: assessed === 0 ? null : intOrNull(delta['p90_paise']),
      assessed_approved_count: assessed,
    };

    const capexMv = await tx.query<{ threshold_paise: string | number | null; version_no: number | string; effective_from: Date | string }>(
      `SELECT (mv.payload_json->>'capex_ceo_threshold_paise')::bigint AS threshold_paise,
              mv.version_no,
              mv.effective_from
         FROM tvastar.master_version mv
        WHERE mv.kind_code = 9714
          AND mv.sub_key = ''
          AND mv.effective_from <= now()
          AND (mv.effective_to IS NULL OR mv.effective_to > now())
        ORDER BY mv.effective_from DESC, mv.version_no DESC
        LIMIT 1`,
    );
    const capexRow = capexMv.rows[0];
    const threshold = int(capexRow?.threshold_paise) || CAPEX_DEFAULT_PAISE;
    const sqftRes = await tx.query(
      `WITH commercial_stores AS (
         SELECT s.id AS store_id, s.carpet_area_sqft
           FROM tvastar.store s
           JOIN tvastar.city c ON c.id = s.city_id
          WHERE ${COHORT_PREDICATE}
       ),
       est_per_store AS (
         SELECT DISTINCT ON (se.store_id) se.store_id, se.grand_total_paise AS est_paise, se.approved_at
           FROM tvastar.store_estimate se
           JOIN commercial_stores cs ON cs.store_id = se.store_id
          WHERE se.status_code = 3003
          ORDER BY se.store_id, se.version_no DESC
       ),
       po_per_store AS (
         SELECT p.store_id, SUM(upc.base_amount_paise)::bigint AS committed_po_paise, MAX(p.confirmed_at) AS latest_po_confirmed_at
           FROM tvastar.uploaded_po p
           JOIN tvastar.uploaded_po_commercial upc ON upc.uploaded_po_id = p.id
           JOIN commercial_stores cs ON cs.store_id = p.store_id
          WHERE p.status_code IN (3102, 3103) AND p.po_type_code <> 9112
            AND ($4::bigint IS NULL OR p.vendor_company_id = $4)
          GROUP BY p.store_id
       ),
       latest_bills AS (
         SELECT DISTINCT ON (fb.uploaded_po_id) fb.store_id, fb.billed_base_paise, fb.submitted_at
           FROM tvastar.final_bill fb
           JOIN commercial_stores cs ON cs.store_id = fb.store_id
          WHERE fb.status_code <> 6003
            AND ($4::bigint IS NULL OR fb.vendor_company_id = $4)
          ORDER BY fb.uploaded_po_id, fb.version_no DESC
       ),
       billed_per_store AS (
         SELECT store_id, SUM(billed_base_paise)::bigint AS billed_paise, MAX(submitted_at) AS latest_bill_at
           FROM latest_bills
          GROUP BY store_id
       ),
       per_store_capex AS (
         SELECT cs.store_id, cs.carpet_area_sqft, e.est_paise, p.committed_po_paise, b.billed_paise,
                CASE WHEN cs.carpet_area_sqft > 0 AND e.est_paise IS NOT NULL
                     THEN ROUND(e.est_paise::numeric / cs.carpet_area_sqft)::bigint END AS est_paise_per_sqft,
                CASE WHEN cs.carpet_area_sqft > 0 AND p.committed_po_paise IS NOT NULL
                     THEN ROUND(p.committed_po_paise::numeric / cs.carpet_area_sqft)::bigint END AS po_paise_per_sqft,
                CASE WHEN cs.carpet_area_sqft > 0 AND b.billed_paise IS NOT NULL
                     THEN ROUND(b.billed_paise::numeric / cs.carpet_area_sqft)::bigint END AS billed_paise_per_sqft
           FROM commercial_stores cs
           LEFT JOIN est_per_store e ON e.store_id = cs.store_id
           LEFT JOIN po_per_store p ON p.store_id = cs.store_id
           LEFT JOIN billed_per_store b ON b.store_id = cs.store_id
          WHERE (e.approved_at IS NOT NULL AND ${IN_PERIOD("(e.approved_at AT TIME ZONE 'Asia/Kolkata')::date")})
             OR (p.latest_po_confirmed_at IS NOT NULL AND ${IN_PERIOD("(p.latest_po_confirmed_at AT TIME ZONE 'Asia/Kolkata')::date")})
             OR (b.latest_bill_at IS NOT NULL AND ${IN_PERIOD("(b.latest_bill_at AT TIME ZONE 'Asia/Kolkata')::date")})
       )
       SELECT ROUND((PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY est_paise_per_sqft::float8) FILTER (WHERE est_paise_per_sqft IS NOT NULL))::numeric)::bigint AS est_p50,
              ROUND((PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY est_paise_per_sqft::float8) FILTER (WHERE est_paise_per_sqft IS NOT NULL))::numeric)::bigint AS est_p90,
              ROUND(SUM(est_paise) FILTER (WHERE est_paise_per_sqft IS NOT NULL)::numeric / NULLIF(SUM(carpet_area_sqft) FILTER (WHERE est_paise_per_sqft IS NOT NULL), 0))::bigint AS est_weighted,
              COALESCE(SUM(est_paise) FILTER (WHERE est_paise_per_sqft IS NOT NULL), 0)::bigint AS est_total_paise,
              COALESCE(SUM(carpet_area_sqft) FILTER (WHERE est_paise_per_sqft IS NOT NULL), 0)::numeric AS est_total_sqft,
              COUNT(est_paise_per_sqft)::integer AS est_n,
              ROUND((PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY po_paise_per_sqft::float8) FILTER (WHERE po_paise_per_sqft IS NOT NULL))::numeric)::bigint AS po_p50,
              ROUND((PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY po_paise_per_sqft::float8) FILTER (WHERE po_paise_per_sqft IS NOT NULL))::numeric)::bigint AS po_p90,
              ROUND(SUM(committed_po_paise) FILTER (WHERE po_paise_per_sqft IS NOT NULL)::numeric / NULLIF(SUM(carpet_area_sqft) FILTER (WHERE po_paise_per_sqft IS NOT NULL), 0))::bigint AS po_weighted,
              COALESCE(SUM(committed_po_paise) FILTER (WHERE po_paise_per_sqft IS NOT NULL), 0)::bigint AS po_total_paise,
              COALESCE(SUM(carpet_area_sqft) FILTER (WHERE po_paise_per_sqft IS NOT NULL), 0)::numeric AS po_total_sqft,
              COUNT(po_paise_per_sqft)::integer AS po_n,
              ROUND((PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY billed_paise_per_sqft::float8) FILTER (WHERE billed_paise_per_sqft IS NOT NULL))::numeric)::bigint AS billed_p50,
              ROUND((PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY billed_paise_per_sqft::float8) FILTER (WHERE billed_paise_per_sqft IS NOT NULL))::numeric)::bigint AS billed_p90,
              ROUND(SUM(billed_paise) FILTER (WHERE billed_paise_per_sqft IS NOT NULL)::numeric / NULLIF(SUM(carpet_area_sqft) FILTER (WHERE billed_paise_per_sqft IS NOT NULL), 0))::bigint AS billed_weighted,
              COALESCE(SUM(billed_paise) FILTER (WHERE billed_paise_per_sqft IS NOT NULL), 0)::bigint AS billed_total_paise,
              COALESCE(SUM(carpet_area_sqft) FILTER (WHERE billed_paise_per_sqft IS NOT NULL), 0)::numeric AS billed_total_sqft,
              COUNT(billed_paise_per_sqft)::integer AS billed_n,
              COUNT(*) FILTER (WHERE carpet_area_sqft IS NULL)::integer AS missing_carpet,
              COUNT(*)::integer AS evaluated_store_count,
              COUNT(*) FILTER (WHERE GREATEST(COALESCE(est_paise, 0), COALESCE(committed_po_paise, 0), COALESCE(billed_paise, 0)) > $9::bigint)::integer AS above_count,
              COUNT(*) FILTER (WHERE COALESCE(est_paise, 0) > $9::bigint)::integer AS above_est,
              COUNT(*) FILTER (WHERE COALESCE(committed_po_paise, 0) > $9::bigint)::integer AS above_po,
              COUNT(*) FILTER (WHERE COALESCE(billed_paise, 0) > $9::bigint)::integer AS above_billed
         FROM per_store_capex`,
      [...params, threshold],
    );
    const sq = one(sqftRes.rows as Row[]);
    if (int(sq['missing_carpet']) > 0) {
      omissions.push(omission('MISSING_CARPET_AREA_SQFT', int(sq['missing_carpet']), 'Carpet area is missing.'));
    }
    const band = (p50: unknown, p90: unknown, weighted: unknown, total: unknown, sqft: unknown, n: unknown) => {
      const storeCount = int(n);
      return {
        p50_paise_per_sqft: storeCount === 0 ? null : intOrNull(p50),
        p90_paise_per_sqft: storeCount === 0 ? null : intOrNull(p90),
        weighted_paise_per_sqft: storeCount === 0 ? null : intOrNull(weighted),
        total_paise: int(total),
        total_sqft: num(sqft) ?? 0,
        store_count: storeCount,
      };
    };
    costPerSqft = {
      currency_code: 'INR',
      unit: 'paise_per_sqft',
      estimated: band(sq['est_p50'], sq['est_p90'], sq['est_weighted'], sq['est_total_paise'], sq['est_total_sqft'], sq['est_n']),
      committed_po: band(sq['po_p50'], sq['po_p90'], sq['po_weighted'], sq['po_total_paise'], sq['po_total_sqft'], sq['po_n']),
      actual_billed: band(sq['billed_p50'], sq['billed_p90'], sq['billed_weighted'], sq['billed_total_paise'], sq['billed_total_sqft'], sq['billed_n']),
      tone: null,
    };
    const evaluated = int(sq['evaluated_store_count']);
    const above = int(sq['above_count']);
    aboveCapex = {
      currency_code: 'INR',
      threshold_paise: threshold,
      threshold_version_no: capexRow ? int(capexRow.version_no) : null,
      threshold_effective_from_utc: capexRow ? isoInstant(capexRow.effective_from) : null,
      evaluated_store_count: evaluated,
      stores_above_threshold_count: above,
      above_by_estimate_count: int(sq['above_est']),
      above_by_committed_po_count: int(sq['above_po']),
      above_by_billed_count: int(sq['above_billed']),
      share_pct: evaluated === 0 ? null : Math.round((above * 1000) / evaluated) / 10,
      tone: null,
    };
  }

  const stageRes = await tx.query(
    `SELECT stage_key,
            COUNT(*)::integer AS store_count,
            COUNT(*) FILTER (WHERE board_health_code = 8001)::integer AS green_count,
            COUNT(*) FILTER (WHERE board_health_code = 8002)::integer AS amber_count,
            COUNT(*) FILTER (WHERE board_health_code = 8003)::integer AS red_count
       FROM (
         SELECT CASE
                  WHEN s.go_live_date IS NOT NULL THEN 'live'
                  WHEN s.retail_handover_date IS NOT NULL THEN 'closure'
                  WHEN s.construction_end_date IS NOT NULL THEN 'go_live'
                  WHEN s.construction_start_date IS NOT NULL THEN 'build'
                  WHEN s.design_ready_date IS NOT NULL THEN 'buy'
                  WHEN s.design_accepted_date IS NOT NULL THEN 'design'
                  ELSE 'site'
                END AS stage_key,
                s.board_health_code
           FROM tvastar.store s
           JOIN tvastar.city c ON c.id = s.city_id
          WHERE ${COHORT_PREDICATE}
       ) staged
      GROUP BY stage_key
      ORDER BY stage_key ASC`,
    params,
  );
  const monthRes = await tx.query(
    `SELECT to_char(s.go_live_date, 'YYYY-MM') AS month_key, COUNT(*)::integer AS opened_count
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
      WHERE ${COHORT_PREDICATE}
        AND ${IN_PERIOD('s.go_live_date')}
        AND s.go_live_date IS NOT NULL
      GROUP BY 1
      ORDER BY 1 ASC`,
    params,
  );
  const pmRes = await tx.query(
    `SELECT s.pm_user_id::text AS pm_user_id,
            COUNT(*)::integer AS store_count,
            COUNT(*) FILTER (WHERE s.go_live_date IS NULL)::integer AS in_flight_count
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
      WHERE ${COHORT_PREDICATE}
        AND s.pm_user_id IS NOT NULL
      GROUP BY s.pm_user_id
      ORDER BY store_count DESC, s.pm_user_id ASC`,
    params,
  );
  const vendorRes = await tx.query(
    `SELECT va.vendor_company_id::text AS vendor_company_id,
            COUNT(DISTINCT va.store_id)::integer AS store_count
       FROM tvastar.vendor_allocation va
       JOIN tvastar.store s ON s.id = va.store_id
       JOIN tvastar.city c ON c.id = s.city_id
       JOIN tvastar.vendor_company vc ON vc.id = va.vendor_company_id
      WHERE va.active
        AND vc.kind_code = 9731
        AND ${COHORT_PREDICATE}
      GROUP BY va.vendor_company_id
      ORDER BY store_count DESC`,
    params,
  );

  const withinN = int(within['completed_count']);
  return {
    report_meta: await reportMeta(
      tx,
      's_rep_progress',
      now,
      appliedOf(query, period),
      period.period_label,
      commercial,
      omissions,
      [9701, 9702, 9704, 9714],
    ),
    health_counts: { green_count: green, amber_count: amber, red_count: red, total_count: green + amber + red },
    openings: {
      opened_count: int(health['opened_count']),
      target_count: targetCount,
      slipping_out_of_quarter_count: slippingCount,
      target_version_no: targetRow ? int(targetRow.version_no) : null,
      target_effective_from_utc: targetRow ? isoInstant(targetRow.effective_from) : null,
    },
    site_to_retail: site,
    rent_metrics: {
      rent_free_lost_before_handover: triplet(rent['rf_p50'], rent['rf_p90'], rent['rf_n'], null),
      rent_paid_before_golive: triplet(rent['paid_p50'], rent['paid_p90'], rent['paid_n'], null),
    },
    cost_summary: costSummary,
    signoff_to_golive: triplet(speed['m1_p50'], speed['m1_p90'], speed['m1_n'], null),
    stores_within_16_days: {
      completed_count: withinN,
      cap_evaluated_count: int(within['cap_evaluated_count']),
      delivered_within_cap_count: int(within['delivered_within_cap_count']),
      occ_completed_count: int(within['occ_completed_count']),
      occ_within_16_days_count: int(within['occ_within_16_days_count']),
      share_pct: int(within['cap_evaluated_count']) === 0 ? null : num(within['share_pct']),
      p50_build_days: withinN === 0 ? null : num(within['p50_build_days']),
      p90_build_days: withinN === 0 ? null : num(within['p90_build_days']),
      occ_cap_days: 16,
      tone: null,
    },
    day16_to_golive: triplet(speed['d16_p50'], speed['d16_p90'], speed['d16_n'], null),
    property_funnel: {
      shortlisted_count: int(funnel['shortlisted_count']),
      approved_count: approvedFunnel,
      rejected_count: rejectedFunnel,
      in_evaluation_count: int(funnel['in_evaluation_count']),
      approval_rate_pct: funnelDenom === 0 ? null : Math.round((approvedFunnel * 1000) / funnelDenom) / 10,
      tone: null,
    },
    design_deviations: {
      raised_count: int(deviation['raised_count']),
      approved_count: int(deviation['approved_count']),
      rejected_count: int(deviation['rejected_count']),
      open_count: int(deviation['open_count']),
      superseded_count: int(deviation['superseded_count']),
      affected_stores_count: int(deviation['affected_stores_count']),
      approved_days_delta_total: int(deviation['approved_days_delta_total']),
      approved_days_delta_p50: int(deviation['approved_count']) === 0 ? null : num(deviation['approved_days_delta_p50']),
      approved_days_delta_p90: int(deviation['approved_count']) === 0 ? null : num(deviation['approved_days_delta_p90']),
      commercial_cost_delta: commercialCost,
      tone: null,
    },
    snags_per_store: {
      store_count: snagN,
      critical: {
        p50_per_store: snagN === 0 ? null : num(snag['critical_p50']),
        p90_per_store: snagN === 0 ? null : num(snag['critical_p90']),
        total_count: int(snag['critical_total']),
        open_count: int(snag['critical_open']),
      },
      non_critical: {
        p50_per_store: snagN === 0 ? null : num(snag['non_critical_p50']),
        p90_per_store: snagN === 0 ? null : num(snag['non_critical_p90']),
        total_count: int(snag['non_critical_total']),
        open_count: int(snag['non_critical_open']),
      },
      admin_snags_total: int(snag['admin_snags_total']),
      retail_snags_total: int(snag['retail_snags_total']),
      tone: null,
    },
    cost_per_sqft: costPerSqft,
    stores_above_capex_threshold: aboveCapex,
    stage_bars: (stageRes.rows as Row[]).map((row) => ({
      stage_key: row['stage_key'],
      store_count: int(row['store_count']),
      green_count: int(row['green_count']),
      amber_count: int(row['amber_count']),
      red_count: int(row['red_count']),
    })),
    monthly_openings: (monthRes.rows as Row[]).map((row) => ({
      month_key: row['month_key'],
      opened_count: int(row['opened_count']),
    })),
    pm_load: (pmRes.rows as Row[]).map((row) => ({
      pm_user_id: textId(row['pm_user_id']),
      store_count: int(row['store_count']),
      in_flight_count: int(row['in_flight_count']),
    })),
    vendor_load: (vendorRes.rows as Row[]).map((row) => ({
      vendor_company_id: textId(row['vendor_company_id']),
      store_count: int(row['store_count']),
    })),
  };
}

const ZERO_TILES: Record<string, number> = {
  approved_estimate_paise: 0,
  approved_estimate_tax_paise: 0,
  committed_po_paise: 0,
  committed_po_tax_paise: 0,
  advance_paid_paise: 0,
  advance_paid_count: 0,
  billed_paise: 0,
  billed_tax_paise: 0,
  billed_count: 0,
  paid_paise: 0,
  paid_tax_paise: 0,
  due_now_paise: 0,
  retention_held_paise: 0,
  retention_due_30d_paise: 0,
  retention_due_30d_count: 0,
  over_po_paise: 0,
  over_po_count: 0,
  cancelled_po_held_advance_paise: 0,
  cancelled_po_held_advance_count: 0,
};

async function loadPayments(tx: PoolClient, identity: NormalizedIdentity, query: PaymentsReportQuery, now: Date): Promise<Row> {
  await assertScreen(tx, identity.roleCodes, 's_rep_payments');
  const period = periodOrThrow(query.period, query.from_date, query.to_date, now, 'all_open');
  const commercial = identity.commercialAllowed;
  const omissions = commercial ? [] : [omission('COMMERCIAL_HIDDEN', 1, 'Commercial figures are hidden for this role.')];
  const bind = [
    query.city_id ?? null,
    query.pm_user_id ?? null,
    query.vendor_company_id ?? null,
    period.from_date,
    period.to_date,
    query.zone_id ?? null,
    query.cluster_id ?? null,
  ];
  const policyRes = await tx.query<{ version_no: number | string; effective_from: Date | string; payload_json: Row | null }>(
    `SELECT mv.version_no, mv.effective_from, mv.payload_json
       FROM tvastar.master_version mv
      WHERE mv.kind_code = 9715
        AND mv.sub_key = ''
        AND mv.effective_from <= now()
        AND (mv.effective_to IS NULL OR mv.effective_to > now())
      ORDER BY mv.effective_from DESC, mv.version_no DESC
      LIMIT 1`,
  );
  const policy = policyRes.rows[0];
  const payload = policy?.payload_json ?? {};
  const periodsRaw = payload['periods_months'];
  const retentionPolicy = {
    version_no: policy ? int(policy.version_no) : null,
    effective_from_utc: policy ? isoInstant(policy.effective_from) : null,
    default_bps: policy ? intOrNull(payload['default_bps']) : null,
    periods_months: Array.isArray(periodsRaw) ? periodsRaw.map((item) => int(item)) : [],
  };

  const tileRes = await tx.query(
    `WITH scoped_stores AS (
       SELECT s.id
         FROM tvastar.store s
         JOIN tvastar.city c ON c.id = s.city_id
        WHERE s.status_code <> 1006
          AND ($1::bigint IS NULL OR s.city_id = $1)
          AND ($2::bigint IS NULL OR s.pm_user_id = $2)
          AND ($6::bigint IS NULL OR c.zone_id = $6)
          AND ($7::bigint IS NULL OR s.cluster_id = $7)
     ),
     latest_est AS (
       SELECT DISTINCT ON (se.store_id) se.grand_total_paise, se.tax_paise
         FROM tvastar.store_estimate se
         JOIN scoped_stores ss ON ss.id = se.store_id
        WHERE se.status_code = 3003
          AND ($4::date IS NULL OR (se.approved_at AT TIME ZONE 'Asia/Kolkata')::date >= $4::date)
          AND ($5::date IS NULL OR (se.approved_at AT TIME ZONE 'Asia/Kolkata')::date <= $5::date)
        ORDER BY se.store_id, se.version_no DESC
     ),
     live_pos AS (
       SELECT upc.base_amount_paise, upc.tax_paise
         FROM tvastar.uploaded_po p
         JOIN scoped_stores ss ON ss.id = p.store_id
         JOIN tvastar.uploaded_po_commercial upc ON upc.uploaded_po_id = p.id
        WHERE p.status_code IN (3102, 3103)
          AND p.po_type_code <> 9112
          AND ($3::bigint IS NULL OR p.vendor_company_id = $3)
          AND ($4::date IS NULL OR (p.confirmed_at AT TIME ZONE 'Asia/Kolkata')::date >= $4::date)
          AND ($5::date IS NULL OR (p.confirmed_at AT TIME ZONE 'Asia/Kolkata')::date <= $5::date)
     ),
     latest_bills AS (
       SELECT DISTINCT ON (fb.uploaded_po_id)
              fb.billed_base_paise, fb.billed_tax_paise, fb.po_variance_paise, fb.is_over_po
         FROM tvastar.final_bill fb
         JOIN scoped_stores ss ON ss.id = fb.store_id
        WHERE fb.status_code <> 6003
          AND ($3::bigint IS NULL OR fb.vendor_company_id = $3)
          AND ($4::date IS NULL OR (fb.submitted_at AT TIME ZONE 'Asia/Kolkata')::date >= $4::date)
          AND ($5::date IS NULL OR (fb.submitted_at AT TIME ZONE 'Asia/Kolkata')::date <= $5::date)
        ORDER BY fb.uploaded_po_id, fb.version_no DESC
     ),
     payments_in_scope AS (
       SELECT pr.payment_kind_code, pr.amount_paise, pr.tax_paise, pr.is_reversal
         FROM tvastar.payment_record pr
         JOIN scoped_stores ss ON ss.id = pr.store_id
        WHERE ($3::bigint IS NULL OR pr.vendor_company_id = $3)
          AND ($4::date IS NULL OR pr.paid_on >= $4::date)
          AND ($5::date IS NULL OR pr.paid_on <= $5::date)
     ),
     held_advances AS (
       SELECT GREATEST(0, COALESCE(SUM(CASE WHEN pr.is_reversal THEN -pr.amount_paise ELSE pr.amount_paise END), 0))::bigint AS held_paise
         FROM tvastar.uploaded_po p
         JOIN scoped_stores ss ON ss.id = p.store_id
         JOIN tvastar.payment_record pr ON pr.uploaded_po_id = p.id AND pr.payment_kind_code IN (9571, 9572)
        WHERE p.status_code = 3104
          AND p.unadjusted_advance_flag = true
          AND p.advance_adjusted_at IS NULL
          AND ($3::bigint IS NULL OR p.vendor_company_id = $3)
        GROUP BY p.id
     ),
     retentions AS (
       SELECT rr.held_amount_paise, rr.release_due_date
         FROM tvastar.retention_record rr
         JOIN scoped_stores ss ON ss.id = rr.store_id
        WHERE rr.status_code IN (6301, 6302, 6303)
          AND ($3::bigint IS NULL OR rr.vendor_company_id = $3)
     )
     SELECT COALESCE((SELECT SUM(grand_total_paise) FROM latest_est), 0)::bigint AS approved_estimate_paise,
            COALESCE((SELECT SUM(tax_paise) FROM latest_est), 0)::bigint AS approved_estimate_tax_paise,
            COALESCE((SELECT SUM(base_amount_paise) FROM live_pos), 0)::bigint AS committed_po_paise,
            COALESCE((SELECT SUM(tax_paise) FROM live_pos), 0)::bigint AS committed_po_tax_paise,
            COALESCE((SELECT SUM(CASE WHEN is_reversal THEN -amount_paise ELSE amount_paise END) FROM payments_in_scope WHERE payment_kind_code IN (9571, 9572)), 0)::bigint AS advance_paid_paise,
            COALESCE((SELECT SUM(CASE WHEN is_reversal THEN -1 ELSE 1 END) FROM payments_in_scope WHERE payment_kind_code IN (9571, 9572)), 0)::integer AS advance_paid_count,
            COALESCE((SELECT SUM(billed_base_paise) FROM latest_bills), 0)::bigint AS billed_paise,
            COALESCE((SELECT SUM(billed_tax_paise) FROM latest_bills), 0)::bigint AS billed_tax_paise,
            (SELECT COUNT(*)::integer FROM latest_bills) AS billed_count,
            COALESCE((SELECT SUM(CASE WHEN is_reversal THEN -amount_paise ELSE amount_paise END) FROM payments_in_scope), 0)::bigint AS paid_paise,
            COALESCE((SELECT SUM(CASE WHEN is_reversal THEN -tax_paise ELSE tax_paise END) FROM payments_in_scope), 0)::bigint AS paid_tax_paise,
            COALESCE((SELECT SUM(held_amount_paise) FROM retentions), 0)::bigint AS retention_held_paise,
            COALESCE((SELECT SUM(held_amount_paise) FROM retentions WHERE release_due_date <= (now() AT TIME ZONE 'Asia/Kolkata')::date + 30), 0)::bigint AS retention_due_30d_paise,
            (SELECT COUNT(*)::integer FROM retentions WHERE release_due_date <= (now() AT TIME ZONE 'Asia/Kolkata')::date + 30) AS retention_due_30d_count,
            COALESCE((SELECT SUM(GREATEST(0, COALESCE(po_variance_paise, 0))) FROM latest_bills WHERE is_over_po), 0)::bigint AS over_po_paise,
            (SELECT COUNT(*)::integer FROM latest_bills WHERE is_over_po) AS over_po_count,
            COALESCE((SELECT SUM(held_paise) FROM held_advances), 0)::bigint AS cancelled_po_held_advance_paise,
            (SELECT COUNT(*)::integer FROM held_advances) AS cancelled_po_held_advance_count`,
    bind,
  );
  const dueRes = await tx.query(
    `SELECT
        ($4::date IS NULL OR $5::date IS NULL OR TRUE) AS _period_bound,
        COALESCE((SELECT SUM(COALESCE(pi.pi_amount_paise, 0))
                    FROM tvastar.po_advance_pi pi
                    JOIN tvastar.store s ON s.id = pi.store_id
                    JOIN tvastar.city c ON c.id = s.city_id
                   WHERE pi.status_code = 2103 AND NOT pi.is_zero_advance
                     AND ($1::bigint IS NULL OR s.city_id = $1)
                     AND ($2::bigint IS NULL OR s.pm_user_id = $2)
                     AND ($3::bigint IS NULL OR pi.vendor_company_id = $3)
                     AND ($6::bigint IS NULL OR c.zone_id = $6)
                     AND ($7::bigint IS NULL OR s.cluster_id = $7)), 0)::bigint AS due_advances_paise,
        COALESCE((SELECT SUM(GREATEST(0, COALESCE(fb.due_now_paise, 0) - COALESCE(paid.net_paid_paise, 0)))
                    FROM tvastar.final_bill fb
                    JOIN tvastar.store s ON s.id = fb.store_id
                    JOIN tvastar.city c ON c.id = s.city_id
                    LEFT JOIN (
                      SELECT final_bill_id,
                             SUM(CASE WHEN is_reversal THEN -amount_paise ELSE amount_paise END) AS net_paid_paise
                        FROM tvastar.payment_record
                       WHERE final_bill_id IS NOT NULL AND payment_kind_code = 9573
                       GROUP BY final_bill_id
                    ) paid ON paid.final_bill_id = fb.id
                   WHERE fb.status_code IN (6005, 6006)
                     AND ($1::bigint IS NULL OR s.city_id = $1)
                     AND ($2::bigint IS NULL OR s.pm_user_id = $2)
                     AND ($3::bigint IS NULL OR fb.vendor_company_id = $3)
                     AND ($6::bigint IS NULL OR c.zone_id = $6)
                     AND ($7::bigint IS NULL OR s.cluster_id = $7)), 0)::bigint AS due_bills_paise,
        COALESCE((SELECT SUM(rr.held_amount_paise)
                    FROM tvastar.retention_record rr
                    JOIN tvastar.store s ON s.id = rr.store_id
                    JOIN tvastar.city c ON c.id = s.city_id
                   WHERE rr.status_code = 6302
                     AND ($1::bigint IS NULL OR s.city_id = $1)
                     AND ($2::bigint IS NULL OR s.pm_user_id = $2)
                     AND ($3::bigint IS NULL OR rr.vendor_company_id = $3)
                     AND ($6::bigint IS NULL OR c.zone_id = $6)
                     AND ($7::bigint IS NULL OR s.cluster_id = $7)), 0)::bigint AS due_retention_paise,
        (SELECT COUNT(*)::integer
           FROM tvastar.po_advance_pi pi
           JOIN tvastar.store s ON s.id = pi.store_id
           JOIN tvastar.city c ON c.id = s.city_id
           JOIN tvastar.finance_tracker_handoff fth ON fth.id = pi.finance_tracker_handoff_id
          WHERE pi.status_code = 2103 AND NOT pi.is_zero_advance AND fth.status_code IN (8810, 8820)
            AND ($1::bigint IS NULL OR s.city_id = $1)
            AND ($2::bigint IS NULL OR s.pm_user_id = $2)
            AND ($3::bigint IS NULL OR pi.vendor_company_id = $3)
            AND ($6::bigint IS NULL OR c.zone_id = $6)
            AND ($7::bigint IS NULL OR s.cluster_id = $7)) AS pending_advances_in_tracker_count,
        (SELECT COUNT(*)::integer
           FROM tvastar.final_bill fb
           JOIN tvastar.store s ON s.id = fb.store_id
           JOIN tvastar.city c ON c.id = s.city_id
           LEFT JOIN tvastar.ndc_record ndc ON ndc.uploaded_po_id = fb.uploaded_po_id
          WHERE fb.status_code = 6007 AND (ndc.id IS NULL OR ndc.verified_at IS NULL)
            AND ($1::bigint IS NULL OR s.city_id = $1)
            AND ($2::bigint IS NULL OR s.pm_user_id = $2)
            AND ($3::bigint IS NULL OR fb.vendor_company_id = $3)
            AND ($6::bigint IS NULL OR c.zone_id = $6)
            AND ($7::bigint IS NULL OR s.cluster_id = $7)) AS paid_without_ndc_count`,
    bind,
  );
  const tiles = { ...ZERO_TILES };
  const tileRow = one(tileRes.rows as Row[]);
  for (const key of Object.keys(tiles)) {
    if (key === 'due_now_paise') continue;
    tiles[key] = int(tileRow[key]);
  }
  const due = one(dueRes.rows as Row[]);
  tiles['due_now_paise'] = int(due['due_advances_paise']) + int(due['due_bills_paise']) + int(due['due_retention_paise']);
  const watch = {
    pending_advances_in_tracker_count: int(due['pending_advances_in_tracker_count']),
    paid_without_ndc_count: int(due['paid_without_ndc_count']),
    over_po_count: tiles['over_po_count'] ?? 0,
    cancelled_po_held_advance_count: tiles['cancelled_po_held_advance_count'] ?? 0,
    retention_due_30d_count: tiles['retention_due_30d_count'] ?? 0,
  };

  const byStore = await tx.query(
    `SELECT s.id::text AS store_id,
            COALESCE(SUM(CASE WHEN pr.is_reversal THEN -pr.amount_paise ELSE pr.amount_paise END), 0)::bigint AS paid_paise
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
       LEFT JOIN tvastar.payment_record pr ON pr.store_id = s.id
        AND ($3::bigint IS NULL OR pr.vendor_company_id = $3)
        AND ($4::date IS NULL OR pr.paid_on >= $4::date)
        AND ($5::date IS NULL OR pr.paid_on <= $5::date)
      WHERE s.status_code <> 1006
        AND ($1::bigint IS NULL OR s.city_id = $1)
        AND ($2::bigint IS NULL OR s.pm_user_id = $2)
        AND ($6::bigint IS NULL OR c.zone_id = $6)
        AND ($7::bigint IS NULL OR s.cluster_id = $7)
      GROUP BY s.id
     HAVING COALESCE(SUM(pr.amount_paise), 0) > 0
      ORDER BY s.id ASC
      LIMIT 100`,
    bind,
  );

  const heldAdvancesRes = await tx.query(
    `SELECT p.id::text AS uploaded_po_id,
            p.po_number,
            s.id::text AS store_id,
            s.store_code,
            vc.legal_name AS vendor_name,
            pc.held_advance_paise::bigint AS held_advance_paise
       FROM tvastar.uploaded_po p
       JOIN tvastar.uploaded_po_commercial pc ON pc.uploaded_po_id = p.id
       JOIN tvastar.store s ON s.id = p.store_id
       JOIN tvastar.city c ON c.id = s.city_id
       JOIN tvastar.vendor_company vc ON vc.id = p.vendor_company_id
      WHERE p.status_code = 3104
        AND p.unadjusted_advance_flag = true
        AND p.advance_adjusted_at IS NULL
        AND pc.held_advance_paise > 0
        AND ($1::bigint IS NULL OR s.city_id = $1)
        AND ($2::bigint IS NULL OR s.pm_user_id = $2)
        AND ($3::bigint IS NULL OR p.vendor_company_id = $3)
        AND ($4::bigint IS NULL OR c.zone_id = $4)
        AND ($5::bigint IS NULL OR s.cluster_id = $5)
      ORDER BY pc.held_advance_paise DESC, p.id ASC
      LIMIT 100`,
    [bind[0], bind[1], bind[2], bind[5], bind[6]],
  );

  return {
    report_meta: await reportMeta(
      tx,
      's_rep_payments',
      now,
      appliedOf(query, period),
      period.period_label,
      commercial,
      omissions,
      [9702, 9715],
    ),
    currency_code: 'INR',
    retention_policy: retentionPolicy,
    tiles,
    watch_flags: watch,
    held_cancelled_po_advances: (heldAdvancesRes.rows as Row[]).map((row) => ({
      uploaded_po_id: textId(row['uploaded_po_id']),
      po_number: row['po_number'],
      store_id: textId(row['store_id']),
      store_code: row['store_code'],
      vendor_name: row['vendor_name'],
      held_advance_paise: int(row['held_advance_paise']),
    })),
    paid_vs_due_by_store: (byStore.rows as Row[]).map((row) => ({
      store_id: textId(row['store_id']),
      paid_paise: int(row['paid_paise']),
    })),
  };
}

async function loadPaymentRows(tx: PoolClient, identity: NormalizedIdentity, query: PaymentsReportQuery): Promise<Row[]> {
  await assertScreen(tx, identity.roleCodes, 's_rep_payments');
  const res = await tx.query(
    `SELECT s.id::text AS store_id,
            s.store_code,
            c.name AS city_name,
            COALESCE((
              SELECT se.grand_total_paise
                FROM tvastar.store_estimate se
               WHERE se.store_id = s.id AND se.status_code = 3003
               ORDER BY se.version_no DESC
               LIMIT 1
            ), 0)::bigint AS approved_estimate_paise
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
      WHERE s.status_code NOT IN (1006, 1008, 1009)
        AND ($1::bigint IS NULL OR c.zone_id = $1)
        AND ($2::bigint IS NULL OR s.city_id = $2)
        AND ($3::bigint IS NULL OR s.cluster_id = $3)
        AND ($4::bigint IS NULL OR s.pm_user_id = $4)
      ORDER BY s.id ASC
      LIMIT $5`,
    [query.zone_id ?? null, query.city_id ?? null, query.cluster_id ?? null, query.pm_user_id ?? null, query.limit ?? 50],
  );
  return (res.rows as Row[]).map((row) => ({
    store_id: textId(row['store_id']),
    store_code: row['store_code'],
    city_name: row['city_name'],
    approved_estimate_paise: int(row['approved_estimate_paise']),
  }));
}

async function loadBottlenecks(tx: PoolClient, identity: NormalizedIdentity, query: BottlenecksQuery, now: Date): Promise<Row> {
  await assertScreen(tx, identity.roleCodes, 's_rep_bottlenecks');
  const period = periodOrThrow(query.period, query.from_date, query.to_date, now, 'this_quarter');
  const bind = [
    query.city_id ?? null,
    query.pm_user_id ?? null,
    query.vendor_company_id ?? null,
    query.step_key ?? null,
    query.zone_id ?? null,
    query.cluster_id ?? null,
    query.holder_role_code ?? null,
  ];
  const ageing = await tx.query(
    `WITH live_waits AS (
       SELECT t.step_key,
              GREATEST(0, ((now() AT TIME ZONE 'Asia/Kolkata')::date - (t.created_at AT TIME ZONE 'Asia/Kolkata')::date))::integer AS days_waited,
              CASE
                WHEN t.no_limit THEN NULL
                WHEN t.due_at IS NOT NULL THEN GREATEST(0, ((now() AT TIME ZONE 'Asia/Kolkata')::date - (t.due_at AT TIME ZONE 'Asia/Kolkata')::date))::integer
                WHEN COALESCE(dl.max_days, dl.usual_days) IS NOT NULL
                  THEN GREATEST(0, ((now() AT TIME ZONE 'Asia/Kolkata')::date - (t.created_at AT TIME ZONE 'Asia/Kolkata')::date) - COALESCE(dl.max_days, dl.usual_days))::integer
                ELSE NULL
              END AS days_over,
              CASE WHEN t.no_limit THEN NULL ELSE COALESCE(dl.max_days, dl.usual_days) END AS limit_days
         FROM tvastar.task t
         JOIN tvastar.store s ON s.id = t.store_id
         JOIN tvastar.city c ON c.id = s.city_id
         LEFT JOIN tvastar.day_limit_row dl
                ON dl.master_version_id = s.day_limits_version_id AND dl.step_key = t.step_key
        WHERE t.store_id IS NOT NULL
          AND t.status_code IN (8310, 8320)
          AND s.status_code NOT IN (1006, 1008, 1009)
          AND ($1::bigint IS NULL OR s.city_id = $1)
          AND ($2::bigint IS NULL OR s.pm_user_id = $2)
          AND ($3::bigint IS NULL OR EXISTS (
                SELECT 1 FROM tvastar.vendor_allocation va
                 WHERE va.store_id = s.id AND va.vendor_company_id = $3 AND va.active
              ))
          AND ($4::text IS NULL OR t.step_key = $4)
          AND ($5::bigint IS NULL OR c.zone_id = $5)
          AND ($6::bigint IS NULL OR s.cluster_id = $6)
          AND ($7::smallint IS NULL OR EXISTS (
                SELECT 1 FROM tvastar.user_role_grant urg
                 WHERE urg.user_id = t.owner_user_id AND urg.revoked_at IS NULL AND urg.role_code = $7
              ))
     )
     SELECT step_key,
            COUNT(*)::integer AS item_count,
            COUNT(*) FILTER (WHERE days_over > 0)::integer AS late_count,
            COUNT(*) FILTER (WHERE days_over > 2)::integer AS red_count,
            ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY days_waited::float8)::numeric, 1) AS p50_waited_days,
            ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY days_waited::float8)::numeric, 1) AS p90_waited_days,
            MAX(limit_days)::integer AS limit_days,
            MAX(days_over)::integer AS worst_days_over
       FROM live_waits
      GROUP BY step_key
      ORDER BY worst_days_over DESC NULLS LAST, item_count DESC, step_key ASC`,
    bind,
  );
  const gates = (ageing.rows as Row[]).map((row) => ({
    step_key: row['step_key'],
    item_count: int(row['item_count']),
    late_count: int(row['late_count']),
    red_count: int(row['red_count']),
    p50_waited_days: num(row['p50_waited_days']),
    p90_waited_days: num(row['p90_waited_days']),
    limit_days: intOrNull(row['limit_days']),
    worst_days_over: intOrNull(row['worst_days_over']),
  }));
  const site = await loadSiteToRetail(tx, cohortParams(query, period), await siteToRetailLimit(tx));
  return {
    report_meta: await reportMeta(
      tx,
      's_rep_bottlenecks',
      now,
      appliedOf(query, period),
      period.period_label,
      identity.commercialAllowed,
      [],
      [9701, 9702],
    ),
    summary: {
      open_count: gates.reduce((sum, row) => sum + int(row.item_count), 0),
      late_count: gates.reduce((sum, row) => sum + int(row.late_count), 0),
      red_count: gates.reduce((sum, row) => sum + int(row.red_count), 0),
      gate_count: gates.length,
    },
    ageing_by_gate: gates,
    site_to_retail: { overall: site.overall, by_city: site.by_city },
    kaizen_href: '/insights/kaizen',
  };
}

function photoReportDate(queryDate: string | undefined, now: Date): string {
  if (queryDate) return queryDate;
  const today = indiaDateFromInstant(now);
  const istHour = new Date(now.getTime() + 330 * 60_000).getUTCHours();
  return istHour < 12 ? addCalendarDays(today, -1) : today;
}

async function loadPhotos(tx: PoolClient, identity: NormalizedIdentity, query: DailyPhotosQuery, now: Date): Promise<Row> {
  await assertScreen(tx, identity.roleCodes, 's_rep_photos');
  const reportDate = photoReportDate(query.report_date, now);
  const limit = query.limit ?? 50;
  const period = resolveReportPeriod({ period: 'custom', from_date: reportDate, to_date: reportDate, now });
  const bind = [
    reportDate,
    query.store_id ?? null,
    query.vendor_company_id ?? null,
    query.zone_id ?? null,
    query.city_id ?? null,
    query.cluster_id ?? null,
    limit + 1,
  ];
  const countBind = bind.slice(0, 6);
  const countsRes = await tx.query(
    `SELECT COUNT(*)::integer AS eligible_store_count,
            COUNT(*) FILTER (WHERE du.id IS NOT NULL)::integer AS reported_count,
            COUNT(*) FILTER (WHERE du.id IS NULL)::integer AS missing_count,
            COUNT(*) FILTER (WHERE du.status_code = 4402)::integer AS pending_confirm_count,
            COUNT(*) FILTER (WHERE du.status_code = 4403)::integer AS confirmed_count,
            COUNT(*) FILTER (WHERE du.received_late IS TRUE)::integer AS late_count
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
       LEFT JOIN tvastar.daily_update du
              ON du.store_id = s.id
             AND du.report_date = $1::date
             AND ($3::bigint IS NULL OR du.vendor_company_id = $3)
      WHERE s.status_code NOT IN (1006, 1008, 1009)
        AND s.construction_start_date IS NOT NULL
        AND s.go_live_date IS NULL
        AND ($2::bigint IS NULL OR s.id = $2)
        AND ($4::bigint IS NULL OR c.zone_id = $4)
        AND ($5::bigint IS NULL OR s.city_id = $5)
        AND ($6::bigint IS NULL OR s.cluster_id = $6)`,
    countBind,
  );
  const missing = await tx.query(
    `SELECT s.id::text AS store_id, s.store_code, s.name AS store_name, s.extra_fields_json
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
      WHERE s.status_code NOT IN (1006, 1008, 1009)
        AND s.construction_start_date IS NOT NULL
        AND s.go_live_date IS NULL
        AND ($2::bigint IS NULL OR s.id = $2)
        AND ($4::bigint IS NULL OR c.zone_id = $4)
        AND ($5::bigint IS NULL OR s.city_id = $5)
        AND ($6::bigint IS NULL OR s.cluster_id = $6)
        AND NOT EXISTS (
          SELECT 1 FROM tvastar.daily_update du
           WHERE du.store_id = s.id AND du.report_date = $1::date
             AND ($3::bigint IS NULL OR du.vendor_company_id = $3)
        )
      ORDER BY s.name ASC, s.id ASC
      LIMIT 50`,
    countBind,
  );
  const photoOffset =
    query.cursor !== undefined && /^\d+$/.test(query.cursor)
      ? Math.min(100_000, Number(query.cursor))
      : 0;
  const cards = await tx.query(
    `SELECT s.id::text AS store_id, s.store_code, s.name AS store_name, s.extra_fields_json,
            du.status_code, du.id::text AS daily_update_id
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
       LEFT JOIN tvastar.daily_update du
              ON du.store_id = s.id AND du.report_date = $1::date
             AND ($3::bigint IS NULL OR du.vendor_company_id = $3)
      WHERE s.status_code NOT IN (1006, 1008, 1009)
        AND ($2::bigint IS NULL OR s.id = $2)
        AND ($4::bigint IS NULL OR c.zone_id = $4)
        AND ($5::bigint IS NULL OR s.city_id = $5)
        AND ($6::bigint IS NULL OR s.cluster_id = $6)
      ORDER BY s.name ASC, s.id ASC
      LIMIT $7 OFFSET $8`,
    [...bind, photoOffset],
  );
  const cardRows = cards.rows as Row[];
  const hasMore = cardRows.length > limit;
  const pageRows = hasMore ? cardRows.slice(0, limit) : cardRows;
  const counts = one(countsRes.rows as Row[]);
  const countMap: Record<string, number> = {};
  for (const [key, value] of Object.entries(counts)) countMap[key] = int(value);
  return {
    report_meta: await reportMeta(
      tx,
      's_rep_photos',
      now,
      appliedOf(query, period, query.store_id ?? null),
      period.period_label,
      identity.commercialAllowed,
      [],
      [9701],
    ),
    report_date_ist: reportDate,
    review_due_at_utc: `${reportDate}T16:30:00.000Z`,
    single_store_stage_line: null,
    counts: countMap,
    no_report_rows: (missing.rows as Row[]).map((row) => ({
      store_id: textId(row['store_id']),
      store_code: row['store_code'],
      store_name: row['store_name'],
      extra_fields_json: extraMap(row['extra_fields_json']),
    })),
    store_cards: pageRows.map((row) => ({
      store_id: textId(row['store_id']),
      store_code: row['store_code'],
      store_name: row['store_name'],
      status_code: intOrNull(row['status_code']),
      daily_update_id: textId(row['daily_update_id']),
      extra_fields_json: extraMap(row['extra_fields_json']),
    })),
    page: { limit, has_more: hasMore, next_cursor: hasMore ? String(photoOffset + limit) : null },
    primary_action_href: '/reports/photos',
  };
}

const TIMELINE_STAGES = ['site', 'design', 'buy', 'build', 'go_live', 'closure', 'live'] as const;
const DOCUMENT_STAGES = ['agreement', 'design', 'site_photos', 'handover'] as const;

async function loadStoreHeader(tx: PoolClient, storeId: string): Promise<Row> {
  const res = await tx.query(
    `SELECT s.id::text AS store_id, s.store_code, s.name AS store_name, s.extra_fields_json,
            s.document_custodian_role_code, sc.alias AS custodian_alias,
            z.name AS zone_name, c.name AS city_name, cl.name AS cluster_name,
            sm.display_name AS cluster_store_manager_name,
            s.effective_handover_date::text AS effective_handover_date,
            s.design_ready_date::text AS design_ready_date,
            s.construction_start_date::text AS construction_start_date,
            s.construction_end_date::text AS construction_end_date,
            s.retail_handover_date::text AS retail_handover_date,
            s.go_live_date::text AS go_live_date,
            s.commercial_closed_at,
            s.technical_closed_at,
            EXISTS (
              SELECT 1 FROM tvastar.uploaded_po p
               WHERE p.store_id = s.id AND p.status_code <> 3104
            ) AS has_po,
            s.status_code
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
       LEFT JOIN tvastar.zone z ON z.id = c.zone_id
       LEFT JOIN tvastar.cluster cl ON cl.id = s.cluster_id
       LEFT JOIN tvastar.app_user sm ON sm.id = cl.store_manager_user_id
       LEFT JOIN tvastar.state_codes sc ON sc.code = s.document_custodian_role_code
      WHERE s.id = $1::bigint`,
    [storeId],
  );
  const row = res.rows[0] as Row | undefined;
  if (!row) throw new AppError('NOT_FOUND', 'Store is not visible.');
  return row;
}

async function loadTimeline(tx: PoolClient, identity: NormalizedIdentity, storeId: string, now: Date): Promise<Row> {
  await assertScreen(tx, identity.roleCodes, 's_rep_timeline');
  const header = await loadStoreHeader(tx, storeId);
  const period = resolveReportPeriod({ period: 'all_open', now });
  const events = await tx.query(
    `SELECT ae.id::text AS event_id, ae.event_type_code, ae.from_code, ae.to_code,
            ae.effective_at, ae.subject_table
       FROM tvastar.audit_event ae
      WHERE ae.store_id = $1::bigint
      ORDER BY ae.effective_at DESC, ae.id DESC
      LIMIT 21`,
    [storeId],
  );
  const eventRows = events.rows as Row[];
  const hasMore = eventRows.length > 20;
  const start = header['effective_handover_date'];
  const handover = header['retail_handover_date'];
  let days: number | null = null;
  if (typeof start === 'string' && typeof handover === 'string') {
    const a = Date.parse(`${start}T00:00:00Z`);
    const b = Date.parse(`${handover}T00:00:00Z`);
    if (Number.isFinite(a) && Number.isFinite(b)) days = Math.round((b - a) / 86_400_000);
  }
  return {
    report_meta: await reportMeta(
      tx,
      's_rep_timeline',
      now,
      appliedOf({}, period, storeId),
      period.period_label,
      identity.commercialAllowed,
      [],
      [9701],
    ),
    store_id: header['store_id'],
    store_code: header['store_code'],
    store_name: header['store_name'],
    zone_name: header['zone_name'],
    city_name: header['city_name'],
    cluster_name: header['cluster_name'],
    cluster_store_manager_name: header['cluster_store_manager_name'],
    store_extra_fields: extraMap(header['extra_fields_json']),
    stage_line: { anchor_date: start, retail_handover_date: handover },
    clocks: { site_to_retail_days: days },
    stages: TIMELINE_STAGES.map((stage) => {
      let reached = false;
      switch (stage) {
        case 'site':
          reached = header['effective_handover_date'] != null || int(header['status_code']) >= 1005;
          break;
        case 'design':
          reached = header['design_ready_date'] != null;
          break;
        case 'buy':
          reached = header['has_po'] === true;
          break;
        case 'build':
          reached = header['construction_start_date'] != null;
          break;
        case 'go_live':
          reached = header['retail_handover_date'] != null || header['go_live_date'] != null;
          break;
        case 'closure':
          reached = header['commercial_closed_at'] != null && header['technical_closed_at'] != null;
          break;
        case 'live':
          reached = header['go_live_date'] != null;
          break;
      }
      return { stage_key: stage, reached };
    }),
    construction_gantt: {
      construction_start_date: header['construction_start_date'],
      construction_end_date: header['construction_end_date'],
    },
    recent_events: (hasMore ? eventRows.slice(0, 20) : eventRows).map((row) => ({
      event_id: textId(row['event_id']),
      event_type_code: int(row['event_type_code']),
      from_code: intOrNull(row['from_code']),
      to_code: intOrNull(row['to_code']),
      effective_at_utc: isoInstant(row['effective_at']),
      subject_table: row['subject_table'],
    })),
    events_has_more: hasMore,
    actions: { open_store: `/stores/${String(header['store_id'])}` },
  };
}

async function loadDocuments(tx: PoolClient, identity: NormalizedIdentity, storeId: string, now: Date): Promise<Row> {
  await assertScreen(tx, identity.roleCodes, 's_rep_documents');
  const header = await loadStoreHeader(tx, storeId);
  const period = resolveReportPeriod({ period: 'all_open', now });
  // store_estimate is FORCE RLS: commercial AND (scope_all OR store_ids). City FM sees the
  // store by city, so the zero-rupee bridge still returns exists_flag=false unless this
  // statement satisfies that policy. Restore the caller GUCs before any later read.
  let priorStores = '';
  const elevate = !identity.commercialAllowed;
  if (elevate) {
    const current = await tx.query<{ store_ids: string | null }>(
      `SELECT current_setting('app.store_ids', true) AS store_ids`,
    );
    priorStores = current.rows[0]?.store_ids ?? '';
    const ids = priorStores.split(',').map((part) => part.trim()).filter((part) => part.length > 0);
    if (!ids.includes(storeId)) ids.push(storeId);
    await tx.query(
      `SELECT set_config('app.commercial_allowed', 'on', true), set_config('app.store_ids', $1, true)`,
      [ids.join(',')],
    );
  }
  let slots;
  try {
    slots = await tx.query<{
      slot_key: string;
      exists_flag: boolean;
      latest_version: number | string | null;
      status_code: number | string | null;
      actor_user_id: string | null;
      recorded_at: Date | string | null;
    }>(
      `SELECT slot_key, exists_flag, latest_version, status_code, actor_user_id::text AS actor_user_id, recorded_at
         FROM tvastar.get_store_document_commercial_status($1::bigint)`,
      [storeId],
    );
  } finally {
    if (elevate) {
      await tx.query(
        `SELECT set_config('app.commercial_allowed', 'off', true), set_config('app.store_ids', $1, true)`,
        [priorStores],
      );
    }
  }
  const commercialSlots = slots.rows.map((row) => ({
    slot_key: row.slot_key,
    exists_flag: row.exists_flag === true,
    latest_version: intOrNull(row.latest_version),
    status_code: intOrNull(row.status_code),
    actor_user_id: textId(row.actor_user_id),
    recorded_at_utc: isoInstant(row.recorded_at),
  }));
  const present = commercialSlots.filter((slot) => slot.exists_flag).length;
  const docCountsRes = await tx.query<{
    agreement_count: number;
    design_count: number;
    site_photos_count: number;
    handover_count: number;
  }>(
    `SELECT COUNT(*) FILTER (WHERE fb.artifact_kind_code BETWEEN 9305 AND 9309)::int AS agreement_count,
            COUNT(*) FILTER (WHERE fb.artifact_kind_code BETWEEN 9310 AND 9319)::int AS design_count,
            COUNT(*) FILTER (WHERE fb.artifact_kind_code IN (9301, 9302, 9303, 9304) OR fb.artifact_kind_code BETWEEN 9340 AND 9359)::int AS site_photos_count,
            COUNT(*) FILTER (WHERE fb.artifact_kind_code BETWEEN 9335 AND 9339 OR fb.artifact_kind_code BETWEEN 9360 AND 9369)::int AS handover_count
       FROM tvastar.store_file_link sfl
       JOIN tvastar.file_blob fb ON fb.id = sfl.file_id
      WHERE sfl.store_id = $1::bigint`,
    [storeId],
  );
  const docCounts = docCountsRes.rows[0];
  const handoverDocRes = await tx.query<{ status_code: number }>(
    `SELECT status_code FROM tvastar.handover_document WHERE store_id = $1::bigint ORDER BY version_no DESC LIMIT 1`,
    [storeId],
  );
  const stageCountMap: Record<string, number> = {
    agreement: docCounts?.agreement_count ?? 0,
    design: docCounts?.design_count ?? 0,
    site_photos: docCounts?.site_photos_count ?? 0,
    handover: docCounts?.handover_count ?? 0,
  };
  const omissions = identity.commercialAllowed ? [] : [omission('COMMERCIAL_HIDDEN', 1, 'Rupee amounts stay hidden. Slot status is visible.')];
  return {
    report_meta: await reportMeta(
      tx,
      's_rep_documents',
      now,
      appliedOf({}, period, storeId),
      period.period_label,
      identity.commercialAllowed,
      omissions,
      [9701],
    ),
    store_id: header['store_id'],
    store_code: header['store_code'],
    store_name: header['store_name'],
    zone_name: header['zone_name'],
    city_name: header['city_name'],
    cluster_name: header['cluster_name'],
    cluster_store_manager_name: header['cluster_store_manager_name'],
    store_extra_fields: extraMap(header['extra_fields_json']),
    custodian_role: { code: int(header['document_custodian_role_code']), alias: String(header['custodian_alias'] ?? 'pm') },
    stage_line: { status_code: int(header['status_code']) },
    counts: { slot_count: commercialSlots.length, present_count: present },
    stages: DOCUMENT_STAGES.map((stage) => ({ section_key: stage, item_count: stageCountMap[stage] ?? 0 })),
    handover: { status_code: handoverDocRes.rows[0]?.status_code ?? null },
    commercial_slots: commercialSlots,
  };
}

interface OverPoBridgeRow {
  readonly final_bill_id: string;
  readonly store_id: string;
  readonly status_code: number;
  readonly submitted_at: Date | string;
}

/**
 * Calls the zero-rupee `tvastar.get_over_po_bill_risks()` bridge while satisfying
 * `final_bill` FORCE RLS (DM-W307, DM-W303), immediately restoring caller GUCs
 * so subsequent `JOIN tvastar.store` enforces the caller's exact store/city/zone/cluster RLS.
 */
async function fetchZeroRupeeOverPoRisks(tx: PoolClient, identity: NormalizedIdentity): Promise<OverPoBridgeRow[]> {
  let priorScopeAll = '';
  const elevate = !identity.commercialAllowed || !identity.scopeAll;
  if (elevate) {
    const cur = await tx.query<{ scope_all: string | null }>(
      `SELECT current_setting('app.scope_all', true) AS scope_all`,
    );
    priorScopeAll = cur.rows[0]?.scope_all ?? 'off';
    await tx.query(
      `SELECT set_config('app.commercial_allowed', 'on', true), set_config('app.scope_all', 'on', true)`,
    );
  }
  try {
    const res = await tx.query<OverPoBridgeRow>(
      `SELECT final_bill_id::text AS final_bill_id,
              store_id::text AS store_id,
              status_code,
              submitted_at
         FROM tvastar.get_over_po_bill_risks()`,
    );
    return res.rows;
  } finally {
    if (elevate) {
      await tx.query(
        `SELECT set_config('app.commercial_allowed', $1, true), set_config('app.scope_all', $2, true)`,
        [identity.commercialAllowed ? 'on' : 'off', priorScopeAll || 'off'],
      );
    }
  }
}

async function loadRisks(tx: PoolClient, identity: NormalizedIdentity, query: RiskRegisterQuery, now: Date): Promise<Row> {
  await assertScreen(tx, identity.roleCodes, 's_rep_risks');
  const period = resolveReportPeriod({ period: 'all_open', now });
  const limit = query.limit ?? 50;
  const riskOffset =
    query.cursor !== undefined && /^\d+$/.test(query.cursor)
      ? Math.min(100_000, Number(query.cursor))
      : 0;
  const bridgeRows = await fetchZeroRupeeOverPoRisks(tx, identity);
  const bridgeJson = JSON.stringify(
    bridgeRows.map((r) => ({
      final_bill_id: r.final_bill_id,
      store_id: r.store_id,
      status_code: Number(r.status_code),
      submitted_at: r.submitted_at instanceof Date ? r.submitted_at.toISOString() : String(r.submitted_at),
    })),
  );
  const bind = [
    query.city_id ?? null,
    query.zone_id ?? null,
    query.cluster_id ?? null,
    query.risk_kind ?? null,
    query.owner_role_code ?? null,
    query.owner_user_id ?? null,
    limit + 1,
    riskOffset,
    bridgeJson,
  ];
  const scopeBind = [query.city_id ?? null, query.zone_id ?? null, query.cluster_id ?? null, bridgeJson];
  const tileRes = await tx.query(
    `WITH ist AS (
       SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date AS today
     ),
     bridge AS (
       SELECT (x->>'final_bill_id')::bigint AS final_bill_id,
              (x->>'store_id')::bigint AS store_id,
              (x->>'status_code')::smallint AS status_code,
              (x->>'submitted_at')::timestamptz AS submitted_at
         FROM jsonb_array_elements($4::jsonb) AS x
     ),
     over_po AS (
       SELECT ob.final_bill_id::text AS risk_key,
              ob.store_id,
              ob.status_code,
              ob.submitted_at,
              (ist.today - (ob.submitted_at AT TIME ZONE 'Asia/Kolkata')::date)::integer AS age_days,
              s.store_code,
              s.name AS store_name,
              c.name AS city_name
         FROM bridge ob
         CROSS JOIN ist
         JOIN tvastar.store s ON s.id = ob.store_id
         JOIN tvastar.city c ON c.id = s.city_id
        WHERE ($1::bigint IS NULL OR s.city_id = $1)
          AND ($2::bigint IS NULL OR c.zone_id = $2)
          AND ($3::bigint IS NULL OR s.cluster_id = $3)
     ),
     kinds(risk_kind, label, sort_order) AS (
       VALUES
         ('tdd_risk'::text, 'TDD risk', 1),
         ('hard_blocker'::text, 'Hard blocker', 2),
         ('late_store'::text, 'Late store', 3),
         ('unfit_store'::text, 'Unfit store', 4),
         ('bill_over_po'::text, 'Bills above PO', 5),
         ('compliance_gap'::text, 'Compliance gap', 6)
     )
     SELECT k.risk_kind, k.label,
            COUNT(op.risk_key) FILTER (WHERE k.risk_kind = 'bill_over_po')::integer AS open_count,
            ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY op.age_days::float8)
                  FILTER (WHERE k.risk_kind = 'bill_over_po' AND op.age_days IS NOT NULL)::numeric, 1) AS p50_age_days,
            ROUND(PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY op.age_days::float8)
                  FILTER (WHERE k.risk_kind = 'bill_over_po' AND op.age_days IS NOT NULL)::numeric, 1) AS p90_age_days,
            MAX(op.age_days) FILTER (WHERE k.risk_kind = 'bill_over_po')::integer AS oldest_age_days
       FROM kinds k
       LEFT JOIN over_po op ON k.risk_kind = 'bill_over_po'
      GROUP BY k.risk_kind, k.label, k.sort_order
      ORDER BY k.sort_order ASC`,
    scopeBind,
  );
  const rowsRes = await tx.query(
    `WITH ist AS (SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date AS today),
     bridge AS (
       SELECT (x->>'final_bill_id')::bigint AS final_bill_id,
              (x->>'store_id')::bigint AS store_id,
              (x->>'status_code')::smallint AS status_code,
              (x->>'submitted_at')::timestamptz AS submitted_at
         FROM jsonb_array_elements($9::jsonb) AS x
     )
     SELECT 'bill_over_po'::text AS risk_kind,
            ob.final_bill_id::text AS risk_key,
            ob.store_id::text AS store_id,
            ob.status_code,
            ob.submitted_at,
            (ist.today - (ob.submitted_at AT TIME ZONE 'Asia/Kolkata')::date)::integer AS age_days,
            s.store_code,
            '/stores/' || ob.store_id::text || '/ch6/over-po' AS source_href
       FROM bridge ob
       CROSS JOIN ist
       JOIN tvastar.store s ON s.id = ob.store_id
       JOIN tvastar.city c ON c.id = s.city_id
      WHERE ($4::text IS NULL OR $4::text = 'bill_over_po')
        AND ($1::bigint IS NULL OR s.city_id = $1)
        AND ($2::bigint IS NULL OR c.zone_id = $2)
        AND ($3::bigint IS NULL OR s.cluster_id = $3)
        AND ($5::smallint IS NULL OR $5::smallint = 9003)
        AND ($6::bigint IS NULL OR s.pm_user_id = $6)
      ORDER BY age_days DESC, ob.submitted_at ASC
      LIMIT $7 OFFSET $8`,
    bind,
  );
  const healthRes = await tx.query(
    `SELECT COUNT(*) FILTER (WHERE s.go_live_date IS NULL AND s.board_health_code = 8001)::integer AS green_count,
            COUNT(*) FILTER (WHERE s.go_live_date IS NULL AND s.board_health_code = 8002)::integer AS amber_count,
            COUNT(*) FILTER (WHERE s.go_live_date IS NULL AND s.board_health_code = 8003)::integer AS red_count
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
      WHERE s.status_code NOT IN (1006, 1008, 1009)
        AND NOT s.is_historical_import
        AND ($1::bigint IS NULL OR s.city_id = $1)
        AND ($2::bigint IS NULL OR c.zone_id = $2)
        AND ($3::bigint IS NULL OR s.cluster_id = $3)`,
    [query.city_id ?? null, query.zone_id ?? null, query.cluster_id ?? null],
  );
  const health = one(healthRes.rows as Row[]);
  const green = int(health['green_count']);
  const amber = int(health['amber_count']);
  const red = int(health['red_count']);
  const list = rowsRes.rows as Row[];
  const hasMore = list.length > limit;
  const pageRows = hasMore ? list.slice(0, limit) : list;
  const tiles = (tileRes.rows as Row[]).map((row) => {
    const open = int(row['open_count']);
    return {
      risk_kind: row['risk_kind'],
      label: row['label'],
      open_count: open,
      p50_age_days: open === 0 ? null : num(row['p50_age_days']),
      p90_age_days: open === 0 ? null : num(row['p90_age_days']),
      oldest_age_days: open === 0 ? null : intOrNull(row['oldest_age_days']),
    };
  });
  const omissions = identity.commercialAllowed ? [] : [omission('COMMERCIAL_HIDDEN', 1, 'Over-PO rows show count and age with zero rupee amounts.')];
  return {
    report_meta: await reportMeta(
      tx,
      's_rep_risks',
      now,
      appliedOf(query, period),
      period.period_label,
      identity.commercialAllowed,
      omissions,
      [9701, 9702],
    ),
    health_counts: { green_count: green, amber_count: amber, red_count: red, total_count: green + amber + red },
    tiles,
    rows: pageRows.map((row) => ({
      risk_kind: row['risk_kind'],
      risk_key: textId(row['risk_key']),
      store_id: textId(row['store_id']),
      store_code: row['store_code'],
      status_code: int(row['status_code']),
      age_days: int(row['age_days']),
      opened_at_utc: isoInstant(row['submitted_at']),
      source_href: row['source_href'],
    })),
    page: { limit, has_more: hasMore, next_cursor: hasMore ? String(riskOffset + limit) : null },
  };
}

function filterCount(filters: AppliedFilters): number {
  return [
    filters.project_type_code,
    filters.zone_id,
    filters.city_id,
    filters.cluster_id,
    filters.pm_user_id,
    filters.vendor_company_id,
    filters.store_id,
  ].filter((value) => value !== null && value !== undefined).length;
}

async function writeExportAudit(
  tx: PoolClient,
  identity: NormalizedIdentity,
  screen: string,
  now: Date,
  filters: AppliedFilters,
  rowCount: number,
  extraFieldCount: number,
): Promise<void> {
  await recordAuditEvent(tx, {
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9987,
    subjectTable: 'report_export',
    subjectId: screen,
    actorUserId: identity.userId,
    storeId: null,
    effectiveAt: now,
    recordedAt: now,
    delta: {
      format: 'csv',
      row_count: rowCount,
      reason_code: 'report_exported',
      query_scope: {
        zone_id: filters.zone_id,
        city_id: filters.city_id,
        cluster_id: filters.cluster_id,
        pm_user_id: filters.pm_user_id,
        vendor_company_id: filters.vendor_company_id,
        store_id: filters.store_id,
        project_type_code: filters.project_type_code,
        extra_field_count: extraFieldCount,
        filter_count: filterCount(filters),
      },
    },
  });
}

function sendCsv(reply: FastifyReply, csv: string, filename: string, now: Date): FastifyReply {
  reply.header('Content-Type', 'text/csv; charset=utf-8');
  reply.header('Content-Disposition', `attachment; filename="${filename}"`);
  reply.header('X-Data-As-Of-Utc', now.toISOString());
  reply.header('Cache-Control', 'no-store');
  reply.header('X-Content-Type-Options', 'nosniff');
  reply.code(200);
  return reply.send(csv);
}

async function exportProgress(tx: PoolClient, identity: NormalizedIdentity, query: ProgrammeProgressQuery, now: Date): Promise<{ csv: string; filename: string }> {
  await assertScreen(tx, identity.roleCodes, 's_rep_progress');
  if (query.format !== 'csv') {
    throw new AppError('VALIDATION_FAILED', 'format=csv is required.', {
      details: { field_errors: [{ field: 'format', reason: 'required' }] },
    });
  }
  const period = periodOrThrow(query.period, query.from_date, query.to_date, now, 'this_quarter');
  const params = cohortParams(query, period);
  const res = await tx.query(
    `SELECT s.id::text AS store_id, s.store_code, s.name AS store_name, c.name AS city_name,
            z.name AS zone_name, s.go_live_date::text AS go_live_date,
            s.retail_handover_date::text AS retail_handover_date, s.extra_fields_json
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
       LEFT JOIN tvastar.zone z ON z.id = c.zone_id
      WHERE ${COHORT_PREDICATE}
      ORDER BY s.id ASC
      LIMIT 10000`,
    params,
  );
  const columns: ReportCsvColumn[] = [
    { key: 'store_id', label: 'store_id' },
    { key: 'store_code', label: 'store_code' },
    { key: 'store_name', label: 'store_name' },
    { key: 'city_name', label: 'city_name' },
    { key: 'zone_name', label: 'zone_name' },
    { key: 'go_live_date', label: 'go_live_date' },
    { key: 'retail_handover_date', label: 'retail_handover_date' },
  ];
  const built = buildReportCsv(res.rows as Row[], columns, {
    metaRows: [
      ['Report', 'Programme progress'],
      ['Data as of (UTC)', now.toISOString()],
      ['Filters', period.period_label],
    ],
  });
  const filters = appliedOf(query, period);
  await writeExportAudit(tx, identity, 's_rep_progress', now, filters, res.rows.length, built.extraKeys.length);
  return { csv: built.csv, filename: reportCsvFilename('s_rep_progress', now) };
}

async function exportPayments(tx: PoolClient, identity: NormalizedIdentity, query: PaymentsReportQuery, now: Date): Promise<{ csv: string; filename: string }> {
  await assertScreen(tx, identity.roleCodes, 's_rep_payments');
  if (!identity.commercialAllowed) {
    throw new AppError('FORBIDDEN_COMMERCIAL', 'Commercial export is not allowed for this role.');
  }
  if (query.format !== 'csv') {
    throw new AppError('VALIDATION_FAILED', 'format=csv is required.', {
      details: { field_errors: [{ field: 'format', reason: 'required' }] },
    });
  }
  const period = periodOrThrow(query.period, query.from_date, query.to_date, now, 'all_open');
  const res = await tx.query(
    `SELECT s.id::text AS store_id, s.store_code, s.name AS store_name, s.extra_fields_json,
            COALESCE((
              SELECT se.grand_total_paise
                FROM tvastar.store_estimate se
               WHERE se.store_id = s.id AND se.status_code = 3003
               ORDER BY se.version_no DESC LIMIT 1
            ), 0)::bigint AS approved_estimate_paise
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
      WHERE s.status_code NOT IN (1006, 1008, 1009)
        AND ($1::bigint IS NULL OR c.zone_id = $1)
        AND ($2::bigint IS NULL OR s.city_id = $2)
        AND ($3::bigint IS NULL OR s.cluster_id = $3)
      ORDER BY s.id ASC
      LIMIT 10000`,
    [query.zone_id ?? null, query.city_id ?? null, query.cluster_id ?? null],
  );
  const rows = (res.rows as Row[]).map((row) => ({ ...row, approved_estimate_paise: int(row['approved_estimate_paise']) }));
  const built = buildReportCsv(rows, [
    { key: 'store_id', label: 'store_id' },
    { key: 'store_code', label: 'store_code' },
    { key: 'store_name', label: 'store_name' },
    { key: 'approved_estimate_paise', label: 'approved_estimate_paise' },
  ], {
    metaRows: [
      ['Report', 'Payments'],
      ['Data as of (UTC)', now.toISOString()],
      ['Filters', period.period_label],
    ],
  });
  await writeExportAudit(tx, identity, 's_rep_payments', now, appliedOf(query, period), rows.length, built.extraKeys.length);
  return { csv: built.csv, filename: reportCsvFilename('s_rep_payments', now) };
}

async function exportBottlenecks(tx: PoolClient, identity: NormalizedIdentity, query: BottlenecksQuery, now: Date): Promise<{ csv: string; filename: string }> {
  await assertScreen(tx, identity.roleCodes, 's_rep_bottlenecks');
  if (query.format !== 'csv') {
    throw new AppError('VALIDATION_FAILED', 'format=csv is required.', {
      details: { field_errors: [{ field: 'format', reason: 'required' }] },
    });
  }
  const period = periodOrThrow(query.period, query.from_date, query.to_date, now, 'this_quarter');
  const res = await tx.query(
    `SELECT t.id::text AS task_id, t.store_id::text AS store_id, t.step_key, s.extra_fields_json,
            GREATEST(0, ((now() AT TIME ZONE 'Asia/Kolkata')::date - (t.created_at AT TIME ZONE 'Asia/Kolkata')::date))::integer AS days_waited
       FROM tvastar.task t
       JOIN tvastar.store s ON s.id = t.store_id
       JOIN tvastar.city c ON c.id = s.city_id
      WHERE t.status_code IN (8310, 8320)
        AND s.status_code NOT IN (1006, 1008, 1009)
        AND ($1::bigint IS NULL OR c.zone_id = $1)
        AND ($2::bigint IS NULL OR s.city_id = $2)
        AND ($3::bigint IS NULL OR s.cluster_id = $3)
      ORDER BY days_waited DESC, t.id ASC
      LIMIT 10000`,
    [query.zone_id ?? null, query.city_id ?? null, query.cluster_id ?? null],
  );
  const rows = (res.rows as Row[]).map((row) => ({ ...row, days_waited: int(row['days_waited']) }));
  const built = buildReportCsv(rows, [
    { key: 'task_id', label: 'task_id' },
    { key: 'store_id', label: 'store_id' },
    { key: 'step_key', label: 'step_key' },
    { key: 'days_waited', label: 'days_waited' },
  ], {
    metaRows: [
      ['Report', 'Bottlenecks'],
      ['Data as of (UTC)', now.toISOString()],
      ['Filters', period.period_label],
    ],
  });
  await writeExportAudit(tx, identity, 's_rep_bottlenecks', now, appliedOf(query, period), rows.length, built.extraKeys.length);
  return { csv: built.csv, filename: reportCsvFilename('s_rep_bottlenecks', now) };
}

async function exportRisks(tx: PoolClient, identity: NormalizedIdentity, query: RiskRegisterQuery, now: Date): Promise<{ csv: string; filename: string }> {
  await assertScreen(tx, identity.roleCodes, 's_rep_risks');
  if (query.format !== 'csv') {
    throw new AppError('VALIDATION_FAILED', 'format=csv is required.', {
      details: { field_errors: [{ field: 'format', reason: 'required' }] },
    });
  }
  const period = resolveReportPeriod({ period: 'all_open', now });
  const bridgeRows = await fetchZeroRupeeOverPoRisks(tx, identity);
  const bridgeJson = JSON.stringify(
    bridgeRows.map((r) => ({
      final_bill_id: r.final_bill_id,
      store_id: r.store_id,
      status_code: Number(r.status_code),
      submitted_at: r.submitted_at instanceof Date ? r.submitted_at.toISOString() : String(r.submitted_at),
    })),
  );
  const res = await tx.query(
    `WITH ist AS (SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date AS today),
     bridge AS (
       SELECT (x->>'final_bill_id')::bigint AS final_bill_id,
              (x->>'store_id')::bigint AS store_id,
              (x->>'status_code')::smallint AS status_code,
              (x->>'submitted_at')::timestamptz AS submitted_at
         FROM jsonb_array_elements($4::jsonb) AS x
     )
     SELECT ob.final_bill_id::text AS final_bill_id,
            ob.store_id::text AS store_id,
            ob.status_code,
            (ist.today - (ob.submitted_at AT TIME ZONE 'Asia/Kolkata')::date)::integer AS age_days,
            s.extra_fields_json
       FROM bridge ob
       CROSS JOIN ist
       JOIN tvastar.store s ON s.id = ob.store_id
       JOIN tvastar.city c ON c.id = s.city_id
      WHERE ($1::bigint IS NULL OR c.zone_id = $1)
        AND ($2::bigint IS NULL OR s.city_id = $2)
        AND ($3::bigint IS NULL OR s.cluster_id = $3)
      ORDER BY age_days DESC
      LIMIT 10000`,
    [query.zone_id ?? null, query.city_id ?? null, query.cluster_id ?? null, bridgeJson],
  );
  const rows = (res.rows as Row[]).map((row) => ({
    risk_kind: 'bill_over_po',
    final_bill_id: textId(row['final_bill_id']),
    store_id: textId(row['store_id']),
    status_code: int(row['status_code']),
    age_days: int(row['age_days']),
    extra_fields_json: extraMap(row['extra_fields_json']),
  }));
  const built = buildReportCsv(rows, [
    { key: 'risk_kind', label: 'risk_kind' },
    { key: 'final_bill_id', label: 'final_bill_id' },
    { key: 'store_id', label: 'store_id' },
    { key: 'status_code', label: 'status_code' },
    { key: 'age_days', label: 'age_days' },
  ], {
    metaRows: [
      ['Report', 'Risk register'],
      ['Data as of (UTC)', now.toISOString()],
      ['Filters', period.period_label],
    ],
  });
  await writeExportAudit(tx, identity, 's_rep_risks', now, appliedOf(query, period), rows.length, built.extraKeys.length);
  return { csv: built.csv, filename: reportCsvFilename('s_rep_risks', now) };
}

async function loadFilters(tx: PoolClient, identity: NormalizedIdentity, query: ReportFiltersQuery): Promise<Row> {
  await assertScreen(tx, identity.roleCodes, query.screen_id);
  const zoneId = query.zone_id ?? null;
  const cityId = query.city_id ?? null;
  const clusterId = query.cluster_id ?? null;
  const zones = await tx.query(
    `SELECT DISTINCT z.id::text AS id, z.zone_code, z.name, z.extra_fields_json
       FROM tvastar.zone z
       JOIN tvastar.city c ON c.zone_id = z.id AND c.active
       JOIN tvastar.store s ON s.city_id = c.id
      WHERE z.active
      ORDER BY z.name ASC`,
  );
  const cities = await tx.query(
    `SELECT DISTINCT c.id::text AS id, c.zone_id::text AS zone_id, c.city_code, c.name, c.extra_fields_json
       FROM tvastar.city c
       JOIN tvastar.store s ON s.city_id = c.id
      WHERE c.active
        AND ($1::bigint IS NULL OR c.zone_id = $1)
      ORDER BY c.name ASC`,
    [zoneId],
  );
  const clusters = await tx.query(
    `SELECT DISTINCT cl.id::text AS id, cl.city_id::text AS city_id, cl.cluster_code, cl.name, cl.extra_fields_json
       FROM tvastar.cluster cl
       JOIN tvastar.city c ON c.id = cl.city_id
       JOIN tvastar.store s ON s.cluster_id = cl.id
      WHERE cl.active
        AND ($1::bigint IS NULL OR c.zone_id = $1)
        AND ($2::bigint IS NULL OR cl.city_id = $2)
      ORDER BY cl.name ASC`,
    [zoneId, cityId],
  );
  const pms = await tx.query(
    `SELECT DISTINCT u.id::text AS id, u.display_name, u.extra_fields_json
       FROM tvastar.app_user u
       JOIN tvastar.store s ON s.pm_user_id = u.id
       JOIN tvastar.city c ON c.id = s.city_id
      WHERE ($1::bigint IS NULL OR c.zone_id = $1)
        AND ($2::bigint IS NULL OR s.city_id = $2)
        AND ($3::bigint IS NULL OR s.cluster_id = $3)
      ORDER BY u.display_name ASC`,
    [zoneId, cityId, clusterId],
  );
  const vendors = await tx.query(
    `SELECT DISTINCT vc.id::text AS id, vc.legal_name, vc.kind_code AS vendor_kind_code, vc.extra_fields_json
       FROM tvastar.vendor_company vc
      WHERE vc.active
        AND ($4::text <> 's_rep_payments' OR vc.kind_code = 9731)
        AND (
          EXISTS (
            SELECT 1 FROM tvastar.uploaded_po p
              JOIN tvastar.store s ON s.id = p.store_id
              JOIN tvastar.city c ON c.id = s.city_id
             WHERE p.vendor_company_id = vc.id
               AND ($1::bigint IS NULL OR c.zone_id = $1)
               AND ($2::bigint IS NULL OR s.city_id = $2)
               AND ($3::bigint IS NULL OR s.cluster_id = $3)
          )
          OR EXISTS (
            SELECT 1 FROM tvastar.vendor_allocation va
              JOIN tvastar.store s ON s.id = va.store_id
              JOIN tvastar.city c ON c.id = s.city_id
             WHERE va.vendor_company_id = vc.id AND va.active
               AND ($1::bigint IS NULL OR c.zone_id = $1)
               AND ($2::bigint IS NULL OR s.city_id = $2)
               AND ($3::bigint IS NULL OR s.cluster_id = $3)
          )
        )
      ORDER BY vc.legal_name ASC`,
    [zoneId, cityId, clusterId, query.screen_id],
  );
  const stores = await tx.query(
    `SELECT s.id::text AS id, s.name, s.property_ref, s.extra_fields_json
       FROM tvastar.store s
       JOIN tvastar.city c ON c.id = s.city_id
      WHERE s.status_code NOT IN (1006, 1008, 1009)
        AND ($1::bigint IS NULL OR c.zone_id = $1)
        AND ($2::bigint IS NULL OR s.city_id = $2)
        AND ($3::bigint IS NULL OR s.cluster_id = $3)
      ORDER BY s.name ASC`,
    [zoneId, cityId, clusterId],
  );
  const types = await tx.query<{ code: number | string; alias: string }>(
    `SELECT code, alias FROM tvastar.state_codes
      WHERE vocabulary = 'project_type' AND active
      ORDER BY sort_order ASC`,
  );
  return {
    zones: (zones.rows as Row[]).map((row) => ({
      id: String(row['id']),
      zone_code: row['zone_code'],
      name: row['name'],
      extra_fields_json: extraMap(row['extra_fields_json']),
    })),
    cities: (cities.rows as Row[]).map((row) => ({
      id: String(row['id']),
      zone_id: textId(row['zone_id']),
      city_code: row['city_code'],
      name: row['name'],
      extra_fields_json: extraMap(row['extra_fields_json']),
    })),
    clusters: (clusters.rows as Row[]).map((row) => ({
      id: String(row['id']),
      city_id: String(row['city_id']),
      cluster_code: row['cluster_code'],
      name: row['name'],
      extra_fields_json: extraMap(row['extra_fields_json']),
    })),
    pms: (pms.rows as Row[]).map((row) => ({
      id: String(row['id']),
      display_name: row['display_name'],
      extra_fields_json: extraMap(row['extra_fields_json']),
    })),
    vendors: (vendors.rows as Row[]).map((row) => ({
      id: String(row['id']),
      legal_name: row['legal_name'],
      vendor_kind_code: int(row['vendor_kind_code']),
      extra_fields_json: extraMap(row['extra_fields_json']),
    })),
    stores: (stores.rows as Row[]).map((row) => ({
      id: String(row['id']),
      name: row['name'],
      property_ref: row['property_ref'],
      extra_fields_json: extraMap(row['extra_fields_json']),
    })),
    project_types: types.rows.map((row) => ({ code: int(row.code), alias: row.alias })),
    risk_kinds: RISK_KINDS.map(([key, label]) => ({ key, label })),
    default_period: query.screen_id === 's_rep_payments' ? 'all_open' : 'this_quarter',
  };
}

const REPORTS_ROUTES_REGISTERED = Symbol.for('tvastar.routes.reports');

export function registerReportsRoutes(app: FastifyInstance, deps: ModuleDeps): void {
  const bag = app as unknown as Record<symbol, boolean>;
  if (bag[REPORTS_ROUTES_REGISTERED]) return;
  bag[REPORTS_ROUTES_REGISTERED] = true;
  const preHandler = deps.authenticate ? [deps.authenticate] : [];

  const run = async <T>(req: FastifyRequest, identity: NormalizedIdentity, fn: (tx: PoolClient) => Promise<T>): Promise<T> =>
    withRlsTx(deps.pool, toRlsScope(identity), fn);

  app.get('/api/v1/reports/filters', { preHandler }, async (req, reply) => {
    const query = parseStrict(ReportFiltersQuerySchema, req.query);
    const identity = await resolveRequestIdentity(req, deps);
    const data = await run(req, identity, (tx) => loadFilters(tx, identity, query));
    return replySuccess(req, reply, data, { serverTime: nowOf(deps) });
  });

  const progressHandler = async (req: FastifyRequest, reply: FastifyReply) => {
    const query = parseStrict(ProgrammeProgressQuerySchema, req.query);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await run(req, identity, (tx) => loadProgress(tx, identity, query, now));
    return replySuccess(req, reply, data, { serverTime: now });
  };
  app.get('/api/v1/reports/programme-progress', { preHandler }, progressHandler);
  app.get('/api/v1/reports/progress', { preHandler }, progressHandler);

  const progressExport = async (req: FastifyRequest, reply: FastifyReply) => {
    const query = parseStrict(ProgrammeProgressQuerySchema, req.query);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const file = await run(req, identity, (tx) => exportProgress(tx, identity, query, now));
    return sendCsv(reply, file.csv, file.filename, now);
  };
  app.get('/api/v1/reports/programme-progress/export', { preHandler }, progressExport);
  app.get('/api/v1/reports/progress/export', { preHandler }, progressExport);

  app.get('/api/v1/reports/payments', { preHandler }, async (req, reply) => {
    const query = parseStrict(PaymentsReportQuerySchema, req.query);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await run(req, identity, (tx) => loadPayments(tx, identity, query, now));
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.get('/api/v1/reports/payments/rows', { preHandler }, async (req, reply) => {
    const query = parseStrict(PaymentsReportQuerySchema, req.query);
    const identity = await resolveRequestIdentity(req, deps);
    const limit = 50;
    const rows = identity.commercialAllowed
      ? await run(req, identity, (tx) => loadPaymentRows(tx, identity, query))
      : await run(req, identity, async (tx) => {
          await assertScreen(tx, identity.roleCodes, 's_rep_payments');
          return [];
        });
    return replyList(req, reply, rows, { limit, has_more: false, next_cursor: null }, { serverTime: nowOf(deps) });
  });

  app.get('/api/v1/reports/payments/export', { preHandler }, async (req, reply) => {
    const query = parseStrict(PaymentsReportQuerySchema, req.query);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const file = await run(req, identity, (tx) => exportPayments(tx, identity, query, now));
    return sendCsv(reply, file.csv, file.filename, now);
  });

  app.get('/api/v1/reports/bottlenecks', { preHandler }, async (req, reply) => {
    const query = parseStrict(BottlenecksQuerySchema, req.query);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await run(req, identity, (tx) => loadBottlenecks(tx, identity, query, now));
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.get('/api/v1/reports/bottlenecks/export', { preHandler }, async (req, reply) => {
    const query = parseStrict(BottlenecksQuerySchema, req.query);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const file = await run(req, identity, (tx) => exportBottlenecks(tx, identity, query, now));
    return sendCsv(reply, file.csv, file.filename, now);
  });

  app.get('/api/v1/reports/photos', { preHandler }, async (req, reply) => {
    const query = parseStrict(DailyPhotosQuerySchema, req.query);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await run(req, identity, (tx) => loadPhotos(tx, identity, query, now));
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.get('/api/v1/reports/timeline/:storeId', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreReportParamsSchema, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await run(req, identity, (tx) => loadTimeline(tx, identity, storeId, now));
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.get('/api/v1/reports/documents/:storeId', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreReportParamsSchema, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await run(req, identity, (tx) => loadDocuments(tx, identity, storeId, now));
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.get('/api/v1/reports/risks', { preHandler }, async (req, reply) => {
    const query = parseStrict(RiskRegisterQuerySchema, req.query);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const data = await run(req, identity, (tx) => loadRisks(tx, identity, query, now));
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.get('/api/v1/reports/risks/export', { preHandler }, async (req, reply) => {
    const query = parseStrict(RiskRegisterQuerySchema, req.query);
    const identity = await resolveRequestIdentity(req, deps);
    const now = nowOf(deps);
    const file = await run(req, identity, (tx) => exportRisks(tx, identity, query, now));
    return sendCsv(reply, file.csv, file.filename, now);
  });
}
