// rigor: small (leaf worker under repo-root .rigor.md)
// Release 2 & 3 shared views, packs, lessons, scorecards, and Kaizen.
// P50/P90 use SQL PERCENTILE_CONT only (DM-W343).
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { PoolClient } from 'pg';
import { AppError, addCalendarDays, indiaDateFromInstant, toCsv, type NextHolder } from '@tvastar/core';
import { AUDIT_ORIGIN_CODE, recordAuditEvent, withRlsTx } from '@tvastar/db';
import {
  applyStandardHeaders,
  replyList,
  replySuccess,
  zodErrorToAppError,
} from '../../http/error-handler.js';
import type { ModuleDeps } from '../shell/shell-routes.js';
import {
  buildVersionConflictError,
  encodeCursor,
  fetchStateAlias,
  hasAnyRole,
  insertNotificationOutbox,
  nowOf,
  resolveRequestIdentity,
  runIdempotentWrite,
  toRlsScope,
  type NormalizedIdentity,
  type WriteExecutionResult,
} from '../shell/store-spine-service.js';
import {
  AssetExportQuerySchema,
  AssetListQuerySchema,
  CorrectLessonBodySchema,
  DecideDisputeBodySchema,
  DecideKaizenBodySchema,
  FinishLessonReviewBodySchema,
  FmViewQuerySchema,
  InsightsQuerySchema,
  KaizenListQuerySchema,
  LessonCommentBodySchema,
  LessonListQuerySchema,
  LessonSourceCorrectionBodySchema,
  NoteProcurementDisagreementBodySchema,
  PackListQuerySchema,
  PackMembershipRequestBodySchema,
  PackRetryBodySchema,
  PmScorecardQuerySchema,
  ProcurementViewQuerySchema,
  RecordCauseAndFixBodySchema,
  StakeholderScorecardQuerySchema,
  VendorListQuerySchema,
  VendorScorecardQuerySchema,
} from '@tvastar/contracts';

type SqlParam = string | number | boolean | null;
type Row = Record<string, unknown>;

const VENDOR_VIEW_ROLES = [9002, 9003, 9008, 9009, 9016] as const;
const PROCUREMENT_VIEW_ROLES = [9008, 9002, 9009, 9003] as const;
const PROCUREMENT_WRITE_ROLES = [9009] as const;
const FM_VIEW_ROLES = [9012, 9013] as const;
const ASSET_VIEW_ROLES = [9012, 9013, 9010] as const;
const PACK_STAFF_ROLES = [9002, 9003, 9005, 9010, 9015, 9016, 9017, 9024] as const;
const PACK_RETRY_ROLES = [9020, 9003] as const;
const LESSON_READ_ROLES = [9002, 9003, 9008, 9009, 9010, 9015, 9016, 9017] as const;
const INSIGHTS_HUB_ROLES = [9003, 9015, 9016, 9017] as const;
const SCORECARD_ROLES = [9003, 9016] as const;
const VENDOR_SCORECARD_ROLES = [9003, 9015, 9016, 9017] as const;
const KAIZEN_READ_ROLES = [9003, 9016] as const;
const KAIZEN_DECIDE_ROLES = [9016] as const;
const DISPUTE_DECIDE_ROLES = [9003] as const;
const OUTSIDE_BLOCK_ROLES = [9018, 9019, 9021] as const;
const DIFF_KEYS = ['day_limit_rows', 'watched_threshold_rows', 'house_rule_rows'] as const;

function parseStrict<T extends import('zod').ZodTypeAny>(schema: T, input: unknown): import('zod').infer<T> {
  const parsed = schema.safeParse(input ?? {});
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data;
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

function text(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  return String(value);
}

function iso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function dateText(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const raw = String(value);
  return raw.length >= 10 ? raw.slice(0, 10) : raw;
}

function requireId(raw: string, field: string): string {
  if (!/^[1-9]\d*$/.test(raw)) {
    throw new AppError('VALIDATION_FAILED', 'Identifier is not a positive integer.', {
      details: { field_errors: [{ field, reason: 'invalid_id' }] },
    });
  }
  return raw;
}

function requireRoles(identity: NormalizedIdentity, roles: readonly number[]): void {
  if (!hasAnyRole(identity, roles)) {
    throw new AppError('FORBIDDEN_ROLE', 'You do not have access to this screen.');
  }
}

function blocked(guardKey: string, subjectTable: string, subjectId: string | null): AppError {
  return new AppError('GUARD_FAILED', 'This action is blocked.', {
    details: {
      blocked_by: {
        guard_key: guardKey,
        subject_table: subjectTable,
        subject_id: subjectId,
        holder_role_code: null,
        holder_role_alias: null,
        holder_name: null,
      },
    },
  });
}

interface Window {
  fromIso: string;
  toIso: string;
  fromDate: string;
  toDate: string;
}

function windowOf(
  period: string | undefined,
  from: string | undefined,
  to: string | undefined,
  now: Date,
): Window {
  const today = indiaDateFromInstant(now);
  const key = period ?? 'last_90_days';
  if (key === 'custom') {
    if (!from || !to || from > to) {
      throw new AppError('VALIDATION_FAILED', 'Custom period needs from_date and to_date.', {
        details: { field_errors: [{ field: 'period', reason: 'invalid_period' }] },
      });
    }
    return { fromIso: `${from}T00:00:00.000Z`, toIso: `${addCalendarDays(to, 1)}T00:00:00.000Z`, fromDate: from, toDate: to };
  }
  if (key === 'all_open') {
    return { fromIso: '1970-01-01T00:00:00.000Z', toIso: '9999-01-01T00:00:00.000Z', fromDate: '1970-01-01', toDate: '9999-01-01' };
  }
  let start = addCalendarDays(today, -90);
  if (key === 'this_month') start = `${today.slice(0, 7)}-01`;
  if (key === 'ytd') start = `${today.slice(0, 4)}-01-01`;
  if (key === 'this_quarter') {
    const month = Number(today.slice(5, 7));
    const q = Math.floor((month - 1) / 3) * 3 + 1;
    start = `${today.slice(0, 4)}-${String(q).padStart(2, '0')}-01`;
  }
  return { fromIso: `${start}T00:00:00.000Z`, toIso: `${addCalendarDays(today, 1)}T00:00:00.000Z`, fromDate: start, toDate: today };
}

function receiptOf(
  auditId: string,
  now: Date,
  version: number,
  next: NextHolder | null = null,
): WriteExecutionResult<Record<string, unknown>>['receipt'] {
  return { receipt_id: auditId, received_at_utc: now.toISOString(), version, next_holder: next };
}

async function roleUsers(tx: PoolClient, roleCode: number): Promise<string[]> {
  const res = await tx.query<{ id: string }>(
    `SELECT DISTINCT u.id::text AS id
     FROM tvastar.app_user u
     JOIN tvastar.user_role_grant g ON g.user_id = u.id
     WHERE g.role_code = $1::smallint
       AND g.revoked_at IS NULL
       AND u.active = true`,
    [roleCode],
  );
  return res.rows.map((row) => row.id);
}

async function notify(
  tx: PoolClient,
  userIds: readonly string[],
  dedupePrefix: string,
  storeId: string | null,
  stepKey: string,
  screen: string,
  noticeKind: number,
  payload: Record<string, unknown>,
): Promise<void> {
  const seen = new Set<string>();
  for (const userId of userIds) {
    if (!userId || seen.has(userId)) continue;
    seen.add(userId);
    await insertNotificationOutbox(tx, {
      dedupeKey: `${dedupePrefix}:${userId}`,
      storeId,
      recipientUserId: userId,
      channelCode: 9751,
      noticeKindCode: noticeKind,
      stepKey,
      targetScreenId: screen,
      payloadJson: payload,
    });
  }
}

async function loadVendorList(tx: PoolClient, query: {
  kind_code?: number;
  vendor_company_id?: string;
  city_id?: string;
  pm_user_id?: string;
  period?: string;
  from_date?: string;
  to_date?: string;
  cursor?: string;
  limit: number;
}, now: Date): Promise<{ rows: Row[]; page: { limit: number; has_more: boolean; next_cursor: string | null } }> {
  const win = windowOf(query.period, query.from_date, query.to_date, now);
  let cursorMiss: number | null = null;
  let cursorPoints: number | null = null;
  let cursorId: string | null = null;
  if (query.cursor) {
    const raw = Buffer.from(query.cursor, 'base64url').toString('utf8');
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      throw new AppError('VALIDATION_FAILED', 'Invalid pagination cursor.', {
        details: { field_errors: [{ field: 'cursor', reason: 'malformed_cursor' }] },
      });
    }
    const rec = parsed as Record<string, unknown>;
    cursorMiss = int(rec['miss']);
    cursorPoints = int(rec['points']);
    cursorId = text(rec['id']);
  }
  const res = await tx.query<Row>(
    `WITH base AS (
       SELECT vc.id::text AS vendor_company_id,
              vc.legal_name,
              vc.kind_code,
              sc_kind.alias AS kind_alias,
              COALESCE(se_agg.net_points, 0)::int AS net_points,
              COALESCE(du_agg.missed_update_count, 0)::int AS missed_update_count,
              COALESCE(du_agg.repeated_miss_store_count, 0)::int AS repeated_miss_store_count,
              COALESCE(sn_agg.open_snag_count, 0)::int AS open_snag_count,
              COALESCE(fb_agg.pending_bill_count, 0)::int AS pending_bill_count,
              COALESCE(fb_agg.total_billed_base_paise, 0)::bigint AS total_billed_base_paise,
              'INR'::text AS currency_code
       FROM tvastar.vendor_company vc
       JOIN tvastar.state_codes sc_kind ON sc_kind.code = vc.kind_code
       LEFT JOIN LATERAL (
         SELECT COALESCE(SUM(se.points_delta), 0) AS net_points
         FROM tvastar.score_event se
         JOIN tvastar.store s ON s.id = se.store_id
         WHERE se.vendor_company_id = vc.id
           AND se.recorded_at >= $1::timestamptz AND se.recorded_at < $2::timestamptz
           AND ($5::bigint IS NULL OR s.city_id = $5)
           AND ($6::bigint IS NULL OR s.pm_user_id = $6)
       ) se_agg ON true
       LEFT JOIN LATERAL (
         SELECT COUNT(*) FILTER (WHERE du.status_code = 4404) AS missed_update_count,
                COUNT(DISTINCT du.store_id) FILTER (WHERE du.consecutive_miss_count >= 3) AS repeated_miss_store_count
         FROM tvastar.daily_update du
         JOIN tvastar.store s ON s.id = du.store_id
         WHERE du.vendor_company_id = vc.id
           AND du.report_date >= ($1::timestamptz AT TIME ZONE 'Asia/Kolkata')::date
           AND du.report_date <= ($2::timestamptz AT TIME ZONE 'Asia/Kolkata')::date
           AND ($5::bigint IS NULL OR s.city_id = $5)
           AND ($6::bigint IS NULL OR s.pm_user_id = $6)
       ) du_agg ON true
       LEFT JOIN LATERAL (
         SELECT COUNT(*) AS open_snag_count
         FROM tvastar.snag sn
         JOIN tvastar.store s ON s.id = sn.store_id
         WHERE sn.assigned_vendor_company_id = vc.id
           AND sn.status_code IN (5001, 5002, 5004, 5005, 5006)
           AND ($5::bigint IS NULL OR s.city_id = $5)
           AND ($6::bigint IS NULL OR s.pm_user_id = $6)
       ) sn_agg ON true
       LEFT JOIN LATERAL (
         SELECT COUNT(*) FILTER (WHERE fb.status_code IN (6001, 6002, 6003, 6004, 6005, 6006)) AS pending_bill_count,
                COALESCE(SUM(fb.billed_base_paise) FILTER (WHERE fb.status_code IN (6001, 6002, 6004, 6005, 6006, 6007, 6008)), 0) AS total_billed_base_paise
         FROM tvastar.final_bill fb
         JOIN tvastar.store s ON s.id = fb.store_id
         WHERE fb.vendor_company_id = vc.id
           AND fb.submitted_at >= $1::timestamptz AND fb.submitted_at < $2::timestamptz
           AND ($5::bigint IS NULL OR s.city_id = $5)
           AND ($6::bigint IS NULL OR s.pm_user_id = $6)
       ) fb_agg ON true
       WHERE vc.active = true
         AND ($3::smallint IS NULL OR vc.kind_code = $3)
         AND ($4::bigint IS NULL OR vc.id = $4)
         AND (
           EXISTS (
             SELECT 1 FROM tvastar.vendor_allocation va
             JOIN tvastar.store s ON s.id = va.store_id
             WHERE va.vendor_company_id = vc.id AND va.active = true
           )
           OR EXISTS (
             SELECT 1 FROM tvastar.uploaded_po po
             JOIN tvastar.store s ON s.id = po.store_id
             WHERE po.vendor_company_id = vc.id AND po.status_code <> 3104
           )
           OR EXISTS (
             SELECT 1 FROM tvastar.score_event se
             JOIN tvastar.store s ON s.id = se.store_id
             WHERE se.vendor_company_id = vc.id
           )
         )
     )
     SELECT *
     FROM base
     WHERE ($7::int IS NULL
            OR repeated_miss_store_count < $7
            OR (repeated_miss_store_count = $7 AND net_points > $8)
            OR (repeated_miss_store_count = $7 AND net_points = $8 AND vendor_company_id > $9))
     ORDER BY repeated_miss_store_count DESC, net_points ASC, vendor_company_id ASC
     LIMIT $10`,
    [
      win.fromIso,
      win.toIso,
      query.kind_code ?? null,
      query.vendor_company_id ?? null,
      query.city_id ?? null,
      query.pm_user_id ?? null,
      cursorMiss,
      cursorPoints,
      cursorId,
      query.limit + 1,
    ],
  );
  const hasMore = res.rows.length > query.limit;
  const pageRows = hasMore ? res.rows.slice(0, query.limit) : res.rows;
  const last = pageRows[pageRows.length - 1];
  const next = hasMore && last
    ? encodeCursor({
        miss: int(last['repeated_miss_store_count']),
        points: int(last['net_points']),
        id: String(last['vendor_company_id']),
      })
    : null;
  return {
    rows: pageRows.map((row) => ({
      ...row,
      kind_code: int(row['kind_code']),
      net_points: int(row['net_points']),
      missed_update_count: int(row['missed_update_count']),
      repeated_miss_store_count: int(row['repeated_miss_store_count']),
      open_snag_count: int(row['open_snag_count']),
      pending_bill_count: int(row['pending_bill_count']),
      total_billed_base_paise: int(row['total_billed_base_paise']),
    })),
    page: { limit: query.limit, has_more: hasMore, next_cursor: next },
  };
}

async function loadVendorDetail(tx: PoolClient, vendorCompanyId: string): Promise<Row> {
  const head = await tx.query<Row>(
    `SELECT vc.id::text AS vendor_company_id, vc.legal_name, vc.kind_code, sc.alias AS kind_alias
     FROM tvastar.vendor_company vc
     JOIN tvastar.state_codes sc ON sc.code = vc.kind_code
     WHERE vc.id = $1::bigint AND vc.active = true`,
    [vendorCompanyId],
  );
  const vendor = head.rows[0];
  if (!vendor) throw new AppError('NOT_FOUND', 'Vendor was not found.');
  const visible = await tx.query<{ ok: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM tvastar.vendor_allocation va
       JOIN tvastar.store s ON s.id = va.store_id
       WHERE va.vendor_company_id = $1::bigint
       UNION ALL
       SELECT 1 FROM tvastar.uploaded_po po
       JOIN tvastar.store s ON s.id = po.store_id
       WHERE po.vendor_company_id = $1::bigint
       UNION ALL
       SELECT 1 FROM tvastar.score_event se
       JOIN tvastar.store s ON s.id = se.store_id
       WHERE se.vendor_company_id = $1::bigint
     ) AS ok`,
    [vendorCompanyId],
  );
  const scope = await tx.query<{ scope_all: boolean }>(`SELECT tvastar.app_scope_all() AS scope_all`);
  if (visible.rows[0]?.ok !== true && scope.rows[0]?.scope_all !== true) {
    throw new AppError('NOT_FOUND', 'Vendor was not found.');
  }
  const scopes = await tx.query<Row>(
    `SELECT city_id::text AS city_id, po_type_code, active
     FROM tvastar.vendor_company_scope
     WHERE vendor_company_id = $1::bigint AND active = true
     ORDER BY city_id, po_type_code`,
    [vendorCompanyId],
  );
  const bills = await tx.query<Row>(
    `SELECT COALESCE(SUM(fb.billed_base_paise), 0)::bigint AS billed_base_paise,
            COALESCE(SUM(fb.payable_base_paise), 0)::bigint AS payable_base_paise
     FROM tvastar.final_bill fb
     JOIN tvastar.store s ON s.id = fb.store_id
     WHERE fb.vendor_company_id = $1::bigint`,
    [vendorCompanyId],
  );
  return {
    vendor_company_id: vendor['vendor_company_id'],
    legal_name: vendor['legal_name'],
    kind_code: int(vendor['kind_code']),
    kind_alias: vendor['kind_alias'],
    trades: scopes.rows.map((row) => ({ ...row, po_type_code: int(row['po_type_code']) })),
    billed_base_paise: int(bills.rows[0]?.['billed_base_paise']),
    payable_base_paise: int(bills.rows[0]?.['payable_base_paise']),
    currency_code: 'INR',
  };
}

async function loadProcurement(tx: PoolClient, section: string): Promise<Row> {
  const cycle = await tx.query<Row>(
    `SELECT PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY days) AS p50_po_upload_days,
            PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY days) AS p90_po_upload_days,
            COUNT(*)::int AS n
     FROM (
       SELECT ((po.confirmed_at AT TIME ZONE 'Asia/Kolkata')::date
               - (po.requested_at AT TIME ZONE 'Asia/Kolkata')::date)::float8 AS days
       FROM tvastar.uploaded_po po
       JOIN tvastar.store s ON s.id = po.store_id
       WHERE po.status_code IN (3102, 3103)
         AND po.confirmed_at IS NOT NULL
         AND po.requested_at IS NOT NULL
     ) spans`,
  );
  const overdue = section === 'all' || section === 'overdue_po'
    ? await tx.query<Row>(
        `SELECT s.id::text AS store_id,
                s.store_code,
                s.name AS store_name,
                COUNT(bl.id) FILTER (
                  WHERE cov.uploaded_po_id IS NULL
                     OR po.id IS NULL
                     OR po.status_code = 3104
                )::int AS uncovered_boq_item_count,
                MIN((now() AT TIME ZONE 'Asia/Kolkata')::date - (po_req.requested_at AT TIME ZONE 'Asia/Kolkata')::date)::int AS days_since_po_request
         FROM tvastar.store s
         JOIN tvastar.store_boq_line bl ON bl.store_id = s.id
         LEFT JOIN tvastar.boq_line_po_coverage cov ON cov.store_boq_line_id = bl.id
         LEFT JOIN tvastar.uploaded_po po ON po.id = cov.uploaded_po_id
         LEFT JOIN LATERAL (
           SELECT MIN(p.requested_at) AS requested_at
           FROM tvastar.uploaded_po p
           WHERE p.store_id = s.id AND p.requested_at IS NOT NULL
         ) po_req ON true
         WHERE s.status_code NOT IN (1008, 1009)
         GROUP BY s.id, s.store_code, s.name
         HAVING COUNT(bl.id) FILTER (
           WHERE cov.uploaded_po_id IS NULL OR po.id IS NULL OR po.status_code = 3104
         ) > 0
         ORDER BY s.name ASC
         LIMIT 200`,
      )
    : { rows: [] as Row[] };
  const tasks = section === 'all' || section === 'non_rc'
    ? await tx.query<Row>(
        `SELECT t.id::text AS task_id, t.store_id::text AS store_id, t.step_key, t.owner_user_id::text AS owner_user_id, t.due_at
         FROM tvastar.task t
         JOIN tvastar.store s ON s.id = t.store_id
         WHERE t.step_key = '3.B' AND t.status_code IN (8310, 8320)
         ORDER BY t.due_at NULLS LAST
         LIMIT 200`,
      )
    : { rows: [] as Row[] };
  const rates = section === 'all' || section === 'expired_rates'
    ? await tx.query<Row>(
        `SELECT DISTINCT ON (rcv.vendor_company_id, rcv.city_id)
                rcv.id::text AS rate_contract_version_id,
                rcv.vendor_company_id::text AS vendor_company_id,
                vc.legal_name,
                rcv.city_id::text AS city_id,
                rcv.end_date::text AS end_date
         FROM tvastar.rate_contract_version rcv
         JOIN tvastar.vendor_company vc ON vc.id = rcv.vendor_company_id
         WHERE rcv.end_date IS NOT NULL
           AND rcv.end_date < (now() AT TIME ZONE 'Asia/Kolkata')::date
         ORDER BY rcv.vendor_company_id, rcv.city_id, rcv.version_no DESC`,
      )
    : { rows: [] as Row[] };
  const notes = await tx.query<Row>(
    `SELECT DISTINCT ON (n.store_id, n.step_key)
            n.id::text AS note_id, n.store_id::text AS store_id, n.step_key, n.note_kind_code, n.recorded_at
     FROM tvastar.procurement_exception_note n
     JOIN tvastar.store s ON s.id = n.store_id
     ORDER BY n.store_id, n.step_key, n.recorded_at DESC
     LIMIT 100`,
  );
  const cycleRow = cycle.rows[0] ?? {};
  return {
    section,
    po_cycle: {
      p50_po_upload_days: num(cycleRow['p50_po_upload_days']),
      p90_po_upload_days: num(cycleRow['p90_po_upload_days']),
      n: int(cycleRow['n']),
    },
    overdue_stores: overdue.rows.map((row) => ({
      store_id: row['store_id'],
      store_code: row['store_code'],
      store_name: row['store_name'],
      uncovered_boq_item_count: int(row['uncovered_boq_item_count']),
      days_since_po_request: intOrNull(row['days_since_po_request']),
    })),
    non_rc_tasks: tasks.rows.map((row) => ({ ...row, due_at_utc: iso(row['due_at']) })),
    expired_rates: rates.rows.map((row) => ({
      ...row,
      ran_out_on: dateText(row['end_date']),
    })),
    notes: notes.rows.map((row) => ({
      note_id: row['note_id'],
      store_id: row['store_id'],
      step_key: row['step_key'],
      kind_code: int(row['note_kind_code']),
      recorded_at_utc: iso(row['recorded_at']),
    })),
  };
}

async function assertStoreVisible(tx: PoolClient, storeId: string): Promise<void> {
  const res = await tx.query<{ id: string }>(`SELECT id::text AS id FROM tvastar.store WHERE id = $1::bigint`, [storeId]);
  if (!res.rows[0]) throw new AppError('NOT_FOUND', 'Store was not found.');
}

async function noteDisagreement(
  tx: PoolClient,
  identity: NormalizedIdentity,
  body: {
    store_id: string;
    uploaded_po_id?: string | null;
    step_key: string;
    attributed_role_code: number;
    note_text: string;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  requireRoles(identity, PROCUREMENT_WRITE_ROLES);
  await assertStoreVisible(tx, body.store_id);
  const inserted = await tx.query<{ id: string; recorded_at: Date }>(
    `INSERT INTO tvastar.procurement_exception_note (
       store_id, uploaded_po_id, step_key, note_kind_code, attributed_role_code, note_text, created_by
     ) VALUES ($1::bigint, $2::bigint, $3, 9875, $4::smallint, $5, $6::bigint)
     RETURNING id::text AS id, recorded_at`,
    [body.store_id, body.uploaded_po_id ?? null, body.step_key, body.attributed_role_code, body.note_text, identity.userId],
  );
  const note = inserted.rows[0];
  if (!note) throw new AppError('NOT_FOUND', 'Note was not recorded.');
  const auditId = await recordAuditEvent(tx, {
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9939,
    subjectTable: 'procurement_exception_note',
    subjectId: note.id,
    storeId: body.store_id,
    actorUserId: identity.userId,
    fromCode: 0,
    toCode: 9875,
    effectiveAt: now,
    delta: { reason_code: 'step_saved', meta: { kind_code: 9875, attributed_role_code: body.attributed_role_code } },
  });
  const heads = await roleUsers(tx, 9003);
  const pm = await tx.query<{ id: string | null }>(`SELECT pm_user_id::text AS id FROM tvastar.store WHERE id = $1::bigint`, [body.store_id]);
  await notify(tx, [...heads, pm.rows[0]?.id ?? ''], `proc-disagree:${note.id}`, body.store_id, body.step_key, 's_x_views_procurement', 9526, {
    note_id: note.id,
    store_id: body.store_id,
    kind_code: 9875,
  });
  const alias = await fetchStateAlias(tx, 9875);
  return {
    data: { note_id: note.id, note_kind_code: 9875, note_kind_alias: alias, recorded_at_utc: iso(note.recorded_at) },
    receipt: receiptOf(auditId, now, 1),
  };
}

async function causeAndFix(
  tx: PoolClient,
  identity: NormalizedIdentity,
  body: {
    store_id: string;
    uploaded_po_id?: string | null;
    step_key: string;
    cause_text: string;
    owner_user_id: string;
    fix_by_date: string;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  requireRoles(identity, PROCUREMENT_WRITE_ROLES);
  const today = indiaDateFromInstant(now);
  if (body.fix_by_date < today) {
    throw new AppError('VALIDATION_FAILED', 'Fix-by date must be today or later.', {
      details: { field_errors: [{ field: 'fix_by_date', reason: 'before_today' }] },
    });
  }
  await assertStoreVisible(tx, body.store_id);
  const owner = await tx.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.app_user WHERE id = $1::bigint AND active = true AND is_outside = false`,
    [body.owner_user_id],
  );
  if (!owner.rows[0]) {
    throw new AppError('VALIDATION_FAILED', 'Owner must be an active staff user.', {
      details: { field_errors: [{ field: 'owner_user_id', reason: 'not_active_staff' }] },
    });
  }
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.procurement_exception_note (
       store_id, uploaded_po_id, step_key, note_kind_code, note_text, owner_user_id, fix_by_date, created_by
     ) VALUES ($1::bigint, $2::bigint, $3, 9876, $4, $5::bigint, $6::date, $7::bigint)
     RETURNING id::text AS id`,
    [body.store_id, body.uploaded_po_id ?? null, body.step_key, body.cause_text, body.owner_user_id, body.fix_by_date, identity.userId],
  );
  const noteId = inserted.rows[0]?.id;
  if (!noteId) throw new AppError('NOT_FOUND', 'Note was not recorded.');
  const closed = await tx.query<{ id: string }>(
    `UPDATE tvastar.task
     SET status_code = 8330, completed_at = $3::timestamptz, completed_by = $4::bigint, version = version + 1
     WHERE store_id = $1::bigint
       AND step_key = $2
       AND status_code IN (8310, 8320)
       AND owner_user_id IN (
         SELECT g.user_id FROM tvastar.user_role_grant g
         WHERE g.role_code = 9009 AND g.revoked_at IS NULL
       )
     RETURNING id::text AS id`,
    [body.store_id, body.step_key, now.toISOString(), identity.userId],
  );
  const auditId = await recordAuditEvent(tx, {
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9939,
    subjectTable: 'procurement_exception_note',
    subjectId: noteId,
    storeId: body.store_id,
    actorUserId: identity.userId,
    fromCode: 0,
    toCode: 9876,
    effectiveAt: now,
    delta: {
      reason_code: 'step_saved',
      meta: { kind_code: 9876, owner_user_id: body.owner_user_id, fix_by_date: body.fix_by_date },
    },
  });
  const heads = await roleUsers(tx, 9003);
  await notify(tx, [body.owner_user_id, ...heads], `proc-fix:${noteId}`, body.store_id, body.step_key, 's_x_views_procurement', 9525, {
    note_id: noteId,
    store_id: body.store_id,
    kind_code: 9876,
    owner_user_id: body.owner_user_id,
  });
  return {
    data: { note_id: noteId, owner_user_id: body.owner_user_id, fix_by_date: body.fix_by_date, closed_task_id: closed.rows[0]?.id ?? null },
    receipt: receiptOf(auditId, now, 1),
  };
}

// fm-view-start
async function loadFmView(tx: PoolClient): Promise<Row> {
  const res = await tx.query<Row>(
    `SELECT s.id::text AS store_id,
            s.store_code,
            s.name AS store_name,
            c.name AS city_name,
            COUNT(v.id) FILTER (WHERE v.status_code = 7001)::int AS visit_due_count,
            COUNT(v.id) FILTER (WHERE v.status_code = 7002)::int AS visit_visited_count,
            COUNT(v.id) FILTER (WHERE v.status_code = 7003)::int AS visit_overdue_count,
            COUNT(v.id) FILTER (WHERE v.status_code = 7004)::int AS visit_declined_count,
            COUNT(hd.id) FILTER (
              WHERE hd.status_code = 6102 AND hd.signoff_due_at IS NOT NULL AND hd.signoff_due_at < now()
            )::int AS handover_overdue_count,
            COUNT(lr.id) FILTER (WHERE lr.status_code = 5201 AND lr.expected_on IS NOT NULL AND lr.expected_on < (now() AT TIME ZONE 'Asia/Kolkata')::date)::int AS licence_applied_past_count,
            COUNT(lr.id) FILTER (WHERE lr.status_code = 5203)::int AS licence_refused_count,
            COUNT(lr.id) FILTER (
              WHERE lr.status_code = 5202
                AND lr.expiry_on IS NOT NULL
                AND lr.expiry_on <= ((now() AT TIME ZONE 'Asia/Kolkata')::date + 30)
            )::int AS licence_expiring_30_count,
            COUNT(fa.id) FILTER (WHERE fa.status_code IN (7101, 7103, 7104, 7105))::int AS open_action_count,
            COUNT(fa.id) FILTER (
              WHERE fa.status_code IN (7101, 7103, 7104, 7105)
                AND fa.due_on < (now() AT TIME ZONE 'Asia/Kolkata')::date
            )::int AS overdue_action_count,
            PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY close_days) AS p50_action_close_days,
            PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY close_days) AS p90_action_close_days,
            COUNT(close_days)::int AS action_close_n,
            COUNT(ue.id) FILTER (WHERE ue.status_code = 7201)::int AS upkeep_due_count,
            COALESCE(SUM(ue.estimated_cost_paise), 0)::bigint AS upkeep_estimated_cost_paise,
            COUNT(am.id) FILTER (WHERE am.status_code NOT IN (7360, 7370, 7390))::int AS waiting_modification_count,
            COALESCE(snap.handover_po_snapshot_paise, 0)::bigint AS handover_po_snapshot_paise
     FROM tvastar.store s
     JOIN tvastar.city c ON c.id = s.city_id
     LEFT JOIN tvastar.fm_visit v ON v.store_id = s.id
     LEFT JOIN tvastar.handover_document hd ON hd.store_id = s.id
     LEFT JOIN tvastar.licence_record lr ON lr.store_id = s.id
     LEFT JOIN tvastar.fm_action_item fa ON fa.store_id = s.id
     LEFT JOIN LATERAL (
       SELECT ((fa2.closed_at AT TIME ZONE 'Asia/Kolkata')::date
               - (fa2.raised_at AT TIME ZONE 'Asia/Kolkata')::date)::float8 AS close_days
       FROM tvastar.fm_action_item fa2
       WHERE fa2.store_id = s.id AND fa2.closed_at IS NOT NULL AND fa2.raised_at IS NOT NULL
     ) closed ON true
     LEFT JOIN tvastar.upkeep_event ue ON ue.store_id = s.id
     LEFT JOIN tvastar.asset_modification am ON am.store_id = s.id
     LEFT JOIN LATERAL (
       SELECT COALESCE(SUM(pair.paise), 0) AS handover_po_snapshot_paise
       FROM tvastar.handover_document_po_snapshot snap
       JOIN tvastar.handover_document hd2 ON hd2.id = snap.handover_document_id
       CROSS JOIN LATERAL (
         SELECT SUM((elem.value)::bigint) AS paise
         FROM jsonb_array_elements(
                CASE
                  WHEN jsonb_typeof(snap.po_summary_snapshot_json) = 'array' THEN snap.po_summary_snapshot_json
                  ELSE '[]'::jsonb
                END
              ) obj
         CROSS JOIN LATERAL jsonb_each_text(
           CASE WHEN jsonb_typeof(obj) = 'object' THEN obj ELSE '{}'::jsonb END
         ) elem
         WHERE elem.key LIKE '%\\_paise' ESCAPE '\\'
           AND elem.value ~ '^[0-9]+$'
       ) pair
       WHERE hd2.store_id = s.id
     ) snap ON true
     WHERE s.go_live_date IS NOT NULL
       AND s.status_code <> 1009
     GROUP BY s.id, s.store_code, s.name, c.name, snap.handover_po_snapshot_paise
     ORDER BY c.name ASC, s.name ASC`,
  );
  return {
    ordered_by: 'city_name,store_name',
    stores: res.rows.map((row) => ({
      store_id: row['store_id'],
      store_code: row['store_code'],
      store_name: row['store_name'],
      city_name: row['city_name'],
      visit_due_count: int(row['visit_due_count']),
      visit_visited_count: int(row['visit_visited_count']),
      visit_overdue_count: int(row['visit_overdue_count']),
      visit_declined_count: int(row['visit_declined_count']),
      handover_overdue_count: int(row['handover_overdue_count']),
      licence_applied_past_count: int(row['licence_applied_past_count']),
      licence_refused_count: int(row['licence_refused_count']),
      licence_expiring_30_count: int(row['licence_expiring_30_count']),
      open_action_count: int(row['open_action_count']),
      overdue_action_count: int(row['overdue_action_count']),
      p50_action_close_days: num(row['p50_action_close_days']),
      p90_action_close_days: num(row['p90_action_close_days']),
      action_close_n: int(row['action_close_n']),
      upkeep_due_count: int(row['upkeep_due_count']),
      upkeep_estimated_cost_paise: int(row['upkeep_estimated_cost_paise']),
      waiting_modification_count: int(row['waiting_modification_count']),
      handover_po_snapshot_paise: int(row['handover_po_snapshot_paise']),
      currency_code: 'INR',
    })),
  };
}
// fm-view-end

async function qrIntervalDays(tx: PoolClient): Promise<number> {
  const res = await tx.query<{ days: number | string | null }>(
    `SELECT (payload_json->>'qr_verification_interval_days')::int AS days
     FROM tvastar.master_version
     WHERE kind_code = 9735 AND sub_key = 'qr_recheck'
     ORDER BY effective_from DESC
     LIMIT 1`,
  );
  const days = int(res.rows[0]?.days);
  return days > 0 ? days : 180;
}

function assetFilters(query: {
  q?: string;
  city_id?: string;
  pm_user_id?: string;
  vendor_company_id?: string;
  status_code?: number;
  qr_check_due_only?: boolean;
}): SqlParam[] {
  return [
    query.city_id ?? null,
    query.pm_user_id ?? null,
    query.vendor_company_id ?? null,
    query.status_code ?? null,
    query.qr_check_due_only === true,
    query.q ?? null,
  ];
}

const ASSET_WHERE = `
  WHERE ($1::bigint IS NULL OR s.city_id = $1)
    AND ($2::bigint IS NULL OR s.pm_user_id = $2)
    AND ($3::bigint IS NULL OR a.vendor_company_id = $3)
    AND ($4::smallint IS NULL OR a.status_code = $4)
    AND ($5::boolean IS NOT TRUE OR (
          a.status_code = 6201
          AND a.next_qr_check_due_on IS NOT NULL
          AND a.next_qr_check_due_on <= (now() AT TIME ZONE 'Asia/Kolkata')::date
        ))
    AND ($6::text IS NULL OR a.asset_tag_code ILIKE '%' || $6 || '%' OR a.name ILIKE '%' || $6 || '%')`;

async function loadAssets(tx: PoolClient, query: {
  q?: string;
  city_id?: string;
  pm_user_id?: string;
  vendor_company_id?: string;
  status_code?: number;
  qr_check_due_only?: boolean;
  cursor?: string;
  limit: number;
}): Promise<{ rows: Row[]; page: { limit: number; has_more: boolean; next_cursor: string | null } }> {
  const interval = await qrIntervalDays(tx);
  let cursorId: string | null = null;
  if (query.cursor) {
    const parsed: unknown = JSON.parse(Buffer.from(query.cursor, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed !== 'object' || typeof (parsed as Row)['id'] !== 'string') {
      throw new AppError('VALIDATION_FAILED', 'Invalid pagination cursor.', {
        details: { field_errors: [{ field: 'cursor', reason: 'malformed_cursor' }] },
      });
    }
    cursorId = (parsed as Row)['id'] as string;
  }
  const res = await tx.query<Row>(
    `SELECT a.id::text AS id,
            a.asset_tag_code,
            a.store_id::text AS store_id,
            s.store_code,
            s.name AS store_name,
            a.name,
            a.status_code,
            a.next_qr_check_due_on::text AS next_qr_check_due_on,
            po.po_number,
            (a.status_code = 6201
             AND a.next_qr_check_due_on IS NOT NULL
             AND a.next_qr_check_due_on <= (now() AT TIME ZONE 'Asia/Kolkata')::date) AS qr_recheck_due
     FROM tvastar.asset a
     JOIN tvastar.store s ON s.id = a.store_id
     LEFT JOIN tvastar.uploaded_po po ON po.id = a.uploaded_po_id
     ${ASSET_WHERE}
       AND ($7::bigint IS NULL OR a.id > $7)
     ORDER BY a.id ASC
     LIMIT $8`,
    [...assetFilters(query), cursorId, query.limit + 1],
  );
  const hasMore = res.rows.length > query.limit;
  const pageRows = (hasMore ? res.rows.slice(0, query.limit) : res.rows).map((row) => ({
    ...row,
    status_code: int(row['status_code']),
    qr_recheck_due: row['qr_recheck_due'] === true,
    qr_verification_interval_days: interval,
    currency_code: 'INR',
  }));
  const last: Row | undefined = pageRows[pageRows.length - 1];
  return {
    rows: pageRows,
    page: {
      limit: query.limit,
      has_more: hasMore,
      next_cursor: hasMore && last ? encodeCursor({ id: String(last['id']) }) : null,
    },
  };
}

async function loadAssetHistory(tx: PoolClient, assetId: string, identity: NormalizedIdentity): Promise<Row> {
  const res = await tx.query<Row>(
    `SELECT a.id::text AS id,
            a.asset_tag_code,
            a.store_id::text AS store_id,
            a.name,
            a.status_code,
            po.po_number,
            a.warranty_doc_file_id::text AS warranty_doc_file_id
     FROM tvastar.asset a
     JOIN tvastar.store s ON s.id = a.store_id
     LEFT JOIN tvastar.uploaded_po po ON po.id = a.uploaded_po_id
     WHERE a.id = $1::bigint`,
    [assetId],
  );
  const asset = res.rows[0];
  if (!asset) throw new AppError('NOT_FOUND', 'Asset was not found.');
  const mods = await tx.query<Row>(
    `SELECT id::text AS id, status_code, kind_code, requested_at
     FROM tvastar.asset_modification
     WHERE asset_id = $1::bigint
     ORDER BY requested_at DESC
     LIMIT 50`,
    [assetId],
  );
  const hideDoc = hasAnyRole(identity, [9012, 9013]);
  return {
    id: asset['id'],
    asset_tag_code: asset['asset_tag_code'],
    store_id: asset['store_id'],
    name: asset['name'],
    status_code: int(asset['status_code']),
    po_number: asset['po_number'],
    warranty_route: hideDoc || !asset['warranty_doc_file_id'] ? null : `/api/v1/files/${String(asset['warranty_doc_file_id'])}`,
    modifications: mods.rows.map((row) => ({
      id: row['id'],
      status_code: int(row['status_code']),
      kind_code: int(row['kind_code']),
      requested_at_utc: iso(row['requested_at']),
    })),
  };
}

async function exportAssets(
  tx: PoolClient,
  identity: NormalizedIdentity,
  query: {
    q?: string;
    city_id?: string;
    pm_user_id?: string;
    vendor_company_id?: string;
    status_code?: number;
    qr_check_due_only?: boolean;
    format: 'csv';
  },
  now: Date,
): Promise<string> {
  const interval = await qrIntervalDays(tx);
  const res = await tx.query<Row>(
    `SELECT a.asset_tag_code, s.store_code, a.name, a.status_code, a.next_qr_check_due_on::text AS next_qr_check_due_on
     FROM tvastar.asset a
     JOIN tvastar.store s ON s.id = a.store_id
     ${ASSET_WHERE}
     ORDER BY a.asset_tag_code ASC
     LIMIT 5000`,
    assetFilters(query),
  );
  const rows = res.rows.map((row) => ({
    asset_tag_code: row['asset_tag_code'],
    store_code: row['store_code'],
    name: row['name'],
    status_code: int(row['status_code']),
    next_qr_check_due_on: row['next_qr_check_due_on'],
    qr_verification_interval_days: interval,
  }));
  await recordAuditEvent(tx, {
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9987,
    subjectTable: 'asset',
    subjectId: 'asset_export',
    actorUserId: identity.userId,
    fromCode: 0,
    toCode: 9987,
    effectiveAt: now,
    delta: {
      format: 'csv',
      row_count: rows.length,
      reason_code: 'asset_export',
      query_scope: {
        city_id: query.city_id ?? null,
        pm_user_id: query.pm_user_id ?? null,
        vendor_company_id: query.vendor_company_id ?? null,
        status_code: query.status_code ?? null,
      },
    },
  });
  return toCsv(rows, [
    { key: 'asset_tag_code', label: 'asset_tag_code' },
    { key: 'store_code', label: 'store_code' },
    { key: 'name', label: 'name' },
    { key: 'status_code', label: 'status_code' },
    { key: 'next_qr_check_due_on', label: 'next_qr_check_due_on' },
    { key: 'qr_verification_interval_days', label: 'qr_verification_interval_days' },
  ]);
}

async function callerIsPackReader(tx: PoolClient, userId: string): Promise<boolean> {
  const res = await tx.query<{ ok: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM tvastar.pack_reader
       WHERE user_id = $1::bigint AND removed_at IS NULL
     ) AS ok`,
    [userId],
  );
  return res.rows[0]?.ok === true;
}

function assertPackAudience(identity: NormalizedIdentity, isReader: boolean): void {
  if (identity.isOutside || hasAnyRole(identity, OUTSIDE_BLOCK_ROLES)) {
    throw new AppError('FORBIDDEN_ROLE', 'You do not have access to this screen.');
  }
  if (!hasAnyRole(identity, PACK_STAFF_ROLES) && !isReader) {
    throw new AppError('FORBIDDEN_ROLE', 'You do not have access to this screen.');
  }
}

async function loadPacks(tx: PoolClient, identity: NormalizedIdentity, query: {
  cadence_code?: number;
  city_id?: string;
  pm_user_id?: string;
  vendor_company_id?: string;
  period?: string;
  cursor?: string;
  limit: number;
}): Promise<Row> {
  const isReader = await callerIsPackReader(tx, identity.userId);
  assertPackAudience(identity, isReader);
  const res = await tx.query<Row>(
    `SELECT id::text AS id, cadence_code, period_key, period_start::text AS period_start, period_end::text AS period_end,
            data_as_of, metrics_json, narrative_markdown, sent_at, generated_at
     FROM tvastar.mis_pack_snapshot
     WHERE ($1::smallint IS NULL OR cadence_code = $1)
       AND ($2::text IS NULL OR period_key = $2)
     ORDER BY period_end DESC, id DESC
     LIMIT $3`,
    [query.cadence_code ?? null, query.period ?? null, query.limit],
  );
  const pending = await tx.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.pack_reader_request
     WHERE user_id = $1::bigint AND status_code = 7810
     ORDER BY id DESC LIMIT 1`,
    [identity.userId],
  );
  return {
    packs: res.rows.map((row) => ({ ...row, cadence_code: int(row['cadence_code']), data_as_of_utc: iso(row['data_as_of']), sent_at_utc: iso(row['sent_at']) })),
    is_member: isReader,
    pending_request_id: pending.rows[0]?.id ?? null,
  };
}

async function requestPackMembership(
  tx: PoolClient,
  identity: NormalizedIdentity,
  body: { action_code: 9879 | 9880; reason?: string },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  if (identity.isOutside || hasAnyRole(identity, OUTSIDE_BLOCK_ROLES) || hasAnyRole(identity, [9025])) {
    throw new AppError('FORBIDDEN_ROLE', 'You do not have access to this screen.');
  }
  const member = await callerIsPackReader(tx, identity.userId);
  const open = await tx.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.pack_reader_request
     WHERE user_id = $1::bigint AND status_code = 7810 LIMIT 1`,
    [identity.userId],
  );
  if (body.action_code === 9879 && (member || open.rows[0])) {
    throw new AppError('DUPLICATE_CONFLICT', 'A pack reader request is already open or you are already a reader.');
  }
  if (body.action_code === 9880 && !member) {
    throw new AppError('VALIDATION_FAILED', 'You are not a programme pack reader.', {
      details: { field_errors: [{ field: 'action_code', reason: 'not_a_member' }] },
    });
  }
  const admins = await roleUsers(tx, 9020);
  const adminId = admins[0];
  if (!adminId) throw blocked('no_tool_admin', 'pack_reader_request', null);
  const due = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const task = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.task (
       step_key, subject_table, subject_id, target_screen_id, owner_user_id, original_owner_user_id, status_code, due_at
     ) VALUES ('pack_reader_req', 'pack_reader_request', 'pending', 's_users', $1::bigint, $1::bigint, 8310, $2::timestamptz)
     RETURNING id::text AS id`,
    [adminId, due.toISOString()],
  );
  const taskId = task.rows[0]?.id;
  if (!taskId) throw blocked('task_insert_failed', 'task', null);
  const req = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.pack_reader_request (user_id, action_code, reason, task_id, status_code)
     VALUES ($1::bigint, $2::smallint, $3, $4::bigint, 7810)
     RETURNING id::text AS id`,
    [identity.userId, body.action_code, body.reason ?? null, taskId],
  );
  const requestId = req.rows[0]?.id;
  if (!requestId) throw blocked('request_insert_failed', 'pack_reader_request', null);
  await tx.query(`UPDATE tvastar.task SET subject_id = $2 WHERE id = $1::bigint`, [taskId, requestId]);
  const auditId = await recordAuditEvent(tx, {
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9980,
    subjectTable: 'pack_reader_request',
    subjectId: requestId,
    actorUserId: identity.userId,
    fromCode: 0,
    toCode: 7810,
    effectiveAt: now,
    delta: { reason_code: 'pack_requested', meta: { action_code: body.action_code } },
  });
  await notify(tx, [adminId], `pack-req:${requestId}`, null, 'pack_reader_req', 's_users', 9525, {
    request_id: requestId,
    action_code: body.action_code,
    task_id: taskId,
  });
  const alias = await fetchStateAlias(tx, 7810);
  const actionAlias = await fetchStateAlias(tx, body.action_code);
  return {
    data: {
      request_id: requestId,
      status_code: 7810,
      status_alias: alias,
      action_code: body.action_code,
      action_alias: actionAlias,
      task_id: taskId,
      due_at_utc: due.toISOString(),
    },
    receipt: receiptOf(auditId, now, 1),
  };
}

function periodRange(periodKey: string): { start: string; end: string } {
  const month = /^(\d{4})-(\d{2})$/.exec(periodKey);
  if (month) {
    const year = Number(month[1]);
    const mon = Number(month[2]);
    if (mon < 1 || mon > 12) {
      throw new AppError('VALIDATION_FAILED', 'period_key month is invalid.', {
        details: { field_errors: [{ field: 'period_key', reason: 'invalid_period' }] },
      });
    }
    const end = new Date(Date.UTC(year, mon, 0)).toISOString().slice(0, 10);
    return { start: `${month[1]}-${month[2]}-01`, end };
  }
  const week = /^(\d{4})-W(\d{2})$/.exec(periodKey);
  if (week) {
    const year = Number(week[1]);
    const w = Number(week[2]);
    const jan4 = new Date(Date.UTC(year, 0, 4));
    const day = jan4.getUTCDay() || 7;
    const monday = new Date(jan4);
    monday.setUTCDate(jan4.getUTCDate() - day + 1 + (w - 1) * 7);
    const sunday = new Date(monday);
    sunday.setUTCDate(monday.getUTCDate() + 6);
    return { start: monday.toISOString().slice(0, 10), end: sunday.toISOString().slice(0, 10) };
  }
  throw new AppError('VALIDATION_FAILED', 'period_key must be YYYY-MM or YYYY-Www.', {
    details: { field_errors: [{ field: 'period_key', reason: 'invalid_period' }] },
  });
}

async function retryFailedPack(
  tx: PoolClient,
  identity: NormalizedIdentity,
  body: { cadence_code: 9641 | 9642; period_key: string },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  requireRoles(identity, PACK_RETRY_ROLES);
  const jobName = body.cadence_code === 9641 ? 'weekly_mis_pack' : 'monthly_mis_pack';
  const latest = await tx.query<{ ok: boolean | null }>(
    `SELECT ok FROM tvastar.job_run WHERE job_name = $1 ORDER BY started_at DESC, id DESC LIMIT 1`,
    [jobName],
  );
  if (latest.rows[0]?.ok !== false) throw blocked('latest_job_not_failed', 'job_run', jobName);
  const range = periodRange(body.period_key);
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.mis_pack_snapshot (
       cadence_code, period_key, period_start, period_end, metrics_json, narrative_markdown
     ) VALUES ($1::smallint, $2, $3::date, $4::date, $5::jsonb, $6)
     ON CONFLICT (cadence_code, period_start, period_end) DO NOTHING
     RETURNING id::text AS id`,
    [
      body.cadence_code,
      body.period_key,
      range.start,
      range.end,
      JSON.stringify({ green_count: 0, amber_count: 0, red_count: 0 }),
      'Retry after failed scheduled run.',
    ],
  );
  let snapshotId = inserted.rows[0]?.id ?? null;
  if (!snapshotId) {
    const existing = await tx.query<{ id: string }>(
      `SELECT id::text AS id FROM tvastar.mis_pack_snapshot
       WHERE cadence_code = $1::smallint AND period_start = $2::date AND period_end = $3::date`,
      [body.cadence_code, range.start, range.end],
    );
    snapshotId = existing.rows[0]?.id ?? null;
  }
  if (!snapshotId) throw blocked('snapshot_missing', 'mis_pack_snapshot', body.period_key);
  const auditId = await recordAuditEvent(tx, {
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9981,
    subjectTable: 'mis_pack_snapshot',
    subjectId: snapshotId,
    actorUserId: identity.userId,
    fromCode: 0,
    toCode: body.cadence_code,
    effectiveAt: now,
    delta: { reason_code: 'pack_retry', meta: { cadence_code: body.cadence_code }, row_count: 1 },
  });
  return {
    data: { snapshot_id: snapshotId, cadence_code: body.cadence_code, period_key: body.period_key },
    receipt: receiptOf(auditId, now, 1),
  };
}

async function loadLessons(tx: PoolClient, query: {
  city_id?: string;
  chapter_code?: number;
  element_tag?: string;
  vendor_company_id?: string;
  recurring_only?: boolean;
  reviewed_only?: boolean;
  q?: string;
  cursor?: string;
  limit: number;
}): Promise<{ rows: Row[]; page: { limit: number; has_more: boolean; next_cursor: string | null } }> {
  let cursorId: string | null = null;
  if (query.cursor) {
    const parsed: unknown = JSON.parse(Buffer.from(query.cursor, 'base64url').toString('utf8'));
    cursorId = parsed && typeof parsed === 'object' ? text((parsed as Row)['id']) : null;
    if (!cursorId) {
      throw new AppError('VALIDATION_FAILED', 'Invalid pagination cursor.', {
        details: { field_errors: [{ field: 'cursor', reason: 'malformed_cursor' }] },
      });
    }
  }
  const res = await tx.query<Row>(
    `SELECT l.id::text AS id, l.store_id::text AS store_id, l.chapter_code, l.element_tag,
            l.original_finding_text, l.follow_up_action_text, l.is_recurring, l.replaces_lesson_id::text AS replaces_lesson_id,
            l.reviewed_at, l.version
     FROM tvastar.lesson_learnt l
     JOIN tvastar.store s ON s.id = l.store_id
     WHERE ($1::bigint IS NULL OR l.city_id = $1 OR s.city_id = $1)
       AND ($2::smallint IS NULL OR l.chapter_code = $2)
       AND ($3::text IS NULL OR l.element_tag = $3)
       AND ($4::bigint IS NULL OR l.vendor_company_id = $4)
       AND ($5::boolean IS NOT TRUE OR l.is_recurring = true)
       AND ($6::boolean IS NOT TRUE OR l.reviewed_at IS NOT NULL)
       AND ($7::text IS NULL OR l.original_finding_text ILIKE '%' || $7 || '%' OR l.element_tag ILIKE '%' || $7 || '%')
       AND ($8::bigint IS NULL OR l.id < $8)
     ORDER BY l.id DESC
     LIMIT $9`,
    [
      query.city_id ?? null,
      query.chapter_code ?? null,
      query.element_tag ?? null,
      query.vendor_company_id ?? null,
      query.recurring_only === true,
      query.reviewed_only === true,
      query.q ?? null,
      cursorId,
      query.limit + 1,
    ],
  );
  const hasMore = res.rows.length > query.limit;
  const pageRows = (hasMore ? res.rows.slice(0, query.limit) : res.rows).map((row) => ({
    ...row,
    chapter_code: int(row['chapter_code']),
    version: int(row['version']),
    reviewed_at_utc: iso(row['reviewed_at']),
  }));
  const last: Row | undefined = pageRows[pageRows.length - 1];
  return {
    rows: pageRows,
    page: { limit: query.limit, has_more: hasMore, next_cursor: hasMore && last ? encodeCursor({ id: String(last['id']) }) : null },
  };
}

async function commentLesson(
  tx: PoolClient,
  identity: NormalizedIdentity,
  lessonId: string,
  commentText: string,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  requireRoles(identity, LESSON_READ_ROLES);
  const lesson = await tx.query<{ id: string; store_id: string }>(
    `SELECT l.id::text AS id, l.store_id::text AS store_id
     FROM tvastar.lesson_learnt l
     JOIN tvastar.store s ON s.id = l.store_id
     WHERE l.id = $1::bigint`,
    [lessonId],
  );
  if (!lesson.rows[0]) throw new AppError('NOT_FOUND', 'Lesson was not found.');
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.lesson_comment (lesson_id, author_id, comment_text)
     VALUES ($1::bigint, $2::bigint, $3)
     RETURNING id::text AS id`,
    [lessonId, identity.userId, commentText],
  );
  const commentId = inserted.rows[0]?.id;
  if (!commentId) throw blocked('comment_insert_failed', 'lesson_comment', lessonId);
  const auditId = await recordAuditEvent(tx, {
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9982,
    subjectTable: 'lesson_comment',
    subjectId: commentId,
    storeId: lesson.rows[0].store_id,
    actorUserId: identity.userId,
    fromCode: 0,
    toCode: 9982,
    effectiveAt: now,
    delta: { reason_code: 'lesson_saved', meta: { lesson_id: lessonId } },
  });
  return { data: { comment_id: commentId, lesson_id: lessonId }, receipt: receiptOf(auditId, now, 1) };
}

async function finishLessonReview(
  tx: PoolClient,
  identity: NormalizedIdentity,
  storeId: string,
  body: { lesson_ids: string[]; expected_versions: Record<string, number>; review_note?: string },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  requireRoles(identity, [9003]);
  await assertStoreVisible(tx, storeId);
  const reviewed: string[] = [];
  for (const lessonId of body.lesson_ids) {
    const expected = body.expected_versions[lessonId];
    const cur = await tx.query<{ version: number | string; store_id: string }>(
      `SELECT version, store_id::text AS store_id FROM tvastar.lesson_learnt WHERE id = $1::bigint FOR UPDATE`,
      [lessonId],
    );
    const row = cur.rows[0];
    if (!row || row.store_id !== storeId) throw new AppError('NOT_FOUND', 'Lesson was not found.');
    if (expected === undefined || int(row.version) !== expected) {
      throw buildVersionConflictError({
        currentVersion: int(row.version),
        currentStatusCode: null,
        currentStatusAlias: null,
      });
    }
    await tx.query(
      `UPDATE tvastar.lesson_learnt
       SET reviewed_by = $2::bigint, reviewed_at = $3::timestamptz, updated_by = $2::bigint, updated_at = $3::timestamptz, version = version + 1
       WHERE id = $1::bigint`,
      [lessonId, identity.userId, now.toISOString()],
    );
    reviewed.push(lessonId);
  }
  await tx.query(
    `UPDATE tvastar.store
     SET lessons_reviewed_by = $2::bigint, lessons_reviewed_at = $3::timestamptz, version = version + 1
     WHERE id = $1::bigint`,
    [storeId, identity.userId, now.toISOString()],
  );
  const auditId = await recordAuditEvent(tx, {
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9982,
    subjectTable: 'lesson_learnt',
    subjectId: reviewed[0] ?? storeId,
    storeId,
    actorUserId: identity.userId,
    fromCode: 0,
    toCode: 9982,
    effectiveAt: now,
    delta: { reason_code: 'lesson_saved', row_count: reviewed.length, meta: { store_id: storeId } },
  });
  return { data: { store_id: storeId, reviewed_lesson_ids: reviewed }, receipt: receiptOf(auditId, now, 2) };
}

async function correctLesson(
  tx: PoolClient,
  identity: NormalizedIdentity,
  lessonId: string,
  body: {
    original_finding_text: string;
    follow_up_action_text?: string | null;
    element_tag: string;
    tags?: string[];
    reason: string;
  },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  requireRoles(identity, [9003]);
  const cur = await tx.query<Row>(
    `SELECT id::text AS id, store_id::text AS store_id, chapter_code, city_id::text AS city_id,
            vendor_company_id::text AS vendor_company_id, original_finding_text
     FROM tvastar.lesson_learnt WHERE id = $1::bigint`,
    [lessonId],
  );
  const old = cur.rows[0];
  if (!old) throw new AppError('NOT_FOUND', 'Lesson was not found.');
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.lesson_learnt (
       store_id, chapter_code, element_tag, city_id, vendor_company_id, original_finding_text,
       follow_up_action_text, tags, replaces_lesson_id, captured_by
     ) VALUES (
       $1::bigint, $2::smallint, $3, $4::bigint, $5::bigint, $6, $7, $8::text[], $9::bigint, $10::bigint
     ) RETURNING id::text AS id`,
    [
      old['store_id'],
      int(old['chapter_code']),
      body.element_tag,
      old['city_id'],
      old['vendor_company_id'],
      body.original_finding_text,
      body.follow_up_action_text ?? null,
      body.tags ?? [],
      lessonId,
      identity.userId,
    ],
  );
  const newId = inserted.rows[0]?.id;
  if (!newId) throw blocked('lesson_insert_failed', 'lesson_learnt', lessonId);
  const unchanged = await tx.query<{ original_finding_text: string }>(
    `SELECT original_finding_text FROM tvastar.lesson_learnt WHERE id = $1::bigint`,
    [lessonId],
  );
  if (unchanged.rows[0]?.original_finding_text !== old['original_finding_text']) {
    throw blocked('finding_mutated', 'lesson_learnt', lessonId);
  }
  const auditId = await recordAuditEvent(tx, {
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9982,
    subjectTable: 'lesson_learnt',
    subjectId: newId,
    storeId: String(old['store_id']),
    actorUserId: identity.userId,
    fromCode: 0,
    toCode: 9982,
    effectiveAt: now,
    delta: { reason_code: 'lesson_saved', meta: { replaces_lesson_id: lessonId, lesson_id: newId } },
  });
  return {
    data: { lesson_id: newId, replaces_lesson_id: lessonId, original_finding_kept: true },
    receipt: receiptOf(auditId, now, 1),
  };
}

async function requestLessonSourceCorrection(
  tx: PoolClient,
  identity: NormalizedIdentity,
  lessonId: string,
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  requireRoles(identity, LESSON_READ_ROLES);
  const lesson = await tx.query<{ store_id: string; pm_user_id: string | null }>(
    `SELECT l.store_id::text AS store_id, s.pm_user_id::text AS pm_user_id
     FROM tvastar.lesson_learnt l
     JOIN tvastar.store s ON s.id = l.store_id
     WHERE l.id = $1::bigint`,
    [lessonId],
  );
  const row = lesson.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Lesson was not found.');
  if (!row.pm_user_id) throw blocked('no_pm', 'store', row.store_id);
  const due = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const task = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.task (
       store_id, step_key, subject_table, subject_id, target_screen_id, owner_user_id, original_owner_user_id, status_code, due_at
     ) VALUES ($1::bigint, 'lesson_source_fix', 'lesson_learnt', $2, 's_x_views_lessons', $3::bigint, $3::bigint, 8310, $4::timestamptz)
     RETURNING id::text AS id`,
    [row.store_id, lessonId, row.pm_user_id, due.toISOString()],
  );
  const taskId = task.rows[0]?.id;
  if (!taskId) throw blocked('task_insert_failed', 'task', lessonId);
  const auditId = await recordAuditEvent(tx, {
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9982,
    subjectTable: 'task',
    subjectId: taskId,
    storeId: row.store_id,
    actorUserId: identity.userId,
    fromCode: 0,
    toCode: 8310,
    effectiveAt: now,
    delta: { reason_code: 'lesson_saved', meta: { lesson_id: lessonId, correction_task_id: taskId } },
  });
  return { data: { task_id: taskId, lesson_id: lessonId, due_at_utc: due.toISOString() }, receipt: receiptOf(auditId, now, 1) };
}

async function loadInsights(tx: PoolClient, identity: NormalizedIdentity, now: Date): Promise<Row> {
  const soon = new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString();
  const tasks = await tx.query<Row>(
    `SELECT t.id::text AS task_id, t.store_id::text AS store_id, t.step_key, t.due_at
     FROM tvastar.task t
     JOIN tvastar.store s ON s.id = t.store_id
     WHERE t.status_code IN (8310, 8320)
       AND t.due_at IS NOT NULL
       AND t.due_at >= $1::timestamptz
       AND t.due_at <= $2::timestamptz
       AND s.status_code NOT IN (1008, 1009)
     ORDER BY t.due_at ASC
     LIMIT 50`,
    [now.toISOString(), soon],
  );
  const data: Row = {
    miss_ahead: tasks.rows.map((row) => ({
      task_id: row['task_id'],
      store_id: row['store_id'],
      step_key: row['step_key'],
      due_at_utc: iso(row['due_at']),
    })),
  };
  if (hasAnyRole(identity, [9003])) {
    const disputes = await tx.query<Row>(
      `SELECT d.id::text AS dispute_id, d.store_id::text AS store_id, d.status_code, d.version, d.audit_event_id::text AS audit_event_id
       FROM tvastar.event_dispute d
       JOIN tvastar.store s ON s.id = d.store_id
       WHERE d.status_code = 7610
       ORDER BY d.reported_at DESC
       LIMIT 50`,
    );
    data['disputes'] = disputes.rows.map((row) => ({
      dispute_id: row['dispute_id'],
      store_id: row['store_id'],
      status_code: int(row['status_code']),
      version: int(row['version']),
      audit_event_id: row['audit_event_id'],
    }));
  }
  return data;
}

async function decideDispute(
  tx: PoolClient,
  identity: NormalizedIdentity,
  disputeId: string,
  body: { to_code: 7620 | 7630; expected_version: number; reason: string; assign_to_user_id?: string | null },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  requireRoles(identity, DISPUTE_DECIDE_ROLES);
  const cur = await tx.query<Row>(
    `SELECT id::text AS id, store_id::text AS store_id, audit_event_id::text AS audit_event_id,
            status_code, version, reported_by::text AS reported_by
     FROM tvastar.event_dispute WHERE id = $1::bigint FOR UPDATE`,
    [disputeId],
  );
  const row = cur.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Dispute was not found.');
  const version = int(row['version']);
  const status = int(row['status_code']);
  if (version !== body.expected_version) {
    throw buildVersionConflictError({
      currentVersion: version,
      currentStatusCode: status,
      currentStatusAlias: await fetchStateAlias(tx, status),
    });
  }
  if (status !== 7610) {
    throw new AppError('ILLEGAL_TRANSITION', 'Dispute is not open.', {
      details: {
        conflict: {
          current_version: version,
          current_status_code: status,
          current_status_alias: await fetchStateAlias(tx, status),
          allowed_to_codes: [],
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }
  const before = await tx.query<{ delta_json: unknown }>(
    `SELECT delta_json FROM tvastar.audit_event WHERE id = $1::bigint`,
    [row['audit_event_id']],
  );
  const beforeDelta = JSON.stringify(before.rows[0]?.delta_json ?? null);
  let correctionTaskId: string | null = null;
  if (body.to_code === 7620) {
    const pm = await tx.query<{ pm_user_id: string | null }>(
      `SELECT pm_user_id::text AS pm_user_id FROM tvastar.store WHERE id = $1::bigint`,
      [row['store_id']],
    );
    const owner = body.assign_to_user_id ?? pm.rows[0]?.pm_user_id ?? String(row['reported_by']);
    const task = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.task (
         store_id, step_key, subject_table, subject_id, target_screen_id, owner_user_id, original_owner_user_id, status_code, due_at
       ) VALUES ($1::bigint, 'dispute_correction', 'event_dispute', $2, 's_x_views_insights', $3::bigint, $3::bigint, 8310, $4::timestamptz)
       RETURNING id::text AS id`,
      [row['store_id'], disputeId, owner, new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString()],
    );
    correctionTaskId = task.rows[0]?.id ?? null;
  }
  const upd = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.event_dispute
     SET status_code = $2::smallint, decided_by = $3::bigint, decided_at = $4::timestamptz,
         decision_note = $5, correction_task_id = $6::bigint, version = version + 1
     WHERE id = $1::bigint
     RETURNING version`,
    [disputeId, body.to_code, identity.userId, now.toISOString(), body.reason, correctionTaskId],
  );
  const after = await tx.query<{ delta_json: unknown }>(
    `SELECT delta_json FROM tvastar.audit_event WHERE id = $1::bigint`,
    [row['audit_event_id']],
  );
  if (JSON.stringify(after.rows[0]?.delta_json ?? null) !== beforeDelta) {
    throw blocked('audit_event_mutated', 'audit_event', String(row['audit_event_id']));
  }
  const auditId = await recordAuditEvent(tx, {
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9911,
    subjectTable: 'event_dispute',
    subjectId: disputeId,
    storeId: String(row['store_id']),
    actorUserId: identity.userId,
    fromCode: 7610,
    toCode: body.to_code,
    effectiveAt: now,
    delta: {
      reason_code: 'dispute_decided',
      meta: { audit_event_id: String(row['audit_event_id']), correction_task_id: correctionTaskId },
      before: { status_code: 7610 },
      after: { status_code: body.to_code },
    },
  });
  return {
    data: {
      id: disputeId,
      status_code: body.to_code,
      status_alias: await fetchStateAlias(tx, body.to_code),
      version: int(upd.rows[0]?.version),
      correction_task_id: correctionTaskId,
    },
    receipt: receiptOf(auditId, now, int(upd.rows[0]?.version)),
  };
}

async function thresholdColor(tx: PoolClient, measureKey: string): Promise<number> {
  const res = await tx.query<{ amber_at: string | null; red_at: string | null }>(
    `SELECT w.amber_at::text AS amber_at, w.red_at::text AS red_at
     FROM tvastar.watched_threshold_row w
     JOIN tvastar.master_version mv ON mv.id = w.master_version_id
     WHERE mv.kind_code = 9702 AND w.measure_key = $1
     ORDER BY mv.effective_from DESC
     LIMIT 1`,
    [measureKey],
  );
  const row = res.rows[0];
  if (!row || (row.amber_at === null && row.red_at === null)) return 8004;
  return 8004;
}

async function loadPmScorecard(tx: PoolClient, query: {
  zone_id?: string;
  city_id?: string;
  cluster_id?: string;
  pm_user_id?: string;
  period?: string;
  from_date?: string;
  to_date?: string;
}, now: Date): Promise<Row> {
  const win = windowOf(query.period, query.from_date, query.to_date, now);
  const res = await tx.query<Row>(
    `WITH pms AS (
       SELECT DISTINCT u.id AS pm_user_id, u.display_name
       FROM tvastar.app_user u
       JOIN tvastar.user_role_grant g ON g.user_id = u.id AND g.role_code = 9002 AND g.revoked_at IS NULL
       WHERE u.active = true AND ($1::bigint IS NULL OR u.id = $1)
     )
     SELECT p.pm_user_id::text AS pm_user_id,
            p.display_name,
            COUNT(s.id)::int AS active_store_count,
            COUNT(s.id) FILTER (WHERE s.go_live_date IS NOT NULL)::int AS live_store_count,
            PERCENTILE_CONT(0.50) WITHIN GROUP (
              ORDER BY ((s.go_live_date - (s.created_at AT TIME ZONE 'Asia/Kolkata')::date))::float8
            ) FILTER (WHERE s.go_live_date IS NOT NULL) AS p50_open_days,
            PERCENTILE_CONT(0.90) WITHIN GROUP (
              ORDER BY ((s.go_live_date - (s.created_at AT TIME ZONE 'Asia/Kolkata')::date))::float8
            ) FILTER (WHERE s.go_live_date IS NOT NULL) AS p90_open_days,
            COUNT(s.id) FILTER (WHERE s.go_live_date IS NOT NULL)::int AS open_n,
            PERCENTILE_CONT(0.50) WITHIN GROUP (
              ORDER BY ((s.construction_end_date - s.construction_start_date) + 1)::float8
            ) FILTER (
              WHERE s.construction_start_date IS NOT NULL
                AND s.construction_end_date IS NOT NULL
                AND s.construction_end_date >= s.construction_start_date
            ) AS p50_build_days,
            PERCENTILE_CONT(0.90) WITHIN GROUP (
              ORDER BY ((s.construction_end_date - s.construction_start_date) + 1)::float8
            ) FILTER (
              WHERE s.construction_start_date IS NOT NULL
                AND s.construction_end_date IS NOT NULL
                AND s.construction_end_date >= s.construction_start_date
            ) AS p90_build_days
     FROM pms p
     LEFT JOIN tvastar.store s ON s.pm_user_id = p.pm_user_id
       AND NOT s.is_historical_import
       AND ($2::bigint IS NULL OR s.city_id = $2)
       AND ($3::bigint IS NULL OR s.cluster_id = $3)
       AND ($4::bigint IS NULL OR EXISTS (SELECT 1 FROM tvastar.city c WHERE c.id = s.city_id AND c.zone_id = $4))
     GROUP BY p.pm_user_id, p.display_name
     ORDER BY p.display_name ASC`,
    [query.pm_user_id ?? null, query.city_id ?? null, query.cluster_id ?? null, query.zone_id ?? null],
  );
  const color = await thresholdColor(tx, 'pm_open_days');
  return {
    period_from: win.fromDate,
    period_to: win.toDate,
    rows: res.rows.map((row) => ({
      pm_user_id: row['pm_user_id'],
      display_name: row['display_name'],
      active_store_count: int(row['active_store_count']),
      live_store_count: int(row['live_store_count']),
      p50_open_days: int(row['open_n']) === 0 ? null : num(row['p50_open_days']),
      p90_open_days: int(row['open_n']) === 0 ? null : num(row['p90_open_days']),
      n: int(row['open_n']),
      p50_build_days: num(row['p50_build_days']),
      p90_build_days: num(row['p90_build_days']),
      currency_code: 'INR',
      color_code: color,
    })),
  };
}

async function loadStakeholderScorecard(tx: PoolClient, query: {
  zone_id?: string;
  city_id?: string;
  cluster_id?: string;
  pm_user_id?: string;
  period?: string;
  from_date?: string;
  to_date?: string;
  role_code?: number;
}, now: Date): Promise<Row> {
  const win = windowOf(query.period, query.from_date, query.to_date, now);
  const res = await tx.query<Row>(
    `WITH approval_agg AS (
       SELECT v.role_code,
              PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY v.response_days::float8) AS p50_approval_days,
              PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY v.response_days::float8) AS p90_approval_days,
              COUNT(*)::int AS approval_n
       FROM tvastar.v_stakeholder_scorecard_turns v
       WHERE v.decided_at >= $1::timestamptz AND v.decided_at < $2::timestamptz
         AND ($3::bigint IS NULL OR v.city_id = $3)
         AND ($4::bigint IS NULL OR v.pm_user_id = $4)
         AND ($5::smallint IS NULL OR v.role_code = $5)
       GROUP BY v.role_code
     ),
     task_rows AS (
       SELECT COALESCE(
                (SELECT usa.role_code
                   FROM tvastar.user_store_assignment usa
                  WHERE usa.user_id = t.original_owner_user_id
                    AND usa.store_id = t.store_id
                    AND usa.assigned_at <= t.created_at
                    AND (usa.revoked_at IS NULL OR usa.revoked_at >= t.created_at)
                  ORDER BY usa.assigned_at ASC
                  LIMIT 1),
                (SELECT urg.role_code
                   FROM tvastar.user_role_grant urg
                  WHERE urg.user_id = t.original_owner_user_id
                    AND urg.granted_at <= t.created_at
                    AND (urg.revoked_at IS NULL OR urg.revoked_at >= t.created_at)
                  ORDER BY urg.granted_at ASC
                  LIMIT 1)
              ) AS role_code,
              (((t.completed_at AT TIME ZONE 'Asia/Kolkata')::date
                - (t.created_at AT TIME ZONE 'Asia/Kolkata')::date))::float8 AS response_days,
              t.due_at,
              (t.due_at IS NOT NULL AND t.completed_at <= t.due_at) AS on_time
       FROM tvastar.task t
       JOIN tvastar.store s ON s.id = t.store_id
       WHERE tvastar.app_can_read_stakeholder_scorecard()
         AND t.status_code = 8330
         AND t.no_limit = false
         AND t.step_key NOT IN ('2.E', '6.E')
         AND t.completed_at IS NOT NULL
         AND t.completed_at >= $1::timestamptz AND t.completed_at < $2::timestamptz
         AND ($3::bigint IS NULL OR s.city_id = $3)
         AND ($4::bigint IS NULL OR s.pm_user_id = $4)
         AND ($6::bigint IS NULL OR s.cluster_id = $6)
     ),
     task_agg AS (
       SELECT tr.role_code,
              PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY tr.response_days) FILTER (WHERE tr.due_at IS NOT NULL) AS p50_task_days,
              PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY tr.response_days) FILTER (WHERE tr.due_at IS NOT NULL) AS p90_task_days,
              COUNT(*) FILTER (WHERE tr.due_at IS NOT NULL)::int AS task_n,
              COUNT(*) FILTER (WHERE tr.on_time)::int AS on_time_count,
              ROUND((COUNT(*) FILTER (WHERE tr.on_time)::numeric * 100.0) / NULLIF(COUNT(*) FILTER (WHERE tr.due_at IS NOT NULL), 0), 1) AS on_time_pct,
              COUNT(*) FILTER (WHERE tr.due_at IS NULL)::int AS missing_input_count
       FROM task_rows tr
       WHERE tr.role_code IS NOT NULL AND ($5::smallint IS NULL OR tr.role_code = $5)
       GROUP BY tr.role_code
     )
     SELECT COALESCE(aa.role_code, ta.role_code) AS role_code,
            sc.alias AS role_alias,
            aa.p50_approval_days,
            aa.p90_approval_days,
            COALESCE(aa.approval_n, 0)::int AS approval_n,
            ta.p50_task_days,
            ta.p90_task_days,
            COALESCE(ta.task_n, 0)::int AS task_n,
            COALESCE(ta.on_time_count, 0)::int AS on_time_count,
            ta.on_time_pct,
            COALESCE(ta.missing_input_count, 0)::int AS missing_input_count
     FROM approval_agg aa
     FULL OUTER JOIN task_agg ta ON ta.role_code = aa.role_code
     JOIN tvastar.state_codes sc ON sc.code = COALESCE(aa.role_code, ta.role_code)
     ORDER BY role_code ASC`,
    [win.fromIso, win.toIso, query.city_id ?? null, query.pm_user_id ?? null, query.role_code ?? null, query.cluster_id ?? null],
  );
  return {
    rows: res.rows.map((row) => ({
      role_code: int(row['role_code']),
      role_alias: row['role_alias'],
      p50_approval_days: num(row['p50_approval_days']),
      p90_approval_days: num(row['p90_approval_days']),
      approval_n: int(row['approval_n']),
      p50_task_days: num(row['p50_task_days']),
      p90_task_days: num(row['p90_task_days']),
      task_n: int(row['task_n']),
      on_time_count: int(row['on_time_count']),
      on_time_pct: num(row['on_time_pct']),
      missing_input_count: int(row['missing_input_count']),
    })),
  };
}

async function loadVendorScorecard(tx: PoolClient, query: { vendor_kind_code?: number; vendor_company_id?: string }): Promise<Row> {
  const res = await tx.query<Row>(
    `SELECT vc.id::text AS vendor_company_id,
            vc.legal_name,
            vc.kind_code,
            PERCENTILE_CONT(0.50) WITHIN GROUP (
              ORDER BY CASE
                WHEN fb.payable_base_paise > 0
                THEN ((fb.billed_base_paise - fb.payable_base_paise)::float8 * 100.0) / fb.payable_base_paise::float8
                ELSE NULL
              END
            ) AS p50_bill_variance_pct,
            PERCENTILE_CONT(0.90) WITHIN GROUP (
              ORDER BY CASE
                WHEN fb.payable_base_paise > 0
                THEN ((fb.billed_base_paise - fb.payable_base_paise)::float8 * 100.0) / fb.payable_base_paise::float8
                ELSE NULL
              END
            ) AS p90_bill_variance_pct,
            COUNT(fb.id) FILTER (WHERE fb.payable_base_paise > 0)::int AS n,
            COALESCE(SUM(fb.billed_base_paise), 0)::bigint AS billed_base_paise,
            COALESCE(SUM(fb.payable_base_paise), 0)::bigint AS payable_base_paise
     FROM tvastar.vendor_company vc
     LEFT JOIN tvastar.final_bill fb ON fb.vendor_company_id = vc.id
     JOIN tvastar.store s ON s.id = fb.store_id
     WHERE vc.active = true
       AND ($1::smallint IS NULL OR vc.kind_code = $1)
       AND ($2::bigint IS NULL OR vc.id = $2)
     GROUP BY vc.id, vc.legal_name, vc.kind_code
     ORDER BY vc.legal_name ASC
     LIMIT 200`,
    [query.vendor_kind_code ?? null, query.vendor_company_id ?? null],
  );
  return {
    rows: res.rows.map((row) => ({
      vendor_company_id: row['vendor_company_id'],
      legal_name: row['legal_name'],
      kind_code: int(row['kind_code']),
      p50_bill_variance_pct: num(row['p50_bill_variance_pct']),
      p90_bill_variance_pct: num(row['p90_bill_variance_pct']),
      n: int(row['n']),
      billed_base_paise: int(row['billed_base_paise']),
      payable_base_paise: int(row['payable_base_paise']),
      currency_code: 'INR',
    })),
  };
}

async function budgetPaused(tx: PoolClient): Promise<boolean> {
  const res = await tx.query<{ budget_paused: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM tvastar.ai_run ar
       WHERE ar.recorded_at >= date_trunc('month', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'
         AND (ar.status_code = 8940 OR ar.error_code = 'AccessDeniedException')
         AND NOT EXISTS (
           SELECT 1 FROM tvastar.ai_run ok_run
           WHERE ok_run.recorded_at > ar.recorded_at AND ok_run.status_code = 8920
         )
     ) AS budget_paused`,
  );
  return res.rows[0]?.budget_paused === true;
}

async function loadKaizen(tx: PoolClient, statusCode: number | undefined, limit: number): Promise<Row> {
  const slow = await tx.query<Row>(
    `SELECT t.step_key AS gate_key,
            PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY
              (((t.completed_at AT TIME ZONE 'Asia/Kolkata')::date - (t.created_at AT TIME ZONE 'Asia/Kolkata')::date))::float8
            ) AS p50_days,
            PERCENTILE_CONT(0.90) WITHIN GROUP (ORDER BY
              (((t.completed_at AT TIME ZONE 'Asia/Kolkata')::date - (t.created_at AT TIME ZONE 'Asia/Kolkata')::date))::float8
            ) AS p90_days,
            COUNT(*)::int AS n
     FROM tvastar.task t
     WHERE t.status_code = 8330
       AND t.no_limit = false
       AND t.step_key NOT IN ('2.E', '6.E')
       AND t.completed_at IS NOT NULL
     GROUP BY t.step_key
     ORDER BY p90_days DESC NULLS LAST
     LIMIT 8`,
  );
  const suggestions = await tx.query<Row>(
    `SELECT ks.id::text AS id, ks.gate_key, ks.title, ks.proposal_text, ks.settings_diff_json,
            ks.status_code, sc.alias AS status_alias, ks.version, ks.applied_master_version_id::text AS applied_master_version_id,
            ks.decided_at
     FROM tvastar.kaizen_suggestion ks
     JOIN tvastar.state_codes sc ON sc.code = ks.status_code
     WHERE ($1::smallint IS NULL OR ks.status_code = $1)
     ORDER BY (ks.status_code = 8101) DESC, ks.proposed_at DESC, ks.id DESC
     LIMIT $2`,
    [statusCode ?? null, limit],
  );
  return {
    ai_budget_paused: await budgetPaused(tx),
    manual_settings_route: '/settings',
    slow_gates: slow.rows.map((row) => ({
      gate_key: row['gate_key'],
      p50_days: num(row['p50_days']),
      p90_days: num(row['p90_days']),
      n: int(row['n']),
    })),
    suggestions: suggestions.rows.map((row) => ({
      id: row['id'],
      gate_key: row['gate_key'],
      title: row['title'],
      proposal_text: row['proposal_text'],
      status_code: int(row['status_code']),
      status_alias: row['status_alias'],
      version: int(row['version']),
      applied_master_version_id: row['applied_master_version_id'],
      decided_at_utc: iso(row['decided_at']),
      has_enough_stores: false,
    })),
  };
}

interface DayLimit {
  step_key: string;
  work_kind_code: number;
  usual_days: number | null;
  max_days: number | null;
  remind_every_days: number | null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

async function insertMaster(
  tx: PoolClient,
  kindCode: number,
  subKey: string,
  userId: string,
  effectiveFrom: string,
): Promise<{ id: string; versionNo: number }> {
  const old = await tx.query<{ id: string; version_no: number | string; effective_from: Date }>(
    `SELECT id::text AS id, version_no, effective_from
     FROM tvastar.master_version
     WHERE kind_code = $1::smallint AND sub_key = $2
     ORDER BY version_no DESC
     LIMIT 1`,
    [kindCode, subKey],
  );
  const previous = old.rows[0];
  const versionNo = previous ? int(previous.version_no) + 1 : 1;
  const floor = previous ? new Date(new Date(previous.effective_from).getTime() + 1000).toISOString() : effectiveFrom;
  const effective = effectiveFrom > floor ? effectiveFrom : floor;
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.master_version (
       kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason, replaces_version_id, changed_by
     ) VALUES ($1::smallint, $2, $3::int, 9016, $4::timestamptz, 'kaizen_apply', $5::bigint, $6::bigint)
     RETURNING id::text AS id`,
    [kindCode, subKey, versionNo, effective, previous?.id ?? null, userId],
  );
  const id = inserted.rows[0]?.id;
  if (!id) throw blocked('master_insert_failed', 'master_version', String(kindCode));
  return { id, versionNo };
}

async function applyDayLimits(tx: PoolClient, patches: readonly unknown[], userId: string, effectiveFrom: string): Promise<string> {
  const old = await tx.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.master_version
     WHERE kind_code = 9701 AND sub_key = ''
     ORDER BY version_no DESC LIMIT 1`,
  );
  const oldId = old.rows[0]?.id;
  if (!oldId) throw blocked('no_day_limits_version', 'master_version', null);
  const existing = await tx.query<DayLimit>(
    `SELECT step_key, work_kind_code, usual_days, max_days, remind_every_days
     FROM tvastar.day_limit_row WHERE master_version_id = $1::bigint`,
    [oldId],
  );
  const map = new Map<string, DayLimit>();
  for (const row of existing.rows) {
    map.set(row.step_key, {
      step_key: row.step_key,
      work_kind_code: int(row.work_kind_code),
      usual_days: intOrNull(row.usual_days),
      max_days: intOrNull(row.max_days),
      remind_every_days: intOrNull(row.remind_every_days),
    });
  }
  for (const patch of patches) {
    const rec = asRecord(patch);
    const step = rec ? text(rec['step_key']) : null;
    if (!rec || !step) {
      throw new AppError('VALIDATION_FAILED', 'day_limit_rows entry needs step_key.', {
        details: { field_errors: [{ field: 'day_limit_rows', reason: 'invalid' }] },
      });
    }
    const prev = map.get(step);
    const work = rec['work_kind_code'] === undefined ? prev?.work_kind_code ?? 9410 : int(rec['work_kind_code']);
    if (work !== 9410 && work !== 9420 && work !== 9430) {
      throw new AppError('VALIDATION_FAILED', 'work_kind_code is not a day-limit kind.', {
        details: { field_errors: [{ field: 'work_kind_code', reason: 'invalid' }] },
      });
    }
    map.set(step, {
      step_key: step,
      work_kind_code: work,
      usual_days: rec['usual_days'] === undefined ? prev?.usual_days ?? null : intOrNull(rec['usual_days']),
      max_days: rec['max_days'] === undefined ? prev?.max_days ?? null : intOrNull(rec['max_days']),
      remind_every_days: rec['remind_every_days'] === undefined ? prev?.remind_every_days ?? null : intOrNull(rec['remind_every_days']),
    });
  }
  const created = await insertMaster(tx, 9701, '', userId, effectiveFrom);
  for (const row of map.values()) {
    await tx.query(
      `INSERT INTO tvastar.day_limit_row (master_version_id, step_key, work_kind_code, usual_days, max_days, remind_every_days)
       VALUES ($1::bigint, $2, $3::smallint, $4::smallint, $5::smallint, $6::smallint)`,
      [created.id, row.step_key, row.work_kind_code, row.usual_days, row.max_days, row.remind_every_days],
    );
  }
  return created.id;
}

async function decideKaizen(
  tx: PoolClient,
  identity: NormalizedIdentity,
  suggestionId: string,
  body: { to_code: 8102 | 8103; expected_version: number; reason?: string; effective_from_utc?: string },
  now: Date,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  requireRoles(identity, KAIZEN_DECIDE_ROLES);
  if (body.to_code === 8103 && (body.reason ?? '').trim().length < 5) {
    throw new AppError('VALIDATION_FAILED', 'A decline needs a reason.', {
      details: { field_errors: [{ field: 'reason', reason: 'required' }] },
    });
  }
  const cur = await tx.query<Row>(
    `SELECT id::text AS id, status_code, version, settings_diff_json
     FROM tvastar.kaizen_suggestion WHERE id = $1::bigint FOR UPDATE`,
    [suggestionId],
  );
  const row = cur.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Suggestion was not found.');
  const version = int(row['version']);
  const status = int(row['status_code']);
  if (version !== body.expected_version) {
    throw buildVersionConflictError({
      currentVersion: version,
      currentStatusCode: status,
      currentStatusAlias: await fetchStateAlias(tx, status),
    });
  }
  if (status !== 8101) {
    throw new AppError('ILLEGAL_TRANSITION', 'Suggestion is not pending.', {
      details: {
        conflict: {
          current_version: version,
          current_status_code: status,
          current_status_alias: await fetchStateAlias(tx, status),
          allowed_to_codes: [],
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }
  let appliedId: string | null = null;
  if (body.to_code === 8102) {
    const diff = asRecord(row['settings_diff_json']) ?? {};
    for (const key of Object.keys(diff)) {
      if (!DIFF_KEYS.includes(key as (typeof DIFF_KEYS)[number])) {
        throw new AppError('VALIDATION_FAILED', 'settings_diff_json contains a key that cannot be applied.', {
          details: { field_errors: [{ field: key, reason: 'not_allow_listed' }] },
        });
      }
    }
    if (body.effective_from_utc !== undefined) {
      const parsedEffMs = Date.parse(body.effective_from_utc);
      if (Number.isNaN(parsedEffMs) || parsedEffMs < now.getTime() - 60_000) {
        throw new AppError('VALIDATION_FAILED', 'effective_from_utc must not be in the past (prospective only, DM-W336/DM-W342).', {
          details: { field_errors: [{ field: 'effective_from_utc', reason: 'must_be_prospective' }] },
        });
      }
    }
    const effective = body.effective_from_utc ?? now.toISOString();
    const dayPatches = Array.isArray(diff['day_limit_rows']) ? diff['day_limit_rows'] : [];
    appliedId = await applyDayLimits(tx, dayPatches, identity.userId, effective);
    if (Array.isArray(diff['watched_threshold_rows']) || Array.isArray(diff['house_rule_rows'])) {
      if (Array.isArray(diff['watched_threshold_rows'])) {
        const mv = await insertMaster(tx, 9702, '', identity.userId, effective);
        const old = await tx.query<Row>(
          `SELECT measure_key, amber_at, red_at, unit
           FROM tvastar.watched_threshold_row w
           JOIN tvastar.master_version mv ON mv.id = w.master_version_id
           WHERE mv.kind_code = 9702
             AND mv.id = (SELECT id FROM tvastar.master_version WHERE kind_code = 9702 ORDER BY version_no DESC OFFSET 1 LIMIT 1)`,
        );
        const map = new Map<string, Row>();
        for (const item of old.rows) map.set(String(item['measure_key']), item);
        for (const patch of diff['watched_threshold_rows']) {
          const rec = asRecord(patch);
          if (!rec || !text(rec['measure_key'])) continue;
          map.set(String(rec['measure_key']), { ...map.get(String(rec['measure_key'])), ...rec });
        }
        for (const item of map.values()) {
          await tx.query(
            `INSERT INTO tvastar.watched_threshold_row (master_version_id, measure_key, amber_at, red_at, unit)
             VALUES ($1::bigint, $2, $3::numeric, $4::numeric, $5)`,
            [mv.id, item['measure_key'], item['amber_at'] ?? null, item['red_at'] ?? null, item['unit'] ?? 'count'],
          );
        }
      }
    }
    await recordAuditEvent(tx, {
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9912,
      subjectTable: 'master_version',
      subjectId: appliedId,
      actorUserId: identity.userId,
      fromCode: 0,
      toCode: 9701,
      effectiveAt: now,
      delta: { reason_code: 'kaizen_applied', meta: { applied_master_version_id: appliedId, kind_code: 9701 } },
    });
    const heads = await roleUsers(tx, 9003);
    await notify(tx, heads, `kaizen-apply:${suggestionId}`, null, 'X.4', 's_x_views_insights_kaizen', 9525, {
      suggestion_id: suggestionId,
      applied_master_version_id: appliedId,
    });
  }
  const upd = await tx.query<{ version: number | string }>(
    `UPDATE tvastar.kaizen_suggestion
     SET status_code = $2::smallint,
         decided_by = $3::bigint,
         decided_at = $4::timestamptz,
         decision_note = $5,
         applied_master_version_id = $6::bigint,
         version = version + 1
     WHERE id = $1::bigint
     RETURNING version`,
    [suggestionId, body.to_code, identity.userId, now.toISOString(), body.reason ?? null, appliedId],
  );
  await tx.query(
    `UPDATE tvastar.task
     SET status_code = 8330, completed_at = $2::timestamptz, completed_by = $3::bigint, version = version + 1
     WHERE step_key = 'X.4'
       AND status_code IN (8310, 8320)
       AND subject_table = 'kaizen_suggestion'
       AND subject_id = $1`,
    [suggestionId, now.toISOString(), identity.userId],
  );
  const auditId = await recordAuditEvent(tx, {
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9983,
    subjectTable: 'kaizen_suggestion',
    subjectId: suggestionId,
    actorUserId: identity.userId,
    fromCode: 8101,
    toCode: body.to_code,
    effectiveAt: now,
    delta: {
      reason_code: body.to_code === 8102 ? 'kaizen_applied' : 'kaizen_declined',
      meta: { applied_master_version_id: appliedId },
    },
  });
  return {
    data: {
      id: suggestionId,
      status_code: body.to_code,
      status_alias: await fetchStateAlias(tx, body.to_code),
      version: int(upd.rows[0]?.version),
      allowed_next_codes: [],
      applied_master_version_id: appliedId,
      decided_at_utc: now.toISOString(),
    },
    receipt: receiptOf(auditId, now, int(upd.rows[0]?.version)),
  };
}

async function gate(req: FastifyRequest, deps: ModuleDeps): Promise<NormalizedIdentity> {
  await deps.authenticate?.(req);
  return resolveRequestIdentity(req, deps);
}

function sendCsv(req: FastifyRequest, reply: FastifyReply, csv: string, now: Date): FastifyReply {
  applyStandardHeaders(req, reply, { serverTime: now });
  reply.header('Content-Type', 'text/csv; charset=utf-8');
  reply.header('Content-Disposition', 'attachment; filename="assets.csv"');
  reply.header('Cache-Control', 'no-store');
  reply.code(200);
  return reply.send(csv);
}

const VIEWS_ROUTES_REGISTERED = Symbol.for('tvastar.routes.views');

export async function registerViewsRoutes(app: FastifyInstance, deps: ModuleDeps): Promise<void> {
  const bag = app as unknown as Record<symbol, boolean>;
  if (bag[VIEWS_ROUTES_REGISTERED]) return;
  bag[VIEWS_ROUTES_REGISTERED] = true;
  app.get('/api/v1/views/vendors', async (req, reply) => {
    const identity = await gate(req, deps);
    requireRoles(identity, VENDOR_VIEW_ROLES);
    const query = parseStrict(VendorListQuerySchema, req.query);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => loadVendorList(tx, query, now));
    return replyList(req, reply, data.rows, data.page, { serverTime: now });
  });

  app.get('/api/v1/views/vendors/:vendorCompanyId', async (req, reply) => {
    const identity = await gate(req, deps);
    requireRoles(identity, VENDOR_VIEW_ROLES);
    const vendorCompanyId = requireId(String((req.params as { vendorCompanyId?: string }).vendorCompanyId ?? ''), 'vendorCompanyId');
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => loadVendorDetail(tx, vendorCompanyId));
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.get('/api/v1/views/procurement', async (req, reply) => {
    const identity = await gate(req, deps);
    requireRoles(identity, PROCUREMENT_VIEW_ROLES);
    const query = parseStrict(ProcurementViewQuerySchema, req.query);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => loadProcurement(tx, query.section));
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.post('/api/v1/views/procurement/disagreements', async (req, reply) => {
    await deps.authenticate?.(req);
    const body = parseStrict(NoteProcurementDisagreementBodySchema, req.body);
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/views/procurement/disagreements',
      parsedBody: body,
    }, (tx, identity, now) => noteDisagreement(tx, identity, body, now));
  });

  app.post('/api/v1/views/procurement/cause-and-fix', async (req, reply) => {
    await deps.authenticate?.(req);
    const body = parseStrict(RecordCauseAndFixBodySchema, req.body);
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/views/procurement/cause-and-fix',
      parsedBody: body,
    }, (tx, identity, now) => causeAndFix(tx, identity, body, now));
  });

  app.get('/api/v1/views/fm', async (req, reply) => {
    const identity = await gate(req, deps);
    requireRoles(identity, FM_VIEW_ROLES);
    parseStrict(FmViewQuerySchema, req.query);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => loadFmView(tx));
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.get('/api/v1/views/assets/export', async (req, reply) => {
    const identity = await gate(req, deps);
    requireRoles(identity, ASSET_VIEW_ROLES);
    const query = parseStrict(AssetExportQuerySchema, req.query);
    const now = nowOf(deps);
    const csv = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => exportAssets(tx, identity, query, now));
    return sendCsv(req, reply, csv, now);
  });

  app.get('/api/v1/views/assets', async (req, reply) => {
    const identity = await gate(req, deps);
    requireRoles(identity, ASSET_VIEW_ROLES);
    const query = parseStrict(AssetListQuerySchema, req.query);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => loadAssets(tx, query));
    return replyList(req, reply, data.rows, data.page, { serverTime: now });
  });

  app.get('/api/v1/views/assets/:assetId/history', async (req, reply) => {
    const identity = await gate(req, deps);
    requireRoles(identity, ASSET_VIEW_ROLES);
    const assetId = requireId(String((req.params as { assetId?: string }).assetId ?? ''), 'assetId');
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => loadAssetHistory(tx, assetId, identity));
    return replySuccess(req, reply, data, { serverTime: now });
  });

  const handleListPacks = async (req: FastifyRequest, reply: FastifyReply) => {
    const identity = await gate(req, deps);
    const query = parseStrict(PackListQuerySchema, req.query);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => loadPacks(tx, identity, query));
    return replySuccess(req, reply, data, { serverTime: now });
  };
  app.get('/api/v1/reports/packs', handleListPacks);
  // Alias: same handler under the /views URL family.
  app.get('/api/v1/views/packs', handleListPacks);

  app.post('/api/v1/reports/packs/membership-requests', async (req, reply) => {
    await deps.authenticate?.(req);
    const body = parseStrict(PackMembershipRequestBodySchema, req.body);
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/reports/packs/membership-requests',
      parsedBody: body,
    }, (tx, identity, now) => requestPackMembership(tx, identity, body, now));
  });

  app.post('/api/v1/reports/packs/retry-failed', async (req, reply) => {
    await deps.authenticate?.(req);
    const body = parseStrict(PackRetryBodySchema, req.body);
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/reports/packs/retry-failed',
      parsedBody: body,
    }, (tx, identity, now) => retryFailedPack(tx, identity, body, now));
  });

  app.get('/api/v1/reports/lessons', async (req, reply) => {
    const identity = await gate(req, deps);
    requireRoles(identity, LESSON_READ_ROLES);
    const query = parseStrict(LessonListQuerySchema, req.query);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => loadLessons(tx, query));
    return replyList(req, reply, data.rows, data.page, { serverTime: now });
  });

  app.post('/api/v1/reports/lessons/stores/:storeId/finish-review', async (req, reply) => {
    await deps.authenticate?.(req);
    const body = parseStrict(FinishLessonReviewBodySchema, req.body);
    const storeId = requireId(String((req.params as { storeId?: string }).storeId ?? ''), 'storeId');
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/reports/lessons/stores/:storeId/finish-review',
      parsedBody: body,
    }, (tx, identity, now) => finishLessonReview(tx, identity, storeId, body, now));
  });

  app.post('/api/v1/reports/lessons/:lessonId/comments', async (req, reply) => {
    await deps.authenticate?.(req);
    const body = parseStrict(LessonCommentBodySchema, req.body);
    const lessonId = requireId(String((req.params as { lessonId?: string }).lessonId ?? ''), 'lessonId');
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/reports/lessons/:lessonId/comments',
      parsedBody: body,
    }, (tx, identity, now) => commentLesson(tx, identity, lessonId, body.comment_text, now));
  });

  app.post('/api/v1/reports/lessons/:lessonId/correct', async (req, reply) => {
    await deps.authenticate?.(req);
    const body = parseStrict(CorrectLessonBodySchema, req.body);
    const lessonId = requireId(String((req.params as { lessonId?: string }).lessonId ?? ''), 'lessonId');
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/reports/lessons/:lessonId/correct',
      parsedBody: body,
    }, (tx, identity, now) => correctLesson(tx, identity, lessonId, body, now));
  });

  app.post('/api/v1/reports/lessons/:lessonId/request-source-correction', async (req, reply) => {
    await deps.authenticate?.(req);
    parseStrict(LessonSourceCorrectionBodySchema, req.body);
    const lessonId = requireId(String((req.params as { lessonId?: string }).lessonId ?? ''), 'lessonId');
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/reports/lessons/:lessonId/request-source-correction',
      parsedBody: req.body,
    }, (tx, identity, now) => requestLessonSourceCorrection(tx, identity, lessonId, now));
  });

  const handleInsights = async (req: FastifyRequest, reply: FastifyReply) => {
    const identity = await gate(req, deps);
    requireRoles(identity, INSIGHTS_HUB_ROLES);
    parseStrict(InsightsQuerySchema, req.query);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => loadInsights(tx, identity, now));
    return replySuccess(req, reply, data, { serverTime: now });
  };
  app.get('/api/v1/insights', handleInsights);
  // Alias: same handler under the /views URL family.
  app.get('/api/v1/views/insights', handleInsights);

  app.post('/api/v1/insights/disputes/:disputeId/transitions', async (req, reply) => {
    await deps.authenticate?.(req);
    const body = parseStrict(DecideDisputeBodySchema, req.body);
    const disputeId = requireId(String((req.params as { disputeId?: string }).disputeId ?? ''), 'disputeId');
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/insights/disputes/:disputeId/transitions',
      parsedBody: body,
    }, (tx, identity, now) => decideDispute(tx, identity, disputeId, body, now));
  });

  app.get('/api/v1/insights/pm', async (req, reply) => {
    const identity = await gate(req, deps);
    requireRoles(identity, SCORECARD_ROLES);
    const query = parseStrict(PmScorecardQuerySchema, req.query);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => loadPmScorecard(tx, query, now));
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.get('/api/v1/insights/stakeholders', async (req, reply) => {
    const identity = await gate(req, deps);
    requireRoles(identity, SCORECARD_ROLES);
    const query = parseStrict(StakeholderScorecardQuerySchema, req.query);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => loadStakeholderScorecard(tx, query, now));
    return replySuccess(req, reply, data, { serverTime: now });
  });

  app.get('/api/v1/insights/vendors', async (req, reply) => {
    const identity = await gate(req, deps);
    requireRoles(identity, VENDOR_SCORECARD_ROLES);
    const query = parseStrict(VendorScorecardQuerySchema, req.query);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => loadVendorScorecard(tx, query));
    return replySuccess(req, reply, data, { serverTime: now });
  });

  const handleListKaizen = async (req: FastifyRequest, reply: FastifyReply) => {
    const identity = await gate(req, deps);
    requireRoles(identity, KAIZEN_READ_ROLES);
    const query = parseStrict(KaizenListQuerySchema, req.query);
    const now = nowOf(deps);
    const data = await withRlsTx(deps.pool, toRlsScope(identity), (tx) => loadKaizen(tx, query.status_code, query.limit));
    return replySuccess(req, reply, data, { serverTime: now });
  };
  app.get('/api/v1/insights/kaizen', handleListKaizen);
  // Alias: same handler under the /views URL family.
  app.get('/api/v1/views/kaizen', handleListKaizen);

  app.post('/api/v1/insights/kaizen/:suggestionId/transitions', async (req, reply) => {
    await deps.authenticate?.(req);
    const body = parseStrict(DecideKaizenBodySchema, req.body);
    const suggestionId = requireId(String((req.params as { suggestionId?: string }).suggestionId ?? ''), 'suggestionId');
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST',
      routePath: '/api/v1/insights/kaizen/:suggestionId/transitions',
      parsedBody: body,
    }, (tx, identity, now) => decideKaizen(tx, identity, suggestionId, body, now));
  });
}
