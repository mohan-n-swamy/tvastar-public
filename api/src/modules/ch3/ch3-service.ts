// rigor: small (leaf worker under repo-root .rigor.md)
import { createHash } from 'node:crypto';
import type { PoolClient } from 'pg';
import {
  AppError,
  PAYMENT_KIND,
  ROLE_CODE,
  STORE_STATUS,
  addCalendarDays,
  divRoundHalfUp,
  indiaDateFromInstant,
  multiplyQtyRatePaise,
  parseUploadedPoWorkbook,
  type WriteReceipt,
} from '@tvastar/core';
import {
  AUDIT_ORIGIN_CODE,
  executeStateTransition,
  recordAuditEvent,
  type AuditDelta,
} from '@tvastar/db';
import {
  buildVersionConflictError,
  fetchStateAlias,
  mapTransitionErrorToAppError,
  type NormalizedIdentity,
  type WriteExecutionResult,
} from '../shell/store-spine-service.js';

const ESTIMATE_SCREEN = 's_ch3_estimate';
const PROC_SCREEN = 's_ch3_proc_tracker';
const PO_SCREEN = 's_ch3_po_metadata';
const BUDGET_SCREEN = 's_ch3_budget';

const ACTION_PREPARE = 'ch3.est.prepare_submit';
const ACTION_NO_RC = 'ch3.est.price_no_rc';
const ACTION_CAPEX = 'ch3.est.capex_decide';
const ACTION_PASS = 'ch3.po.pass_reqs';
const ACTION_UPLOAD = 'ch3.po.upload_excel';
const ACTION_CANCEL = 'ch3.po.cancel';
const ACTION_ADV_ADJ = 'ch3.po.adv_adjusted';
const ACTION_ADV_RECORD = 'ch3.adv.record';
const ACTION_PASS_FIN = 'ch2.gc_pi.pass_fin';

const GUARD_PRICED = 'boq_lines_priced_and_no_rc_cleared';
const GUARD_SUBMIT = 'estimate_all_lines_priced_and_not_frozen';
const GUARD_CAPEX = 'capex_approver_matches_threshold_and_not_frozen';
const GUARD_PASS = 'store_estimate_3003_or_upkeep';
const GUARD_PO = 'po_excel_parsed_and_confirmed';
const GUARD_ADVANCE = 'advance_paid_zero_or_ch2_credited';
const GUARD_PI = 'pm_or_finance_passes_pi_to_finance_tracker';
const GUARD_CANCEL = 'procurement_cancel_with_reason';

const CAPEX_KIND = 9776;
const HANDOFF_CH3 = 9798;
const HANDOFF_GC = 9797;
const HANDOFF_QUEUED = 8810;
const HANDOFF_PAID = 8830;
const PI_UPLOADED = 2102;
const PI_PASSED = 2103;
const PI_PAID = 2104;
const PO_REQUESTED = 3101;
const PO_CONFIRMED = 3102;
const PO_PAID = 3103;
const PO_CANCELLED = 3104;
const EST_DRAFT = 3001;
const EST_SUBMITTED = 3002;
const EST_APPROVED = 3003;
const EST_RETURNED = 3004;
const EST_REJECTED = 3005;
const TASK_OPEN = 8310;
const TASK_DONE = 8330;
const PARSER_DET = 9810;
const DOC_CONFIRMED = 8730;
const ARTIFACT_PO = 9319;
const ARTIFACT_PI = 9320;
const CAPTURE_UPLOAD = 9302;
const AUDIT_ESTIMATE = 9939;
const AUDIT_PO = 9940;
const AUDIT_PARSE = 9917;
const AUDIT_HANDOFF = 9918;
const AUDIT_APPROVAL = 9916;
const TURN_APPROVED = 1102;
const TURN_RETURNED = 1103;
const TURN_REJECTED = 1105;
const CH2_GC_PAISE = 60_000_000;

/** Deterministic parser could not read the sheet. Route answers 202 and the transaction rolls back. */
export class PoExcelLayoutFallback extends Error {
  readonly parserKindCode: number;
  readonly featureKindCode: number;

  constructor(parserKindCode: number, featureKindCode: number) {
    super('needs_ai_layout_fallback');
    this.name = 'PoExcelLayoutFallback';
    this.parserKindCode = parserKindCode;
    this.featureKindCode = featureKindCode;
  }
}
const FROZEN_STORE = new Set<number>([
  STORE_STATUS.FROZEN_BY_HARD_BLOCKER,
  STORE_STATUS.CANCELLED,
  STORE_STATUS.CLOSED,
]);

export interface PriceBoqInput {
  readonly boq_version_no: number;
  readonly preserve_pm_overrides: boolean;
}

export interface NoRcLineInput {
  readonly store_boq_line_id: string;
  readonly rate_paise: number;
  readonly tax_bp?: number;
}

export interface EstimateTransitionInput {
  readonly to_code: number;
  readonly expected_version: number;
  readonly reason?: string;
  readonly point_text?: string;
}

export interface FixedPackageInput {
  readonly po_type_code: number;
  readonly package_label: string;
  readonly base_amount_paise: number;
  readonly tax_paise: number;
  readonly vendor_company_id?: string;
}

export interface PassRequirementsInput {
  readonly po_type_code: number;
  readonly vendor_company_id?: string;
}

export interface ConfirmPoExcelInput {
  readonly uploaded_po_id: string;
  readonly csv_text: string;
  readonly filename: string;
  readonly vendor_company_id: string;
  readonly po_number?: string;
}

export interface ConfirmAdvancePiInput {
  readonly pi_number: string;
  readonly pi_amount_paise: number;
  readonly tax_paise: number;
  readonly is_zero_advance: boolean;
}

export interface UploadedPoTransitionInput {
  readonly to_code?: number;
  readonly expected_version: number;
  readonly mode?: 'utr_paid' | 'ch2_gc_credit' | 'advance_adjusted';
  readonly utr_ref?: string;
  readonly paid_on?: string;
  readonly amount_paise?: number;
  readonly reason?: string;
}

export interface SiteInstructionInput {
  readonly instruction_text: string;
  readonly estimated_extra_paise?: number;
}

interface StoreRow {
  id: string;
  city_id: string;
  status_code: number;
}

interface BoqLineRow {
  id: string;
  line_no: number;
  item_code: string | null;
  title: string;
  specification: string;
  unit: string;
  quantity: string;
  po_type_code: number;
  is_no_rc: boolean;
  rate_expired_on: string | null;
  flag_codes_json: unknown;
}

function hasAction(identity: NormalizedIdentity, action: string): boolean {
  return identity.allowedActions.includes(action);
}

function assertAnyAction(identity: NormalizedIdentity, actions: readonly string[]): void {
  if (!actions.some((action) => hasAction(identity, action))) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit this action.');
  }
}

function assertScreen(identity: NormalizedIdentity, screens: readonly string[]): void {
  if (!screens.some((screen) => identity.allowedScreens.includes(screen))) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role does not permit viewing this screen.');
  }
}

function assertCommercial(identity: NormalizedIdentity): void {
  if (!identity.commercialAllowed) {
    throw new AppError('FORBIDDEN_COMMERCIAL', 'Your role does not have commercial access.');
  }
}

function assertNotFrozen(store: StoreRow): void {
  if (FROZEN_STORE.has(store.status_code)) {
    throw new AppError('GUARD_FAILED', 'This store is frozen, cancelled, or closed.', {
      details: {
        blocked_by: {
          guard_key: GUARD_SUBMIT,
          subject_table: 'store',
          subject_id: store.id,
          holder_role_code: null,
          holder_role_alias: null,
          holder_name: null,
        },
      },
    });
  }
}

function asNum(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'bigint') return Number(value);
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return 0;
}

function asText(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

function sha256Hex(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function taxPaise(amountPaise: number, taxBp: number): number {
  return Number(divRoundHalfUp(BigInt(amountPaise) * BigInt(taxBp), 10_000n));
}

function lineAmount(quantity: string, ratePaise: number): number {
  return multiplyQtyRatePaise(quantity, ratePaise);
}

function receiptOf(
  auditEventId: string,
  now: Date,
  version: number,
  next: WriteReceipt['next_holder'],
): WriteReceipt {
  return {
    receipt_id: auditEventId,
    received_at_utc: now.toISOString(),
    version,
    next_holder: next,
  };
}

function procHeadOnly(identity: NormalizedIdentity): boolean {
  return (
    identity.roleCodes.length > 0 &&
    identity.roleCodes.every((code) => code === ROLE_CODE.PROCUREMENT_HEAD)
  );
}

async function loadStore(tx: PoolClient, storeId: string): Promise<StoreRow> {
  const res = await tx.query<{ id: string; city_id: string; status_code: number | string }>(
    `SELECT id::text AS id, city_id::text AS city_id, status_code
       FROM tvastar.store
      WHERE id = $1::bigint`,
    [storeId],
  );
  const row = res.rows[0];
  if (!row) {
    throw new AppError('NOT_FOUND', 'Store not found.');
  }
  return { id: row.id, city_id: row.city_id, status_code: asNum(row.status_code) };
}

async function assertActivePoType(tx: PoolClient, poTypeCode: number): Promise<void> {
  const res = await tx.query<{ active: boolean }>(
    `SELECT active
       FROM tvastar.state_codes
      WHERE code = $1::smallint
        AND vocabulary = 'po_type'`,
    [poTypeCode],
  );
  const row = res.rows[0];
  if (!row || row.active !== true) {
    throw new AppError('RETIRED_CODE', 'That PO type is retired and cannot be used.');
  }
}

async function loadCapexLimit(
  tx: PoolClient,
): Promise<{ id: string; thresholdPaise: number }> {
  const res = await tx.query<{ id: string; payload_json: { capex_ceo_threshold_paise?: unknown } }>(
    `SELECT id::text AS id, payload_json
       FROM tvastar.master_version
      WHERE kind_code = 9714
        AND sub_key = ''
        AND effective_from <= now()
      ORDER BY effective_from DESC, version_no DESC
      LIMIT 1`,
  );
  const row = res.rows[0];
  if (!row) {
    throw new AppError('DEPENDENCY_UNAVAILABLE', 'Capex threshold master is not loaded.');
  }
  const raw = row.payload_json?.capex_ceo_threshold_paise;
  const threshold = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
  if (!Number.isSafeInteger(threshold) || threshold <= 0) {
    throw new AppError('DEPENDENCY_UNAVAILABLE', 'Capex threshold master is not a paise integer.');
  }
  return { id: row.id, thresholdPaise: threshold };
}

function approverForGrand(grandPaise: number, thresholdPaise: number): number {
  return grandPaise >= thresholdPaise ? ROLE_CODE.CEO : ROLE_CODE.CPO;
}

async function roleAlias(tx: PoolClient, roleCode: number): Promise<string> {
  const res = await tx.query<{ alias: string }>(
    `SELECT alias FROM tvastar.state_codes WHERE code = $1::smallint`,
    [roleCode],
  );
  return res.rows[0]?.alias ?? String(roleCode);
}

interface ActionUser {
  id: string;
  display_name: string;
  manager_id: string | null;
  ooo_active: boolean;
}

async function findUserForAction(
  tx: PoolClient,
  action: string,
  roleCode: number | null,
): Promise<ActionUser | null> {
  const res = await tx.query<{
    id: string;
    display_name: string;
    manager_id: string | null;
    ooo_active: boolean;
  }>(
    `SELECT u.id::text AS id,
            u.display_name,
            u.reporting_manager_id::text AS manager_id,
            u.ooo_active
       FROM tvastar.app_user u
       JOIN tvastar.user_role_grant g
         ON g.user_id = u.id
        AND g.revoked_at IS NULL
       JOIN tvastar.role_policy rp ON rp.role_code = g.role_code
      WHERE u.active = true
        AND $1::text = ANY (rp.allowed_actions)
        AND ($2::smallint IS NULL OR g.role_code = $2::smallint)
      ORDER BY u.id
      LIMIT 1`,
    [action, roleCode],
  );
  return res.rows[0] ?? null;
}

async function openTask(
  tx: PoolClient,
  args: {
    storeId: string;
    stepKey: string;
    screen: string;
    owner: ActionUser;
    dueDays: number;
    now: Date;
    moneyLimit: boolean;
    subjectTable: string;
    subjectId: string;
  },
): Promise<void> {
  const existing = await tx.query(
    `SELECT id FROM tvastar.task
      WHERE store_id = $1::bigint
        AND step_key = $2
        AND status_code IN (8310, 8320)
      LIMIT 1`,
    [args.storeId, args.stepKey],
  );
  if (existing.rows.length > 0) return;
  const dueDate = addCalendarDays(indiaDateFromInstant(args.now), args.dueDays);
  await tx.query(
    `INSERT INTO tvastar.task (
       store_id, step_key, subject_table, subject_id, target_screen_id,
       title_summary, owner_user_id, original_owner_user_id, escalation_manager_id,
       status_code, is_money_limit_approval, due_at
     ) VALUES (
       $1::bigint, $2, $3, $4, $5,
       $6, $7::bigint, $7::bigint, $8::bigint,
       $9::smallint, $10, $11::timestamptz
     )`,
    [
      args.storeId,
      args.stepKey,
      args.subjectTable,
      args.subjectId,
      args.screen,
      args.stepKey,
      args.owner.id,
      args.owner.manager_id,
      TASK_OPEN,
      args.moneyLimit,
      `${dueDate}T12:30:00.000Z`,
    ],
  );
}

async function completeStep(tx: PoolClient, storeId: string, stepKey: string, userId: string): Promise<void> {
  await tx.query(
    `UPDATE tvastar.task
        SET status_code = $3::smallint,
            completed_by = $4::bigint,
            completed_at = now(),
            version = version + 1
      WHERE store_id = $1::bigint
        AND step_key = $2
        AND status_code IN (8310, 8320)`,
    [storeId, stepKey, TASK_DONE, userId],
  );
}

async function nextHolder(
  tx: PoolClient,
  roleCode: number,
  user: ActionUser | null,
  dueAt: string | null,
): Promise<WriteReceipt['next_holder']> {
  return {
    role_code: roleCode,
    role_alias: await roleAlias(tx, roleCode),
    user_id: user?.id ?? null,
    display_name: user?.display_name ?? null,
    due_at_utc: dueAt,
  };
}

async function auditPricing(
  tx: PoolClient,
  storeId: string,
  actorId: string,
  subjectId: string,
  matchedCount: number,
  noRcCount: number,
  now: Date,
): Promise<string> {
  const delta: AuditDelta = {
    reason_code: 'boq_priced',
    after: { matched_count: matchedCount, no_rc_count: noRcCount },
  };
  return recordAuditEvent(tx, {
    storeId,
    actorUserId: actorId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_ESTIMATE,
    subjectTable: 'store_boq_line',
    subjectId,
    delta,
    effectiveAt: now,
  });
}

async function transitionOrThrow(
  tx: PoolClient,
  args: {
    fromCode: number;
    toCode: number;
    roleCodes: readonly number[];
    subjectTable: string;
    subjectId: string;
    storeId: string;
    actorUserId: string;
    eventTypeCode: number;
    delta: AuditDelta;
    guardKey: string;
    version: number;
    now: Date;
  },
): Promise<string> {
  try {
    const result = await executeStateTransition(tx, {
      fromCode: args.fromCode,
      toCode: args.toCode,
      roleCodes: args.roleCodes,
      subjectTable: args.subjectTable,
      subjectId: args.subjectId,
      storeId: args.storeId,
      actorUserId: args.actorUserId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: args.eventTypeCode,
      delta: args.delta,
      effectiveAt: args.now,
      guardContext: { flags: { [args.guardKey]: true } },
    });
    return result.auditEventId;
  } catch (err) {
    const alias = await fetchStateAlias(tx, args.fromCode);
    mapTransitionErrorToAppError(err, {
      subjectTable: args.subjectTable,
      subjectId: args.subjectId,
      currentVersion: args.version,
      currentStatusCode: args.fromCode,
      currentStatusAlias: alias,
    });
  }
}

async function loadBoqLines(tx: PoolClient, storeId: string, boqVersionNo: number): Promise<BoqLineRow[]> {
  const res = await tx.query<BoqLineRow>(
    `SELECT id::text AS id,
            line_no,
            item_code,
            title,
            specification,
            unit,
            quantity::text AS quantity,
            po_type_code,
            is_no_rc,
            rate_expired_on::text AS rate_expired_on,
            flag_codes_json
       FROM tvastar.store_boq_line
      WHERE store_id = $1::bigint
        AND boq_version_no = $2::integer
      ORDER BY line_no`,
    [storeId, boqVersionNo],
  );
  return res.rows;
}

interface RateHit {
  lineId: string;
  versionId: string;
  ratePaise: number;
  taxBp: number;
  expiredOn: string | null;
}

async function matchRate(
  tx: PoolClient,
  store: StoreRow,
  line: BoqLineRow,
): Promise<RateHit | null> {
  if (!line.item_code) return null;
  const res = await tx.query<{
    line_id: string;
    version_id: string;
    rate_paise: string;
    tax_bp: number;
    expired_on: string | null;
  }>(
    `SELECT rcl.id::text AS line_id,
            rcv.id::text AS version_id,
            rcl.rate_paise::text AS rate_paise,
            rcl.tax_bp,
            CASE
              WHEN rcv.end_date IS NOT NULL
               AND rcv.end_date < (now() AT TIME ZONE 'Asia/Kolkata')::date
              THEN rcv.end_date::text
              ELSE NULL
            END AS expired_on
       FROM tvastar.rate_contract_line rcl
       JOIN tvastar.rate_contract_version rcv ON rcv.id = rcl.rate_contract_version_id
       JOIN tvastar.item_catalogue ic ON ic.id = rcl.item_id AND ic.active = true
       JOIN tvastar.vendor_allocation va
         ON va.vendor_company_id = rcv.vendor_company_id
        AND va.store_id = $1::bigint
        AND va.po_type_code = $2::smallint
        AND va.active = true
      WHERE rcv.city_id = $3::bigint
        AND rcv.start_date <= (now() AT TIME ZONE 'Asia/Kolkata')::date
        AND lower(btrim(ic.item_code)) = lower(btrim($4::text))
        AND regexp_replace(lower(btrim(ic.unit)), '^sq\\.?\\s*ft\\.?$', 'sft') =
            regexp_replace(lower(btrim($5::text)), '^sq\\.?\\s*ft\\.?$', 'sft')
      ORDER BY rcv.version_no DESC, rcl.id DESC
      LIMIT 1`,
    [store.id, line.po_type_code, store.city_id, line.item_code, line.unit],
  );
  const row = res.rows[0];
  if (!row) return null;
  return {
    lineId: row.line_id,
    versionId: row.version_id,
    ratePaise: asNum(row.rate_paise),
    taxBp: asNum(row.tax_bp),
    expiredOn: row.expired_on,
  };
}

async function upsertCommercial(
  tx: PoolClient,
  args: {
    storeId: string;
    boqLineId: string;
    rate: RateHit | null;
    quantity: string;
    ratePaise: number;
    taxBp: number;
    actorId: string;
    now: Date;
    noRc: boolean;
    preserve: boolean;
  },
): Promise<{ lineAmountPaise: number; lineTaxPaise: number; keptOverride: boolean }> {
  const existing = await tx.query<{ rate_overridden: boolean; effective_rate_paise: string | null; tax_bp: number }>(
    `SELECT rate_overridden, effective_rate_paise::text AS effective_rate_paise, tax_bp
       FROM tvastar.store_boq_line_commercial
      WHERE store_boq_line_id = $1::bigint`,
    [args.boqLineId],
  );
  const prior = existing.rows[0];
  if (prior?.rate_overridden && args.preserve && prior.effective_rate_paise !== null) {
    return {
      lineAmountPaise: lineAmount(args.quantity, asNum(prior.effective_rate_paise)),
      lineTaxPaise: taxPaise(lineAmount(args.quantity, asNum(prior.effective_rate_paise)), prior.tax_bp),
      keptOverride: true,
    };
  }
  const amount = lineAmount(args.quantity, args.ratePaise);
  const tax = taxPaise(amount, args.taxBp);
  await tx.query(
    `INSERT INTO tvastar.store_boq_line_commercial (
       store_boq_line_id, store_id, rate_contract_version_id, rate_contract_line_id,
       rc_rate_paise, rc_amount_paise, matched_rate_paise, effective_rate_paise,
       tax_bp, line_amount_paise, line_tax_paise, priced_by, priced_at,
       no_rc_priced_by, no_rc_priced_at
     ) VALUES (
       $1::bigint, $2::bigint, $3::bigint, $4::bigint,
       $5::bigint, $6::bigint, $5::bigint, $5::bigint,
       $7::integer, $6::bigint, $8::bigint, $9::bigint, $10::timestamptz,
       $11::bigint, $12::timestamptz
     )
     ON CONFLICT (store_boq_line_id) DO UPDATE SET
       rate_contract_version_id = EXCLUDED.rate_contract_version_id,
       rate_contract_line_id = EXCLUDED.rate_contract_line_id,
       rc_rate_paise = EXCLUDED.rc_rate_paise,
       rc_amount_paise = EXCLUDED.rc_amount_paise,
       matched_rate_paise = EXCLUDED.matched_rate_paise,
       effective_rate_paise = EXCLUDED.effective_rate_paise,
       tax_bp = EXCLUDED.tax_bp,
       line_amount_paise = EXCLUDED.line_amount_paise,
       line_tax_paise = EXCLUDED.line_tax_paise,
       priced_by = EXCLUDED.priced_by,
       priced_at = EXCLUDED.priced_at,
       no_rc_priced_by = EXCLUDED.no_rc_priced_by,
       no_rc_priced_at = EXCLUDED.no_rc_priced_at,
       version = tvastar.store_boq_line_commercial.version + 1`,
    [
      args.boqLineId,
      args.storeId,
      args.rate?.versionId ?? null,
      args.rate?.lineId ?? null,
      args.ratePaise,
      amount,
      args.taxBp,
      tax,
      args.actorId,
      args.now.toISOString(),
      args.noRc ? args.actorId : null,
      args.noRc ? args.now.toISOString() : null,
    ],
  );
  return { lineAmountPaise: amount, lineTaxPaise: tax, keptOverride: false };
}

async function pricedCount(tx: PoolClient, storeId: string, boqVersionNo: number): Promise<{ lines: number; priced: number; boqPaise: number; taxPaise: number; versionIds: string[] }> {
  const res = await tx.query<{
    line_count: string;
    priced_count: string;
    boq_paise: string;
    tax_paise: string;
    version_ids: string[] | null;
  }>(
    `SELECT
       (SELECT count(*) FROM tvastar.store_boq_line b
         WHERE b.store_id = $1::bigint AND b.boq_version_no = $2::integer)::text AS line_count,
       (SELECT count(*) FROM tvastar.store_boq_line b
          JOIN tvastar.store_boq_line_commercial c ON c.store_boq_line_id = b.id
         WHERE b.store_id = $1::bigint
           AND b.boq_version_no = $2::integer
           AND c.line_amount_paise IS NOT NULL)::text AS priced_count,
       coalesce((SELECT sum(c.line_amount_paise) FROM tvastar.store_boq_line b
          JOIN tvastar.store_boq_line_commercial c ON c.store_boq_line_id = b.id
         WHERE b.store_id = $1::bigint AND b.boq_version_no = $2::integer), 0)::text AS boq_paise,
       coalesce((SELECT sum(c.line_tax_paise) FROM tvastar.store_boq_line b
          JOIN tvastar.store_boq_line_commercial c ON c.store_boq_line_id = b.id
         WHERE b.store_id = $1::bigint AND b.boq_version_no = $2::integer), 0)::text AS tax_paise,
       (SELECT coalesce(array_agg(DISTINCT c.rate_contract_version_id::text)
                        FILTER (WHERE c.rate_contract_version_id IS NOT NULL), '{}')
          FROM tvastar.store_boq_line b
          JOIN tvastar.store_boq_line_commercial c ON c.store_boq_line_id = b.id
         WHERE b.store_id = $1::bigint AND b.boq_version_no = $2::integer) AS version_ids`,
    [storeId, boqVersionNo],
  );
  const row = res.rows[0];
  return {
    lines: asNum(row?.line_count),
    priced: asNum(row?.priced_count),
    boqPaise: asNum(row?.boq_paise),
    taxPaise: asNum(row?.tax_paise),
    versionIds: row?.version_ids ?? [],
  };
}

async function outsideTotal(tx: PoolClient, estimateId: string): Promise<{ base: number; tax: number }> {
  const res = await tx.query<{ base_paise: string; tax_paise: string }>(
    `SELECT coalesce(sum(base_amount_paise), 0)::text AS base_paise,
            coalesce(sum(tax_paise), 0)::text AS tax_paise
       FROM tvastar.store_estimate_package
      WHERE store_estimate_id = $1::bigint
        AND active = true`,
    [estimateId],
  );
  return { base: asNum(res.rows[0]?.base_paise), tax: asNum(res.rows[0]?.tax_paise) };
}

async function ensureDraftEstimate(
  tx: PoolClient,
  args: {
    store: StoreRow;
    boqVersionNo: number;
    actorId: string;
    now: Date;
    roleCodes: readonly number[];
  },
): Promise<{ estimateId: string | null; version: number; grandPaise: number; approverRoleCode: number | null; auditId: string | null }> {
  const totals = await pricedCount(tx, args.store.id, args.boqVersionNo);
  if (totals.lines === 0 || totals.priced < totals.lines) {
    return { estimateId: null, version: 0, grandPaise: 0, approverRoleCode: null, auditId: null };
  }
  const existing = await tx.query<{ id: string; version: number; status_code: number }>(
    `SELECT id::text AS id, version, status_code
       FROM tvastar.store_estimate
      WHERE store_id = $1::bigint
      ORDER BY version_no DESC
      LIMIT 1`,
    [args.store.id],
  );
  const capex = await loadCapexLimit(tx);
  const outside = existing.rows[0] ? await outsideTotal(tx, existing.rows[0].id) : { base: 0, tax: 0 };
  const grand = totals.boqPaise + outside.base;
  const approver = approverForGrand(grand, capex.thresholdPaise);
  const tax = totals.taxPaise + outside.tax;
  if (existing.rows[0] && existing.rows[0].status_code !== EST_DRAFT && existing.rows[0].status_code !== EST_RETURNED) {
    return {
      estimateId: existing.rows[0].id,
      version: existing.rows[0].version,
      grandPaise: grand,
      approverRoleCode: approver,
      auditId: null,
    };
  }
  if (!existing.rows[0]) {
    const inserted = await tx.query<{ id: string; version: number }>(
      `INSERT INTO tvastar.store_estimate (
         store_id, version_no, boq_version_no, status_code, boq_total_paise,
         outside_boq_total_paise, grand_total_paise, tax_paise, pinned_rate_versions_json,
         capex_limit_version_id, approver_role_code
       ) VALUES (
         $1::bigint, 1, $2::integer, $3::smallint, $4::bigint,
         $5::bigint, $6::bigint, $7::bigint, $8::jsonb,
         $9::bigint, $10::smallint
       )
       RETURNING id::text AS id, version`,
      [
        args.store.id,
        args.boqVersionNo,
        EST_DRAFT,
        totals.boqPaise,
        outside.base,
        grand,
        tax,
        JSON.stringify(totals.versionIds.map((id) => Number(id))),
        capex.id,
        approver,
      ],
    );
    const row = inserted.rows[0];
    if (!row) throw new AppError('INTERNAL_ERROR', 'Estimate insert returned no row.');
    const auditId = await transitionOrThrow(tx, {
      fromCode: 0,
      toCode: EST_DRAFT,
      roleCodes: args.roleCodes,
      subjectTable: 'store_estimate',
      subjectId: row.id,
      storeId: args.store.id,
      actorUserId: args.actorId,
      eventTypeCode: AUDIT_ESTIMATE,
      guardKey: GUARD_PRICED,
      version: row.version,
      now: args.now,
      delta: {
        reason_code: 'estimate_drafted',
        after: {
          status_code: EST_DRAFT,
          grand_total_paise: grand,
          approver_role_code: approver,
          matched_count: totals.priced,
        },
      },
    });
    return { estimateId: row.id, version: row.version, grandPaise: grand, approverRoleCode: approver, auditId };
  }
  const updated = await tx.query<{ version: number }>(
    `UPDATE tvastar.store_estimate
        SET boq_total_paise = $2::bigint,
            outside_boq_total_paise = $3::bigint,
            grand_total_paise = $4::bigint,
            tax_paise = $5::bigint,
            approver_role_code = $6::smallint,
            pinned_rate_versions_json = $7::jsonb,
            version = version + 1
      WHERE id = $1::bigint
      RETURNING version`,
    [
      existing.rows[0].id,
      totals.boqPaise,
      outside.base,
      grand,
      tax,
      approver,
      JSON.stringify(totals.versionIds.map((id) => Number(id))),
    ],
  );
  return {
    estimateId: existing.rows[0].id,
    version: updated.rows[0]?.version ?? existing.rows[0].version,
    grandPaise: grand,
    approverRoleCode: approver,
    auditId: null,
  };
}

async function assertEstimateEditable(tx: PoolClient, storeId: string): Promise<void> {
  const existing = await tx.query<{ id: string; status_code: number }>(
    `SELECT id::text AS id, status_code
       FROM tvastar.store_estimate
      WHERE store_id = $1::bigint
      ORDER BY version_no DESC
      LIMIT 1`,
    [storeId],
  );
  const latest = existing.rows[0];
  if (latest && latest.status_code !== EST_DRAFT && latest.status_code !== EST_RETURNED) {
    throw new AppError('GUARD_FAILED', 'BOQ pricing cannot change after estimate submission or approval.', {
      details: {
        blocked_by: {
          guard_key: GUARD_PRICED,
          subject_table: 'store_estimate',
          subject_id: latest.id,
          holder_role_code: null,
          holder_role_alias: null,
          holder_name: null,
        },
      },
    });
  }
}

export async function priceBoq(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  storeId: string,
  input: PriceBoqInput,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertScreen(identity, [ESTIMATE_SCREEN]);
  assertCommercial(identity);
  assertAnyAction(identity, [ACTION_PREPARE, ACTION_NO_RC]);
  const store = await loadStore(tx, storeId);
  assertNotFrozen(store);
  await assertEstimateEditable(tx, storeId);
  const lines = await loadBoqLines(tx, storeId, input.boq_version_no);
  if (lines.length === 0) {
    throw new AppError('NOT_FOUND', 'No BOQ lines found for this version.');
  }
  let matched = 0;
  let noRc = 0;
  const pricedLines: Array<Record<string, unknown>> = [];
  for (const line of lines) {
    const hit = await matchRate(tx, store, line);
    if (!hit) {
      if (input.preserve_pm_overrides) {
        const confirmedNoRc = await tx.query<{ line_amount_paise: string | null; no_rc_priced_by: string | null }>(
          `SELECT line_amount_paise::text AS line_amount_paise, no_rc_priced_by::text AS no_rc_priced_by
             FROM tvastar.store_boq_line_commercial
            WHERE store_boq_line_id = $1::bigint`,
          [line.id],
        );
        if (confirmedNoRc.rows[0]?.no_rc_priced_by && confirmedNoRc.rows[0].line_amount_paise !== null) {
          matched += 1;
          pricedLines.push({
            store_boq_line_id: line.id,
            is_no_rc: false,
            line_amount_paise: asNum(confirmedNoRc.rows[0].line_amount_paise),
            rate_expired_on: null,
          });
          continue;
        }
      }
      noRc += 1;
      await tx.query(
        `UPDATE tvastar.store_boq_line
            SET is_no_rc = true, rate_expired_on = NULL, version = version + 1
          WHERE id = $1::bigint`,
        [line.id],
      );
      pricedLines.push({ store_boq_line_id: line.id, is_no_rc: true, line_amount_paise: null, rate_expired_on: null });
      continue;
    }
    matched += 1;
    const money = await upsertCommercial(tx, {
      storeId,
      boqLineId: line.id,
      rate: hit,
      quantity: line.quantity,
      ratePaise: hit.ratePaise,
      taxBp: hit.taxBp,
      actorId: identity.userId,
      now,
      noRc: false,
      preserve: input.preserve_pm_overrides,
    });
    await tx.query(
      `UPDATE tvastar.store_boq_line
          SET is_no_rc = false,
              rate_expired_on = $2::date,
              version = version + 1
        WHERE id = $1::bigint`,
      [line.id, hit.expiredOn],
    );
    pricedLines.push({
      store_boq_line_id: line.id,
      is_no_rc: false,
      line_amount_paise: money.lineAmountPaise,
      rate_expired_on: hit.expiredOn,
      rate_contract_line_id: hit.lineId,
    });
  }
  const draft = await ensureDraftEstimate(tx, {
    store,
    boqVersionNo: input.boq_version_no,
    actorId: identity.userId,
    now,
    roleCodes: identity.roleCodes,
  });
  if (noRc > 0) {
    const owner = await findUserForAction(tx, ACTION_NO_RC, null);
    if (owner) {
      await openTask(tx, {
        storeId,
        stepKey: '3.B',
        screen: ESTIMATE_SCREEN,
        owner,
        dueDays: 2,
        now,
        moneyLimit: false,
        subjectTable: 'store',
        subjectId: storeId,
      });
    }
  }
  const auditId =
    draft.auditId ??
    (await auditPricing(tx, storeId, identity.userId, lines[0]!.id, matched, noRc, now));
  const holderRole = noRc > 0 ? null : draft.approverRoleCode;
  const holderUser = holderRole === null ? await findUserForAction(tx, ACTION_NO_RC, null) : null;
  return {
    data: {
      matched_count: matched,
      no_rc_count: noRc,
      estimate_id: draft.estimateId,
      grand_total_paise: draft.estimateId ? draft.grandPaise : null,
      approver_role_code: draft.approverRoleCode,
      auto_pos_created: 0,
      lines: pricedLines,
    },
    receipt: receiptOf(
      auditId,
      now,
      draft.version || 1,
      holderRole === null
        ? await nextHolder(tx, ROLE_CODE.PROCUREMENT_TEAM, holderUser, null)
        : await nextHolder(tx, holderRole, null, null),
    ),
  };
}

export async function confirmNoRc(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  storeId: string,
  lines: readonly NoRcLineInput[],
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertScreen(identity, [ESTIMATE_SCREEN]);
  assertCommercial(identity);
  assertAnyAction(identity, [ACTION_NO_RC]);
  const store = await loadStore(tx, storeId);
  assertNotFrozen(store);
  await assertEstimateEditable(tx, storeId);
  let boqVersion = 1;
  for (const line of lines) {
    const row = await tx.query<{ id: string; quantity: string; is_no_rc: boolean; boq_version_no: number }>(
      `SELECT id::text AS id, quantity::text AS quantity, is_no_rc, boq_version_no
         FROM tvastar.store_boq_line
        WHERE id = $1::bigint
          AND store_id = $2::bigint`,
      [line.store_boq_line_id, storeId],
    );
    const found = row.rows[0];
    if (!found) throw new AppError('NOT_FOUND', 'BOQ line not found on this store.');
    if (!found.is_no_rc) {
      throw new AppError('ILLEGAL_TRANSITION', 'Only no-rate-contract lines can be priced here.', {
        details: {
          conflict: {
            current_version: 1,
            current_status_code: null,
            current_status_alias: null,
            allowed_to_codes: [],
            updated_at_utc: null,
            updated_by_name: null,
          },
        },
      });
    }
    boqVersion = found.boq_version_no;
    const taxBp = line.tax_bp ?? 1800;
    await upsertCommercial(tx, {
      storeId,
      boqLineId: found.id,
      rate: null,
      quantity: found.quantity,
      ratePaise: line.rate_paise,
      taxBp,
      actorId: identity.userId,
      now,
      noRc: true,
      preserve: false,
    });
    await tx.query(
      `UPDATE tvastar.store_boq_line
          SET is_no_rc = false, version = version + 1
        WHERE id = $1::bigint`,
      [found.id],
    );
  }
  await completeStep(tx, storeId, '3.B', identity.userId);
  const draft = await ensureDraftEstimate(tx, {
    store,
    boqVersionNo: boqVersion,
    actorId: identity.userId,
    now,
    roleCodes: identity.roleCodes,
  });
  const auditId =
    draft.auditId ??
    (await auditPricing(tx, storeId, identity.userId, lines[0]!.store_boq_line_id, lines.length, 0, now));
  return {
    data: {
      estimate_id: draft.estimateId,
      grand_total_paise: draft.grandPaise,
      approver_role_code: draft.approverRoleCode,
      no_rc_priced_by: identity.userId,
      auto_pos_created: 0,
    },
    receipt: receiptOf(auditId, now, draft.version || 1, null),
  };
}

async function poCount(tx: PoolClient, storeId: string): Promise<number> {
  const res = await tx.query<{ n: string }>(
    `SELECT count(*)::text AS n FROM tvastar.uploaded_po WHERE store_id = $1::bigint`,
    [storeId],
  );
  return asNum(res.rows[0]?.n);
}

export async function transitionEstimate(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  storeId: string,
  estId: string,
  input: EstimateTransitionInput,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertScreen(identity, [ESTIMATE_SCREEN]);
  assertCommercial(identity);
  const store = await loadStore(tx, storeId);
  assertNotFrozen(store);
  const est = await tx.query<{
    id: string;
    version: number;
    status_code: number;
    approver_role_code: number;
    grand_total_paise: string;
    boq_version_no: number;
  }>(
    `SELECT id::text AS id, version, status_code, approver_role_code,
            grand_total_paise::text AS grand_total_paise, boq_version_no
       FROM tvastar.store_estimate
      WHERE id = $1::bigint
        AND store_id = $2::bigint`,
    [estId, storeId],
  );
  const row = est.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Estimate not found.');
  if (row.version !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion: row.version,
      currentStatusCode: row.status_code,
      currentStatusAlias: await fetchStateAlias(tx, row.status_code),
    });
  }
  const totals = await pricedCount(tx, storeId, row.boq_version_no);
  const allPriced = totals.lines > 0 && totals.priced === totals.lines;
  if (input.to_code === EST_SUBMITTED && (row.status_code === EST_DRAFT || row.status_code === EST_RETURNED)) {
    assertAnyAction(identity, [ACTION_PREPARE, ACTION_NO_RC]);
    if (!allPriced) {
      throw new AppError('GUARD_FAILED', 'Every BOQ line must be priced before submit.', {
        details: {
          blocked_by: {
            guard_key: row.status_code === EST_DRAFT ? GUARD_SUBMIT : 'all_revision_points_replied',
            subject_table: 'store_estimate',
            subject_id: estId,
            holder_role_code: null,
            holder_role_alias: null,
            holder_name: null,
          },
        },
      });
    }
    if (row.status_code === EST_RETURNED) {
      const openPts = await tx.query<{ n: string }>(
        `SELECT count(*)::text AS n
           FROM tvastar.revision_point
          WHERE store_id = $1::bigint
            AND subject_table = 'store_estimate'
            AND subject_id = $2
            AND reply_text IS NULL
            AND resolved_at IS NULL`,
        [storeId, estId],
      );
      if (asNum(openPts.rows[0]?.n) > 0) {
        throw new AppError('GUARD_FAILED', 'Reply to every revision point before resubmit.', {
          details: {
            blocked_by: {
              guard_key: 'all_revision_points_replied',
              subject_table: 'store_estimate',
              subject_id: estId,
              holder_role_code: null,
              holder_role_alias: null,
              holder_name: null,
            },
          },
        });
      }
    }
    const guardKey = row.status_code === EST_DRAFT ? GUARD_SUBMIT : 'all_revision_points_replied';
    const auditId = await transitionOrThrow(tx, {
      fromCode: row.status_code,
      toCode: EST_SUBMITTED,
      roleCodes: identity.roleCodes,
      subjectTable: 'store_estimate',
      subjectId: estId,
      storeId,
      actorUserId: identity.userId,
      eventTypeCode: AUDIT_ESTIMATE,
      guardKey,
      version: row.version,
      now,
      delta: {
        reason_code: 'estimate_submitted',
        after: { status_code: EST_SUBMITTED, approver_role_code: row.approver_role_code },
      },
    });
    const updated = await tx.query<{ version: number }>(
      `UPDATE tvastar.store_estimate
          SET status_code = $2::smallint,
              submitted_by = $3::bigint,
              submitted_at = $4::timestamptz,
              version = version + 1
        WHERE id = $1::bigint
        RETURNING version`,
      [estId, EST_SUBMITTED, identity.userId, now.toISOString()],
    );
    const approver = await findUserForAction(tx, ACTION_CAPEX, row.approver_role_code);
    if (approver) {
      await openTask(tx, {
        storeId,
        stepKey: '3.4',
        screen: ESTIMATE_SCREEN,
        owner: approver,
        dueDays: 1,
        now,
        moneyLimit: true,
        subjectTable: 'store_estimate',
        subjectId: estId,
      });
    }
    const uploaded = await poCount(tx, storeId);
    return {
      data: {
        status_code: EST_SUBMITTED,
        version: updated.rows[0]?.version ?? row.version + 1,
        approver_role_code: row.approver_role_code,
        auto_pos_created: 0,
        uploaded_po_count: uploaded,
      },
      receipt: receiptOf(
        auditId,
        now,
        updated.rows[0]?.version ?? row.version + 1,
        await nextHolder(tx, row.approver_role_code, approver, null),
      ),
    };
  }
  if (input.to_code === EST_APPROVED && row.status_code === EST_SUBMITTED) {
    assertAnyAction(identity, [ACTION_CAPEX]);
    if (!identity.roleCodes.includes(row.approver_role_code)) {
      throw new AppError('FORBIDDEN_ROLE', 'Capex approval stays with the threshold approver.');
    }
    if (!allPriced) {
      throw new AppError('GUARD_FAILED', 'Priced lines changed. Return the estimate.', {
        details: {
          blocked_by: {
            guard_key: GUARD_CAPEX,
            subject_table: 'store_estimate',
            subject_id: estId,
            holder_role_code: row.approver_role_code,
            holder_role_alias: null,
            holder_name: null,
          },
        },
      });
    }
    const auditId = await transitionOrThrow(tx, {
      fromCode: EST_SUBMITTED,
      toCode: EST_APPROVED,
      roleCodes: identity.roleCodes,
      subjectTable: 'store_estimate',
      subjectId: estId,
      storeId,
      actorUserId: identity.userId,
      eventTypeCode: AUDIT_ESTIMATE,
      guardKey: GUARD_CAPEX,
      version: row.version,
      now,
      delta: {
        reason_code: 'capex_approved',
        after: {
          status_code: EST_APPROVED,
          approver_role_code: row.approver_role_code,
          grand_total_paise: asNum(row.grand_total_paise),
        },
      },
    });
    const cycle = await tx.query<{ id: string }>(
      `INSERT INTO tvastar.approval_cycle (
         store_id, kind_code, subject_table, subject_id, cycle_no
       ) VALUES ($1::bigint, $2::smallint, 'store_estimate', $3::bigint, 1)
       RETURNING id::text AS id`,
      [storeId, CAPEX_KIND, estId],
    );
    const cycleId = cycle.rows[0]?.id;
    if (!cycleId) throw new AppError('INTERNAL_ERROR', 'Approval cycle insert failed.');
    await tx.query(
      `INSERT INTO tvastar.approval_turn (
         approval_cycle_id, approver_role_code, assigned_user_id, status_code, decided_by, decided_at
       ) VALUES ($1::bigint, $2::smallint, $3::bigint, $4::smallint, $3::bigint, $5::timestamptz)`,
      [cycleId, row.approver_role_code, identity.userId, TURN_APPROVED, now.toISOString()],
    );
    await recordAuditEvent(tx, {
      storeId,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: AUDIT_APPROVAL,
      subjectTable: 'approval_turn',
      subjectId: cycleId,
      delta: { reason_code: 'capex_approved', after: { status_code: TURN_APPROVED, approver_role_code: row.approver_role_code } },
      effectiveAt: now,
    });
    const updated = await tx.query<{ version: number }>(
      `UPDATE tvastar.store_estimate
          SET status_code = $2::smallint,
              approved_by = $3::bigint,
              approved_at = $4::timestamptz,
              approval_cycle_id = $5::bigint,
              version = version + 1
        WHERE id = $1::bigint
        RETURNING version`,
      [estId, EST_APPROVED, identity.userId, now.toISOString(), cycleId],
    );
    await completeStep(tx, storeId, '3.4', identity.userId);
    const uploaded = await poCount(tx, storeId);
    return {
      data: {
        status_code: EST_APPROVED,
        version: updated.rows[0]?.version ?? row.version + 1,
        approver_role_code: row.approver_role_code,
        auto_pos_created: 0,
        uploaded_po_count: uploaded,
      },
      receipt: receiptOf(auditId, now, updated.rows[0]?.version ?? row.version + 1, null),
    };
  }
  if ((input.to_code === EST_RETURNED || input.to_code === EST_REJECTED) && row.status_code === EST_SUBMITTED) {
    assertAnyAction(identity, [ACTION_CAPEX]);
    if (!identity.roleCodes.includes(row.approver_role_code)) {
      throw new AppError('FORBIDDEN_ROLE', 'Capex approval stays with the threshold approver.');
    }
    const note = input.to_code === EST_RETURNED ? input.point_text : input.reason;
    if (!note) {
      throw new AppError('VALIDATION_FAILED', 'A written point or justification is required.', {
        details: { field_errors: [{ field: input.to_code === EST_RETURNED ? 'point_text' : 'reason', reason: 'required' }] },
      });
    }
    const guardKey = input.to_code === EST_RETURNED ? 'requires_revision_point' : 'requires_written_justification';
    const auditId = await transitionOrThrow(tx, {
      fromCode: EST_SUBMITTED,
      toCode: input.to_code,
      roleCodes: identity.roleCodes,
      subjectTable: 'store_estimate',
      subjectId: estId,
      storeId,
      actorUserId: identity.userId,
      eventTypeCode: AUDIT_ESTIMATE,
      guardKey,
      version: row.version,
      now,
      delta: { reason_code: input.to_code === EST_RETURNED ? 'capex_returned' : 'capex_rejected', after: { status_code: input.to_code } },
    });
    if (input.to_code === EST_RETURNED) {
      await tx.query(
        `INSERT INTO tvastar.revision_point (
           store_id, subject_table, subject_id, point_text, raised_by
         ) VALUES ($1::bigint, 'store_estimate', $2, $3, $4::bigint)`,
        [storeId, estId, note, identity.userId],
      );
    }
    const updated = await tx.query<{ version: number }>(
      `UPDATE tvastar.store_estimate
          SET status_code = $2::smallint,
              revision_count = revision_count + CASE WHEN $2::smallint = $3::smallint THEN 1 ELSE 0 END,
              version = version + 1
        WHERE id = $1::bigint
        RETURNING version`,
      [estId, input.to_code, EST_RETURNED],
    );
    return {
      data: {
        status_code: input.to_code,
        version: updated.rows[0]?.version ?? row.version + 1,
        auto_pos_created: 0,
        uploaded_po_count: await poCount(tx, storeId),
      },
      receipt: receiptOf(auditId, now, updated.rows[0]?.version ?? row.version + 1, null),
    };
  }
  throw new AppError('ILLEGAL_TRANSITION', 'That estimate move is not available.', {
    details: {
      conflict: {
        current_version: row.version,
        current_status_code: row.status_code,
        current_status_alias: await fetchStateAlias(tx, row.status_code),
        allowed_to_codes: [],
        updated_at_utc: null,
        updated_by_name: null,
      },
    },
  });
}

export async function addFixedPackage(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  storeId: string,
  estId: string,
  input: FixedPackageInput,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertScreen(identity, [ESTIMATE_SCREEN]);
  assertCommercial(identity);
  assertAnyAction(identity, [ACTION_PREPARE]);
  const store = await loadStore(tx, storeId);
  assertNotFrozen(store);
  await assertActivePoType(tx, input.po_type_code);
  const est = await tx.query<{ id: string; version: number; status_code: number; boq_version_no: number }>(
    `SELECT id::text AS id, version, status_code, boq_version_no
       FROM tvastar.store_estimate
      WHERE id = $1::bigint AND store_id = $2::bigint`,
    [estId, storeId],
  );
  const row = est.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Estimate not found.');
  if (row.status_code !== EST_DRAFT && row.status_code !== EST_RETURNED) {
    throw new AppError('ILLEGAL_TRANSITION', 'Fixed packages can be added only on a draft or returned estimate.', {
      details: {
        conflict: {
          current_version: row.version,
          current_status_code: row.status_code,
          current_status_alias: await fetchStateAlias(tx, row.status_code),
          allowed_to_codes: [],
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.store_estimate_package (
       store_id, store_estimate_id, po_type_code, package_label, vendor_company_id,
       base_amount_paise, tax_paise
     ) VALUES ($1::bigint, $2::bigint, $3::smallint, $4, $5::bigint, $6::bigint, $7::bigint)
     RETURNING id::text AS id`,
    [
      storeId,
      estId,
      input.po_type_code,
      input.package_label,
      input.vendor_company_id ?? null,
      input.base_amount_paise,
      input.tax_paise,
    ],
  );
  const draft = await ensureDraftEstimate(tx, {
    store,
    boqVersionNo: row.boq_version_no,
    actorId: identity.userId,
    now,
    roleCodes: identity.roleCodes,
  });
  const auditId = await recordAuditEvent(tx, {
    storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_ESTIMATE,
    subjectTable: 'store_estimate',
    subjectId: estId,
    delta: {
      reason_code: 'fixed_package_added',
      after: {
        po_type_code: input.po_type_code,
        base_amount_paise: input.base_amount_paise,
        grand_total_paise: draft.grandPaise,
      },
    },
    effectiveAt: now,
  });
  return {
    data: {
      package_id: inserted.rows[0]?.id ?? null,
      grand_total_paise: draft.grandPaise,
      approver_role_code: draft.approverRoleCode,
      auto_pos_created: 0,
    },
    receipt: receiptOf(auditId, now, draft.version, null),
  };
}

export async function passRequirements(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  storeId: string,
  input: PassRequirementsInput,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertScreen(identity, [PROC_SCREEN, ESTIMATE_SCREEN]);
  assertAnyAction(identity, [ACTION_PASS]);
  await assertActivePoType(tx, input.po_type_code);
  const store = await loadStore(tx, storeId);
  assertNotFrozen(store);
  const approved = await tx.query<{ id: string }>(
    `SELECT id::text AS id
       FROM tvastar.store_estimate
      WHERE store_id = $1::bigint
        AND status_code = $2::smallint
      ORDER BY version_no DESC
      LIMIT 1`,
    [storeId, EST_APPROVED],
  );
  if (!approved.rows[0]) {
    throw new AppError('GUARD_FAILED', 'Pass PO requirements only after capex approval.', {
      details: {
        blocked_by: {
          guard_key: GUARD_PASS,
          subject_table: 'store',
          subject_id: storeId,
          holder_role_code: null,
          holder_role_alias: null,
          holder_name: null,
        },
      },
    });
  }
  const inserted = await tx.query<{ id: string; version: number }>(
    `INSERT INTO tvastar.uploaded_po (
       store_id, po_type_code, vendor_company_id, status_code, requested_by, requested_at, passed_by, passed_at
     ) VALUES (
       $1::bigint, $2::smallint, $3::bigint, $4::smallint, $5::bigint, $6::timestamptz, $5::bigint, $6::timestamptz
     )
     RETURNING id::text AS id, version`,
    [storeId, input.po_type_code, input.vendor_company_id ?? null, PO_REQUESTED, identity.userId, now.toISOString()],
  );
  const po = inserted.rows[0];
  if (!po) throw new AppError('INTERNAL_ERROR', 'PO request insert failed.');
  const auditId = await transitionOrThrow(tx, {
    fromCode: 0,
    toCode: PO_REQUESTED,
    roleCodes: identity.roleCodes,
    subjectTable: 'uploaded_po',
    subjectId: po.id,
    storeId,
    actorUserId: identity.userId,
    eventTypeCode: AUDIT_PO,
    guardKey: GUARD_PASS,
    version: po.version,
    now,
    delta: { reason_code: 'po_requested', after: { status_code: PO_REQUESTED, po_type_code: input.po_type_code } },
  });
  const owner = await findUserForAction(tx, ACTION_UPLOAD, null);
  if (owner) {
    await openTask(tx, {
      storeId,
      stepKey: '3.6',
      screen: PROC_SCREEN,
      owner,
      dueDays: 3,
      now,
      moneyLimit: false,
      subjectTable: 'uploaded_po',
      subjectId: po.id,
    });
  }
  return {
    data: { uploaded_po_id: po.id, status_code: PO_REQUESTED, auto_pos_created: 0 },
    receipt: receiptOf(auditId, now, po.version, owner ? await nextHolder(tx, ROLE_CODE.PROCUREMENT_TEAM, owner, null) : null),
  };
}

async function insertParsedFile(
  tx: PoolClient,
  args: {
    storeId: string;
    actorId: string;
    vendorCompanyId: string | null;
    artifactKind: number;
    filename: string;
    bytes: Buffer;
    extracted: Record<string, unknown>;
    now: Date;
  },
): Promise<{ fileId: string; docId: string }> {
  const file = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.file_blob (
       sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code,
       store_id, is_commercial, vendor_company_id, uploaded_by
     ) VALUES (
       $1, 'text/csv', $2::bigint, $3, $4::smallint, $5::smallint,
       $6::bigint, true, $7::bigint, $8::bigint
     )
     RETURNING id::text AS id`,
    [
      sha256Hex(args.bytes),
      args.bytes.length,
      args.filename,
      args.artifactKind,
      CAPTURE_UPLOAD,
      args.storeId,
      args.vendorCompanyId,
      args.actorId,
    ],
  );
  const fileId = file.rows[0]?.id;
  if (!fileId) throw new AppError('INTERNAL_ERROR', 'File insert failed.');
  const doc = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.parsed_document (
       store_id, file_id, document_kind_code, is_commercial, vendor_company_id,
       parser_kind_code, status_code, extracted_json, confirmed_by, confirmed_at
     ) VALUES (
       $1::bigint, $2::uuid, $3::smallint, true, $4::bigint,
       $5::smallint, $6::smallint, $7::jsonb, $8::bigint, $9::timestamptz
     )
     RETURNING id::text AS id`,
    [
      args.storeId,
      fileId,
      args.artifactKind,
      args.vendorCompanyId,
      PARSER_DET,
      DOC_CONFIRMED,
      JSON.stringify(args.extracted),
      args.actorId,
      args.now.toISOString(),
    ],
  );
  const docId = doc.rows[0]?.id;
  if (!docId) throw new AppError('INTERNAL_ERROR', 'Parsed document insert failed.');
  return { fileId, docId };
}

export async function confirmPoExcel(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  storeId: string,
  input: ConfirmPoExcelInput,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertScreen(identity, [PROC_SCREEN]);
  assertCommercial(identity);
  assertAnyAction(identity, [ACTION_UPLOAD]);
  const store = await loadStore(tx, storeId);
  assertNotFrozen(store);
  const po = await tx.query<{
    id: string;
    version: number;
    status_code: number;
    po_type_code: number;
    vendor_company_id: string | null;
  }>(
    `SELECT id::text AS id, version, status_code, po_type_code, vendor_company_id::text AS vendor_company_id
       FROM tvastar.uploaded_po
      WHERE id = $1::bigint
        AND store_id = $2::bigint`,
    [input.uploaded_po_id, storeId],
  );
  const header = po.rows[0];
  if (!header) throw new AppError('NOT_FOUND', 'Uploaded PO not found.');
  if (header.status_code !== PO_REQUESTED) {
    throw new AppError('ILLEGAL_TRANSITION', 'Only a requested PO can be confirmed from Excel.', {
      details: {
        conflict: {
          current_version: header.version,
          current_status_code: header.status_code,
          current_status_alias: await fetchStateAlias(tx, header.status_code),
          allowed_to_codes: [PO_CONFIRMED],
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }
  const boq = await tx.query<{ id: string; item_code: string | null; title: string; specification: string; unit: string }>(
    `SELECT id::text AS id, item_code, title, specification, unit
       FROM tvastar.store_boq_line
      WHERE store_id = $1::bigint`,
    [storeId],
  );
  const bytes = Buffer.from(input.csv_text, 'utf8');
  const parsed = parseUploadedPoWorkbook(bytes, {
    filename: input.filename.endsWith('.csv') ? input.filename : `${input.filename}.csv`,
    poTypeCode: header.po_type_code,
    boqLines: boq.rows.map((line) => ({
      id: line.id,
      item_code: line.item_code,
      title: line.title,
      specification: line.specification,
      unit: line.unit,
    })),
  });
  if (parsed.status === 'needs_ai_layout_fallback') {
    throw new PoExcelLayoutFallback(parsed.parserKindCode, parsed.featureKindCode);
  }
  if (parsed.status === 'rejected') {
    throw new AppError('RETIRED_CODE', parsed.message);
  }
  if (parsed.status === 'validation_failed') {
    throw new AppError('VALIDATION_FAILED', parsed.message, {
      details: {
        field_errors: parsed.field_errors.map((err) => ({
          field: err.field,
          reason: err.reason,
        })),
      },
    });
  }
  const poNumber = (parsed.po_number ?? input.po_number ?? '').trim();
  if (poNumber === '') {
    throw new AppError('VALIDATION_FAILED', 'PO number is required.', {
      details: { field_errors: [{ field: 'po_number', reason: 'required' }] },
    });
  }
  const vendorId = input.vendor_company_id;
  const file = await insertParsedFile(tx, {
    storeId,
    actorId: identity.userId,
    vendorCompanyId: vendorId,
    artifactKind: ARTIFACT_PO,
    filename: input.filename,
    bytes,
    extracted: { line_count: parsed.lines.length, parser_kind_code: PARSER_DET },
    now,
  });
  await tx.query(
    `UPDATE tvastar.uploaded_po
        SET po_number = $2,
            vendor_company_id = $3::bigint,
            source_file_id = $4::uuid,
            parsed_document_id = $5::bigint,
            status_code = $6::smallint,
            issued_date = $7::date,
            expected_delivery_date = $8::date,
            uploaded_by = $9::bigint,
            uploaded_at = $10::timestamptz,
            confirmed_by = $9::bigint,
            confirmed_at = $10::timestamptz,
            version = version + 1
      WHERE id = $1::bigint`,
    [
      header.id,
      poNumber,
      vendorId,
      file.fileId,
      file.docId,
      PO_CONFIRMED,
      parsed.issued_date,
      parsed.expected_delivery_date,
      identity.userId,
      now.toISOString(),
    ],
  );
  await tx.query(
    `INSERT INTO tvastar.uploaded_po_commercial (
       uploaded_po_id, base_amount_paise, tax_paise, currency_code, retention_bps, retention_months,
       source_file_id, updated_by
     ) VALUES ($1::bigint, $2::bigint, $3::bigint, 'INR', $4::smallint, $5::smallint, $6::uuid, $7::bigint)`,
    [
      header.id,
      parsed.base_amount_paise,
      parsed.tax_paise,
      parsed.retention_bps,
      parsed.retention_months,
      file.fileId,
      identity.userId,
    ],
  );
  for (const line of parsed.lines) {
    await tx.query(
      `INSERT INTO tvastar.uploaded_po_line (
         uploaded_po_id, store_boq_line_id, line_no, item_code, description, unit, quantity,
         rate_paise, tax_bp, amount_paise, extra_fields_json
       ) VALUES (
         $1::bigint, $2::bigint, $3::integer, $4, $5, $6, $7::numeric,
         $8::bigint, $9::integer, $10::bigint, $11::jsonb
       )`,
      [
        header.id,
        line.store_boq_line_id,
        line.line_no,
        line.item_code,
        line.description,
        line.unit || line.schema_unit || 'nos',
        line.quantity,
        line.rate_paise,
        line.tax_bp,
        line.amount_paise,
        JSON.stringify(line.extra_fields_json ?? {}),
      ],
    );
    if (line.store_boq_line_id !== null && line.store_boq_line_id !== undefined) {
      await tx.query(
        `INSERT INTO tvastar.boq_line_po_coverage (
           store_id, store_boq_line_id, po_type_code, uploaded_po_id, po_number, po_status_code
         ) VALUES ($1::bigint, $2::bigint, $3::smallint, $4::bigint, $5, $6::smallint)
         ON CONFLICT (store_boq_line_id) DO UPDATE SET
           uploaded_po_id = EXCLUDED.uploaded_po_id,
           po_number = EXCLUDED.po_number,
           po_status_code = EXCLUDED.po_status_code,
           po_type_code = EXCLUDED.po_type_code
         WHERE tvastar.boq_line_po_coverage.po_status_code <> 3103`,
        [storeId, line.store_boq_line_id, header.po_type_code, header.id, poNumber, PO_CONFIRMED],
      );
    }
  }
  const auditId = await transitionOrThrow(tx, {
    fromCode: PO_REQUESTED,
    toCode: PO_CONFIRMED,
    roleCodes: identity.roleCodes,
    subjectTable: 'uploaded_po',
    subjectId: header.id,
    storeId,
    actorUserId: identity.userId,
    eventTypeCode: AUDIT_PO,
    guardKey: GUARD_PO,
    version: header.version,
    now,
    delta: { reason_code: 'po_confirmed', after: { status_code: PO_CONFIRMED, po_type_code: header.po_type_code } },
  });
  await recordAuditEvent(tx, {
    storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_PARSE,
    subjectTable: 'parsed_document',
    subjectId: file.docId,
    delta: { reason_code: 'po_excel_confirmed', after: { status_code: DOC_CONFIRMED, parser_kind_code: PARSER_DET, line_count: parsed.lines.length } },
    effectiveAt: now,
  });
  await completeStep(tx, storeId, '3.6', identity.userId);
  return {
    data: {
      uploaded_po_id: header.id,
      status_code: PO_CONFIRMED,
      po_number: poNumber,
      line_count: parsed.lines.length,
      covered_line_count: parsed.lines.filter((line) => line.store_boq_line_id !== null).length,
    },
    receipt: receiptOf(auditId, now, header.version + 1, null),
  };
}

export async function confirmAdvancePi(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  storeId: string,
  poId: string,
  input: ConfirmAdvancePiInput,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertScreen(identity, [PROC_SCREEN]);
  assertCommercial(identity);
  assertAnyAction(identity, [ACTION_ADV_RECORD, ACTION_PASS_FIN, ACTION_PASS]);
  const store = await loadStore(tx, storeId);
  assertNotFrozen(store);
  const po = await tx.query<{ id: string; status_code: number; vendor_company_id: string | null }>(
    `SELECT id::text AS id, status_code, vendor_company_id::text AS vendor_company_id
       FROM tvastar.uploaded_po
      WHERE id = $1::bigint AND store_id = $2::bigint`,
    [poId, storeId],
  );
  const header = po.rows[0];
  if (!header) throw new AppError('NOT_FOUND', 'Uploaded PO not found.');
  if (header.status_code !== PO_CONFIRMED || !header.vendor_company_id) {
    throw new AppError('ILLEGAL_TRANSITION', 'Advance PI follows a confirmed PO.', {
      details: {
        conflict: {
          current_version: 1,
          current_status_code: header?.status_code ?? null,
          current_status_alias: null,
          allowed_to_codes: [],
          updated_at_utc: null,
          updated_by_name: null,
        },
      },
    });
  }
  const csv = `pi_number,amount\n${input.pi_number},${input.pi_amount_paise}\n`;
  const bytes = Buffer.from(csv, 'utf8');
  const file = input.is_zero_advance
    ? null
    : await insertParsedFile(tx, {
        storeId,
        actorId: identity.userId,
        vendorCompanyId: header.vendor_company_id,
        artifactKind: ARTIFACT_PI,
        filename: 'advance-pi.csv',
        bytes,
        extracted: { pi_number_len: input.pi_number.length },
        now,
      });
  const pi = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.po_advance_pi (
       store_id, uploaded_po_id, vendor_company_id, status_code, source_file_id, parsed_document_id,
       pi_number, pi_amount_paise, tax_paise, is_zero_advance, requested_by, pi_uploaded_by, pi_uploaded_at
     ) VALUES (
       $1::bigint, $2::bigint, $3::bigint, $4::smallint, $5::uuid, $6::bigint,
       $7, $8::bigint, $9::bigint, $10, $11::bigint, $11::bigint, $12::timestamptz
     )
     RETURNING id::text AS id`,
    [
      storeId,
      poId,
      header.vendor_company_id,
      input.is_zero_advance ? PI_UPLOADED : PI_UPLOADED,
      file?.fileId ?? null,
      file?.docId ?? null,
      input.pi_number,
      input.pi_amount_paise,
      input.tax_paise,
      input.is_zero_advance,
      identity.userId,
      now.toISOString(),
    ],
  );
  const piId = pi.rows[0]?.id;
  if (!piId) throw new AppError('INTERNAL_ERROR', 'Advance PI insert failed.');
  const handoff = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.finance_tracker_handoff (
       idempotency_key, store_id, vendor_company_id, handoff_kind_code, subject_table, subject_id, status_code
     ) VALUES ($1, $2::bigint, $3::bigint, $4::smallint, 'po_advance_pi', $5::bigint, $6::smallint)
     RETURNING id::text AS id`,
    [`fin:pi:${piId}`, storeId, header.vendor_company_id, HANDOFF_CH3, piId, HANDOFF_QUEUED],
  );
  const handoffId = handoff.rows[0]?.id;
  if (!handoffId) throw new AppError('INTERNAL_ERROR', 'Finance handoff insert failed.');
  await tx.query(
    `UPDATE tvastar.po_advance_pi
        SET finance_tracker_handoff_id = $2::bigint,
            status_code = $3::smallint,
            version = version + 1
      WHERE id = $1::bigint`,
    [piId, handoffId, PI_PASSED],
  );
  const auditId = await transitionOrThrow(tx, {
    fromCode: PI_UPLOADED,
    toCode: PI_PASSED,
    roleCodes: identity.roleCodes,
    subjectTable: 'po_advance_pi',
    subjectId: piId,
    storeId,
    actorUserId: identity.userId,
    eventTypeCode: AUDIT_HANDOFF,
    guardKey: GUARD_PI,
    version: 1,
    now,
    delta: { reason_code: 'advance_pi_passed', after: { status_code: PI_PASSED, handoff_kind_code: HANDOFF_CH3 } },
  });
  await recordAuditEvent(tx, {
    storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_HANDOFF,
    subjectTable: 'finance_tracker_handoff',
    subjectId: handoffId,
    delta: { reason_code: 'handoff_queued', after: { status_code: HANDOFF_QUEUED, handoff_kind_code: HANDOFF_CH3 } },
    effectiveAt: now,
  });
  return {
    data: {
      po_advance_pi_id: piId,
      finance_tracker_handoff_id: handoffId,
      handoff_kind_code: HANDOFF_CH3,
      handoff_status_code: HANDOFF_QUEUED,
      pi_status_code: PI_PASSED,
      po_status_code: header.status_code,
    },
    receipt: receiptOf(auditId, now, 1, null),
  };
}

async function loadPoForTransition(tx: PoolClient, storeId: string, poId: string) {
  const res = await tx.query<{
    id: string;
    version: number;
    status_code: number;
    vendor_company_id: string | null;
    ch2_gc_advance_pi_id: string | null;
    po_type_code: number;
    unadjusted_advance_flag: boolean;
    advance_adjusted_at: Date | string | null;
  }>(
    `SELECT id::text AS id, version, status_code, vendor_company_id::text AS vendor_company_id,
            ch2_gc_advance_pi_id::text AS ch2_gc_advance_pi_id, po_type_code,
            unadjusted_advance_flag, advance_adjusted_at
       FROM tvastar.uploaded_po
      WHERE id = $1::bigint AND store_id = $2::bigint`,
    [poId, storeId],
  );
  const row = res.rows[0];
  if (!row) throw new AppError('NOT_FOUND', 'Uploaded PO not found.');
  return row;
}

export async function transitionUploadedPo(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  storeId: string,
  poId: string,
  input: UploadedPoTransitionInput,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertScreen(identity, [PROC_SCREEN]);
  const store = await loadStore(tx, storeId);
  assertNotFrozen(store);
  const po = await loadPoForTransition(tx, storeId, poId);
  if (po.version !== input.expected_version) {
    throw buildVersionConflictError({
      currentVersion: po.version,
      currentStatusCode: po.status_code,
      currentStatusAlias: await fetchStateAlias(tx, po.status_code),
    });
  }
  if (input.mode === 'advance_adjusted') {
    assertAnyAction(identity, [ACTION_ADV_ADJ]);
    if (
      !identity.roleCodes.includes(ROLE_CODE.PROCUREMENT_TEAM) &&
      !identity.roleCodes.includes(ROLE_CODE.PROCUREMENT_HEAD)
    ) {
      throw new AppError('FORBIDDEN_ROLE', 'Only Procurement can confirm advance adjustment.');
    }
    if (po.status_code !== PO_CANCELLED || !po.unadjusted_advance_flag || po.advance_adjusted_at !== null) {
      throw new AppError('GUARD_FAILED', 'Advance adjustment applies only to cancelled POs with unadjusted advance (DM-W374).', {
        details: {
          blocked_by: {
            guard_key: 'procurement_cancel_with_reason',
            subject_table: 'uploaded_po',
            subject_id: poId,
            holder_role_code: null,
            holder_role_alias: null,
            holder_name: null,
          },
        },
      });
    }
    const updated = await tx.query<{ version: number }>(
      `UPDATE tvastar.uploaded_po
          SET advance_adjusted_by = $2::bigint,
              advance_adjusted_at = $3::timestamptz,
              unadjusted_advance_flag = false,
              version = version + 1
        WHERE id = $1::bigint
        RETURNING version`,
      [poId, identity.userId, now.toISOString()],
    );
    await tx.query(
      `UPDATE tvastar.uploaded_po_commercial
          SET held_advance_paise = 0, version = version + 1
        WHERE uploaded_po_id = $1::bigint`,
      [poId],
    );
    const auditId = await recordAuditEvent(tx, {
      storeId,
      actorUserId: identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: AUDIT_PO,
      subjectTable: 'uploaded_po',
      subjectId: poId,
      delta: { reason_code: 'advance_adjusted', after: { status_code: po.status_code } },
      effectiveAt: now,
    });
    return {
      data: { status_code: po.status_code, version: updated.rows[0]?.version ?? po.version + 1, advance_adjusted: true },
      receipt: receiptOf(auditId, now, updated.rows[0]?.version ?? po.version + 1, null),
    };
  }
  if (input.to_code === PO_CANCELLED) {
    assertAnyAction(identity, [ACTION_CANCEL]);
    if (!input.reason) {
      throw new AppError('VALIDATION_FAILED', 'Cancel reason is required.', {
        details: { field_errors: [{ field: 'reason', reason: 'required' }] },
      });
    }
    const auditId = await transitionOrThrow(tx, {
      fromCode: po.status_code,
      toCode: PO_CANCELLED,
      roleCodes: identity.roleCodes,
      subjectTable: 'uploaded_po',
      subjectId: poId,
      storeId,
      actorUserId: identity.userId,
      eventTypeCode: AUDIT_PO,
      guardKey: GUARD_CANCEL,
      version: po.version,
      now,
      delta: { reason_code: 'po_cancelled', after: { status_code: PO_CANCELLED, po_type_code: po.po_type_code } },
    });
    const paidSumRes = await tx.query<{ sum_paise: string }>(
      `SELECT coalesce(sum(amount_paise), 0)::text AS sum_paise
         FROM tvastar.payment_record
        WHERE uploaded_po_id = $1::bigint`,
      [poId],
    );
    const heldPaise = po.status_code === PO_PAID ? asNum(paidSumRes.rows[0]?.sum_paise) : 0;
    const updated = await tx.query<{ version: number }>(
      `UPDATE tvastar.uploaded_po
          SET status_code = $2::smallint,
              cancelled_by = $3::bigint,
              cancelled_at = $4::timestamptz,
              cancel_reason = $5,
              unadjusted_advance_flag = ($6::bigint > 0),
              version = version + 1
        WHERE id = $1::bigint
        RETURNING version`,
      [poId, PO_CANCELLED, identity.userId, now.toISOString(), input.reason, heldPaise],
    );
    if (heldPaise > 0) {
      await tx.query(
        `UPDATE tvastar.uploaded_po_commercial
            SET held_advance_paise = $2::bigint, version = version + 1
          WHERE uploaded_po_id = $1::bigint`,
        [poId, heldPaise],
      );
    }
    // Re-point coverage to any remaining live (3102/3103) PO before deleting uncovered rows (DM-W430)
    await tx.query(
      `UPDATE tvastar.boq_line_po_coverage c
          SET uploaded_po_id = alt.uploaded_po_id,
              po_number = alt.po_number,
              po_status_code = alt.status_code,
              po_type_code = alt.po_type_code
         FROM (
           SELECT DISTINCT ON (l.store_boq_line_id)
                  l.store_boq_line_id,
                  p.id AS uploaded_po_id,
                  p.po_number,
                  p.status_code,
                  p.po_type_code
             FROM tvastar.uploaded_po_line l
             JOIN tvastar.uploaded_po p ON p.id = l.uploaded_po_id
            WHERE p.store_id = $2::bigint
              AND p.id <> $1::bigint
              AND p.status_code IN (3102, 3103)
              AND l.store_boq_line_id IS NOT NULL
            ORDER BY l.store_boq_line_id, p.status_code DESC, p.id DESC
         ) alt
        WHERE c.uploaded_po_id = $1::bigint
          AND c.store_boq_line_id = alt.store_boq_line_id`,
      [poId, storeId],
    );
    await tx.query(`DELETE FROM tvastar.boq_line_po_coverage WHERE uploaded_po_id = $1::bigint`, [poId]);
    return {
      data: { status_code: PO_CANCELLED, version: updated.rows[0]?.version ?? po.version + 1 },
      receipt: receiptOf(auditId, now, updated.rows[0]?.version ?? po.version + 1, null),
    };
  }
  if (input.to_code === PO_PAID || input.mode === 'utr_paid' || input.mode === 'ch2_gc_credit') {
    assertCommercial(identity);
    assertAnyAction(identity, [ACTION_ADV_RECORD]);
    if (input.mode === 'ch2_gc_credit') {
      const storeCredited = await tx.query<{ id: string }>(
        `SELECT id::text AS id FROM tvastar.uploaded_po
          WHERE store_id = $1::bigint AND ch2_gc_advance_pi_id IS NOT NULL LIMIT 1`,
        [storeId],
      );
      if (po.ch2_gc_advance_pi_id || storeCredited.rows.length > 0) {
        throw new AppError('DUPLICATE_CONFLICT', 'Chapter 2 GC advance is already credited on this store.');
      }
    }
    if (po.status_code !== PO_CONFIRMED) {
      throw new AppError('ILLEGAL_TRANSITION', 'Advance can be recorded only on a confirmed PO.', {
        details: {
          conflict: {
            current_version: po.version,
            current_status_code: po.status_code,
            current_status_alias: await fetchStateAlias(tx, po.status_code),
            allowed_to_codes: [PO_PAID],
            updated_at_utc: null,
            updated_by_name: null,
          },
        },
      });
    }
    if (!po.vendor_company_id) throw new AppError('NOT_FOUND', 'PO vendor is missing.');
    const todayIst = indiaDateFromInstant(now);
    if (input.paid_on && input.paid_on > todayIst) {
      throw new AppError('VALIDATION_FAILED', 'Payment date cannot be in the future (DM-W431).', {
        details: { field_errors: [{ field: 'paid_on', reason: 'future_date_not_allowed' }] },
      });
    }
    if (input.mode === 'ch2_gc_credit') {
      const existingCh2Pi = await tx.query<{
        id: string;
        pi_amount_paise: string | null;
        finance_tracker_handoff_id: string | null;
      }>(
        `SELECT id::text AS id, pi_amount_paise::text AS pi_amount_paise,
                finance_tracker_handoff_id::text AS finance_tracker_handoff_id
           FROM tvastar.po_advance_pi
          WHERE store_id = $1::bigint
            AND uploaded_po_id IS NULL
            AND status_code IN (2103, 2104)
          ORDER BY id DESC LIMIT 1`,
        [storeId],
      );
      const amount =
        input.amount_paise ??
        (existingCh2Pi.rows[0]?.pi_amount_paise ? asNum(existingCh2Pi.rows[0].pi_amount_paise) : CH2_GC_PAISE);
      const paidOn = input.paid_on ?? todayIst;
      let piId = existingCh2Pi.rows[0]?.id ?? null;
      let handoffId = existingCh2Pi.rows[0]?.finance_tracker_handoff_id ?? null;
      if (!piId) {
        const csv = Buffer.from(`gc,amount\nch2,${amount}\n`, 'utf8');
        const file = await insertParsedFile(tx, {
          storeId,
          actorId: identity.userId,
          vendorCompanyId: po.vendor_company_id,
          artifactKind: ARTIFACT_PI,
          filename: 'ch2-gc.csv',
          bytes: csv,
          extracted: { payment_kind_code: PAYMENT_KIND.CH2_GC_EARLY_ADVANCE },
          now,
        });
        const pi = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.po_advance_pi (
             store_id, uploaded_po_id, vendor_company_id, status_code, source_file_id, parsed_document_id,
             pi_number, pi_amount_paise, is_zero_advance, requested_by
           ) VALUES (
             $1::bigint, $2::bigint, $3::bigint, $4::smallint, $5::uuid, $6::bigint,
             $7, $8::bigint, false, $9::bigint
           ) RETURNING id::text AS id`,
          [storeId, poId, po.vendor_company_id, PI_UPLOADED, file.fileId, file.docId, `GC-${poId}`, amount, identity.userId],
        );
        piId = pi.rows[0]?.id ?? null;
      }
      if (!piId) throw new AppError('INTERNAL_ERROR', 'GC PI lookup/insert failed.');
      const existingPay = await tx.query<{ id: string }>(
        `SELECT id::text AS id FROM tvastar.payment_record
          WHERE po_advance_pi_id = $1::bigint AND payment_kind_code = $2::smallint`,
        [piId, PAYMENT_KIND.CH2_GC_EARLY_ADVANCE],
      );
      if (!handoffId) {
        const handoff = await tx.query<{ id: string }>(
          `INSERT INTO tvastar.finance_tracker_handoff (
             idempotency_key, store_id, vendor_company_id, handoff_kind_code, subject_table, subject_id,
             status_code, utr_ref, paid_on, synced_at
           ) VALUES ($1, $2::bigint, $3::bigint, $4::smallint, 'po_advance_pi', $5::bigint, $6::smallint, $7, $8::date, now())
           RETURNING id::text AS id`,
          [`fin:gc:${piId}`, storeId, po.vendor_company_id, HANDOFF_GC, piId, HANDOFF_PAID, input.utr_ref ?? `CH2-${poId}`, paidOn],
        );
        handoffId = handoff.rows[0]?.id ?? null;
      } else {
        await tx.query(
          `UPDATE tvastar.finance_tracker_handoff
              SET status_code = $2::smallint, utr_ref = coalesce(utr_ref, $3), paid_on = coalesce(paid_on, $4::date), synced_at = coalesce(synced_at, now()), version = version + 1
            WHERE id = $1::bigint`,
          [handoffId, HANDOFF_PAID, input.utr_ref ?? `CH2-${poId}`, paidOn],
        );
      }
      await tx.query(
        `UPDATE tvastar.po_advance_pi
            SET finance_tracker_handoff_id = $2::bigint, status_code = $3::smallint, version = version + 1
          WHERE id = $1::bigint`,
        [piId, handoffId, PI_PAID],
      );
      if (existingPay.rows.length === 0) {
        await tx.query(
          `INSERT INTO tvastar.payment_record (
             store_id, uploaded_po_id, vendor_company_id, payment_kind_code, po_advance_pi_id,
             finance_tracker_handoff_id, amount_paise, utr_ref, paid_on, recorded_by
           ) VALUES (
             $1::bigint, $2::bigint, $3::bigint, $4::smallint, $5::bigint,
             $6::bigint, $7::bigint, $8, $9::date, $10::bigint
           )`,
          [storeId, poId, po.vendor_company_id, PAYMENT_KIND.CH2_GC_EARLY_ADVANCE, piId, handoffId, amount, input.utr_ref ?? `CH2-${poId}`, paidOn, identity.userId],
        );
      } else {
        await tx.query(
          `UPDATE tvastar.uploaded_po SET ch2_gc_advance_pi_id = $2::bigint WHERE id = $1::bigint`,
          [poId, piId],
        );
      }
      await tx.query(
        `UPDATE tvastar.uploaded_po
            SET ch2_gc_advance_pi_id = $2::bigint,
                status_code = $3::smallint,
                advance_recorded_at = $4::timestamptz,
                version = version + 1
          WHERE id = $1::bigint`,
        [poId, piId, PO_PAID, now.toISOString()],
      );
    } else {
      if (!input.utr_ref || !input.paid_on) {
        throw new AppError('VALIDATION_FAILED', 'UTR and paid date are required.', {
          details: { field_errors: [{ field: 'utr_ref', reason: 'required' }] },
        });
      }
      const pi = await tx.query<{
        id: string;
        status_code: number;
        pi_amount_paise: string;
        finance_tracker_handoff_id: string | null;
      }>(
        `SELECT id::text AS id, status_code, pi_amount_paise::text AS pi_amount_paise,
                finance_tracker_handoff_id::text AS finance_tracker_handoff_id
           FROM tvastar.po_advance_pi
          WHERE uploaded_po_id = $1::bigint
            AND status_code IN (2102, 2103)
          ORDER BY id DESC
          LIMIT 1`,
        [poId],
      );
      const piRow = pi.rows[0];
      if (!piRow || !piRow.finance_tracker_handoff_id) {
        throw new AppError('GUARD_FAILED', 'Pass the advance PI to Finance before UTR sync.', {
          details: {
            blocked_by: {
              guard_key: GUARD_ADVANCE,
              subject_table: 'uploaded_po',
              subject_id: poId,
              holder_role_code: null,
              holder_role_alias: null,
              holder_name: null,
            },
          },
        });
      }
      const amount = input.amount_paise ?? asNum(piRow.pi_amount_paise);
      const dup = await tx.query(
        `SELECT id FROM tvastar.payment_record
          WHERE utr_ref = $1 AND payment_kind_code = $2::smallint
            AND store_id = $3::bigint AND vendor_company_id = $4::bigint`,
        [input.utr_ref, PAYMENT_KIND.CH3_PACKAGE_ADVANCE, storeId, po.vendor_company_id],
      );
      if (dup.rows.length > 0) {
        throw new AppError('DUPLICATE_CONFLICT', 'This UTR is already recorded.');
      }
      await tx.query(
        `INSERT INTO tvastar.payment_record (
           store_id, uploaded_po_id, vendor_company_id, payment_kind_code, po_advance_pi_id,
           finance_tracker_handoff_id, amount_paise, utr_ref, paid_on, recorded_by
         ) VALUES (
           $1::bigint, $2::bigint, $3::bigint, $4::smallint, $5::bigint,
           $6::bigint, $7::bigint, $8, $9::date, $10::bigint
         )`,
        [
          storeId,
          poId,
          po.vendor_company_id,
          PAYMENT_KIND.CH3_PACKAGE_ADVANCE,
          piRow.id,
          piRow.finance_tracker_handoff_id,
          amount,
          input.utr_ref,
          input.paid_on,
          identity.userId,
        ],
      );
      if (piRow.finance_tracker_handoff_id) {
        await tx.query(
          `UPDATE tvastar.finance_tracker_handoff
              SET status_code = $2::smallint,
                  utr_ref = $3,
                  paid_on = $4::date,
                  synced_at = now(),
                  version = version + 1
            WHERE id = $1::bigint`,
          [piRow.finance_tracker_handoff_id, HANDOFF_PAID, input.utr_ref, input.paid_on],
        );
      }
      await tx.query(
        `UPDATE tvastar.po_advance_pi
            SET status_code = $2::smallint, version = version + 1
          WHERE id = $1::bigint`,
        [piRow.id, PI_PAID],
      );
      await tx.query(
        `UPDATE tvastar.uploaded_po
            SET status_code = $2::smallint,
                advance_recorded_at = $3::timestamptz,
                version = version + 1
          WHERE id = $1::bigint`,
        [poId, PO_PAID, now.toISOString()],
      );
    }
    await tx.query(
      `UPDATE tvastar.boq_line_po_coverage
          SET po_status_code = $2::smallint
        WHERE uploaded_po_id = $1::bigint`,
      [poId, PO_PAID],
    );
    const auditId = await transitionOrThrow(tx, {
      fromCode: PO_CONFIRMED,
      toCode: PO_PAID,
      roleCodes: identity.roleCodes,
      subjectTable: 'uploaded_po',
      subjectId: poId,
      storeId,
      actorUserId: identity.userId,
      eventTypeCode: input.mode === 'ch2_gc_credit' ? AUDIT_HANDOFF : AUDIT_PO,
      guardKey: GUARD_ADVANCE,
      version: po.version,
      now,
      delta: { reason_code: input.mode === 'ch2_gc_credit' ? 'ch2_gc_credited' : 'utr_synced', after: { status_code: PO_PAID } },
    });
    const version = po.version + 1;
    return {
      data: { status_code: PO_PAID, version, handoff_status_code: HANDOFF_PAID },
      receipt: receiptOf(auditId, now, version, null),
    };
  }
  throw new AppError('ILLEGAL_TRANSITION', 'That PO move is not available.', {
    details: {
      conflict: {
        current_version: po.version,
        current_status_code: po.status_code,
        current_status_alias: await fetchStateAlias(tx, po.status_code),
        allowed_to_codes: [],
        updated_at_utc: null,
        updated_by_name: null,
      },
    },
  });
}

export async function addSiteInstruction(
  tx: PoolClient,
  identity: NormalizedIdentity,
  now: Date,
  storeId: string,
  poId: string,
  input: SiteInstructionInput,
): Promise<WriteExecutionResult<Record<string, unknown>>> {
  assertScreen(identity, [PROC_SCREEN, PO_SCREEN]);
  assertAnyAction(identity, [ACTION_PREPARE, ACTION_UPLOAD]);
  const store = await loadStore(tx, storeId);
  assertNotFrozen(store);
  const po = await loadPoForTransition(tx, storeId, poId);
  if (!po.vendor_company_id) throw new AppError('NOT_FOUND', 'PO vendor is missing.');
  const inserted = await tx.query<{ id: string }>(
    `INSERT INTO tvastar.po_site_instruction (
       store_id, uploaded_po_id, vendor_company_id, status_code, instruction_text, created_by
     ) VALUES ($1::bigint, $2::bigint, $3::bigint, 3210, $4, $5::bigint)
     RETURNING id::text AS id`,
    [storeId, poId, po.vendor_company_id, input.instruction_text, identity.userId],
  );
  const id = inserted.rows[0]?.id;
  if (!id) throw new AppError('INTERNAL_ERROR', 'Site instruction insert failed.');
  if (input.estimated_extra_paise !== undefined) {
    assertCommercial(identity);
    await tx.query(
      `INSERT INTO tvastar.po_site_instruction_commercial (
         po_site_instruction_id, store_id, vendor_company_id, estimated_extra_paise
       ) VALUES ($1::bigint, $2::bigint, $3::bigint, $4::bigint)`,
      [id, storeId, po.vendor_company_id, input.estimated_extra_paise],
    );
  }
  const auditId = await recordAuditEvent(tx, {
    storeId,
    actorUserId: identity.userId,
    originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: AUDIT_PO,
    subjectTable: 'po_site_instruction',
    subjectId: id,
    delta: { reason_code: 'site_instruction', after: { status_code: 3210 } },
    effectiveAt: now,
  });
  return {
    data: { po_site_instruction_id: id, commercial_hidden: !identity.commercialAllowed },
    receipt: receiptOf(auditId, now, 1, null),
  };
}

function isExceptionLine(line: { is_no_rc: boolean; rate_expired_on: string | null; flag_codes_json: unknown }): boolean {
  const flags = Array.isArray(line.flag_codes_json) ? line.flag_codes_json : [];
  return line.is_no_rc || line.rate_expired_on !== null || flags.length > 0;
}

export async function getEstimate(
  tx: PoolClient,
  identity: NormalizedIdentity,
  storeId: string,
): Promise<Record<string, unknown>> {
  assertScreen(identity, [ESTIMATE_SCREEN]);
  assertCommercial(identity);
  await loadStore(tx, storeId);
  const est = await tx.query<{
    id: string;
    status_code: number;
    version: number;
    grand_total_paise: string;
    boq_total_paise: string;
    outside_boq_total_paise: string;
    tax_paise: string;
    approver_role_code: number;
    boq_version_no: number;
  }>(
    `SELECT id::text AS id, status_code, version,
            grand_total_paise::text AS grand_total_paise,
            boq_total_paise::text AS boq_total_paise,
            outside_boq_total_paise::text AS outside_boq_total_paise,
            tax_paise::text AS tax_paise,
            approver_role_code, boq_version_no
       FROM tvastar.store_estimate
      WHERE store_id = $1::bigint
      ORDER BY version_no DESC
      LIMIT 1`,
    [storeId],
  );
  const boqVersion = est.rows[0]?.boq_version_no ?? 1;
  const lines = await tx.query<{
    id: string;
    item_code: string | null;
    is_no_rc: boolean;
    rate_expired_on: string | null;
    flag_codes_json: unknown;
    line_amount_paise: string | null;
    effective_rate_paise: string | null;
    no_rc_priced_by: string | null;
  }>(
    `SELECT b.id::text AS id, b.item_code, b.is_no_rc, b.rate_expired_on::text AS rate_expired_on,
            b.flag_codes_json,
            c.line_amount_paise::text AS line_amount_paise,
            c.effective_rate_paise::text AS effective_rate_paise,
            c.no_rc_priced_by::text AS no_rc_priced_by
       FROM tvastar.store_boq_line b
       LEFT JOIN tvastar.store_boq_line_commercial c ON c.store_boq_line_id = b.id
      WHERE b.store_id = $1::bigint
        AND b.boq_version_no = $2::integer
      ORDER BY b.line_no`,
    [storeId, boqVersion],
  );
  const exceptionOnly = procHeadOnly(identity);
  const visible = exceptionOnly ? lines.rows.filter((line) => isExceptionLine(line)) : lines.rows;
  const header = est.rows[0];
  return {
    exception_only: exceptionOnly,
    estimate: header
      ? {
          id: header.id,
          status_code: header.status_code,
          version: header.version,
          grand_total_paise: asNum(header.grand_total_paise),
          boq_total_paise: asNum(header.boq_total_paise),
          outside_boq_total_paise: asNum(header.outside_boq_total_paise),
          tax_paise: asNum(header.tax_paise),
          approver_role_code: header.approver_role_code,
        }
      : null,
    lines: visible.map((line) => ({
      store_boq_line_id: line.id,
      item_code: line.item_code,
      is_no_rc: line.is_no_rc,
      rate_expired_on: line.rate_expired_on,
      line_amount_paise: line.line_amount_paise === null ? null : asNum(line.line_amount_paise),
      effective_rate_paise: line.effective_rate_paise === null ? null : asNum(line.effective_rate_paise),
      no_rc_priced_by: line.no_rc_priced_by,
    })),
  };
}

export async function getProcurement(
  tx: PoolClient,
  identity: NormalizedIdentity,
  storeId: string,
): Promise<Record<string, unknown>> {
  assertScreen(identity, [PROC_SCREEN]);
  await loadStore(tx, storeId);
  const rows = await tx.query<{
    id: string;
    po_number: string | null;
    status_code: number;
    po_type_code: number;
    vendor_company_id: string | null;
    requested_at: Date;
  }>(
    `SELECT id::text AS id, po_number, status_code, po_type_code,
            vendor_company_id::text AS vendor_company_id, requested_at
       FROM tvastar.uploaded_po
      WHERE store_id = $1::bigint
      ORDER BY id`,
    [storeId],
  );
  return {
    commercial_hidden: !identity.commercialAllowed,
    uploaded_pos: rows.rows.map((row) => ({
      id: row.id,
      po_number: row.po_number,
      status_code: asNum(row.status_code),
      po_type_code: asNum(row.po_type_code),
      vendor_company_id: row.vendor_company_id,
      upload_due_on: addCalendarDays(indiaDateFromInstant(new Date(row.requested_at)), 3),
    })),
  };
}

export async function getPosMetadata(
  tx: PoolClient,
  identity: NormalizedIdentity,
  storeId: string,
): Promise<Record<string, unknown>> {
  assertScreen(identity, [PO_SCREEN, PROC_SCREEN]);
  await loadStore(tx, storeId);
  const commercial = identity.commercialAllowed;
  const coverage = await tx.query<{
    store_boq_line_id: string;
    item_code: string | null;
    line_no: number;
    uploaded_po_id: string | null;
    po_number: string | null;
    po_status_code: number | null;
  }>(
    `SELECT b.id::text AS store_boq_line_id,
            b.item_code,
            b.line_no,
            c.uploaded_po_id::text AS uploaded_po_id,
            c.po_number,
            c.po_status_code
       FROM tvastar.store_boq_line b
       LEFT JOIN tvastar.boq_line_po_coverage c ON c.store_boq_line_id = b.id
      WHERE b.store_id = $1::bigint
      ORDER BY b.line_no`,
    [storeId],
  );
  const fn = await tx.query<{ store_boq_line_id: string; po_uploaded: boolean }>(
    `SELECT store_boq_line_id::text AS store_boq_line_id, po_uploaded
       FROM tvastar.get_boq_po_coverage($1::bigint, 1)`,
    [storeId],
  );
  const fnMap = new Map(fn.rows.map((row) => [row.store_boq_line_id, row.po_uploaded]));
  const posSql = commercial
    ? `SELECT p.id::text AS id, p.po_number, p.status_code, p.po_type_code,
              p.vendor_company_id::text AS vendor_company_id, p.version,
              pc.base_amount_paise::text AS base_amount_paise,
              pc.tax_paise::text AS tax_paise,
              pc.held_advance_paise::text AS held_advance_paise
         FROM tvastar.uploaded_po p
         LEFT JOIN tvastar.uploaded_po_commercial pc ON pc.uploaded_po_id = p.id
        WHERE p.store_id = $1::bigint
        ORDER BY p.id`
    : `SELECT p.id::text AS id, p.po_number, p.status_code, p.po_type_code,
              p.vendor_company_id::text AS vendor_company_id, p.version,
              NULL::text AS base_amount_paise,
              NULL::text AS tax_paise,
              NULL::text AS held_advance_paise
         FROM tvastar.uploaded_po p
        WHERE p.store_id = $1::bigint
        ORDER BY p.id`;
  const pos = await tx.query<{
    id: string;
    po_number: string | null;
    status_code: number;
    po_type_code: number;
    vendor_company_id: string | null;
    version: number;
    base_amount_paise: string | null;
    tax_paise: string | null;
    held_advance_paise: string | null;
  }>(posSql, [storeId]);
  const isVendorCaller = identity.isOutside === true || identity.vendorCompanyId !== null;
  return {
    commercial_hidden: !commercial,
    lines: isVendorCaller
      ? []
      : coverage.rows.map((row) => {
          const fromCoverage = row.uploaded_po_id !== null && asNum(row.po_status_code) !== PO_CANCELLED;
          const fromFn = fnMap.get(row.store_boq_line_id) === true;
          return {
            store_boq_line_id: row.store_boq_line_id,
            item_code: row.item_code,
            line_no: asNum(row.line_no),
            po_uploaded: fromCoverage || fromFn,
            uploaded_po_id: row.uploaded_po_id,
            po_number: row.po_number,
            po_status_code: row.po_status_code === null ? null : asNum(row.po_status_code),
          };
        }),
    uploaded_pos: pos.rows.map((row) => ({
      id: row.id,
      po_number: row.po_number,
      status_code: asNum(row.status_code),
      po_type_code: asNum(row.po_type_code),
      vendor_company_id: row.vendor_company_id,
      version: asNum(row.version),
      base_amount_paise: commercial && row.base_amount_paise !== null ? asNum(row.base_amount_paise) : null,
      tax_paise: commercial && row.tax_paise !== null ? asNum(row.tax_paise) : null,
      held_advance_paise: commercial && row.held_advance_paise !== null ? asNum(row.held_advance_paise) : null,
    })),
  };
}

export function budgetFlagEnabled(): boolean {
  return process.env['FEATURE_CH3_BUDGET_VIEW'] === 'true';
}

export async function getBudget(
  tx: PoolClient,
  identity: NormalizedIdentity,
  storeId: string,
): Promise<Record<string, unknown>> {
  if (!budgetFlagEnabled()) {
    throw new AppError('NOT_FOUND', 'Budget view is not available.');
  }
  assertScreen(identity, [BUDGET_SCREEN]);
  assertCommercial(identity);
  await loadStore(tx, storeId);
  const est = await tx.query<{ grand_total_paise: string; status_code: number }>(
    `SELECT grand_total_paise::text AS grand_total_paise, status_code
       FROM tvastar.store_estimate
      WHERE store_id = $1::bigint
      ORDER BY version_no DESC
      LIMIT 1`,
    [storeId],
  );
  const row = est.rows[0];
  return {
    store_id: storeId,
    grand_total_paise: row ? asNum(row.grand_total_paise) : null,
    status_code: row ? asNum(row.status_code) : null,
  };
}
