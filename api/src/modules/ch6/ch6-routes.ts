// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 6 routes (slice 010). Bill/asset helpers are inlined: the core barrel
 * does not export `ch6` until the parent wave rebuilds it.
 */
import { createHash } from 'node:crypto';
import type { PoolClient } from 'pg';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { BigIntIdSchema, CodeIntSchema, IsoDateSchema, UuidV7Schema } from '@tvastar/contracts';
import {
  AppError,
  addCalendarDays,
  addCalendarMonths,
  divRoundHalfUp,
  indiaDateFromInstant,
  isRetiredCode,
  toCsv,
  type NextHolder,
  type WriteReceipt,
} from '@tvastar/core';
import {
  AUDIT_ORIGIN_CODE,
  executeStateTransition,
  recordAuditEvent,
  withRlsTx,
} from '@tvastar/db';
import {
  applyStandardHeaders,
  replySuccess,
  zodErrorToAppError,
} from '../../http/error-handler.js';
import type { ModuleDeps } from '../shell/shell-routes.js';
import {
  buildVersionConflictError,
  fetchStateAlias,
  hasAnyRole,
  mapTransitionErrorToAppError,
  resolveRequestIdentity,
  runIdempotentWrite,
  toRlsScope,
  type NormalizedIdentity,
  type WriteExecutionResult,
} from '../shell/store-spine-service.js';

const QR_ORIGIN = 'https://tvastar.ops.example.org';
const CH6_ACTOR_ROLES = new Set([9002, 9003, 9010, 9012, 9013, 9015, 9016, 9018, 9019, 9021, 9023]);
const ASSET_SEGMENT: Readonly<Record<number, string>> = {
  9581: 'HVAC', 9582: 'UPS', 9583: 'CCTV', 9584: 'SIGN', 9585: 'WATR',
  9586: 'CLIN', 9587: 'IT', 9588: 'FIRE', 9589: 'FURN', 9590: 'OTHR',
};
const ROLE_ALIAS: Readonly<Record<number, string>> = {
  9002: 'pm', 9003: 'proj_head', 9010: 'finance', 9012: 'city_fm', 9013: 'central_fm',
  9015: 'cfo', 9016: 'cpo', 9019: 'vendor', 9021: 'vendor_supervisor', 9025: 'opening_team',
};

const QtySchema = z.string().regex(/^\d{1,9}(\.\d{1,3})?$/);
const ExtraSchema = z.record(z.string().max(80), z.union([z.string().max(500), z.number(), z.boolean(), z.null()]));
const StoreParams = z.object({ storeId: BigIntIdSchema }).strict();
const BillParams = z.object({ storeId: BigIntIdSchema, billId: BigIntIdSchema }).strict();
const LineParams = z.object({ storeId: BigIntIdSchema, billId: BigIntIdSchema, lineId: BigIntIdSchema }).strict();
const NdcParams = z.object({ storeId: BigIntIdSchema, ndcId: BigIntIdSchema }).strict();
const RetParams = z.object({ storeId: BigIntIdSchema, retId: BigIntIdSchema }).strict();
const DocParams = z.object({ storeId: BigIntIdSchema, docId: BigIntIdSchema }).strict();
const SlotParams = z.object({ storeId: BigIntIdSchema, docId: BigIntIdSchema, slotId: BigIntIdSchema }).strict();
const AssetParams = z.object({ storeId: BigIntIdSchema, assetId: BigIntIdSchema }).strict();
const ReqParams = z.object({ storeId: BigIntIdSchema, reqId: BigIntIdSchema }).strict();
const RoundParams = z.object({ storeId: BigIntIdSchema, roundId: BigIntIdSchema }).strict();

const BillCreateBody = z.object({
  uploaded_po_id: BigIntIdSchema.optional(),
  po_type_code: CodeIntSchema.optional(),
  bill_no: z.string().trim().min(1).max(80),
  bill_file_id: UuidV7Schema,
  jmr_file_id: UuidV7Schema.optional(),
  is_supply_only_no_jmr: z.boolean().optional(),
  lines: z.array(z.object({
    line_no: z.number().int().positive().optional(),
    uploaded_po_line_id: BigIntIdSchema.optional(),
    description: z.string().trim().min(1).max(500),
    unit: z.string().trim().min(1).max(40),
    billed_qty: QtySchema,
    billed_rate_paise: z.number().int().nonnegative(),
    jmr_qty: QtySchema.optional(),
    extra: z.boolean().optional(),
    extra_fields: ExtraSchema.optional(),
  }).strict()).min(1).max(200),
}).strict();

const RevisionPointItemSchema = z.object({
  part_ref: z.string().trim().max(120).optional().default('bill'),
  point_text: z.string().trim().min(1).max(2000),
}).strict();

const TransitionBody = z.object({
  to_code: CodeIntSchema,
  expected_version: z.number().int().min(1).optional(),
  return_note: z.string().trim().min(1).max(2000).optional(),
  revision_points: z.array(RevisionPointItemSchema).optional(),
  payable_tax_paise: z.number().int().nonnegative().optional(),
  jmr_file_id: UuidV7Schema.optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
}).strict();

const LinePatchBody = z.object({
  expected_version: z.number().int().min(1).optional(),
  billed_qty: QtySchema.optional(),
  billed_rate_paise: z.number().int().nonnegative().optional(),
  ratified_qty: QtySchema.optional(),
  ratified_rate_paise: z.number().int().nonnegative().optional(),
  flag_code: z.union([z.literal(9561), z.literal(9562), z.literal(9563), z.literal(9564)]).nullable().optional(),
  pm_note: z.string().max(1000).nullable().optional(),
  manual_checked: z.boolean().optional(),
  extra_fields: ExtraSchema.optional(),
}).strict();

const OverPoBody = z.object({
  decision: z.enum(['approve', 'return']),
  expected_version: z.number().int().min(1).optional(),
  point_text: z.string().trim().min(1).max(2000).optional(),
}).strict();

const PaymentBody = z.object({
  final_bill_id: BigIntIdSchema,
  amount_paise: z.number().int().positive(),
  tax_paise: z.number().int().nonnegative().optional(),
  utr_ref: z.string().trim().min(1).max(80),
  paid_on: IsoDateSchema,
  expected_version: z.number().int().min(1).optional(),
  proof_file_id: UuidV7Schema.optional(),
}).strict();

const NdcBody = z.object({
  final_bill_id: BigIntIdSchema.optional(),
  uploaded_po_id: BigIntIdSchema.optional(),
  signed_file_id: UuidV7Schema,
  signed_on: IsoDateSchema,
  is_provisional: z.literal(false).optional(),
}).strict();

const NdcVerifyBody = z.object({
  expected_version: z.number().int().min(1).optional(),
  expected_bill_version: z.number().int().min(1).optional(),
}).strict();

const RetentionBody = z.object({
  expected_version: z.number().int().min(1).optional(),
  hold_reason: z.string().trim().min(1).max(500).optional(),
  utr_ref: z.string().trim().min(1).max(80).optional(),
  paid_on: IsoDateSchema.optional(),
  amount_paise: z.number().int().positive().optional(),
}).strict();

const AssetCreateBody = z.object({
  category_code: z.number().int().min(9581).max(9590),
  name: z.string().trim().min(1).max(200),
  make_model: z.string().trim().max(200).optional(),
  serial_no: z.string().trim().max(120).optional(),
  cost_paise: z.number().int().nonnegative().optional(),
}).strict();

const AssetChangeBody = z.object({
  is_transfer: z.boolean(),
  target_store_id: BigIntIdSchema.optional(),
  reason: z.string().trim().min(1).max(500),
  origin_proof_file_id: UuidV7Schema.optional(),
  destination_proof_file_id: UuidV7Schema.optional(),
}).strict();

const AssetDecisionBody = z.object({
  decision: z.enum(['approve', 'return']),
  expected_version: z.number().int().min(1).optional(),
  point_text: z.string().trim().min(1).max(2000).optional(),
}).strict();

const AssetCompleteBody = z.object({
  expected_version: z.number().int().min(1).optional(),
  origin_proof_file_id: UuidV7Schema.optional(),
  destination_proof_file_id: UuidV7Schema.optional(),
  disposition_note: z.string().trim().min(1).max(500).optional(),
}).strict();

const RoundOpenBody = z.object({ due_on: IsoDateSchema.optional() }).strict();
const ScanBody = z.object({
  asset_id: BigIntIdSchema.optional(),
  scanned_tag_code: z.string().trim().min(1).max(80),
  photo_file_id: UuidV7Schema,
  gps_lat_e6: z.number().int().min(-90_000_000).max(90_000_000).nullable().optional(),
  gps_lng_e6: z.number().int().min(-180_000_000).max(180_000_000).nullable().optional(),
  gps_accuracy_m: z.number().int().nonnegative().nullable().optional(),
}).strict().refine((v) => (v.gps_lat_e6 == null) === (v.gps_lng_e6 == null), {
  message: 'gps_lat_e6 and gps_lng_e6 must both be present or both be null',
  path: ['gps_lat_e6'],
});

const ReviewBody = z.object({
  overall_summary: z.string().trim().min(1).max(4000),
  lesson_text: z.string().trim().min(1).max(4000).optional(),
}).strict();

const LessonBody = z.object({
  store_review_id: BigIntIdSchema.optional(),
  original_finding_text: z.string().trim().min(1).max(4000),
  chapter_code: z.number().int().min(9651).max(9657).optional(),
}).strict();

type BillCreate = z.infer<typeof BillCreateBody>;
type TransitionReq = z.infer<typeof TransitionBody>;

interface Ctx {
  readonly tx: PoolClient;
  readonly identity: NormalizedIdentity;
  readonly now: Date;
}

interface StoreHead {
  readonly id: string;
  readonly store_code: string | null;
  readonly construction_end_date: string | null;
  readonly go_live_date: string | null;
  readonly technical_closed_at: Date | null;
  readonly commercial_closed_at: Date | null;
  readonly document_custodian_role_code: number;
  readonly city_id: string;
}

interface BillHead {
  readonly id: string;
  readonly store_id: string;
  readonly uploaded_po_id: string;
  readonly vendor_company_id: string;
  readonly status_code: number;
  readonly version: number;
  readonly is_over_po: boolean;
  readonly jmr_file_id: string | null;
  readonly is_supply_only_no_jmr: boolean;
  readonly billed_base_paise: string;
  readonly billed_tax_paise: string;
  readonly payable_base_paise: string;
  readonly payable_tax_paise: string;
  readonly retention_held_paise: string;
  readonly due_now_paise: string;
  readonly po_base_paise: string;
  readonly finance_tracker_handoff_id: string | null;
  readonly retention_id: string | null;
  readonly retention_status_code: number | null;
  readonly over_po_cycle_id: string | null;
}

function parseStrict<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw zodErrorToAppError(parsed.error);
  return parsed.data;
}

function flagOn(name: string): boolean {
  const raw = (process.env[name] ?? '').trim().toLowerCase();
  return raw === '1' || raw === 'true' || raw === 'on' || raw === 'yes';
}

function features() {
  return {
    FEATURE_CH6_AI_BILL_CHECK_R2: flagOn('FEATURE_CH6_AI_BILL_CHECK_R2'),
    FEATURE_CH6_STORE_REVIEW_R3: flagOn('FEATURE_CH6_STORE_REVIEW_R3'),
  };
}

function num(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function iso(value: Date | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

function qtyToMilli(qty: string): bigint {
  const m = /^(\d{1,9})(?:\.(\d{1,3}))?$/.exec(qty.trim());
  if (m === null) throw new AppError('VALIDATION_FAILED', 'Quantity is invalid.', {
    details: { field_errors: [{ field: 'billed_qty', reason: 'invalid_quantity' }] },
  });
  const whole = BigInt(m[1] ?? '0');
  const frac = BigInt((m[2] ?? '').padEnd(3, '0') || '0');
  return whole * 1000n + frac;
}

function lineAmount(qtyMilli: bigint, ratePaise: bigint): bigint {
  return divRoundHalfUp(qtyMilli * ratePaise, 1000n);
}

function flagLine(input: {
  readonly hasPoLine: boolean;
  readonly poQtyMilli: bigint | null;
  readonly jmrQtyMilli: bigint | null;
  readonly billedQtyMilli: bigint;
  readonly poRatePaise: bigint | null;
  readonly billedRatePaise: bigint;
}): number {
  if (!input.hasPoLine) return 9564;
  if (input.poQtyMilli !== null && input.billedQtyMilli > input.poQtyMilli) return 9562;
  if (input.jmrQtyMilli !== null && input.billedQtyMilli > input.jmrQtyMilli) return 9562;
  if (input.poRatePaise !== null && input.billedRatePaise > input.poRatePaise) return 9563;
  return 9561;
}

function formatAssetTag(storeCode: string, categoryCode: number, running: number): string {
  const seg = ASSET_SEGMENT[categoryCode];
  if (seg === undefined) {
    throw new AppError('VALIDATION_FAILED', 'Asset category is not in 9581..9590.', {
      details: { field_errors: [{ field: 'category_code', reason: 'unknown_category' }] },
    });
  }
  return `${storeCode.trim().toUpperCase()}-${seg}-${String(running).padStart(3, '0')}`;
}

function assetQrUrl(tag: string): string {
  return `${QR_ORIGIN}/a/${encodeURIComponent(tag)}`;
}

function holder(roleCode: number, dueAt: string | null = null): NextHolder {
  return {
    role_code: roleCode,
    role_alias: ROLE_ALIAS[roleCode] ?? 'role',
    user_id: null,
    display_name: null,
    due_at_utc: dueAt,
  };
}

function receipt(auditId: string, version: number, now: Date, next: NextHolder | null): WriteReceipt {
  return { receipt_id: auditId, received_at_utc: now.toISOString(), version, next_holder: next };
}

function guardFailed(guardKey: string, table: string, subjectId: string | null, roleCode: number | null): AppError {
  return new AppError('GUARD_FAILED', `Guard ${guardKey} blocked this Chapter 6 action.`, {
    details: {
      blocked_by: {
        guard_key: guardKey,
        subject_table: table,
        subject_id: subjectId,
        holder_role_code: roleCode,
        holder_role_alias: roleCode === null ? null : (ROLE_ALIAS[roleCode] ?? null),
        holder_name: null,
      },
    },
  });
}

function requireVersion(value: number | undefined): number {
  if (value === undefined) {
    throw new AppError('PRECONDITION_REQUIRED', 'expected_version is required.');
  }
  return value;
}

function assertAccess(
  identity: NormalizedIdentity,
  opts: { readonly commercial?: boolean; readonly screens: readonly string[]; readonly roles?: readonly number[] },
): void {
  if (identity.roleCodes.includes(9025) && !identity.roleCodes.some((role) => CH6_ACTOR_ROLES.has(role))) {
    throw new AppError('FORBIDDEN_ROLE', 'Opening team cannot use Chapter 6.');
  }
  if (opts.commercial === true) {
    const fm = identity.roleCodes.includes(9012) || identity.roleCodes.includes(9013);
    if (fm && !identity.commercialAllowed) {
      throw new AppError('FORBIDDEN_COMMERCIAL', 'Facilities roles cannot read commercial Chapter 6 records.');
    }
  }
  const screenOk = opts.screens.some((screen) => identity.allowedScreens.includes(screen));
  const roleOk = (opts.roles ?? []).some((role) => identity.roleCodes.includes(role));
  if (!screenOk && !roleOk) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role cannot open this Chapter 6 screen.');
  }
}

function payloadText(payload: Record<string, unknown> | undefined, key: string): string | null {
  const value = payload?.[key];
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

async function rows<T>(
  tx: PoolClient,
  sql: string,
  params: readonly unknown[] = [],
): Promise<T[]> {
  const res = await tx.query(sql, params as never[]);
  return res.rows as T[];
}

async function transition(ctx: Ctx, input: {
  readonly fromCode: number;
  readonly toCode: number;
  readonly subjectTable: string;
  readonly subjectId: string;
  readonly storeId: string;
  readonly eventTypeCode: number;
  readonly guardKey: string;
  readonly version: number;
  readonly extraFlags?: Readonly<Record<string, boolean>>;
  readonly finalBillStatusCode?: number;
  readonly ndcVerified?: boolean;
  readonly after?: Record<string, number | boolean>;
}): Promise<string> {
  try {
    const result = await executeStateTransition(ctx.tx, {
      fromCode: input.fromCode,
      toCode: input.toCode,
      roleCodes: ctx.identity.roleCodes,
      subjectTable: input.subjectTable,
      subjectId: input.subjectId,
      storeId: input.storeId,
      actorUserId: ctx.identity.userId,
      originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: input.eventTypeCode,
      effectiveAt: ctx.now,
      guardContext: {
        flags: { [input.guardKey]: true, ...input.extraFlags },
        ...(input.finalBillStatusCode !== undefined ? { finalBillStatusCode: input.finalBillStatusCode } : {}),
        ...(input.ndcVerified !== undefined ? { ndcVerified: input.ndcVerified } : {}),
      },
      delta: {
        before: { status_code: input.fromCode },
        after: { status_code: input.toCode, ...input.after },
      },
    });
    return result.auditEventId;
  } catch (err) {
    const alias = await fetchStateAlias(ctx.tx, input.fromCode);
    mapTransitionErrorToAppError(err, {
      subjectTable: input.subjectTable,
      subjectId: input.subjectId,
      currentVersion: input.version,
      currentStatusCode: input.fromCode,
      currentStatusAlias: alias,
    });
  }
}

async function loadStore(tx: PoolClient, storeId: string, lock: boolean): Promise<StoreHead> {
  const found = await rows<StoreHead>(tx, `
    SELECT id::text AS id, store_code, construction_end_date::text AS construction_end_date,
           go_live_date::text AS go_live_date, technical_closed_at, commercial_closed_at,
           document_custodian_role_code, city_id::text AS city_id
      FROM tvastar.store
     WHERE id = $1::bigint
     ${lock ? 'FOR UPDATE' : ''}`, [storeId]);
  const store = found[0];
  if (store === undefined) throw new AppError('NOT_FOUND', 'Store not found.');
  return store;
}

async function requireQrDays(tx: PoolClient, now: Date = new Date()): Promise<number> {
  const found = await rows<{ days: string | null }>(tx, `
    SELECT payload_json->>'qr_verification_interval_days' AS days
      FROM tvastar.master_version
     WHERE kind_code = 9735
       AND sub_key = 'qr_recheck'
       AND effective_from <= $1
       AND (effective_to IS NULL OR effective_to > $1)
     ORDER BY version_no DESC
     LIMIT 1`, [now]);
  if (found[0] === undefined || found[0].days === null) {
    return 180;
  }
  const days = num(found[0].days);
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw guardFailed('qr_verification_interval_days', 'master_version', null, null);
  }
  return days;
}

async function nextQrDue(tx: PoolClient, storeId: string, now: Date): Promise<string> {
  const days = await requireQrDays(tx, now);
  const signed = await rows<{ d: string | null }>(tx, `
    SELECT (signed_off_at AT TIME ZONE 'Asia/Kolkata')::date::text AS d
      FROM tvastar.handover_document
     WHERE store_id = $1::bigint AND status_code = 6103 AND signed_off_at IS NOT NULL
     ORDER BY version_no DESC
     LIMIT 1`, [storeId]);
  const base = signed[0]?.d ?? indiaDateFromInstant(now);
  return addCalendarDays(base, days);
}

async function ensureMaster(ctx: Ctx, kindCode: number, reason: string): Promise<string> {
  const existing = await rows<{ id: string }>(ctx.tx, `
    SELECT id::text AS id FROM tvastar.master_version
     WHERE kind_code = $1::smallint AND sub_key = ''
     ORDER BY version_no DESC LIMIT 1`, [kindCode]);
  const hit = existing[0];
  if (hit !== undefined) return hit.id;
  const inserted = await rows<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.master_version (
      kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason, payload_json, changed_by
    ) VALUES ($1::smallint, '', 1, 9003, TIMESTAMPTZ '2020-06-06T00:00:00Z', $2, '{}'::jsonb, $3::bigint)
    RETURNING id::text AS id`, [kindCode, reason, ctx.identity.userId]);
  const row = inserted[0];
  if (row === undefined) throw new AppError('NOT_FOUND', 'Master version was not created.');
  return row.id;
}

async function ensureHandoverSlots(ctx: Ctx, storeId: string): Promise<string> {
  const masterId = await ensureMaster(ctx, 9711, 'ch6_handover_slots');
  const slots = await rows<{ id: string }>(ctx.tx, `
    SELECT id::text AS id FROM tvastar.handover_doc_slot WHERE master_version_id = $1::bigint`, [masterId]);
  if (slots.length > 0) return masterId;
  const sha = createHash('sha256').update(`ch6-handover-slot:${storeId}`).digest('hex');
  const file = await rows<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.file_blob (
      sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code,
      store_id, is_commercial, uploaded_by
    ) VALUES ($1, 'text/plain', 24, 'handover-slot.txt', 9335, 9302, $2::bigint, false, $3::bigint)
    RETURNING id::text AS id`, [sha, storeId, ctx.identity.userId]);
  const fileId = file[0]?.id;
  if (fileId === undefined) throw new AppError('NOT_FOUND', 'Handover template file was not created.');
  await ctx.tx.query(`
    INSERT INTO tvastar.handover_doc_slot (master_version_id, slot_name, supplier_role_code, template_file_id, sort_order)
    VALUES ($1::bigint, 'as_built', 9019, $2::uuid, 1)`, [masterId, fileId]);
  return masterId;
}

async function conflict(tx: PoolClient, version: number, statusCode: number): Promise<never> {
  const alias = await fetchStateAlias(tx, statusCode);
  throw buildVersionConflictError({
    currentVersion: version,
    currentStatusCode: statusCode,
    currentStatusAlias: alias,
  });
}

async function loadBill(tx: PoolClient, storeId: string, billId: string, lock: boolean): Promise<BillHead> {
  const found = await rows<BillHead>(tx, `
    SELECT b.id::text AS id, b.store_id::text AS store_id, b.uploaded_po_id::text AS uploaded_po_id,
           b.vendor_company_id::text AS vendor_company_id, b.status_code, b.version, b.is_over_po,
           b.jmr_file_id::text AS jmr_file_id, b.is_supply_only_no_jmr,
           COALESCE(b.billed_base_paise, 0)::text AS billed_base_paise,
           COALESCE(b.billed_tax_paise, 0)::text AS billed_tax_paise,
           COALESCE(b.payable_base_paise, 0)::text AS payable_base_paise,
           COALESCE(b.payable_tax_paise, 0)::text AS payable_tax_paise,
           b.retention_held_paise::text AS retention_held_paise,
           COALESCE(b.due_now_paise, 0)::text AS due_now_paise,
           COALESCE(c.base_amount_paise, 0)::text AS po_base_paise,
           b.finance_tracker_handoff_id::text AS finance_tracker_handoff_id,
           r.id::text AS retention_id, r.status_code AS retention_status_code,
           b.over_po_cycle_id::text AS over_po_cycle_id
      FROM tvastar.final_bill b
      LEFT JOIN tvastar.uploaded_po_commercial c ON c.uploaded_po_id = b.uploaded_po_id
      LEFT JOIN tvastar.retention_record r ON r.final_bill_id = b.id
     WHERE b.id = $1::bigint AND b.store_id = $2::bigint
     ${lock ? 'FOR UPDATE OF b' : ''}`, [billId, storeId]);
  const bill = found[0];
  if (bill === undefined) throw new AppError('NOT_FOUND', 'Final bill not found.');
  return bill;
}

async function recomputeBillTotalsFromLines(
  tx: PoolClient,
  billId: string,
  overrideTaxPaise?: number,
): Promise<{
  payableBase: bigint;
  payableTax: bigint;
  retention: bigint;
  dueNow: bigint;
  poBase: bigint;
  overPo: boolean;
  allExceptionLinesChecked: boolean;
}> {
  const hdrRows = await rows<{
    uploaded_po_id: string;
    billed_base_paise: string;
    billed_tax_paise: string;
    po_base_paise: string;
    held_advance_paise: string;
    retention_bps: number;
  }>(tx, `
    SELECT b.uploaded_po_id::text AS uploaded_po_id,
           COALESCE(b.billed_base_paise, 0)::text AS billed_base_paise,
           COALESCE(b.billed_tax_paise, 0)::text AS billed_tax_paise,
           COALESCE(c.base_amount_paise, 0)::text AS po_base_paise,
           COALESCE(c.held_advance_paise, 0)::text AS held_advance_paise,
           COALESCE(c.retention_bps, 0) AS retention_bps
      FROM tvastar.final_bill b
      JOIN tvastar.uploaded_po_commercial c ON c.uploaded_po_id = b.uploaded_po_id
     WHERE b.id = $1::bigint`, [billId]);
  const hdr = hdrRows[0];
  if (hdr === undefined) throw new AppError('NOT_FOUND', 'Final bill commercial header not found.');

  const lineRows = await rows<{
    billed_qty: string;
    ratified_qty: string | null;
    billed_rate_paise: string;
    ratified_rate_paise: string | null;
    flag_code: number | null;
    manual_checked: boolean;
  }>(tx, `
    SELECT billed_qty::text AS billed_qty,
           ratified_qty::text AS ratified_qty,
           billed_rate_paise::text AS billed_rate_paise,
           ratified_rate_paise::text AS ratified_rate_paise,
           flag_code,
           manual_checked
      FROM tvastar.final_bill_line
     WHERE final_bill_id = $1::bigint
     ORDER BY line_no`, [billId]);

  let billedBase = 0n;
  let payableBase = 0n;
  let allExceptionLinesChecked = true;
  for (const ln of lineRows) {
    const bQty = qtyToMilli(ln.billed_qty);
    const bRate = BigInt(ln.billed_rate_paise);
    billedBase += lineAmount(bQty, bRate);

    const rQty = qtyToMilli(ln.ratified_qty ?? ln.billed_qty);
    const rRate = BigInt(ln.ratified_rate_paise ?? ln.billed_rate_paise);
    payableBase += lineAmount(rQty, rRate);

    if ((ln.flag_code === 9562 || ln.flag_code === 9563 || ln.flag_code === 9564) && !ln.manual_checked) {
      allExceptionLinesChecked = false;
    }
  }

  const billedTax = BigInt(hdr.billed_tax_paise);
  const payableTax =
    overrideTaxPaise !== undefined
      ? BigInt(overrideTaxPaise)
      : billedBase <= 0n
        ? 0n
        : divRoundHalfUp(billedTax * payableBase, billedBase);
  const poBase = BigInt(hdr.po_base_paise);
  const advance = BigInt(hdr.held_advance_paise);
  const retention = divRoundHalfUp(payableBase * BigInt(hdr.retention_bps), 10_000n);
  const dueRaw = payableBase + payableTax - advance - retention;
  const dueNow = dueRaw > 0n ? dueRaw : 0n;
  const overPo = payableBase > poBase;

  await tx.query(`
    UPDATE tvastar.final_bill
       SET billed_base_paise = $2::bigint,
           payable_base_paise = $3::bigint,
           payable_tax_paise = $4::bigint,
           retention_held_paise = $5::bigint,
           due_now_paise = $6::bigint,
           po_variance_paise = $7::bigint,
           is_over_po = $8,
           all_lines_checked = $9
     WHERE id = $1::bigint`, [
    billId,
    billedBase.toString(),
    payableBase.toString(),
    payableTax.toString(),
    retention.toString(),
    dueNow.toString(),
    (payableBase - poBase).toString(),
    overPo,
    allExceptionLinesChecked,
  ]);

  return { payableBase, payableTax, retention, dueNow, poBase, overPo, allExceptionLinesChecked };
}

async function billLines(tx: PoolClient, billId: string) {
  const lines = await rows<{
    id: string; line_no: number; flag_code: number | null; billed_qty: string;
    billed_rate_paise: string; extra_fields_json: Record<string, unknown>; manual_checked: boolean;
  }>(tx, `
    SELECT id::text AS id, line_no, flag_code, billed_qty::text AS billed_qty,
           billed_rate_paise::text AS billed_rate_paise, extra_fields_json, manual_checked
      FROM tvastar.final_bill_line
     WHERE final_bill_id = $1::bigint
     ORDER BY line_no`, [billId]);
  return lines.map((line) => ({
    id: line.id,
    line_no: line.line_no,
    flag_code: line.flag_code,
    billed_qty: line.billed_qty,
    billed_rate_paise: num(line.billed_rate_paise),
    extra_fields_json: line.extra_fields_json,
    manual_checked: line.manual_checked,
  }));
}

function billDto(bill: BillHead, lines: Awaited<ReturnType<typeof billLines>>) {
  return {
    id: bill.id,
    store_id: bill.store_id,
    uploaded_po_id: bill.uploaded_po_id,
    version: bill.version,
    status_code: bill.status_code,
    is_over_po: bill.is_over_po,
    payable_base_paise: num(bill.payable_base_paise),
    payable_tax_paise: num(bill.payable_tax_paise),
    retention_held_paise: num(bill.retention_held_paise),
    due_now_paise: num(bill.due_now_paise),
    po_base_paise: num(bill.po_base_paise),
    finance_tracker_handoff_id: bill.finance_tracker_handoff_id,
    retention_id: bill.retention_id,
    retention_status_code: bill.retention_status_code,
    lines,
    features: features(),
  };
}

async function turnsFor(tx: PoolClient, billId: string) {
  return rows<{ cycle_no: number; approver_role_code: number; status_code: number }>(tx, `
    SELECT c.cycle_no, t.approver_role_code, t.status_code
      FROM tvastar.approval_cycle c
      JOIN tvastar.approval_turn t ON t.approval_cycle_id = c.id
     WHERE c.kind_code = 9778 AND c.subject_table = 'final_bill' AND c.subject_id = $1::bigint
     ORDER BY c.cycle_no, t.sequence_order`, [billId]);
}

async function assertBillPreconditions(tx: PoolClient, store: StoreHead): Promise<void> {
  if (store.construction_end_date === null) {
    throw guardFailed('ch6.bill_upload_allowed', 'store', store.id, 9002);
  }
  const open = await rows<{ n: number }>(tx, `
    SELECT count(*)::int AS n FROM tvastar.snag
     WHERE store_id = $1::bigint AND status_code <> 5003`, [store.id]);
  if (num(open[0]?.n ?? 0) > 0) {
    throw guardFailed('ch6.bill_upload_allowed', 'snag', store.id, 9002);
  }
}

async function createBill(ctx: Ctx, storeId: string, body: BillCreate): Promise<WriteExecutionResult<unknown>> {
  assertAccess(ctx.identity, { commercial: true, screens: ['s_ch6_final_bill', 's_ch6_bill_check'] });
  if (body.po_type_code !== undefined && isRetiredCode(body.po_type_code)) {
    throw new AppError('RETIRED_CODE', 'RETIRED_CODE: Design PO type 9112 is retired (DM-W432).');
  }
  const store = await loadStore(ctx.tx, storeId, true);
  await assertBillPreconditions(ctx.tx, store);
  const poRows = await rows<{
    id: string; po_type_code: number; vendor_company_id: string | null;
    base_amount_paise: string; held_advance_paise: string; retention_bps: number;
  }>(ctx.tx, `
    SELECT p.id::text AS id, p.po_type_code, p.vendor_company_id::text AS vendor_company_id,
           c.base_amount_paise::text AS base_amount_paise,
           c.held_advance_paise::text AS held_advance_paise, c.retention_bps
      FROM tvastar.uploaded_po p
      JOIN tvastar.uploaded_po_commercial c ON c.uploaded_po_id = p.id
     WHERE p.store_id = $1::bigint AND p.status_code <> 3104
       AND ($2::bigint IS NULL OR p.id = $2::bigint)
       AND ($3::smallint IS NULL OR p.po_type_code = $3::smallint)
     ORDER BY p.id DESC`, [storeId, body.uploaded_po_id ?? null, body.po_type_code ?? null]);
  if (body.uploaded_po_id === undefined && poRows.length > 1) {
    throw new AppError('VALIDATION_FAILED', 'uploaded_po_id is required when the store has more than one PO.', {
      details: { field_errors: [{ field: 'uploaded_po_id', reason: 'required' }] },
    });
  }
  const po = poRows[0];
  if (po === undefined || po.vendor_company_id === null) {
    throw new AppError('NOT_FOUND', 'Uploaded PO not found for this store.');
  }
  if (isRetiredCode(po.po_type_code)) {
    throw new AppError('RETIRED_CODE', 'RETIRED_CODE: Design PO type 9112 is retired (DM-W432).');
  }
  const poLines = await rows<{
    id: string; line_no: number; quantity: string; rate_paise: string; tax_bp: number;
  }>(ctx.tx, `
    SELECT id::text AS id, line_no, quantity::text AS quantity, rate_paise::text AS rate_paise, tax_bp
      FROM tvastar.uploaded_po_line WHERE uploaded_po_id = $1::bigint`, [po.id]);
  const byId = new Map(poLines.map((line) => [line.id, line]));
  const byNo = new Map(poLines.map((line) => [line.line_no, line]));
  let billedBase = 0n;
  let billedTax = 0n;
  const prepared: Array<{
    lineNo: number; poLineId: string | null; description: string; unit: string;
    qty: string; rate: bigint; amount: bigint; flag: number; extra: Record<string, unknown>;
    poQty: string | null; poRate: bigint | null; jmrQty: string | null;
  }> = [];
  body.lines.forEach((line, index) => {
    const linked = line.extra === true
      ? undefined
      : (line.uploaded_po_line_id !== undefined
        ? byId.get(line.uploaded_po_line_id)
        : (line.line_no !== undefined ? byNo.get(line.line_no) : (poLines.length === 1 ? poLines[0] : undefined)));
    const qtyMilli = qtyToMilli(line.billed_qty);
    const rate = BigInt(line.billed_rate_paise);
    const amount = lineAmount(qtyMilli, rate);
    const taxBp = linked?.tax_bp ?? 1800;
    billedBase += amount;
    billedTax += divRoundHalfUp(amount * BigInt(taxBp), 10_000n);
    const jmrMilli = line.jmr_qty !== undefined ? qtyToMilli(line.jmr_qty) : null;
    prepared.push({
      lineNo: line.line_no ?? index + 1,
      poLineId: linked?.id ?? null,
      description: line.description,
      unit: line.unit,
      qty: line.billed_qty,
      rate,
      amount,
      flag: flagLine({
        hasPoLine: linked !== undefined,
        poQtyMilli: linked !== undefined ? qtyToMilli(linked.quantity) : null,
        jmrQtyMilli: jmrMilli,
        billedQtyMilli: qtyMilli,
        poRatePaise: linked !== undefined ? BigInt(linked.rate_paise) : null,
        billedRatePaise: rate,
      }),
      extra: line.extra_fields ?? {},
      poQty: linked?.quantity ?? null,
      poRate: linked !== undefined ? BigInt(linked.rate_paise) : null,
      jmrQty: line.jmr_qty ?? null,
    });
  });
  const poBase = BigInt(po.base_amount_paise);
  const advance = BigInt(po.held_advance_paise);
  const retention = divRoundHalfUp(billedBase * BigInt(po.retention_bps), 10_000n);
  const payableTax = billedBase <= 0n ? 0n : divRoundHalfUp(billedTax * billedBase, billedBase);
  const dueRaw = billedBase + payableTax - advance - retention;
  const due = dueRaw > 0n ? dueRaw : 0n;
  const over = billedBase > poBase;
  const supplyOnlyNoJmr =
    body.is_supply_only_no_jmr === true ||
    [9107, 9108, 9109, 9110, 9111].includes(po.po_type_code);
  const ver = await rows<{ n: number }>(ctx.tx, `
    SELECT COALESCE(MAX(version_no), 0)::int + 1 AS n FROM tvastar.final_bill WHERE uploaded_po_id = $1::bigint`, [po.id]);
  const inserted = await rows<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.final_bill (
      store_id, uploaded_po_id, vendor_company_id, bill_no, version_no, bill_file_id,
      bill_parsed_document_id, jmr_file_id, billed_base_paise, billed_tax_paise,
      payable_base_paise, payable_tax_paise, advance_deducted_paise, retention_held_paise,
      due_now_paise, po_variance_paise, is_over_po, is_supply_only_no_jmr, status_code,
      submitted_by, submitted_at
    ) VALUES (
      $1::bigint, $2::bigint, $3::bigint, $4, $5::int, $6::uuid,
      $7::bigint, $8::uuid, $9::bigint, $10::bigint,
      $11::bigint, $12::bigint, $13::bigint, $14::bigint,
      $15::bigint, $16::bigint, $17, $18, 6001,
      $19::bigint, $20
    ) RETURNING id::text AS id`, [
    storeId, po.id, po.vendor_company_id, body.bill_no, ver[0]?.n ?? 1, body.bill_file_id,
    await insertParsed(ctx, storeId, body.bill_file_id, po.vendor_company_id, 9321),
    body.jmr_file_id ?? null, billedBase.toString(), billedTax.toString(),
    billedBase.toString(), payableTax.toString(), advance.toString(), retention.toString(),
    due.toString(), (billedBase - poBase).toString(), over, supplyOnlyNoJmr,
    ctx.identity.userId, ctx.now,
  ]);
  const billId = inserted[0]?.id;
  if (billId === undefined) throw new AppError('NOT_FOUND', 'Final bill was not created.');
  const auditId = await transition(ctx, {
    fromCode: 0, toCode: 6001, subjectTable: 'final_bill', subjectId: billId,
    storeId, eventTypeCode: 9961, guardKey: 'ch6.bill_upload_allowed', version: 1,
    after: { payable_base_paise: Number(billedBase), is_over_po: over },
  });
  for (const line of prepared) {
    await ctx.tx.query(`
      INSERT INTO tvastar.final_bill_line (
        final_bill_id, uploaded_po_line_id, line_no, description, unit, po_qty, jmr_qty,
        billed_qty, po_rate_paise, billed_rate_paise, flag_code, extra_fields_json
      ) VALUES (
        $1::bigint, $2::bigint, $3::int, $4, $5, $6::numeric, $7::numeric,
        $8::numeric, $9::bigint, $10::bigint, $11::smallint, $12::jsonb
      )`, [
      billId, line.poLineId, line.lineNo, line.description, line.unit, line.poQty, line.jmrQty,
      line.qty, line.poRate?.toString() ?? null, line.rate.toString(), line.flag, JSON.stringify(line.extra),
    ]);
  }
  const bill = await loadBill(ctx.tx, storeId, billId, false);
  return {
    httpStatus: 201,
    data: billDto(bill, await billLines(ctx.tx, billId)),
    receipt: receipt(auditId, bill.version, ctx.now, holder(9002)),
  };
}

async function insertParsed(ctx: Ctx, storeId: string, fileId: string, vendorId: string, kind: number): Promise<string> {
  const inserted = await rows<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.parsed_document (
      store_id, file_id, document_kind_code, is_commercial, vendor_company_id,
      parser_kind_code, status_code, extracted_json, confirmed_by, confirmed_at
    ) VALUES ($1::bigint, $2::uuid, $3::smallint, true, $4::bigint, 9810, 8730, '{}'::jsonb, $5::bigint, $6)
    RETURNING id::text AS id`, [storeId, fileId, kind, vendorId, ctx.identity.userId, ctx.now]);
  const id = inserted[0]?.id;
  if (id === undefined) throw new AppError('NOT_FOUND', 'Parsed document was not created.');
  return id;
}

async function ensureRetentionForBill(ctx: Ctx, storeId: string, bill: BillHead, heldPaise: string): Promise<void> {
  if (bill.retention_id !== null) return;
  const existing = await rows<{ id: string }>(ctx.tx, `
    SELECT id::text AS id FROM tvastar.retention_record WHERE final_bill_id = $1::bigint LIMIT 1`, [bill.id]);
  if (existing[0] !== undefined) return;
  const commercial = await rows<{ retention_bps: number; retention_months: number }>(ctx.tx, `
    SELECT retention_bps, retention_months FROM tvastar.uploaded_po_commercial WHERE uploaded_po_id = $1::bigint`,
  [bill.uploaded_po_id]);
  const bps = commercial[0]?.retention_bps ?? 0;
  const months = commercial[0]?.retention_months ?? 0;
  if (bps <= 0 || months <= 0) return;
  const heldFrom = indiaDateFromInstant(ctx.now);
  const dueOn = addCalendarMonths(heldFrom, months);
  const ret = await rows<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.retention_record (
      store_id, uploaded_po_id, final_bill_id, vendor_company_id, held_amount_paise,
      retention_months, held_from_date, release_due_date, status_code
    ) VALUES ($1::bigint, $2::bigint, $3::bigint, $4::bigint, $5::bigint, $6::smallint, $7::date, $8::date, 6301)
    RETURNING id::text AS id`, [
    storeId, bill.uploaded_po_id, bill.id, bill.vendor_company_id, heldPaise,
    months, heldFrom, dueOn,
  ]);
  const retentionId = ret[0]?.id;
  if (retentionId !== undefined) {
    await transition(ctx, {
      fromCode: 0, toCode: 6301, subjectTable: 'retention_record', subjectId: retentionId,
      storeId, eventTypeCode: 9962, guardKey: 'ch6.retention_created_on_ratify', version: 1,
      after: { held_amount_paise: num(heldPaise) },
    });
  }
}

async function ratifyOrPass(ctx: Ctx, storeId: string, billId: string, body: TransitionReq): Promise<WriteExecutionResult<unknown>> {
  assertAccess(ctx.identity, {
    commercial: true,
    screens: ['s_ch6_bill_check', 's_ch6_final_bill'],
    roles: [9010],
  });
  const expected = requireVersion(body.expected_version);
  const store = await loadStore(ctx.tx, storeId, true);
  const bill = await loadBill(ctx.tx, storeId, billId, true);
  if (bill.version !== expected) await conflict(ctx.tx, bill.version, bill.status_code);
  const to = body.to_code;
  if (isRetiredCode(to)) {
    await transition(ctx, {
      fromCode: bill.status_code, toCode: to, subjectTable: 'final_bill', subjectId: billId,
      storeId, eventTypeCode: 9961, guardKey: 'ch6.bill_ratify_within_po', version: bill.version,
    });
  }
  if (to === 6003 && (bill.status_code === 6001 || bill.status_code === 6002)) {
    if (!hasAnyRole(ctx.identity, [9002, 9023])) {
      throw new AppError('FORBIDDEN_ROLE', 'Only PM can return a final bill for revision.');
    }
    const note = body.return_note ?? payloadText(body.payload, 'return_note');
    const rawPts = body.revision_points ?? (Array.isArray(body.payload?.['revision_points']) ? body.payload['revision_points'] : undefined);
    const ptsParsed = rawPts !== undefined ? z.array(RevisionPointItemSchema).min(1).safeParse(rawPts) : null;
    if (note === null || ptsParsed === null || !ptsParsed.success) {
      throw new AppError('VALIDATION_FAILED', 'return_note and at least one revision_points item are required to return a bill.', {
        details: {
          field_errors: [
            ...(note === null ? [{ field: 'return_note', reason: 'required' }] : []),
            ...(ptsParsed === null || !ptsParsed.success ? [{ field: 'revision_points', reason: 'required' }] : []),
          ],
        },
      });
    }
    for (const pt of ptsParsed.data) {
      await ctx.tx.query(`
        INSERT INTO tvastar.revision_point (
          store_id, round_no, subject_table, subject_id, part_ref, point_text, raised_by, raised_at
        ) VALUES ($1::bigint, $2::int, 'final_bill', $3, $4, $5, $6::bigint, $7)`, [
        storeId, bill.version, billId, pt.part_ref || 'bill', pt.point_text, ctx.identity.userId, ctx.now,
      ]);
    }
    const auditId = await transition(ctx, {
      fromCode: bill.status_code, toCode: 6003, subjectTable: 'final_bill', subjectId: billId,
      storeId, eventTypeCode: 9961, guardKey: 'mock_tok', version: bill.version,
    });
    await ctx.tx.query(`
      UPDATE tvastar.final_bill
         SET status_code = 6003, return_note = $2, revision_count = revision_count + 1, version = version + 1
       WHERE id = $1::bigint`, [billId, note]);
    const next = await loadBill(ctx.tx, storeId, billId, false);
    return {
      data: billDto(next, await billLines(ctx.tx, billId)),
      receipt: receipt(auditId, next.version, ctx.now, holder(9019)),
    };
  }
  if ((to === 6005 || to === 6004) && (bill.status_code === 6001 || bill.status_code === 6002)) {
    if (!hasAnyRole(ctx.identity, [9002, 9023])) {
      throw new AppError('FORBIDDEN_ROLE', 'Only PM can ratify a final bill.');
    }
    const attachedJmr = body.jmr_file_id ?? payloadText(body.payload, 'jmr_file_id') ?? bill.jmr_file_id;
    if (attachedJmr === null && !bill.is_supply_only_no_jmr) {
      throw guardFailed('signed_jmr_required', 'final_bill', billId, 9002);
    }
    if (attachedJmr !== null && bill.jmr_file_id === null) {
      await ctx.tx.query(`UPDATE tvastar.final_bill SET jmr_file_id = $2::uuid WHERE id = $1::bigint`, [billId, attachedJmr]);
    }
    const totals = await recomputeBillTotalsFromLines(ctx.tx, billId, body.payable_tax_paise);
    if (!totals.allExceptionLinesChecked) {
      throw guardFailed('manual_check_incomplete', 'final_bill', billId, 9002);
    }
    const over = totals.overPo;
    if (to === 6005 && over) throw guardFailed('bill_exceeds_po_use_6004', 'final_bill', billId, 9002);
    if (to === 6004 && !over) throw guardFailed('ch6.bill_ratify_over_po', 'final_bill', billId, 9002);
    const guardKey = to === 6004 ? 'ch6.bill_ratify_over_po' : 'ch6.bill_ratify_within_po';
    const auditId = await transition(ctx, {
      fromCode: bill.status_code, toCode: to, subjectTable: 'final_bill', subjectId: billId,
      storeId, eventTypeCode: 9961, guardKey, version: bill.version,
      after: { payable_base_paise: Number(totals.payableBase), is_over_po: to === 6004 },
    });
    let cycleId: string | null = null;
    if (to === 6004) {
      const cycleNo = await rows<{ n: number }>(ctx.tx, `
        SELECT COALESCE(MAX(cycle_no), 0)::int + 1 AS n
          FROM tvastar.approval_cycle
         WHERE store_id = $1::bigint AND kind_code = 9778 AND subject_id = $2::bigint`, [storeId, billId]);
      const cycle = await rows<{ id: string }>(ctx.tx, `
        INSERT INTO tvastar.approval_cycle (
          store_id, kind_code, subject_table, subject_id, subject_version, cycle_no, round_no
        ) VALUES ($1::bigint, 9778, 'final_bill', $2::bigint, $3::int, $4::int, 1)
        RETURNING id::text AS id`, [storeId, billId, bill.version, cycleNo[0]?.n ?? 1]);
      cycleId = cycle[0]?.id ?? null;
      if (cycleId === null) throw new AppError('NOT_FOUND', 'Over-PO cycle was not opened.');
      await ctx.tx.query(`
        INSERT INTO tvastar.approval_turn (approval_cycle_id, round_no, sequence_order, approver_role_code, status_code)
        VALUES ($1::bigint, 1, 1, 9003, 1101), ($1::bigint, 1, 2, 9016, 1101)`, [cycleId]);
    }
    await ctx.tx.query(`
      UPDATE tvastar.final_bill
         SET status_code = $2::smallint, version = version + 1, is_over_po = $3,
             pm_ratified_by = $4::bigint, pm_ratified_at = $5, all_lines_checked = true,
             over_po_cycle_id = COALESCE($6::bigint, over_po_cycle_id)
       WHERE id = $1::bigint`, [billId, to, to === 6004, ctx.identity.userId, ctx.now, cycleId]);
    await ctx.tx.query(`
      UPDATE tvastar.final_bill_line
         SET manual_checked = true, manual_checked_by = $2::bigint, manual_checked_at = $3,
             ratified_qty = COALESCE(ratified_qty, billed_qty),
             ratified_rate_paise = COALESCE(ratified_rate_paise, billed_rate_paise),
             ratified_amount_paise = ROUND(COALESCE(ratified_qty, billed_qty) * COALESCE(ratified_rate_paise, billed_rate_paise))::bigint,
             version = version + 1
       WHERE final_bill_id = $1::bigint`, [billId, ctx.identity.userId, ctx.now]);
    if (to === 6005) {
      await ensureRetentionForBill(ctx, storeId, bill, totals.retention.toString());
    }
    const next = await loadBill(ctx.tx, storeId, billId, false);
    return {
      data: { ...billDto(next, await billLines(ctx.tx, billId)), turns: await turnsFor(ctx.tx, billId) },
      receipt: receipt(auditId, next.version, ctx.now, holder(to === 6004 ? 9003 : 9002)),
    };
  }
  if (to === 6006 && bill.status_code === 6005) {
    if (!hasAnyRole(ctx.identity, [9002, 9023])) {
      throw new AppError('FORBIDDEN_ROLE', 'Only PM can pass a ratified bill to Finance.');
    }
    const auditId = await transition(ctx, {
      fromCode: 6005, toCode: 6006, subjectTable: 'final_bill', subjectId: billId,
      storeId, eventTypeCode: 9961, guardKey: 'mock_tok', version: bill.version,
      after: { payable_base_paise: num(bill.payable_base_paise) },
    });
    const handoff = await rows<{ id: string }>(ctx.tx, `
      INSERT INTO tvastar.finance_tracker_handoff (
        idempotency_key, store_id, vendor_company_id, handoff_kind_code, subject_table, subject_id, status_code
      ) VALUES ($1, $2::bigint, $3::bigint, 9799, 'final_bill', $4::bigint, 8810)
      RETURNING id::text AS id`, [`fin:bill:${billId}`, storeId, bill.vendor_company_id, billId]);
    const handoffId = handoff[0]?.id;
    if (handoffId === undefined) throw new AppError('NOT_FOUND', 'Finance handoff was not created.');
    await recordAuditEvent(ctx.tx, {
      storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9918, subjectTable: 'finance_tracker_handoff', subjectId: handoffId,
      toCode: 8810, effectiveAt: ctx.now,
      delta: { before: { status_code: 0 }, after: { status_code: 8810 } },
    });
    await ensureRetentionForBill(ctx, storeId, bill, bill.retention_held_paise);
    await ctx.tx.query(`
      UPDATE tvastar.final_bill
         SET status_code = 6006, version = version + 1, finance_tracker_handoff_id = $2::bigint
       WHERE id = $1::bigint`, [billId, handoffId]);
    const next = await loadBill(ctx.tx, storeId, billId, false);
    return {
      data: billDto(next, await billLines(ctx.tx, billId)),
      receipt: receipt(auditId, next.version, ctx.now, holder(9010)),
    };
  }
  if (to === 6001 && bill.status_code === 6003) {
    const reply = payloadText(body.payload, 'reply_text');
    if (reply === null) {
      throw new AppError('VALIDATION_FAILED', 'reply_text is required to resubmit a returned bill.', {
        details: { field_errors: [{ field: 'payload.reply_text', reason: 'required' }] },
      });
    }
    await ctx.tx.query(`
      UPDATE tvastar.revision_point
         SET reply_text = $3, replied_by = $4::bigint, replied_at = $5, version = version + 1
       WHERE store_id = $1::bigint AND subject_table = 'final_bill' AND subject_id = $2 AND reply_text IS NULL`,
    [storeId, billId, reply, ctx.identity.userId, ctx.now]);
    const auditId = await transition(ctx, {
      fromCode: 6003, toCode: 6001, subjectTable: 'final_bill', subjectId: billId,
      storeId, eventTypeCode: 9961, guardKey: 'ch6.bill_revision_replied', version: bill.version,
    });
    await ctx.tx.query(`
      UPDATE tvastar.final_bill SET status_code = 6001, version = version + 1, revision_count = revision_count + 1
       WHERE id = $1::bigint`, [billId]);
    const next = await loadBill(ctx.tx, storeId, billId, false);
    return {
      data: billDto(next, await billLines(ctx.tx, billId)),
      receipt: receipt(auditId, next.version, ctx.now, holder(9002)),
    };
  }
  void store;
  const alias = await fetchStateAlias(ctx.tx, bill.status_code);
  throw new AppError('ILLEGAL_TRANSITION', `Move ${bill.status_code} -> ${to} is not available.`, {
    details: {
      conflict: {
        current_version: bill.version,
        current_status_code: bill.status_code,
        current_status_alias: alias,
        allowed_to_codes: [],
        updated_at_utc: null,
        updated_by_name: null,
      },
    },
  });
}

async function decideOverPo(ctx: Ctx, storeId: string, billId: string, body: z.infer<typeof OverPoBody>): Promise<WriteExecutionResult<unknown>> {
  assertAccess(ctx.identity, {
    commercial: true,
    screens: ['s_ch6_over_po_approval'],
    roles: [],
  });
  if (!ctx.identity.allowedActions.includes('ch6.over_po.decide') && !ctx.identity.allowedScreens.includes('s_ch6_over_po_approval')) {
    throw new AppError('FORBIDDEN_ROLE', 'Your role cannot decide an over-PO bill.');
  }
  const expected = requireVersion(body.expected_version);
  await loadStore(ctx.tx, storeId, true);
  const bill = await loadBill(ctx.tx, storeId, billId, true);
  if (bill.status_code !== 6004) {
    const alias = await fetchStateAlias(ctx.tx, bill.status_code);
    throw new AppError('ILLEGAL_TRANSITION', 'Over-PO decisions apply only while the bill is awaiting approval.', {
      details: {
        conflict: {
          current_version: bill.version, current_status_code: bill.status_code, current_status_alias: alias,
          allowed_to_codes: [], updated_at_utc: null, updated_by_name: null,
        },
      },
    });
  }
  if (bill.version !== expected) await conflict(ctx.tx, bill.version, bill.status_code);
  const cycle = await rows<{ id: string; cycle_no: number }>(ctx.tx, `
    SELECT id::text AS id, cycle_no FROM tvastar.approval_cycle
     WHERE store_id = $1::bigint AND kind_code = 9778 AND subject_table = 'final_bill'
       AND subject_id = $2::bigint AND closed_at IS NULL
     ORDER BY cycle_no DESC LIMIT 1`, [storeId, billId]);
  const open = cycle[0];
  if (open === undefined) throw new AppError('NOT_FOUND', 'Open over-PO cycle not found.');
  const waiting = await rows<{ id: string; approver_role_code: number }>(ctx.tx, `
    SELECT id::text AS id, approver_role_code
      FROM tvastar.approval_turn
     WHERE approval_cycle_id = $1::bigint AND status_code = 1101
       AND approver_role_code = ANY($2::smallint[])
     ORDER BY sequence_order LIMIT 1`, [open.id, ctx.identity.roleCodes]);
  const turn = waiting[0];
  if (turn === undefined) throw new AppError('FORBIDDEN_ROLE', 'No waiting over-PO turn matches your role.');
  if (body.decision === 'return') {
    if (body.point_text === undefined) {
      throw new AppError('VALIDATION_FAILED', 'point_text is required to return an over-PO bill.', {
        details: { field_errors: [{ field: 'point_text', reason: 'required' }] },
      });
    }
    await ctx.tx.query(`
      INSERT INTO tvastar.revision_point (
        store_id, approval_turn_id, round_no, subject_table, subject_id, part_ref, point_text, raised_by, raised_at
      ) VALUES ($1::bigint, $2::bigint, 1, 'final_bill', $3, '', $4, $5::bigint, $6)`,
    [storeId, turn.id, billId, body.point_text, ctx.identity.userId, ctx.now]);
    await transition(ctx, {
      fromCode: 1101, toCode: 1103, subjectTable: 'approval_turn', subjectId: turn.id,
      storeId, eventTypeCode: 9916, guardKey: 'requires_revision_point', version: 1,
    });
    await ctx.tx.query(`
      UPDATE tvastar.approval_turn
         SET status_code = 1103, decided_by = $2::bigint, decided_at = $3, version = version + 1
       WHERE id = $1::bigint AND status_code = 1101`, [turn.id, ctx.identity.userId, ctx.now]);
    await ctx.tx.query(`UPDATE tvastar.approval_cycle SET closed_at = $2, version = version + 1 WHERE id = $1::bigint`, [open.id, ctx.now]);
    const auditId = await transition(ctx, {
      fromCode: 6004, toCode: 6003, subjectTable: 'final_bill', subjectId: billId,
      storeId, eventTypeCode: 9961, guardKey: 'ch6.over_po_returned', version: bill.version,
    });
    await ctx.tx.query(`
      UPDATE tvastar.final_bill
         SET status_code = 6003, return_note = $2, version = version + 1
       WHERE id = $1::bigint`, [billId, body.point_text]);
    const next = await loadBill(ctx.tx, storeId, billId, false);
    return {
      data: { ...billDto(next, await billLines(ctx.tx, billId)), turns: await turnsFor(ctx.tx, billId) },
      receipt: receipt(auditId, next.version, ctx.now, holder(9002)),
    };
  }
  await transition(ctx, {
    fromCode: 1101, toCode: 1102, subjectTable: 'approval_turn', subjectId: turn.id,
    storeId, eventTypeCode: 9916, guardKey: 'assigned_approver_or_ooo_manager', version: 1,
  });
  await ctx.tx.query(`
    UPDATE tvastar.approval_turn
       SET status_code = 1102, decided_by = $2::bigint, decided_at = $3, version = version + 1
     WHERE id = $1::bigint AND status_code = 1101`, [turn.id, ctx.identity.userId, ctx.now]);
  const counts = await rows<{ approved: number; total: number }>(ctx.tx, `
    SELECT count(*) FILTER (WHERE status_code = 1102)::int AS approved, count(*)::int AS total
      FROM tvastar.approval_turn WHERE approval_cycle_id = $1::bigint`, [open.id]);
  const approved = counts[0]?.approved ?? 0;
  const total = counts[0]?.total ?? 0;
  if (approved < total || total < 2) {
    const fresh = await loadBill(ctx.tx, storeId, billId, false);
    const auditId = await recordAuditEvent(ctx.tx, {
      storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9916, subjectTable: 'approval_turn', subjectId: turn.id,
      fromCode: 1101, toCode: 1102, effectiveAt: ctx.now,
      delta: { before: { status_code: 1101 }, after: { status_code: 1102 } },
    });
    return {
      data: { ...billDto(fresh, await billLines(ctx.tx, billId)), turns: await turnsFor(ctx.tx, billId) },
      receipt: receipt(auditId, fresh.version, ctx.now, holder(turn.approver_role_code === 9003 ? 9016 : 9003)),
    };
  }
  await ctx.tx.query(`UPDATE tvastar.approval_cycle SET closed_at = $2, version = version + 1 WHERE id = $1::bigint`, [open.id, ctx.now]);
  const auditId = await transition(ctx, {
    fromCode: 6004, toCode: 6005, subjectTable: 'final_bill', subjectId: billId,
    storeId, eventTypeCode: 9961, guardKey: 'ch6.over_po_both_approved', version: bill.version,
    after: { payable_base_paise: num(bill.payable_base_paise), is_over_po: true },
  });
  await ctx.tx.query(`
    UPDATE tvastar.final_bill SET status_code = 6005, version = version + 1 WHERE id = $1::bigint`, [billId]);
  await ctx.tx.query(`
    INSERT INTO tvastar.accepted_risk_entry (
      store_id, entry_kind_code, subject_table, subject_id, item_ref, relied_facts_json,
      justification, decided_by, decided_by_role_code, decided_at
    ) VALUES ($1::bigint, 9396, 'final_bill', $2::bigint, $3, $4::jsonb, $5, $6::bigint, $7::smallint, $8)`,
  [
    storeId, billId, `over_po_cycle:${open.id}`,
    JSON.stringify([{ payable_base_paise: num(bill.payable_base_paise) }]),
    body.point_text?.trim() ? body.point_text.trim() : 'Over-PO bill approved by both approvers.',
    ctx.identity.userId, ctx.identity.roleCodes[0] ?? 9016, ctx.now,
  ]);
  await ensureRetentionForBill(ctx, storeId, bill, bill.retention_held_paise);
  const next = await loadBill(ctx.tx, storeId, billId, false);
  return {
    data: { ...billDto(next, await billLines(ctx.tx, billId)), turns: await turnsFor(ctx.tx, billId) },
    receipt: receipt(auditId, next.version, ctx.now, holder(9002)),
  };
}

async function recordPayment(ctx: Ctx, storeId: string, body: z.infer<typeof PaymentBody>): Promise<WriteExecutionResult<unknown>> {
  assertAccess(ctx.identity, { commercial: true, screens: ['s_ch6_payment'], roles: [9010, 9015] });
  const expected = requireVersion(body.expected_version);
  await loadStore(ctx.tx, storeId, true);
  const bill = await loadBill(ctx.tx, storeId, body.final_bill_id, true);
  if (bill.store_id !== storeId) throw new AppError('NOT_FOUND', 'Final bill not found.');
  if (bill.version !== expected) await conflict(ctx.tx, bill.version, bill.status_code);
  if (bill.status_code !== 6006 && bill.status_code !== 6007) {
    throw guardFailed('ch6.bill_due_now_cleared', 'final_bill', bill.id, 9010);
  }
  const pay = await rows<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.payment_record (
      store_id, uploaded_po_id, vendor_company_id, payment_kind_code, final_bill_id,
      finance_tracker_handoff_id, amount_paise, tax_paise, utr_ref, paid_on, proof_file_id, recorded_by
    ) VALUES (
      $1::bigint, $2::bigint, $3::bigint, 9573, $4::bigint, $5::bigint, $6::bigint, $7::bigint, $8, $9::date, $10::uuid, $11::bigint
    ) RETURNING id::text AS id`, [
    storeId, bill.uploaded_po_id, bill.vendor_company_id, bill.id, bill.finance_tracker_handoff_id,
    body.amount_paise, body.tax_paise ?? 0, body.utr_ref, body.paid_on, body.proof_file_id ?? null, ctx.identity.userId,
  ]);
  const paymentId = pay[0]?.id;
  if (paymentId === undefined) throw new AppError('NOT_FOUND', 'Payment was not recorded.');
  const netRow = await rows<{ net: string }>(ctx.tx, `
    SELECT COALESCE(SUM(CASE WHEN is_reversal THEN -amount_paise ELSE amount_paise END), 0)::text AS net
      FROM tvastar.payment_record
     WHERE final_bill_id = $1::bigint AND payment_kind_code = 9573`, [bill.id]);
  const net = BigInt(netRow[0]?.net ?? '0');
  let status = bill.status_code;
  let version = bill.version;
  let auditId = await recordAuditEvent(ctx.tx, {
    storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9961, subjectTable: 'payment_record', subjectId: paymentId, effectiveAt: ctx.now,
    delta: { after: { status_code: 9573, amount_paise: body.amount_paise } },
  });
  if (bill.status_code === 6006 && net >= BigInt(bill.due_now_paise)) {
    auditId = await transition(ctx, {
      fromCode: 6006, toCode: 6007, subjectTable: 'final_bill', subjectId: bill.id,
      storeId, eventTypeCode: 9961, guardKey: 'ch6.bill_due_now_cleared', version: bill.version,
      after: { payable_base_paise: num(bill.payable_base_paise) },
    });
    await ctx.tx.query(`
      UPDATE tvastar.final_bill
         SET status_code = 6007, version = version + 1, finance_verified_by = $2::bigint, finance_verified_at = $3
       WHERE id = $1::bigint`, [bill.id, ctx.identity.userId, ctx.now]);
    status = 6007;
    version += 1;
  }
  return {
    httpStatus: 201,
    data: { payment_id: paymentId, bill_id: bill.id, bill_status_code: status, bill_version: version, net_paid_paise: Number(net) },
    receipt: receipt(auditId, version, ctx.now, holder(status === 6007 ? 9002 : 9010)),
  };
}

async function assertPaidForNdc(tx: PoolClient, storeId: string, billId: string | undefined, poId: string | undefined): Promise<BillHead> {
  const found = billId !== undefined
    ? await loadBill(tx, storeId, billId, true)
    : (await rows<{ id: string }>(tx, `
        SELECT id::text AS id FROM tvastar.final_bill
         WHERE store_id = $1::bigint AND ($2::bigint IS NULL OR uploaded_po_id = $2::bigint)
         ORDER BY id DESC LIMIT 1`, [storeId, poId ?? null]))[0] === undefined
      ? undefined
      : await loadBill(tx, storeId, (await rows<{ id: string }>(tx, `
          SELECT id::text AS id FROM tvastar.final_bill
           WHERE store_id = $1::bigint AND ($2::bigint IS NULL OR uploaded_po_id = $2::bigint)
           ORDER BY id DESC LIMIT 1`, [storeId, poId ?? null]))[0]?.id ?? '', true);
  if (found === undefined) throw new AppError('NOT_FOUND', 'Final bill not found.');
  if (found.status_code !== 6007 && found.status_code !== 6008) {
    throw guardFailed('ndc_requires_finance_paid', 'final_bill', found.id, 9010);
  }
  return found;
}

async function createNdc(ctx: Ctx, storeId: string, body: z.infer<typeof NdcBody>): Promise<WriteExecutionResult<unknown>> {
  assertAccess(ctx.identity, { commercial: true, screens: ['s_ch6_ndc'] });
  await loadStore(ctx.tx, storeId, true);
  const bill = await assertPaidForNdc(ctx.tx, storeId, body.final_bill_id, body.uploaded_po_id);
  const inserted = await rows<{ id: string; version: number }>(ctx.tx, `
    INSERT INTO tvastar.ndc_record (
      store_id, uploaded_po_id, vendor_company_id, is_provisional, signed_file_id, signed_on, uploaded_by, uploaded_at
    ) VALUES ($1::bigint, $2::bigint, $3::bigint, false, $4::uuid, $5::date, $6::bigint, $7)
    RETURNING id::text AS id, version`, [
    storeId, bill.uploaded_po_id, bill.vendor_company_id, body.signed_file_id, body.signed_on, ctx.identity.userId, ctx.now,
  ]);
  const ndc = inserted[0];
  if (ndc === undefined) throw new AppError('NOT_FOUND', 'NDC was not created.');
  const auditId = await recordAuditEvent(ctx.tx, {
    storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9961, subjectTable: 'ndc_record', subjectId: ndc.id, effectiveAt: ctx.now,
    delta: { reason_code: 'ndc_uploaded', after: { status_code: bill.status_code } },
  });
  return {
    httpStatus: 201,
    data: { id: ndc.id, version: ndc.version, verified_at: null, final_bill_id: bill.id, bill_status_code: bill.status_code },
    receipt: receipt(auditId, ndc.version, ctx.now, holder(9002)),
  };
}

async function verifyNdc(ctx: Ctx, storeId: string, ndcId: string, body: z.infer<typeof NdcVerifyBody>): Promise<WriteExecutionResult<unknown>> {
  assertAccess(ctx.identity, { commercial: true, screens: ['s_ch6_ndc'] });
  await loadStore(ctx.tx, storeId, true);
  const ndcRows = await rows<{ id: string; uploaded_po_id: string; version: number; verified_at: Date | null }>(ctx.tx, `
    SELECT id::text AS id, uploaded_po_id::text AS uploaded_po_id, version, verified_at
      FROM tvastar.ndc_record WHERE id = $1::bigint AND store_id = $2::bigint FOR UPDATE`, [ndcId, storeId]);
  const ndc = ndcRows[0];
  if (ndc === undefined) throw new AppError('NOT_FOUND', 'NDC not found.');
  if (body.expected_version !== undefined && ndc.version !== body.expected_version) {
    await conflict(ctx.tx, ndc.version, 6007);
  }
  const billIdRow = await rows<{ id: string }>(ctx.tx, `
    SELECT id::text AS id FROM tvastar.final_bill
     WHERE store_id = $1::bigint AND uploaded_po_id = $2::bigint
     ORDER BY id DESC LIMIT 1`, [storeId, ndc.uploaded_po_id]);
  const bill = await assertPaidForNdc(ctx.tx, storeId, billIdRow[0]?.id, ndc.uploaded_po_id);
  if (body.expected_bill_version !== undefined && bill.version !== body.expected_bill_version) {
    await conflict(ctx.tx, bill.version, bill.status_code);
  }
  await ctx.tx.query(`
    UPDATE tvastar.ndc_record
       SET verified_by = $2::bigint, verified_at = $3, version = version + 1
     WHERE id = $1::bigint`, [ndcId, ctx.identity.userId, ctx.now]);
  let auditId = await recordAuditEvent(ctx.tx, {
    storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9961, subjectTable: 'ndc_record', subjectId: ndcId, effectiveAt: ctx.now,
    delta: { reason_code: 'ndc_verified', after: { status_code: 6008 } },
  });
  let billStatus = bill.status_code;
  let billVersion = bill.version;
  if (bill.status_code === 6007) {
    auditId = await transition(ctx, {
      fromCode: 6007, toCode: 6008, subjectTable: 'final_bill', subjectId: bill.id,
      storeId, eventTypeCode: 9961, guardKey: 'mock_tok', version: bill.version,
      finalBillStatusCode: 6007, ndcVerified: true,
    });
    await ctx.tx.query(`UPDATE tvastar.final_bill SET status_code = 6008, version = version + 1 WHERE id = $1::bigint`, [bill.id]);
    billStatus = 6008;
    billVersion += 1;
  }
  const closed = await rows<{ commercial_closed_at: Date | null }>(ctx.tx, `
    UPDATE tvastar.store SET commercial_closed_at = COALESCE(commercial_closed_at, $2)
     WHERE id = $1::bigint
       AND EXISTS (SELECT 1 FROM tvastar.final_bill WHERE store_id = $1::bigint)
       AND NOT EXISTS (SELECT 1 FROM tvastar.final_bill WHERE store_id = $1::bigint AND status_code <> 6008)
    RETURNING commercial_closed_at`, [storeId, ctx.now]);
  const stamp = closed[0]?.commercial_closed_at ?? (await loadStore(ctx.tx, storeId, false)).commercial_closed_at;
  return {
    data: { id: ndcId, bill_status_code: billStatus, bill_version: billVersion, commercial_closed_at: iso(stamp) },
    receipt: receipt(auditId, billVersion, ctx.now, null),
  };
}

async function retentionAction(
  ctx: Ctx,
  storeId: string,
  retId: string,
  toCode: number,
  body: z.infer<typeof RetentionBody>,
): Promise<WriteExecutionResult<unknown>> {
  const release = toCode === 6304;
  assertAccess(ctx.identity, {
    commercial: true,
    screens: ['s_ch6_retention'],
    roles: release ? [9010, 9015] : [9002, 9010, 9015],
  });
  const expected = requireVersion(body.expected_version);
  await loadStore(ctx.tx, storeId, true);
  const found = await rows<{
    id: string; status_code: number; version: number; held_amount_paise: string;
    final_bill_id: string; vendor_company_id: string; uploaded_po_id: string;
  }>(ctx.tx, `
    SELECT id::text AS id, status_code, version, held_amount_paise::text AS held_amount_paise,
           final_bill_id::text AS final_bill_id, vendor_company_id::text AS vendor_company_id,
           uploaded_po_id::text AS uploaded_po_id
      FROM tvastar.retention_record
     WHERE id = $1::bigint AND store_id = $2::bigint
     FOR UPDATE`, [retId, storeId]);
  const ret = found[0];
  if (ret === undefined) throw new AppError('NOT_FOUND', 'Retention record not found.');
  if (ret.version !== expected) await conflict(ctx.tx, ret.version, ret.status_code);
  const guardKey = ({
    '6301:6303': 'ch6.retention_hold_reason_present',
    '6302:6303': 'ch6.retention_hold_reason_present',
    '6303:6302': 'ch6.retention_hold_lifted',
    '6301:6304': 'ch6.retention_fully_released',
    '6302:6304': 'ch6.retention_fully_released',
    '6303:6304': 'ch6.retention_fully_released',
  } as Record<string, string>)[`${ret.status_code}:${toCode}`];
  if (guardKey === undefined) {
    const alias = await fetchStateAlias(ctx.tx, ret.status_code);
    throw new AppError('ILLEGAL_TRANSITION', `Retention cannot move ${ret.status_code} -> ${toCode}.`, {
      details: {
        conflict: {
          current_version: ret.version, current_status_code: ret.status_code, current_status_alias: alias,
          allowed_to_codes: [], updated_at_utc: null, updated_by_name: null,
        },
      },
    });
  }
  if (toCode === 6303 && (body.hold_reason === undefined || body.hold_reason.trim() === '')) {
    throw new AppError('VALIDATION_FAILED', 'hold_reason is required.', {
      details: { field_errors: [{ field: 'hold_reason', reason: 'required' }] },
    });
  }
  let paymentId: string | null = null;
  let effectiveToCode = toCode;
  let remainingHeldPaise = BigInt(ret.held_amount_paise);
  if (release) {
    if (!hasAnyRole(ctx.identity, [9010, 9015, 9023])) {
      throw new AppError('FORBIDDEN_ROLE', 'Only Finance or CFO can release retention.');
    }
    if (body.utr_ref === undefined) {
      throw new AppError('VALIDATION_FAILED', 'utr_ref is required to release retention.', {
        details: { field_errors: [{ field: 'utr_ref', reason: 'required' }] },
      });
    }
    const prevRows = await rows<{ released: string }>(ctx.tx, `
      SELECT COALESCE(SUM(CASE WHEN is_reversal THEN -amount_paise ELSE amount_paise END), 0)::text AS released
        FROM tvastar.payment_record
       WHERE retention_record_id = $1::bigint AND payment_kind_code = 9574`, [ret.id]);
    const alreadyReleased = BigInt(prevRows[0]?.released ?? '0');
    const heldTotal = BigInt(ret.held_amount_paise);
    const releaseAmount =
      body.amount_paise !== undefined ? BigInt(body.amount_paise) : heldTotal - alreadyReleased;
    if (releaseAmount <= 0n || alreadyReleased + releaseAmount > heldTotal) {
      throw guardFailed('release_exceeds_held_amount', 'retention_record', ret.id, 9010);
    }
    remainingHeldPaise = heldTotal - (alreadyReleased + releaseAmount);
    const paid = await rows<{ id: string }>(ctx.tx, `
      INSERT INTO tvastar.payment_record (
        store_id, uploaded_po_id, vendor_company_id, payment_kind_code, retention_record_id,
        amount_paise, utr_ref, paid_on, recorded_by
      ) VALUES ($1::bigint, $2::bigint, $3::bigint, 9574, $4::bigint, $5::bigint, $6, $7::date, $8::bigint)
      RETURNING id::text AS id`, [
      storeId, ret.uploaded_po_id, ret.vendor_company_id, ret.id,
      releaseAmount.toString(), body.utr_ref,
      body.paid_on ?? indiaDateFromInstant(ctx.now), ctx.identity.userId,
    ]);
    paymentId = paid[0]?.id ?? null;
    if (remainingHeldPaise > 0n) {
      effectiveToCode = ret.status_code;
      const partialAudit = await recordAuditEvent(ctx.tx, {
        storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api,
        eventTypeCode: 9962, subjectTable: 'retention_record', subjectId: ret.id, effectiveAt: ctx.now,
        delta: {
          reason_code: 'partial_release',
          after: {
            status_code: ret.status_code,
            amount_paise: Number(releaseAmount),
            remaining_paise: Number(remainingHeldPaise),
          },
        },
      });
      await ctx.tx.query(`
        UPDATE tvastar.retention_record SET version = version + 1 WHERE id = $1::bigint`, [ret.id]);
      return {
        data: {
          id: ret.id,
          status_code: ret.status_code,
          retention_status_code: ret.status_code,
          version: ret.version + 1,
          held_amount_paise: num(ret.held_amount_paise),
          remaining_held_paise: Number(remainingHeldPaise),
          payment_id: paymentId,
          final_bill_id: ret.final_bill_id,
        },
        receipt: receipt(partialAudit, ret.version + 1, ctx.now, holder(9010)),
      };
    }
  }
  const auditId = await transition(ctx, {
    fromCode: ret.status_code, toCode: effectiveToCode, subjectTable: 'retention_record', subjectId: ret.id,
    storeId, eventTypeCode: 9962, guardKey, version: ret.version,
    after: { held_amount_paise: num(ret.held_amount_paise) },
  });
  await ctx.tx.query(`
    UPDATE tvastar.retention_record
       SET status_code = $2::smallint, version = version + 1,
           hold_reason = COALESCE($3, hold_reason),
           released_by = CASE WHEN $2::smallint = 6304 THEN $4::bigint ELSE released_by END,
           released_at = CASE WHEN $2::smallint = 6304 THEN $5 ELSE released_at END,
           released_payment_id = COALESCE($6::bigint, released_payment_id)
     WHERE id = $1::bigint`, [ret.id, effectiveToCode, body.hold_reason ?? null, ctx.identity.userId, ctx.now, paymentId]);
  return {
    data: {
      id: ret.id, status_code: effectiveToCode, retention_status_code: effectiveToCode, version: ret.version + 1,
      held_amount_paise: num(ret.held_amount_paise), remaining_held_paise: Number(remainingHeldPaise),
      payment_id: paymentId, final_bill_id: ret.final_bill_id,
    },
    receipt: receipt(auditId, ret.version + 1, ctx.now, holder(release ? 9010 : 9002)),
  };
}

async function handoverSnapshot(ctx: Ctx, storeId: string, docId: string): Promise<void> {
  const existing = await rows<{ id: string }>(ctx.tx, `
    SELECT handover_document_id::text AS id FROM tvastar.handover_document_po_snapshot
     WHERE handover_document_id = $1::bigint`, [docId]);
  if (existing[0] !== undefined) return;
  const pos = await rows<{
    po_number: string | null; po_type_code: number; vendor_name: string; base_amount_paise: string;
    tax_paise: string; currency_code: string; retention_bps: number; retention_months: number; issued_date: string | null;
  }>(ctx.tx, `
    SELECT p.po_number, p.po_type_code, v.legal_name AS vendor_name,
           c.base_amount_paise::text AS base_amount_paise, c.tax_paise::text AS tax_paise,
           c.currency_code, c.retention_bps, c.retention_months, p.issued_date::text AS issued_date
      FROM tvastar.uploaded_po p
      JOIN tvastar.vendor_company v ON v.id = p.vendor_company_id
      JOIN tvastar.uploaded_po_commercial c ON c.uploaded_po_id = p.id
     WHERE p.store_id = $1::bigint AND p.status_code <> 3104
     ORDER BY p.id`, [storeId]);
  const summary = pos.map((po) => ({
    po_number: po.po_number,
    po_type_code: po.po_type_code,
    vendor_name: po.vendor_name,
    base_amount_paise: num(po.base_amount_paise),
    tax_paise: num(po.tax_paise),
    currency_code: po.currency_code.trim(),
    retention_bps: po.retention_bps,
    retention_months: po.retention_months,
    issued_date: po.issued_date,
  }));
  const sha = createHash('sha256').update(JSON.stringify(summary)).digest('hex');
  await ctx.tx.query(`
    INSERT INTO tvastar.handover_document_po_snapshot (
      handover_document_id, store_id, po_summary_snapshot_json, currency_code, frozen_by
    ) VALUES ($1::bigint, $2::bigint, $3::jsonb, 'INR', $4::bigint)`, [docId, storeId, JSON.stringify(summary), ctx.identity.userId]);
  await ctx.tx.query(`
    UPDATE tvastar.handover_document
       SET snapshot_sha256 = $2, pack_manifest_json = $3::jsonb
     WHERE id = $1::bigint`, [docId, sha, JSON.stringify({ empty_register_declared: true, po_count: summary.length })]);
}

async function loadHandover(ctx: Ctx, storeId: string, docId?: string) {
  const docs = await rows<{
    id: string; version: number; status_code: number; signoff_due_at: Date | null; empty_register_declared: boolean;
  }>(ctx.tx, `
    SELECT id::text AS id, version, status_code, signoff_due_at, empty_register_declared
      FROM tvastar.handover_document
     WHERE store_id = $1::bigint AND ($2::bigint IS NULL OR id = $2::bigint)
     ORDER BY version_no DESC LIMIT 1`, [storeId, docId ?? null]);
  const doc = docs[0];
  if (doc === undefined) throw new AppError('NOT_FOUND', 'Handover dossier not found.');
  const store = await loadStore(ctx.tx, storeId, false);
  const snap = await rows<{ currency_code: string; po_summary_snapshot_json: unknown }>(ctx.tx, `
    SELECT currency_code, po_summary_snapshot_json
      FROM tvastar.handover_document_po_snapshot
     WHERE handover_document_id = $1::bigint`, [doc.id]);
  const shot = snap[0];
  const gaps = await rows<{
    id: string; gap_kind_code: number; is_blocking: boolean; description: string; owner_user_id: string;
    task_id: string | null; resolved_file_id: string | null; resolved_by: string | null; resolved_at: Date | null;
    created_at: Date; version: number;
  }>(ctx.tx, `
    SELECT id::text AS id, gap_kind_code, is_blocking, description, owner_user_id::text AS owner_user_id,
           task_id::text AS task_id, resolved_file_id::text AS resolved_file_id, resolved_by::text AS resolved_by,
           resolved_at, created_at, version
      FROM tvastar.handover_admin_gap
     WHERE handover_document_id = $1::bigint
     ORDER BY id`, [doc.id]);
  return {
    id: doc.id,
    admin_gaps: gaps.map((g) => ({
      id: g.id,
      gap_kind_code: Number(g.gap_kind_code),
      is_blocking: g.is_blocking,
      description: g.description,
      owner_user_id: g.owner_user_id,
      task_id: g.task_id,
      resolved_file_id: g.resolved_file_id,
      resolved_by: g.resolved_by,
      resolved_at: iso(g.resolved_at),
      created_at: iso(g.created_at),
      status: g.resolved_at === null ? 'open' : 'resolved',
      version: Number(g.version),
    })),
    version: doc.version,
    status_code: doc.status_code,
    signoff_due_at: iso(doc.signoff_due_at),
    document_custodian_role_code: store.document_custodian_role_code,
    technical_closed_at: iso(store.technical_closed_at),
    empty_register_declared: doc.empty_register_declared,
    po_snapshot: shot === undefined ? null : {
      currency_code: String(shot.currency_code).trim(),
      po_summary_snapshot_json: shot.po_summary_snapshot_json,
    },
  };
}

async function openHandover(ctx: Ctx, storeId: string): Promise<WriteExecutionResult<unknown>> {
  assertAccess(ctx.identity, { screens: ['s_ch6_handover_doc'] });
  const store = await loadStore(ctx.tx, storeId, true);
  if (store.go_live_date === null) throw guardFailed('ch6.handover_after_golive', 'store', storeId, 9002);
  const masterId = await ensureHandoverSlots(ctx, storeId);
  const ver = await rows<{ n: number }>(ctx.tx, `
    SELECT COALESCE(MAX(version_no), 0)::int + 1 AS n FROM tvastar.handover_document WHERE store_id = $1::bigint`, [storeId]);
  const inserted = await rows<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.handover_document (store_id, version_no, slot_master_version_id, status_code)
    VALUES ($1::bigint, $2::int, $3::bigint, 6101)
    RETURNING id::text AS id`, [storeId, ver[0]?.n ?? 1, masterId]);
  const docId = inserted[0]?.id;
  if (docId === undefined) throw new AppError('NOT_FOUND', 'Handover dossier was not created.');
  const auditId = await transition(ctx, {
    fromCode: 0, toCode: 6101, subjectTable: 'handover_document', subjectId: docId,
    storeId, eventTypeCode: 9963, guardKey: 'ch6.handover_after_golive', version: 1,
  });
  await ctx.tx.query(`
    INSERT INTO tvastar.handover_supplier_slot (handover_document_id, handover_doc_slot_id, status_code)
    SELECT $1::bigint, s.id, 6610
      FROM tvastar.handover_doc_slot s
     WHERE s.master_version_id = $2::bigint`, [docId, masterId]);
  return { httpStatus: 201, data: await loadHandover(ctx, storeId, docId), receipt: receipt(auditId, 1, ctx.now, holder(9002)) };
}

async function assertZeroBlockingHandoverGaps(tx: PoolClient, docId: string, holderRole: number): Promise<void> {
  const gaps = await rows<{ n: number }>(tx, `
    SELECT count(*)::int AS n
      FROM tvastar.handover_admin_gap
     WHERE handover_document_id = $1::bigint AND is_blocking = true AND resolved_at IS NULL`, [docId]);
  if ((gaps[0]?.n ?? 0) > 0) {
    throw guardFailed('blocking_handover_discrepancy', 'handover_document', docId, holderRole);
  }
}

async function transitionHandover(ctx: Ctx, storeId: string, docId: string, body: TransitionReq): Promise<WriteExecutionResult<unknown>> {
  assertAccess(ctx.identity, { screens: ['s_ch6_handover_doc'] });
  const expected = requireVersion(body.expected_version);
  const store = await loadStore(ctx.tx, storeId, true);
  const docs = await rows<{ id: string; status_code: number; version: number; revision_count: number; signoff_due_at: Date | null }>(ctx.tx, `
    SELECT id::text AS id, status_code, version, revision_count, signoff_due_at
      FROM tvastar.handover_document WHERE id = $1::bigint AND store_id = $2::bigint FOR UPDATE`, [docId, storeId]);
  const doc = docs[0];
  if (doc === undefined) throw new AppError('NOT_FOUND', 'Handover dossier not found.');
  if (doc.version !== expected) await conflict(ctx.tx, doc.version, doc.status_code);
  const to = body.to_code;
  if (isRetiredCode(to) || to === 6104) {
    await transition(ctx, {
      fromCode: doc.status_code, toCode: to, subjectTable: 'handover_document', subjectId: docId,
      storeId, eventTypeCode: 9963, guardKey: 'ch6.handover_fm_sign', version: doc.version,
    });
  }
  if (to === 6102 && doc.status_code === 6101) {
    if (store.go_live_date === null) throw guardFailed('ch6.handover_after_golive', 'store', storeId, 9002);
    await assertZeroBlockingHandoverGaps(ctx.tx, docId, 9002);
    const reply = payloadText(body.payload, 'reply_text');
    if (reply !== null) {
      await ctx.tx.query(`
        UPDATE tvastar.revision_point
           SET reply_text = $3, replied_by = $4::bigint, replied_at = $5, version = version + 1
         WHERE store_id = $1::bigint AND subject_table = 'handover_document' AND subject_id = $2 AND reply_text IS NULL`,
      [storeId, docId, reply, ctx.identity.userId, ctx.now]);
    }
    const openPts = await rows<{ n: number }>(ctx.tx, `
      SELECT count(*)::int AS n
        FROM tvastar.revision_point
       WHERE store_id = $1::bigint AND subject_table = 'handover_document' AND subject_id = $2
         AND reply_text IS NULL AND reply_file_id IS NULL`, [storeId, docId]);
    if ((openPts[0]?.n ?? 0) > 0) {
      throw guardFailed('unanswered_revision_points', 'handover_document', docId, 9002);
    }
    const assetCounts = await rows<{ active_count: number; unconfirmed_count: number }>(ctx.tx, `
      SELECT count(*)::int AS active_count,
             count(*) FILTER (WHERE is_confirmed = false)::int AS unconfirmed_count
        FROM tvastar.asset
       WHERE store_id = $1::bigint AND status_code = 6201`, [storeId]);
    const activeAssets = assetCounts[0]?.active_count ?? 0;
    const unconfirmedAssets = assetCounts[0]?.unconfirmed_count ?? 0;
    const declared = body.payload?.['empty_register_declared'] === true;
    if (declared && activeAssets > 0) {
      throw guardFailed('empty_register_not_allowed_with_assets', 'handover_document', docId, 9002);
    }
    if (!declared && (activeAssets === 0 || unconfirmedAssets > 0)) {
      throw guardFailed('ch6.handover_submit_ready', 'handover_document', docId, 9002);
    }
    const pending = await rows<{ id: string; status_code: number }>(ctx.tx, `
      SELECT id::text AS id, status_code FROM tvastar.handover_supplier_slot
       WHERE handover_document_id = $1::bigint AND status_code = 6610`, [docId]);
    if (!declared && pending.length > 0) {
      throw guardFailed('ch6.handover_submit_ready', 'handover_document', docId, 9002);
    }
    if (declared && activeAssets === 0) {
      for (const slot of pending) {
        await transition(ctx, {
          fromCode: 6610, toCode: 6640, subjectTable: 'handover_supplier_slot', subjectId: slot.id,
          storeId, eventTypeCode: 9963, guardKey: 'ch6.handover_slot_na', version: 1,
        });
        await ctx.tx.query(`UPDATE tvastar.handover_supplier_slot SET status_code = 6640, version = version + 1 WHERE id = $1::bigint`, [slot.id]);
      }
    }
    const auditId = await transition(ctx, {
      fromCode: 6101, toCode: 6102, subjectTable: 'handover_document', subjectId: docId,
      storeId, eventTypeCode: 9963, guardKey: 'ch6.handover_submit_ready', version: doc.version,
    });
    await handoverSnapshot(ctx, storeId, docId);
    const computedDueAt = new Date(ctx.now.getTime() + 3 * 86_400_000);
    await ctx.tx.query(`
      UPDATE tvastar.handover_document
         SET status_code = 6102, version = version + 1, empty_register_declared = $2,
             submitted_by = $3::bigint, submitted_at = $4,
             first_submitted_at = COALESCE(first_submitted_at, $4),
             signoff_due_at = COALESCE(signoff_due_at, $5)
       WHERE id = $1::bigint`, [docId, declared, ctx.identity.userId, ctx.now, computedDueAt]);
    const data = await loadHandover(ctx, storeId, docId);
    return { data, receipt: receipt(auditId, data.version, ctx.now, holder(9012, data.signoff_due_at)) };
  }
  if (to === 6101 && doc.status_code === 6102) {
    const note = body.return_note ?? payloadText(body.payload, 'return_note');
    if (note === null) {
      throw new AppError('VALIDATION_FAILED', 'return_note is required.', {
        details: { field_errors: [{ field: 'payload.return_note', reason: 'required' }] },
      });
    }
    await ctx.tx.query(`
      INSERT INTO tvastar.revision_point (
        store_id, round_no, subject_table, subject_id, part_ref, point_text, raised_by, raised_at
      ) VALUES ($1::bigint, $2::int, 'handover_document', $3, 'dossier', $4, $5::bigint, $6)`,
    [storeId, doc.revision_count + 1, docId, note, ctx.identity.userId, ctx.now]);
    const auditId = await transition(ctx, {
      fromCode: 6102, toCode: 6101, subjectTable: 'handover_document', subjectId: docId,
      storeId, eventTypeCode: 9963, guardKey: 'ch6.handover_return_points_present', version: doc.version,
    });
    await ctx.tx.query(`
      UPDATE tvastar.handover_document
         SET status_code = 6101, return_note = $2, revision_count = revision_count + 1, version = version + 1
       WHERE id = $1::bigint`, [docId, note]);
    const data = await loadHandover(ctx, storeId, docId);
    return { data, receipt: receipt(auditId, data.version, ctx.now, holder(9002, data.signoff_due_at)) };
  }
  if (to === 6103 && doc.status_code === 6102) {
    await assertZeroBlockingHandoverGaps(ctx.tx, docId, 9012);
    const auditId = await transition(ctx, {
      fromCode: 6102, toCode: 6103, subjectTable: 'handover_document', subjectId: docId,
      storeId, eventTypeCode: 9963, guardKey: 'ch6.handover_fm_sign', version: doc.version,
    });
    await ctx.tx.query(`
      UPDATE tvastar.handover_document
         SET status_code = 6103, signed_off_by = $2::bigint, signed_off_at = $3, version = version + 1
       WHERE id = $1::bigint`, [docId, ctx.identity.userId, ctx.now]);
    const qrDays = await requireQrDays(ctx.tx, ctx.now);
    const reanchoredDue = addCalendarDays(indiaDateFromInstant(ctx.now), qrDays);
    await ctx.tx.query(`
      UPDATE tvastar.asset
         SET next_qr_check_due_on = $2::date, updated_at = $3, updated_by = $4::bigint
       WHERE store_id = $1::bigint AND status_code = 6201`,
    [storeId, reanchoredDue, ctx.now, ctx.identity.userId]);
    await ctx.tx.query(`
      UPDATE tvastar.store
         SET document_custodian_role_code = 9012,
             technical_closed_at = CASE
               WHEN NOT EXISTS (
                 SELECT 1 FROM tvastar.handover_document h
                  WHERE h.store_id = store.id AND h.status_code <> 6103
               ) THEN COALESCE(technical_closed_at, $2)
               ELSE technical_closed_at
             END
       WHERE id = $1::bigint`, [storeId, ctx.now]);
    const data = await loadHandover(ctx, storeId, docId);
    return { data, receipt: receipt(auditId, data.version, ctx.now, null) };
  }
  const alias = await fetchStateAlias(ctx.tx, doc.status_code);
  throw new AppError('ILLEGAL_TRANSITION', `Handover cannot move ${doc.status_code} -> ${to}.`, {
    details: {
      conflict: {
        current_version: doc.version, current_status_code: doc.status_code, current_status_alias: alias,
        allowed_to_codes: [], updated_at_utc: null, updated_by_name: null,
      },
    },
  });
}

async function cameraProof(tx: PoolClient, fileId: string): Promise<void> {
  const found = await rows<{ capture_source_code: number }>(tx, `
    SELECT capture_source_code FROM tvastar.file_blob WHERE id = $1::uuid`, [fileId]);
  if (found[0]?.capture_source_code !== 9301) {
    throw new AppError('CAMERA_PROOF_REQUIRED', 'Asset transfer or disposal needs a camera proof (9301).');
  }
}

async function createAsset(ctx: Ctx, storeId: string, body: z.infer<typeof AssetCreateBody>): Promise<WriteExecutionResult<unknown>> {
  assertAccess(ctx.identity, { screens: ['s_ch6_asset_register'] });
  const store = await loadStore(ctx.tx, storeId, true);
  const closed = store.technical_closed_at !== null;
  if (closed && !hasAnyRole(ctx.identity, [9012, 9013, 9023])) {
    throw new AppError('FORBIDDEN_ROLE', 'After technical closure only FM can mint asset tags.');
  }
  if (!closed && !hasAnyRole(ctx.identity, [9002, 9023])) {
    throw new AppError('FORBIDDEN_ROLE', 'Before technical closure the PM mints asset tags.');
  }
  if (store.store_code === null) throw guardFailed('ch6.asset_create_owner', 'store', storeId, 9002);
  const locked = await rows<{ next_asset_seq: number; store_code: string }>(ctx.tx, `
    SELECT next_asset_seq, store_code FROM tvastar.store WHERE id = $1::bigint FOR UPDATE`, [storeId]);
  const seq = locked[0]?.next_asset_seq;
  const code = locked[0]?.store_code ?? store.store_code;
  if (seq === undefined) throw new AppError('NOT_FOUND', 'Store not found.');
  const tag = formatAssetTag(code, body.category_code, seq);
  await ctx.tx.query(`UPDATE tvastar.store SET next_asset_seq = next_asset_seq + 1 WHERE id = $1::bigint`, [storeId]);
  const due = await nextQrDue(ctx.tx, storeId, ctx.now);
  const inserted = await rows<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.asset (
      store_id, asset_tag_code, category_code, name, make_model, serial_no, cost_paise,
      status_code, is_confirmed, confirmed_by, confirmed_at, next_qr_check_due_on, created_by
    ) VALUES ($1::bigint, $2, $3::smallint, $4, $5, $6, $7::bigint, 6201, true, $9::bigint, $10, $8::date, $9::bigint)
    RETURNING id::text AS id`, [
    storeId, tag, body.category_code, body.name, body.make_model ?? null, body.serial_no ?? null,
    body.cost_paise ?? null, due, ctx.identity.userId, ctx.now,
  ]);
  const id = inserted[0]?.id;
  if (id === undefined) throw new AppError('NOT_FOUND', 'Asset was not created.');
  const auditId = await transition(ctx, {
    fromCode: 0, toCode: 6201, subjectTable: 'asset', subjectId: id,
    storeId, eventTypeCode: 9964, guardKey: 'ch6.asset_create_owner', version: 1,
    after: { category_code: body.category_code },
  });
  return {
    httpStatus: 201,
    data: {
      id, store_id: storeId, asset_tag_code: tag, category_code: body.category_code,
      status_code: 6201, version: 1, qr_url: assetQrUrl(tag), next_qr_check_due_on: due,
    },
    receipt: receipt(auditId, 1, ctx.now, holder(closed ? 9012 : 9002)),
  };
}

async function mintOnStore(ctx: Ctx, storeId: string, category: number): Promise<string> {
  const locked = await rows<{ next_asset_seq: number; store_code: string | null }>(ctx.tx, `
    SELECT next_asset_seq, store_code FROM tvastar.store WHERE id = $1::bigint FOR UPDATE`, [storeId]);
  const row = locked[0];
  if (row === undefined || row.store_code === null) throw new AppError('NOT_FOUND', 'Target store has no store code.');
  const tag = formatAssetTag(row.store_code, category, row.next_asset_seq);
  await ctx.tx.query(`UPDATE tvastar.store SET next_asset_seq = next_asset_seq + 1 WHERE id = $1::bigint`, [storeId]);
  return tag;
}

async function createChange(ctx: Ctx, storeId: string, assetId: string, body: z.infer<typeof AssetChangeBody>): Promise<WriteExecutionResult<unknown>> {
  assertAccess(ctx.identity, { screens: ['s_ch6_asset_register'], roles: [9012, 9013] });
  if (!hasAnyRole(ctx.identity, [9012, 9013, 9023])) {
    throw new AppError('FORBIDDEN_ROLE', 'Only FM can request an asset transfer or disposal.');
  }
  await loadStore(ctx.tx, storeId, true);
  if (body.is_transfer && body.target_store_id === undefined) {
    throw new AppError('VALIDATION_FAILED', 'target_store_id is required for a transfer.', {
      details: { field_errors: [{ field: 'target_store_id', reason: 'required' }] },
    });
  }
  const asset = await rows<{ id: string; status_code: number }>(ctx.tx, `
    SELECT id::text AS id, status_code FROM tvastar.asset
     WHERE id = $1::bigint AND store_id = $2::bigint FOR UPDATE`, [assetId, storeId]);
  if (asset[0] === undefined) throw new AppError('NOT_FOUND', 'Asset not found.');
  if (asset[0].status_code !== 6201) throw guardFailed('ch6.asset_change_requested', 'asset', assetId, 9012);
  if (body.origin_proof_file_id !== undefined) await cameraProof(ctx.tx, body.origin_proof_file_id);
  if (body.destination_proof_file_id !== undefined) await cameraProof(ctx.tx, body.destination_proof_file_id);
  const inserted = await rows<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.asset_change_request (
      store_id, asset_id, is_transfer, target_store_id, reason, status_code,
      origin_proof_file_id, destination_proof_file_id, requested_by
    ) VALUES ($1::bigint, $2::bigint, $3, $4::bigint, $5, 6410, $6::uuid, $7::uuid, $8::bigint)
    RETURNING id::text AS id`, [
    storeId, assetId, body.is_transfer, body.is_transfer ? body.target_store_id ?? null : null,
    body.reason, body.origin_proof_file_id ?? null, body.destination_proof_file_id ?? null, ctx.identity.userId,
  ]);
  const id = inserted[0]?.id;
  if (id === undefined) throw new AppError('NOT_FOUND', 'Asset change request was not created.');
  const auditId = await transition(ctx, {
    fromCode: 0, toCode: 6410, subjectTable: 'asset_change_request', subjectId: id,
    storeId, eventTypeCode: 9964, guardKey: 'ch6.asset_change_requested', version: 1,
  });
  return {
    httpStatus: 201,
    data: { id, status_code: 6410, version: 1, asset_id: assetId },
    receipt: receipt(auditId, 1, ctx.now, holder(9003)),
  };
}

async function decideChange(ctx: Ctx, storeId: string, reqId: string, body: z.infer<typeof AssetDecisionBody>): Promise<WriteExecutionResult<unknown>> {
  assertAccess(ctx.identity, { screens: ['s_ch6_asset_register', 's_ch6_closure'], roles: [9003] });
  if (!hasAnyRole(ctx.identity, [9003])) throw new AppError('FORBIDDEN_ROLE', 'Project Head approves asset moves.');
  const expected = requireVersion(body.expected_version);
  await loadStore(ctx.tx, storeId, true);
  const found = await rows<{ id: string; asset_id: string; status_code: number; version: number }>(ctx.tx, `
    SELECT id::text AS id, asset_id::text AS asset_id, status_code, version
      FROM tvastar.asset_change_request
     WHERE id = $1::bigint AND store_id = $2::bigint FOR UPDATE`, [reqId, storeId]);
  const req = found[0];
  if (req === undefined) throw new AppError('NOT_FOUND', 'Asset change request not found.');
  if (req.version !== expected) await conflict(ctx.tx, req.version, req.status_code);
  const to = body.decision === 'approve' ? 6420 : 6430;
  const guardKey = body.decision === 'approve' ? 'ch6.asset_change_approved' : 'ch6.asset_change_returned';
  const auditId = await transition(ctx, {
    fromCode: req.status_code, toCode: to, subjectTable: 'asset_change_request', subjectId: req.id,
    storeId, eventTypeCode: 9964, guardKey, version: req.version,
  });
  const cycleNo = await rows<{ n: number }>(ctx.tx, `
    SELECT COALESCE(MAX(cycle_no), 0)::int + 1 AS n
      FROM tvastar.approval_cycle
     WHERE store_id = $1::bigint AND kind_code = 9780 AND subject_id = $2::bigint`, [storeId, req.id]);
  const cycle = await rows<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.approval_cycle (
      store_id, kind_code, subject_table, subject_id, subject_version, cycle_no
    ) VALUES ($1::bigint, 9780, 'asset_change_request', $2::bigint, $3::int, $4::int)
    RETURNING id::text AS id`, [storeId, req.id, req.version, cycleNo[0]?.n ?? 1]);
  const cycleId = cycle[0]?.id;
  if (cycleId === undefined) throw new AppError('NOT_FOUND', 'Approval cycle was not opened.');
  const turn = await rows<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.approval_turn (
      approval_cycle_id, round_no, sequence_order, approver_role_code, status_code
    ) VALUES ($1::bigint, 1, 1, 9003, 1101)
    RETURNING id::text AS id`, [cycleId]);
  const turnId = turn[0]?.id;
  if (turnId === undefined) throw new AppError('NOT_FOUND', 'Approval turn was not opened.');
  const turnTo = body.decision === 'approve' ? 1102 : 1103;
  await transition(ctx, {
    fromCode: 1101, toCode: turnTo, subjectTable: 'approval_turn', subjectId: turnId,
    storeId, eventTypeCode: 9916,
    guardKey: body.decision === 'approve' ? 'assigned_approver_or_ooo_manager' : 'requires_revision_point',
    version: 1,
  });
  if (body.decision === 'return') {
    await ctx.tx.query(`
      INSERT INTO tvastar.revision_point (
        store_id, approval_turn_id, subject_table, subject_id, point_text, raised_by
      ) VALUES ($1::bigint, $2::bigint, 'asset_change_request', $3, $4, $5::bigint)`,
    [storeId, turnId, req.id, body.point_text ?? 'returned', ctx.identity.userId]);
  }
  await ctx.tx.query(`
    UPDATE tvastar.approval_turn
       SET status_code = $2::smallint, decided_by = $3::bigint, decided_at = $4, version = version + 1
     WHERE id = $1::bigint AND status_code = 1101`, [turnId, turnTo, ctx.identity.userId, ctx.now]);
  await ctx.tx.query(`UPDATE tvastar.approval_cycle SET closed_at = $2 WHERE id = $1::bigint AND $3::smallint = 6430`, [cycleId, ctx.now, to]);
  await ctx.tx.query(`
    UPDATE tvastar.asset_change_request
       SET status_code = $2::smallint, approval_cycle_id = $3::bigint, version = version + 1
     WHERE id = $1::bigint`, [req.id, to, cycleId]);
  return {
    data: { id: req.id, status_code: to, version: req.version + 1, approval_cycle_id: cycleId },
    receipt: receipt(auditId, req.version + 1, ctx.now, holder(9012)),
  };
}

async function completeChange(ctx: Ctx, storeId: string, reqId: string, body: z.infer<typeof AssetCompleteBody>): Promise<WriteExecutionResult<unknown>> {
  assertAccess(ctx.identity, { screens: ['s_ch6_asset_register'], roles: [9012, 9013] });
  if (!hasAnyRole(ctx.identity, [9012, 9013])) {
    throw new AppError('FORBIDDEN_ROLE', 'Only FM can complete an asset transfer or disposal.');
  }
  const expected = requireVersion(body.expected_version);
  const reqRows = await rows<{
    id: string; asset_id: string; is_transfer: boolean; target_store_id: string | null;
    status_code: number; version: number; approval_cycle_id: string | null;
    origin_proof_file_id: string | null; destination_proof_file_id: string | null;
  }>(ctx.tx, `
    SELECT id::text AS id, asset_id::text AS asset_id, is_transfer, target_store_id::text AS target_store_id,
           status_code, version, approval_cycle_id::text AS approval_cycle_id,
           origin_proof_file_id::text AS origin_proof_file_id,
           destination_proof_file_id::text AS destination_proof_file_id
      FROM tvastar.asset_change_request
     WHERE id = $1::bigint AND store_id = $2::bigint FOR UPDATE`, [reqId, storeId]);
  const req = reqRows[0];
  if (req === undefined) throw new AppError('NOT_FOUND', 'Asset change request not found.');
  if (req.version !== expected) await conflict(ctx.tx, req.version, req.status_code);
  if (req.status_code !== 6420) throw guardFailed('ch6.asset_transfer_proof_complete', 'asset_change_request', req.id, 9003);
  const originProof = body.origin_proof_file_id ?? req.origin_proof_file_id;
  const destProof = body.destination_proof_file_id ?? req.destination_proof_file_id;
  if (originProof === null) throw new AppError('CAMERA_PROOF_REQUIRED', 'Origin camera proof is required.');
  await cameraProof(ctx.tx, originProof);
  if (req.is_transfer) {
    if (destProof === null || req.target_store_id === null) {
      throw new AppError('CAMERA_PROOF_REQUIRED', 'Destination camera proof is required for a transfer.');
    }
    await cameraProof(ctx.tx, destProof);
  }
  const approved = await rows<{ n: number }>(ctx.tx, `
    SELECT count(*)::int AS n
      FROM tvastar.approval_turn t
      JOIN tvastar.approval_cycle c ON c.id = t.approval_cycle_id
     WHERE c.id = $1::bigint AND c.kind_code = 9780 AND t.approver_role_code = 9003 AND t.status_code = 1102`,
  [req.approval_cycle_id]);
  if (num(approved[0]?.n ?? 0) < 1) throw guardFailed('ch6.asset_transfer_proof_complete', 'approval_turn', req.id, 9003);
  const ids = req.target_store_id === null ? [storeId] : [storeId, req.target_store_id].sort((a, b) => (BigInt(a) < BigInt(b) ? -1 : 1));
  for (const id of ids) await loadStore(ctx.tx, id, true);
  const asset = await rows<{
    id: string; asset_tag_code: string; category_code: number; name: string; status_code: number; version: number;
    make_model: string | null; serial_no: string | null;
  }>(ctx.tx, `
    SELECT id::text AS id, asset_tag_code, category_code, name, status_code, version, make_model, serial_no
      FROM tvastar.asset WHERE id = $1::bigint FOR UPDATE`, [req.asset_id]);
  const origin = asset[0];
  if (origin === undefined || origin.status_code !== 6201) throw new AppError('NOT_FOUND', 'Active asset not found.');
  const toCode = req.is_transfer ? 6202 : 6203;
  const guardKey = req.is_transfer ? 'ch6.asset_transfer_proof_complete' : 'ch6.asset_disposal_proof_complete';
  const auditId = await transition(ctx, {
    fromCode: 6201, toCode, subjectTable: 'asset', subjectId: origin.id,
    storeId, eventTypeCode: 9964, guardKey, version: origin.version,
  });
  const note = body.disposition_note ?? (req.is_transfer ? 'transferred' : 'disposed');
  await ctx.tx.query(`
    UPDATE tvastar.asset
       SET status_code = $2::smallint, moved_to_store_id = $3::bigint, disposition_note = $4,
           disposition_at = $5, disposition_by = $6::bigint, version = version + 1, updated_by = $6::bigint, updated_at = $5
     WHERE id = $1::bigint`, [origin.id, toCode, req.is_transfer ? req.target_store_id : null, note, ctx.now, ctx.identity.userId]);
  let targetId: string | null = null;
  let targetTag: string | null = null;
  if (req.is_transfer && req.target_store_id !== null) {
    targetTag = await mintOnStore(ctx, req.target_store_id, origin.category_code);
    const due = await nextQrDue(ctx.tx, req.target_store_id, ctx.now);
    const created = await rows<{ id: string }>(ctx.tx, `
      INSERT INTO tvastar.asset (
        store_id, asset_tag_code, category_code, name, make_model, serial_no, status_code,
        is_confirmed, confirmed_by, confirmed_at, next_qr_check_due_on, transferred_from_asset_id, created_by
      ) VALUES ($1::bigint, $2, $3::smallint, $4, $5, $6, 6201, true, $9::bigint, $10, $7::date, $8::bigint, $9::bigint)
      RETURNING id::text AS id`, [
      req.target_store_id, targetTag, origin.category_code, origin.name, origin.make_model, origin.serial_no,
      due, origin.id, ctx.identity.userId, ctx.now,
    ]);
    targetId = created[0]?.id ?? null;
    if (targetId !== null) {
      await transition(ctx, {
        fromCode: 0, toCode: 6201, subjectTable: 'asset', subjectId: targetId,
        storeId: req.target_store_id, eventTypeCode: 9964, guardKey: 'ch6.asset_create_owner', version: 1,
        after: { category_code: origin.category_code },
      });
    }
  }
  await transition(ctx, {
    fromCode: 6420, toCode: 6450, subjectTable: 'asset_change_request', subjectId: req.id,
    storeId, eventTypeCode: 9964, guardKey: 'ch6.asset_change_completed', version: req.version,
  });
  await ctx.tx.query(`
    UPDATE tvastar.asset_change_request
       SET status_code = 6450, completed_at = $2, version = version + 1,
           origin_proof_file_id = $3::uuid, destination_proof_file_id = $4::uuid,
           origin_proof_by = $5::bigint, origin_proof_at = $2,
           destination_proof_by = CASE WHEN $4::uuid IS NULL THEN destination_proof_by ELSE $5::bigint END,
           destination_proof_at = CASE WHEN $4::uuid IS NULL THEN destination_proof_at ELSE $2 END
     WHERE id = $1::bigint`, [req.id, ctx.now, originProof, destProof, ctx.identity.userId]);
  const kept = await rows<{ asset_tag_code: string; status_code: number }>(ctx.tx, `
    SELECT asset_tag_code, status_code FROM tvastar.asset WHERE id = $1::bigint`, [origin.id]);
  return {
    data: {
      origin_asset_id: origin.id,
      origin_tag: kept[0]?.asset_tag_code ?? origin.asset_tag_code,
      origin_status_code: kept[0]?.status_code ?? toCode,
      target_asset_id: targetId,
      target_tag: targetTag,
      target_store_id: req.target_store_id,
    },
    receipt: receipt(auditId, origin.version + 1, ctx.now, null),
  };
}

async function assetCsv(tx: PoolClient, storeId: string | null): Promise<string> {
  const list = await rows<Record<string, unknown>>(tx, `
    SELECT asset_tag_code, category_code, store_id::text AS store_id, status_code, name,
           next_qr_check_due_on::text AS next_qr_check_due_on
      FROM tvastar.asset
     WHERE ($1::bigint IS NULL OR store_id = $1::bigint)
     ORDER BY asset_tag_code
     LIMIT 5000`, [storeId]);
  return toCsv(list, [
    { key: 'asset_tag_code', label: 'asset_tag_code' },
    { key: 'category_code', label: 'category_code' },
    { key: 'store_id', label: 'store_id' },
    { key: 'status_code', label: 'status_code' },
    { key: 'name', label: 'name' },
    { key: 'next_qr_check_due_on', label: 'next_qr_check_due_on' },
  ]);
}

function sendCsv(req: FastifyRequest, reply: FastifyReply, csv: string, filename: string): unknown {
  applyStandardHeaders(req, reply);
  reply.header('Content-Type', 'text/csv; charset=utf-8');
  reply.header('Content-Disposition', `attachment; filename="${filename}"`);
  return reply.code(200).send(csv);
}

async function closureDto(tx: PoolClient, storeId: string) {
  const store = await loadStore(tx, storeId, false);
  const bills = await rows<{ status_code: number }>(tx, `
    SELECT status_code FROM tvastar.final_bill WHERE store_id = $1::bigint`, [storeId]);
  const handover = await rows<{ status_code: number }>(tx, `
    SELECT status_code FROM tvastar.handover_document
     WHERE store_id = $1::bigint ORDER BY version_no DESC LIMIT 1`, [storeId]);
  const handoverCode = handover[0]?.status_code ?? null;
  if (handoverCode === 6104) throw new AppError('RETIRED_CODE', 'RETIRED_CODE: handover status 6104 is retired (DM-W434).');
  const commercialBlocked: string[] = [];
  if (bills.length === 0) commercialBlocked.push('no_final_bill');
  for (const bill of bills) {
    if (bill.status_code !== 6008) commercialBlocked.push(`bill_status_${bill.status_code}`);
  }
  const technicalBlocked: string[] = [];
  if (handoverCode !== 6103) {
    technicalBlocked.push(handoverCode === null ? 'no_handover_document' : `handover_status_${handoverCode}`);
  }
  return {
    commercial_closed: commercialBlocked.length === 0,
    technical_closed: technicalBlocked.length === 0,
    commercial_closed_at: iso(store.commercial_closed_at),
    technical_closed_at: iso(store.technical_closed_at),
    commercial_blocked_by: commercialBlocked,
    technical_blocked_by: technicalBlocked,
    features: features(),
  };
}

async function insertReview(ctx: Ctx, storeId: string, summary: string, lesson: string | undefined): Promise<WriteExecutionResult<unknown>> {
  assertAccess(ctx.identity, { screens: ['s_ch6_closure'] });
  if (!flagOn('FEATURE_CH6_STORE_REVIEW_R3')) {
    throw guardFailed('feature_flag_disabled', 'store_review', storeId, null);
  }
  const store = await loadStore(ctx.tx, storeId, true);
  const masterId = await ensureMaster(ctx, 9712, 'ch6_store_review_sections');
  const ver = await rows<{ n: number }>(ctx.tx, `
    SELECT COALESCE(MAX(version_no), 0)::int + 1 AS n FROM tvastar.store_review WHERE store_id = $1::bigint`, [storeId]);
  const review = await rows<{ id: string }>(ctx.tx, `
    INSERT INTO tvastar.store_review (
      store_id, version_no, sections_master_version_id, sections_json, overall_summary, recorded_by
    ) VALUES ($1::bigint, $2::int, $3::bigint, '{"sections":[]}'::jsonb, $4, $5::bigint)
    RETURNING id::text AS id`, [storeId, ver[0]?.n ?? 1, masterId, summary, ctx.identity.userId]);
  const reviewId = review[0]?.id;
  if (reviewId === undefined) throw new AppError('NOT_FOUND', 'Store review was not created.');
  let lessonId: string | null = null;
  if (lesson !== undefined) {
    const saved = await rows<{ id: string }>(ctx.tx, `
      INSERT INTO tvastar.lesson_learnt (
        store_id, store_review_id, chapter_code, original_finding_text, city_id, captured_by
      ) VALUES ($1::bigint, $2::bigint, 9656, $3, $4::bigint, $5::bigint)
      RETURNING id::text AS id`, [storeId, reviewId, lesson, store.city_id, ctx.identity.userId]);
    lessonId = saved[0]?.id ?? null;
  }
  const auditId = await recordAuditEvent(ctx.tx, {
    storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api,
    eventTypeCode: 9982, subjectTable: 'store_review', subjectId: reviewId, effectiveAt: ctx.now,
    delta: { reason_code: 'store_review_saved', after: { chapter_code: 9656 } },
  });
  return { httpStatus: 201, data: { store_review_id: reviewId, lesson_id: lessonId }, receipt: receipt(auditId, 1, ctx.now, null) };
}

const CH6_ROUTES_REGISTERED = Symbol.for('tvastar.routes.ch6');

export function registerCh6Routes(app: FastifyInstance, deps: ModuleDeps): void {
  const bag = app as unknown as Record<symbol, boolean>;
  if (bag[CH6_ROUTES_REGISTERED]) return;
  bag[CH6_ROUTES_REGISTERED] = true;
  const preHandler = deps.authenticate ? [deps.authenticate] : [];
  const write = (
    method: 'POST' | 'PATCH',
    url: string,
    run: (ctx: Ctx, req: FastifyRequest) => Promise<WriteExecutionResult<unknown>>,
  ): void => {
    app.route({
      method, url, preHandler,
      handler: async (req, reply) => runIdempotentWrite(req, reply, deps, {
        httpMethod: method, routePath: url, parsedBody: req.body ?? {},
      }, async (tx, identity, now) => run({ tx, identity, now }, req)),
    });
  };

  app.get('/api/v1/stores/:storeId/ch6/final-bills', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    assertAccess(identity, { commercial: true, screens: ['s_ch6_final_bill', 's_ch6_bill_check'] });
    const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
      await loadStore(tx, storeId, false);
      const ids = await rows<{ id: string }>(tx, `
        SELECT id::text AS id FROM tvastar.final_bill WHERE store_id = $1::bigint ORDER BY id`, [storeId]);
      const bills = [];
      for (const row of ids) bills.push(billDto(await loadBill(tx, storeId, row.id, false), await billLines(tx, row.id)));
      return { bills, features: features() };
    });
    return replySuccess(req, reply, data);
  });

  app.get('/api/v1/stores/:storeId/ch6/final-bills/:billId', { preHandler }, async (req, reply) => {
    const { storeId, billId } = parseStrict(BillParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    assertAccess(identity, { commercial: true, screens: ['s_ch6_final_bill', 's_ch6_bill_check'] });
    const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
      return billDto(await loadBill(tx, storeId, billId, false), await billLines(tx, billId));
    });
    return replySuccess(req, reply, data);
  });

  write('POST', '/api/v1/stores/:storeId/ch6/final-bills', async (ctx, req) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    return createBill(ctx, storeId, parseStrict(BillCreateBody, req.body ?? {}));
  });

  write('POST', '/api/v1/stores/:storeId/ch6/final-bills/:billId/transitions', async (ctx, req) => {
    const { storeId, billId } = parseStrict(BillParams, req.params);
    return ratifyOrPass(ctx, storeId, billId, parseStrict(TransitionBody, req.body ?? {}));
  });

  write('POST', '/api/v1/stores/:storeId/ch6/final-bills/:billId/ai-check', async (ctx, req) => {
    const { storeId, billId } = parseStrict(BillParams, req.params);
    assertAccess(ctx.identity, { commercial: true, screens: ['s_ch6_bill_check', 's_ch6_final_bill'] });
    if (!flagOn('FEATURE_CH6_AI_BILL_CHECK_R2')) {
      throw guardFailed('feature_flag_disabled', 'final_bill', billId, null);
    }
    const bill = await loadBill(ctx.tx, storeId, billId, true);
    let version = bill.version;
    let status = bill.status_code;
    let auditId: string | null = null;
    if (status === 6001) {
      auditId = await transition(ctx, {
        fromCode: 6001, toCode: 6002, subjectTable: 'final_bill', subjectId: billId,
        storeId, eventTypeCode: 9961, guardKey: 'ch6.bill_check_started', version: bill.version,
      });
      await ctx.tx.query(`UPDATE tvastar.final_bill SET status_code = 6002, version = version + 1 WHERE id = $1::bigint`, [billId]);
      version += 1;
      status = 6002;
    }
    const fallback = auditId ?? await recordAuditEvent(ctx.tx, {
      storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9961, subjectTable: 'final_bill', subjectId: billId, effectiveAt: ctx.now,
      delta: { reason_code: 'ai_check_skipped', after: { status_code: status } },
    });
    return {
      data: { feature_enabled: true, bedrock_called: false as const, ai_run_id: null, status_code: status, version },
      receipt: receipt(fallback, version, ctx.now, holder(9002)),
    };
  });

  write('PATCH', '/api/v1/stores/:storeId/ch6/final-bills/:billId/lines/:lineId', async (ctx, req) => {
    const { storeId, billId, lineId } = parseStrict(LineParams, req.params);
    const body = parseStrict(LinePatchBody, req.body ?? {});
    assertAccess(ctx.identity, { commercial: true, screens: ['s_ch6_bill_check', 's_ch6_final_bill'] });
    if (!hasAnyRole(ctx.identity, [9002, 9023])) {
      throw new AppError('FORBIDDEN_ROLE', 'Only PM can edit or ratify final bill lines during bill check.');
    }
    const expected = requireVersion(body.expected_version);
    const bill = await loadBill(ctx.tx, storeId, billId, true);
    if (bill.status_code !== 6001 && bill.status_code !== 6002) {
      throw guardFailed('ch6.bill_line_edit_open', 'final_bill', billId, 9002);
    }
    const line = await rows<{
      version: number;
      extra_fields_json: Record<string, unknown>;
      billed_qty: string;
      billed_rate_paise: string;
      ratified_qty: string | null;
      ratified_rate_paise: string | null;
      po_qty: string | null;
      jmr_qty: string | null;
      po_rate_paise: string | null;
      uploaded_po_line_id: string | null;
      flag_code: number | null;
      pm_note: string | null;
    }>(ctx.tx, `
      SELECT l.version, l.extra_fields_json, l.billed_qty::text AS billed_qty,
             l.billed_rate_paise::text AS billed_rate_paise,
             l.ratified_qty::text AS ratified_qty,
             l.ratified_rate_paise::text AS ratified_rate_paise,
             l.po_qty::text AS po_qty,
             l.jmr_qty::text AS jmr_qty,
             l.po_rate_paise::text AS po_rate_paise,
             l.uploaded_po_line_id::text AS uploaded_po_line_id,
             l.flag_code,
             l.pm_note
        FROM tvastar.final_bill_line l
       WHERE l.id = $1::bigint AND l.final_bill_id = $2::bigint
       FOR UPDATE`, [lineId, billId]);
    const row = line[0];
    if (row === undefined) throw new AppError('NOT_FOUND', 'Bill line not found.');
    if (row.version !== expected && bill.version !== expected) await conflict(ctx.tx, row.version, bill.status_code);
    const extra = body.extra_fields ?? row.extra_fields_json;
    const nextBilledQty = body.billed_qty ?? row.billed_qty;
    const nextBilledRate = BigInt(body.billed_rate_paise ?? row.billed_rate_paise);
    const nextRatifiedQty = body.ratified_qty ?? body.billed_qty ?? row.ratified_qty ?? nextBilledQty;
    const nextRatifiedRate = BigInt(
      body.ratified_rate_paise ?? body.billed_rate_paise ?? row.ratified_rate_paise ?? nextBilledRate.toString(),
    );
    const ratifiedAmount = lineAmount(qtyToMilli(nextRatifiedQty), nextRatifiedRate);
    const nextFlag =
      body.flag_code !== undefined
        ? body.flag_code
        : flagLine({
            hasPoLine: row.uploaded_po_line_id !== null,
            poQtyMilli: row.po_qty !== null ? qtyToMilli(row.po_qty) : null,
            jmrQtyMilli: row.jmr_qty !== null ? qtyToMilli(row.jmr_qty) : null,
            billedQtyMilli: qtyToMilli(nextRatifiedQty),
            poRatePaise: row.po_rate_paise !== null ? BigInt(row.po_rate_paise) : null,
            billedRatePaise: nextRatifiedRate,
          });
    await ctx.tx.query(`
      UPDATE tvastar.final_bill_line
         SET billed_qty = $2::numeric,
             billed_rate_paise = $3::bigint,
             ratified_qty = $4::numeric,
             ratified_rate_paise = $5::bigint,
             ratified_amount_paise = $6::bigint,
             flag_code = $7::smallint,
             pm_note = COALESCE($8, pm_note),
             manual_checked = COALESCE($9, manual_checked),
             manual_checked_by = CASE WHEN $9 = true THEN $10::bigint ELSE manual_checked_by END,
             manual_checked_at = CASE WHEN $9 = true THEN $11 ELSE manual_checked_at END,
             extra_fields_json = $12::jsonb,
             version = version + 1
       WHERE id = $1::bigint`, [
      lineId,
      nextBilledQty,
      nextBilledRate.toString(),
      nextRatifiedQty,
      nextRatifiedRate.toString(),
      ratifiedAmount.toString(),
      nextFlag,
      body.pm_note ?? null,
      body.manual_checked ?? null,
      ctx.identity.userId,
      ctx.now,
      JSON.stringify(extra),
    ]);
    const totals = await recomputeBillTotalsFromLines(ctx.tx, billId);
    const nextStatus = bill.status_code === 6001 ? 6002 : bill.status_code;
    if (bill.status_code === 6001) {
      await transition(ctx, {
        fromCode: 6001, toCode: 6002, subjectTable: 'final_bill', subjectId: billId,
        storeId, eventTypeCode: 9961, guardKey: 'ch6.bill_check_started', version: bill.version,
      });
    }
    await ctx.tx.query(`
      UPDATE tvastar.final_bill SET status_code = $2::smallint, version = version + 1 WHERE id = $1::bigint`,
    [billId, nextStatus]);
    const auditId = await recordAuditEvent(ctx.tx, {
      storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9961, subjectTable: 'final_bill_line', subjectId: lineId, effectiveAt: ctx.now,
      delta: {
        reason_code: 'line_saved',
        after: {
          ratified_amount_paise: Number(ratifiedAmount),
          payable_base_paise: Number(totals.payableBase),
          flag_code: nextFlag ?? 9561,
          extra_field_keys: Object.keys(extra).length,
        },
      },
    });
    return {
      data: {
        id: lineId,
        version: row.version + 1,
        bill_version: bill.version + 1,
        extra_fields_json: extra,
        payable_base_paise: Number(totals.payableBase),
        due_now_paise: Number(totals.dueNow),
        is_over_po: totals.overPo,
      },
      receipt: receipt(auditId, row.version + 1, ctx.now, holder(9002)),
    };
  });

  app.get('/api/v1/stores/:storeId/ch6/over-po', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    assertAccess(identity, { commercial: true, screens: ['s_ch6_over_po_approval', 's_ch6_bill_check'] });
    const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
      const ids = await rows<{ id: string }>(tx, `
        SELECT id::text AS id FROM tvastar.final_bill WHERE store_id = $1::bigint AND is_over_po ORDER BY id`, [storeId]);
      const bills = [];
      for (const row of ids) {
        bills.push({ ...billDto(await loadBill(tx, storeId, row.id, false), await billLines(tx, row.id)), turns: await turnsFor(tx, row.id) });
      }
      return { bills };
    });
    return replySuccess(req, reply, data);
  });

  write('POST', '/api/v1/stores/:storeId/ch6/over-po/:billId/decisions', async (ctx, req) => {
    const { storeId, billId } = parseStrict(BillParams, req.params);
    return decideOverPo(ctx, storeId, billId, parseStrict(OverPoBody, req.body ?? {}));
  });

  app.get('/api/v1/stores/:storeId/ch6/payments', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    assertAccess(identity, { commercial: true, screens: ['s_ch6_payment'], roles: [9010, 9015] });
    const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => {
      return rows<{ id: string; amount_paise: string; payment_kind_code: number; final_bill_id: string | null }>(tx, `
        SELECT id::text AS id, amount_paise::text AS amount_paise, payment_kind_code, final_bill_id::text AS final_bill_id
          FROM tvastar.payment_record WHERE store_id = $1::bigint ORDER BY id`, [storeId]);
    });
    return replySuccess(req, reply, { payments: data.map((row) => ({ ...row, amount_paise: num(row.amount_paise) })) });
  });

  write('POST', '/api/v1/stores/:storeId/ch6/payments', async (ctx, req) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    return recordPayment(ctx, storeId, parseStrict(PaymentBody, req.body ?? {}));
  });

  app.get('/api/v1/stores/:storeId/ch6/ndc', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    assertAccess(identity, { screens: ['s_ch6_ndc'] });
    const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => rows(tx, `
      SELECT id::text AS id, uploaded_po_id::text AS uploaded_po_id, version, verified_at, is_provisional
        FROM tvastar.ndc_record WHERE store_id = $1::bigint ORDER BY id`, [storeId]));
    return replySuccess(req, reply, { ndc: data });
  });

  write('POST', '/api/v1/stores/:storeId/ch6/ndc', async (ctx, req) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    return createNdc(ctx, storeId, parseStrict(NdcBody, req.body ?? {}));
  });

  write('POST', '/api/v1/stores/:storeId/ch6/ndc/:ndcId/verify', async (ctx, req) => {
    const { storeId, ndcId } = parseStrict(NdcParams, req.params);
    return verifyNdc(ctx, storeId, ndcId, parseStrict(NdcVerifyBody, req.body ?? {}));
  });

  app.get('/api/v1/stores/:storeId/ch6/retentions', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    assertAccess(identity, { commercial: true, screens: ['s_ch6_retention'], roles: [9002, 9010, 9015] });
    const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => rows<{
      id: string; status_code: number; version: number; held_amount_paise: string; final_bill_id: string;
    }>(tx, `
      SELECT id::text AS id, status_code, version, held_amount_paise::text AS held_amount_paise, final_bill_id::text AS final_bill_id
        FROM tvastar.retention_record WHERE store_id = $1::bigint ORDER BY id`, [storeId]));
    return replySuccess(req, reply, {
      retentions: data.map((row) => ({ ...row, held_amount_paise: num(row.held_amount_paise) })),
    });
  });

  write('POST', '/api/v1/stores/:storeId/ch6/retentions/:retId/hold', async (ctx, req) => {
    const { storeId, retId } = parseStrict(RetParams, req.params);
    return retentionAction(ctx, storeId, retId, 6303, parseStrict(RetentionBody, req.body ?? {}));
  });
  write('POST', '/api/v1/stores/:storeId/ch6/retentions/:retId/lift', async (ctx, req) => {
    const { storeId, retId } = parseStrict(RetParams, req.params);
    return retentionAction(ctx, storeId, retId, 6302, parseStrict(RetentionBody, req.body ?? {}));
  });
  write('POST', '/api/v1/stores/:storeId/ch6/retentions/:retId/release', async (ctx, req) => {
    const { storeId, retId } = parseStrict(RetParams, req.params);
    return retentionAction(ctx, storeId, retId, 6304, parseStrict(RetentionBody, req.body ?? {}));
  });

  app.get('/api/v1/stores/:storeId/ch6/handover', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    assertAccess(identity, { screens: ['s_ch6_handover_doc'] });
    const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => loadHandover({ tx, identity, now: new Date() }, storeId));
    return replySuccess(req, reply, data);
  });

  app.get('/api/v1/stores/:storeId/ch6/handover-document', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    assertAccess(identity, { screens: ['s_ch6_handover_doc'] });
    const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => loadHandover({ tx, identity, now: new Date() }, storeId));
    return replySuccess(req, reply, data);
  });

  write('POST', '/api/v1/stores/:storeId/ch6/handover-document/gaps', async (ctx, req) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    assertAccess(ctx.identity, { screens: ['s_ch6_handover_doc'] });
    const body = parseStrict(z.object({
      gap_kind_code: z.number().int().min(9311).max(9379).optional(),
      is_blocking: z.boolean().optional(),
      description: z.string().trim().min(1).max(2000),
      owner_user_id: BigIntIdSchema.optional(),
    }).strict(), req.body ?? {});
    await loadStore(ctx.tx, storeId, true);
    const doc = await rows<{ id: string }>(ctx.tx, `
      SELECT id::text AS id FROM tvastar.handover_document
       WHERE store_id = $1::bigint ORDER BY version_no DESC LIMIT 1`, [storeId]);
    const docId = doc[0]?.id;
    if (docId === undefined) throw new AppError('NOT_FOUND', 'Handover dossier not found.');
    const ins = await rows<{ id: string }>(ctx.tx, `
      INSERT INTO tvastar.handover_admin_gap (
        handover_document_id, store_id, gap_kind_code, is_blocking, description, owner_user_id, created_by, created_at
      ) VALUES ($1::bigint, $2::bigint, COALESCE($3::smallint, 9354), COALESCE($4::boolean, false), $5,
                COALESCE($6::bigint, $7::bigint), $7::bigint, $8)
      RETURNING id::text AS id`,
    [docId, storeId, body.gap_kind_code ?? null, body.is_blocking ?? null, body.description,
      body.owner_user_id ?? null, ctx.identity.userId, ctx.now]);
    const gapId = ins[0]?.id ?? '';
    const auditId = await recordAuditEvent(ctx.tx, {
      storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9963, subjectTable: 'handover_admin_gap', subjectId: gapId, effectiveAt: ctx.now,
      delta: { after: { handover_document_id: docId, is_blocking: body.is_blocking ?? false } },
    });
    return {
      httpStatus: 201,
      data: { id: gapId, handover_document_id: docId, version: 1 },
      receipt: receipt(auditId, 1, ctx.now, holder(9002)),
    };
  });

  write('POST', '/api/v1/stores/:storeId/ch6/handover-document/gaps/:gapId/resolve', async (ctx, req) => {
    const { storeId, gapId } = parseStrict(z.object({ storeId: BigIntIdSchema, gapId: BigIntIdSchema }).strict(), req.params);
    assertAccess(ctx.identity, { screens: ['s_ch6_handover_doc'] });
    const body = parseStrict(z.object({
      resolved_file_id: UuidV7Schema.optional(),
      expected_version: z.number().int().min(1).optional(),
    }).strict(), req.body ?? {});
    const cur = await rows<{ version: number; resolved_at: Date | null }>(ctx.tx, `
      SELECT version, resolved_at FROM tvastar.handover_admin_gap
       WHERE id = $1::bigint AND store_id = $2::bigint FOR UPDATE`, [gapId, storeId]);
    const row = cur[0];
    if (row === undefined) throw new AppError('NOT_FOUND', 'Handover gap not found.');
    if (body.expected_version !== undefined && Number(row.version) !== body.expected_version) {
      throw new AppError('VERSION_CONFLICT', 'Handover gap was modified concurrently.');
    }
    if (row.resolved_at !== null) {
      throw new AppError('ILLEGAL_TRANSITION', 'Handover gap is already resolved.');
    }
    await ctx.tx.query(`
      UPDATE tvastar.handover_admin_gap
         SET resolved_by = $2::bigint, resolved_at = $3, resolved_file_id = $4::uuid, version = version + 1
       WHERE id = $1::bigint`, [gapId, ctx.identity.userId, ctx.now, body.resolved_file_id ?? null]);
    const auditId = await recordAuditEvent(ctx.tx, {
      storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9963, subjectTable: 'handover_admin_gap', subjectId: gapId, effectiveAt: ctx.now,
      delta: { after: { resolved: true } },
    });
    return {
      data: { id: gapId, version: Number(row.version) + 1, resolved_at: ctx.now.toISOString() },
      receipt: receipt(auditId, Number(row.version) + 1, ctx.now, holder(9002)),
    };
  });

  app.post('/api/v1/stores/:storeId/ch6/handover', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    parseStrict(z.object({}).strict(), req.body ?? {});
    return runIdempotentWrite(req, reply, deps, {
      httpMethod: 'POST', routePath: '/api/v1/stores/:storeId/ch6/handover', parsedBody: req.body ?? {},
    }, (tx, identity, now) => openHandover({ tx, identity, now }, storeId));
  });

  write('POST', '/api/v1/stores/:storeId/ch6/handover/:docId/transitions', async (ctx, req) => {
    const { storeId, docId } = parseStrict(DocParams, req.params);
    return transitionHandover(ctx, storeId, docId, parseStrict(TransitionBody, req.body ?? {}));
  });

  write('POST', '/api/v1/stores/:storeId/ch6/handover/:docId/slots/:slotId', async (ctx, req) => {
    const { storeId, docId, slotId } = parseStrict(SlotParams, req.params);
    const body = parseStrict(z.object({ file_id: UuidV7Schema, expected_version: z.number().int().min(1).optional() }).strict(), req.body ?? {});
    assertAccess(ctx.identity, { screens: ['s_ch6_handover_doc'] });
    const expected = requireVersion(body.expected_version);
    const slot = await rows<{ id: string; status_code: number; version: number }>(ctx.tx, `
      SELECT s.id::text AS id, s.status_code, s.version
        FROM tvastar.handover_supplier_slot s
        JOIN tvastar.handover_document d ON d.id = s.handover_document_id
       WHERE s.id = $1::bigint AND d.id = $2::bigint AND d.store_id = $3::bigint
       FOR UPDATE`, [slotId, docId, storeId]);
    const row = slot[0];
    if (row === undefined) throw new AppError('NOT_FOUND', 'Handover slot not found.');
    if (row.version !== expected) await conflict(ctx.tx, row.version, row.status_code);
    const auditId = await transition(ctx, {
      fromCode: row.status_code, toCode: 6620, subjectTable: 'handover_supplier_slot', subjectId: slotId,
      storeId, eventTypeCode: 9963, guardKey: 'ch6.handover_slot_uploaded', version: row.version,
    });
    await ctx.tx.query(`
      UPDATE tvastar.handover_supplier_slot
         SET status_code = 6620, file_id = $2::uuid, supplied_by = $3::bigint, supplied_at = $4, version = version + 1
       WHERE id = $1::bigint`, [slotId, body.file_id, ctx.identity.userId, ctx.now]);
    return {
      data: { id: slotId, status_code: 6620, version: row.version + 1 },
      receipt: receipt(auditId, row.version + 1, ctx.now, holder(9002)),
    };
  });

  app.get('/api/v1/stores/:storeId/ch6/assets/export.csv', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    assertAccess(identity, { screens: ['s_ch6_asset_register'] });
    const csv = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => assetCsv(tx, storeId));
    return sendCsv(req, reply, csv, 'store-assets.csv');
  });

  app.get('/api/v1/stores/:storeId/ch6/assets', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    assertAccess(identity, { screens: ['s_ch6_asset_register'] });
    const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => rows<{
      id: string; store_id: string; asset_tag_code: string; category_code: number; status_code: number;
      version: number; next_qr_check_due_on: string | null;
    }>(tx, `
      SELECT id::text AS id, store_id::text AS store_id, asset_tag_code, category_code, status_code, version,
             next_qr_check_due_on::text AS next_qr_check_due_on
        FROM tvastar.asset WHERE store_id = $1::bigint ORDER BY asset_tag_code`, [storeId]));
    return replySuccess(req, reply, {
      assets: data.map((row) => ({ ...row, qr_url: assetQrUrl(row.asset_tag_code) })),
    });
  });

  write('POST', '/api/v1/stores/:storeId/ch6/assets', async (ctx, req) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    return createAsset(ctx, storeId, parseStrict(AssetCreateBody, req.body ?? {}));
  });

  write('POST', '/api/v1/stores/:storeId/ch6/assets/:assetId/change-requests', async (ctx, req) => {
    const { storeId, assetId } = parseStrict(AssetParams, req.params);
    return createChange(ctx, storeId, assetId, parseStrict(AssetChangeBody, req.body ?? {}));
  });

  write('POST', '/api/v1/stores/:storeId/ch6/asset-change-requests/:reqId/decision', async (ctx, req) => {
    const { storeId, reqId } = parseStrict(ReqParams, req.params);
    return decideChange(ctx, storeId, reqId, parseStrict(AssetDecisionBody, req.body ?? {}));
  });

  write('POST', '/api/v1/stores/:storeId/ch6/asset-change-requests/:reqId/complete', async (ctx, req) => {
    const { storeId, reqId } = parseStrict(ReqParams, req.params);
    return completeChange(ctx, storeId, reqId, parseStrict(AssetCompleteBody, req.body ?? {}));
  });

  write('POST', '/api/v1/stores/:storeId/ch6/verification-rounds', async (ctx, req) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(RoundOpenBody, req.body ?? {});
    assertAccess(ctx.identity, { screens: ['s_ch6_asset_register'] });
    const assets = await rows<{ id: string; asset_tag_code: string }>(ctx.tx, `
      SELECT id::text AS id, asset_tag_code FROM tvastar.asset
       WHERE store_id = $1::bigint AND status_code = 6201 ORDER BY id`, [storeId]);
    const roundNo = await rows<{ n: number }>(ctx.tx, `
      SELECT COALESCE(MAX(round_no), 0)::int + 1 AS n FROM tvastar.asset_verification_round WHERE store_id = $1::bigint`, [storeId]);
    const due = body.due_on ?? await nextQrDue(ctx.tx, storeId, ctx.now);
    const inserted = await rows<{ id: string }>(ctx.tx, `
      INSERT INTO tvastar.asset_verification_round (
        store_id, round_no, due_on, status_code, expected_asset_ids, expected_snapshot_json
      ) VALUES ($1::bigint, $2::int, $3::date, 6510, $4::bigint[], $5::jsonb)
      RETURNING id::text AS id`, [
      storeId, roundNo[0]?.n ?? 1, due, assets.map((row) => row.id),
      JSON.stringify(assets.map((row) => ({ asset_id: row.id, asset_tag_code: row.asset_tag_code }))),
    ]);
    const id = inserted[0]?.id;
    if (id === undefined) throw new AppError('NOT_FOUND', 'Verification round was not opened.');
    const auditId = await transition(ctx, {
      fromCode: 0, toCode: 6510, subjectTable: 'asset_verification_round', subjectId: id,
      storeId, eventTypeCode: 9964, guardKey: 'ch6.verification_opened', version: 1,
    });
    return {
      httpStatus: 201,
      data: { id, status_code: 6510, due_on: due, expected_count: assets.length },
      receipt: receipt(auditId, 1, ctx.now, holder(9012)),
    };
  });

  write('POST', '/api/v1/stores/:storeId/ch6/verification-rounds/:roundId/scans', async (ctx, req) => {
    const { storeId, roundId } = parseStrict(RoundParams, req.params);
    const body = parseStrict(ScanBody, req.body ?? {});
    assertAccess(ctx.identity, { screens: ['s_ch6_asset_register'], roles: [9012] });
    if (!hasAnyRole(ctx.identity, [9012, 9023])) {
      throw new AppError('FORBIDDEN_ROLE', 'Only City FM can record QR verification scans.');
    }
    await cameraProof(ctx.tx, body.photo_file_id);
    const roundRows = await rows<{ id: string; status_code: number; version: number; expected_asset_ids: string[] }>(ctx.tx, `
      SELECT id::text AS id, status_code, version, expected_asset_ids::text[] AS expected_asset_ids
        FROM tvastar.asset_verification_round
       WHERE id = $1::bigint AND store_id = $2::bigint
       FOR UPDATE`, [roundId, storeId]);
    const round = roundRows[0];
    if (round === undefined) throw new AppError('NOT_FOUND', 'Verification round not found for this store.');
    if (round.status_code !== 6510) {
      throw guardFailed('ch6.verification_round_open', 'asset_verification_round', roundId, 9012);
    }
    const matchedAssets = await rows<{ id: string; asset_tag_code: string }>(ctx.tx, `
      SELECT id::text AS id, asset_tag_code
        FROM tvastar.asset
       WHERE store_id = $1::bigint AND asset_tag_code = $2
       FOR UPDATE`, [storeId, body.scanned_tag_code]);
    const matched = matchedAssets[0];
    if (body.asset_id !== undefined && matched?.id !== body.asset_id) {
      throw new AppError('NOT_FOUND', 'Asset does not belong to this store or tag.');
    }
    const resolvedAssetId = matched?.id ?? null;
    const isExpected = resolvedAssetId !== null && round.expected_asset_ids.includes(resolvedAssetId);
    const scan = await rows<{ id: string }>(ctx.tx, `
      INSERT INTO tvastar.asset_verification_scan (
        round_id, store_id, asset_id, scanned_tag_code, is_expected, photo_file_id,
        gps_lat_e6, gps_lng_e6, gps_accuracy_m, scanned_by, scanned_at
      ) VALUES ($1::bigint, $2::bigint, $3::bigint, $4, $5, $6::uuid, $7::int, $8::int, $9::int, $10::bigint, $11)
      RETURNING id::text AS id`, [
      roundId, storeId, resolvedAssetId, body.scanned_tag_code, isExpected, body.photo_file_id,
      body.gps_lat_e6 ?? null, body.gps_lng_e6 ?? null, body.gps_accuracy_m ?? null, ctx.identity.userId, ctx.now,
    ]);
    const id = scan[0]?.id;
    if (id === undefined) throw new AppError('NOT_FOUND', 'Scan was not recorded.');
    if (resolvedAssetId !== null) {
      await ctx.tx.query(`
        UPDATE tvastar.asset
           SET first_tag_scan_at = COALESCE(first_tag_scan_at, $2),
               last_qr_check_at = $2,
               updated_at = $2,
               updated_by = $3::bigint
         WHERE id = $1::bigint`, [resolvedAssetId, ctx.now, ctx.identity.userId]);
    }
    const scanCounts = await rows<{ matched_expected: number; unexpected_count: number }>(ctx.tx, `
      SELECT count(DISTINCT asset_id) FILTER (WHERE is_expected AND asset_id IS NOT NULL)::int AS matched_expected,
             count(*) FILTER (WHERE NOT is_expected)::int AS unexpected_count
        FROM tvastar.asset_verification_scan
       WHERE round_id = $1::bigint`, [roundId]);
    const matchedCount = scanCounts[0]?.matched_expected ?? 0;
    const unexpectedCount = scanCounts[0]?.unexpected_count ?? 0;
    const remainingExpected = Math.max(0, round.expected_asset_ids.length - matchedCount);
    let roundStatus = round.status_code;
    let autoCompleted = false;
    if (round.expected_asset_ids.length > 0 && remainingExpected === 0 && unexpectedCount === 0) {
      const qrDays = await requireQrDays(ctx.tx, ctx.now);
      const nextDue = addCalendarDays(indiaDateFromInstant(ctx.now), qrDays);
      await transition(ctx, {
        fromCode: 6510, toCode: 6520, subjectTable: 'asset_verification_round', subjectId: roundId,
        storeId, eventTypeCode: 9964, guardKey: 'ch6.verification_zero_variance', version: round.version,
      });
      await ctx.tx.query(`
        UPDATE tvastar.asset_verification_round
           SET status_code = 6520, completed_at = $2, version = version + 1,
               variance_report_json = '{"missing_count":0,"unexpected_count":0}'::jsonb
         WHERE id = $1::bigint`, [roundId, ctx.now]);
      await ctx.tx.query(`
        UPDATE tvastar.asset
           SET next_qr_check_due_on = $2::date, updated_at = $3, updated_by = $4::bigint
         WHERE store_id = $1::bigint AND id = ANY($5::bigint[])`,
      [storeId, nextDue, ctx.now, ctx.identity.userId, round.expected_asset_ids]);
      roundStatus = 6520;
      autoCompleted = true;
    }
    const auditId = await recordAuditEvent(ctx.tx, {
      storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9964, subjectTable: 'asset_verification_scan', subjectId: id, effectiveAt: ctx.now,
      delta: { reason_code: 'qr_scanned', after: { status_code: roundStatus, is_expected: isExpected } },
    });
    return {
      httpStatus: 201,
      data: {
        id,
        scan_id: id,
        is_expected: isExpected,
        round_status_code: roundStatus,
        remaining_expected_count: remainingExpected,
        auto_completed: autoCompleted,
      },
      receipt: receipt(auditId, 1, ctx.now, autoCompleted ? null : holder(9012)),
    };
  });

  app.get('/api/v1/assets/export.csv', { preHandler }, async (req, reply) => {
    const identity = await resolveRequestIdentity(req, deps);
    assertAccess(identity, { screens: ['s_ch6_company_register'] });
    const csv = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => assetCsv(tx, null));
    return sendCsv(req, reply, csv, 'company-assets.csv');
  });

  app.get('/api/v1/assets', { preHandler }, async (req, reply) => {
    const identity = await resolveRequestIdentity(req, deps);
    assertAccess(identity, { screens: ['s_ch6_company_register'] });
    const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => rows(tx, `
      SELECT id::text AS id, store_id::text AS store_id, asset_tag_code, category_code, status_code
        FROM tvastar.asset ORDER BY asset_tag_code LIMIT 500`));
    return replySuccess(req, reply, { assets: data });
  });

  app.get('/api/v1/stores/:storeId/ch6/closure', { preHandler }, async (req, reply) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const identity = await resolveRequestIdentity(req, deps);
    assertAccess(identity, { screens: ['s_ch6_closure'] });
    const data = await withRlsTx(deps.pool, toRlsScope(identity), async (tx) => closureDto(tx, storeId));
    return replySuccess(req, reply, data);
  });

  write('POST', '/api/v1/stores/:storeId/ch6/closure/store-reviews', async (ctx, req) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(ReviewBody, req.body ?? {});
    return insertReview(ctx, storeId, body.overall_summary, body.lesson_text);
  });

  write('POST', '/api/v1/stores/:storeId/ch6/closure/lessons', async (ctx, req) => {
    const { storeId } = parseStrict(StoreParams, req.params);
    const body = parseStrict(LessonBody, req.body ?? {});
    assertAccess(ctx.identity, { screens: ['s_ch6_closure'] });
    if (!flagOn('FEATURE_CH6_STORE_REVIEW_R3')) throw guardFailed('feature_flag_disabled', 'lesson_learnt', storeId, null);
    const store = await loadStore(ctx.tx, storeId, false);
    const saved = await rows<{ id: string }>(ctx.tx, `
      INSERT INTO tvastar.lesson_learnt (
        store_id, store_review_id, chapter_code, original_finding_text, city_id, captured_by
      ) VALUES ($1::bigint, $2::bigint, $3::smallint, $4, $5::bigint, $6::bigint)
      RETURNING id::text AS id`, [
      storeId, body.store_review_id ?? null, body.chapter_code ?? 9656, body.original_finding_text,
      store.city_id, ctx.identity.userId,
    ]);
    const id = saved[0]?.id;
    if (id === undefined) throw new AppError('NOT_FOUND', 'Lesson was not captured.');
    const auditId = await recordAuditEvent(ctx.tx, {
      storeId, actorUserId: ctx.identity.userId, originCode: AUDIT_ORIGIN_CODE.api,
      eventTypeCode: 9982, subjectTable: 'lesson_learnt', subjectId: id, effectiveAt: ctx.now,
      delta: { reason_code: 'lesson_saved', after: { chapter_code: body.chapter_code ?? 9656 } },
    });
    return { httpStatus: 201, data: { lesson_id: id }, receipt: receipt(auditId, 1, ctx.now, null) };
  });
}
