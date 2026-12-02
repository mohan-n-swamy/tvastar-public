// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 6 request schemas and DTOs (slice 010, screens 6.A–6.M).
 * The API keeps a local copy until the parent wave rebuilds this barrel.
 */
import { z } from 'zod';
import { BigIntIdSchema, CodeIntSchema, IsoDateSchema, UuidV7Schema } from '../error-codes.js';

const QtySchema = z.string().regex(/^\d{1,9}(\.\d{1,3})?$/);
const PaiseSchema = z.number().int().nonnegative();
const ExpectedVersionSchema = z.number().int().min(1);
const ExtraFieldsSchema = z.record(
  z.string().max(80),
  z.union([z.string().max(500), z.number(), z.boolean(), z.null()]),
);

export const Ch6FeaturesSchema = z
  .object({
    FEATURE_CH6_AI_BILL_CHECK_R2: z.boolean(),
    FEATURE_CH6_STORE_REVIEW_R3: z.boolean(),
  })
  .strict();
export type Ch6Features = z.infer<typeof Ch6FeaturesSchema>;

export const Ch6StoreParamsSchema = z.object({ storeId: BigIntIdSchema }).strict();
export const Ch6BillParamsSchema = z
  .object({ storeId: BigIntIdSchema, billId: BigIntIdSchema })
  .strict();
export const Ch6LineParamsSchema = z
  .object({ storeId: BigIntIdSchema, billId: BigIntIdSchema, lineId: BigIntIdSchema })
  .strict();
export const Ch6NdcParamsSchema = z
  .object({ storeId: BigIntIdSchema, ndcId: BigIntIdSchema })
  .strict();
export const Ch6RetentionParamsSchema = z
  .object({ storeId: BigIntIdSchema, retId: BigIntIdSchema })
  .strict();
export const Ch6HandoverParamsSchema = z
  .object({ storeId: BigIntIdSchema, docId: BigIntIdSchema })
  .strict();
export const Ch6HandoverSlotParamsSchema = z
  .object({ storeId: BigIntIdSchema, docId: BigIntIdSchema, slotId: BigIntIdSchema })
  .strict();
export const Ch6AssetParamsSchema = z
  .object({ storeId: BigIntIdSchema, assetId: BigIntIdSchema })
  .strict();
export const Ch6ChangeParamsSchema = z
  .object({ storeId: BigIntIdSchema, reqId: BigIntIdSchema })
  .strict();
export const Ch6RoundParamsSchema = z
  .object({ storeId: BigIntIdSchema, roundId: BigIntIdSchema })
  .strict();

/** 6.A Final bill upload. `po_type_code` 9112 is refused as RETIRED_CODE (DM-W432). */
export const Ch6FinalBillCreateSchema = z
  .object({
    uploaded_po_id: BigIntIdSchema.optional(),
    po_type_code: CodeIntSchema.optional(),
    bill_no: z.string().trim().min(1).max(80),
    bill_file_id: UuidV7Schema,
    jmr_file_id: UuidV7Schema.optional(),
    lines: z
      .array(
        z
          .object({
            line_no: z.number().int().positive().optional(),
            uploaded_po_line_id: BigIntIdSchema.optional(),
            description: z.string().trim().min(1).max(500),
            unit: z.string().trim().min(1).max(40),
            billed_qty: QtySchema,
            billed_rate_paise: PaiseSchema,
            jmr_qty: QtySchema.optional(),
            extra: z.boolean().optional(),
            extra_fields: ExtraFieldsSchema.optional(),
          })
          .strict(),
      )
      .min(1)
      .max(200),
  })
  .strict();
export type Ch6FinalBillCreate = z.infer<typeof Ch6FinalBillCreateSchema>;

/** 6.B–6.D bill check, ratify, pass to Finance, resubmit. */
export const Ch6BillTransitionSchema = z
  .object({
    to_code: CodeIntSchema,
    expected_version: ExpectedVersionSchema.optional(),
    payload: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();
export type Ch6BillTransition = z.infer<typeof Ch6BillTransitionSchema>;

export const Ch6LinePatchSchema = z
  .object({
    expected_version: ExpectedVersionSchema.optional(),
    billed_qty: QtySchema.optional(),
    billed_rate_paise: PaiseSchema.optional(),
    manual_checked: z.boolean().optional(),
    extra_fields: ExtraFieldsSchema.optional(),
  })
  .strict();
export type Ch6LinePatch = z.infer<typeof Ch6LinePatchSchema>;

export const Ch6BillLineDtoSchema = z
  .object({
    id: BigIntIdSchema,
    line_no: z.number().int(),
    flag_code: CodeIntSchema.nullable(),
    billed_qty: z.string(),
    billed_rate_paise: PaiseSchema,
    extra_fields_json: z.record(z.string(), z.unknown()),
    manual_checked: z.boolean(),
  })
  .strict();
export type Ch6BillLineDto = z.infer<typeof Ch6BillLineDtoSchema>;

export const Ch6FinalBillDtoSchema = z
  .object({
    id: BigIntIdSchema,
    store_id: BigIntIdSchema,
    uploaded_po_id: BigIntIdSchema,
    version: z.number().int(),
    status_code: CodeIntSchema,
    is_over_po: z.boolean(),
    payable_base_paise: PaiseSchema,
    payable_tax_paise: PaiseSchema,
    retention_held_paise: PaiseSchema,
    due_now_paise: PaiseSchema,
    po_base_paise: PaiseSchema,
    finance_tracker_handoff_id: BigIntIdSchema.nullable(),
    retention_id: BigIntIdSchema.nullable(),
    retention_status_code: CodeIntSchema.nullable(),
    lines: z.array(Ch6BillLineDtoSchema),
    features: Ch6FeaturesSchema,
  })
  .strict();
export type Ch6FinalBillDto = z.infer<typeof Ch6FinalBillDtoSchema>;

/** 6.B AI bill check. The API never calls Bedrock. */
export const Ch6AiBillCheckDtoSchema = z
  .object({
    feature_enabled: z.boolean(),
    bedrock_called: z.literal(false),
    ai_run_id: z.null(),
    status_code: CodeIntSchema,
    version: z.number().int(),
  })
  .strict();
export type Ch6AiBillCheckDto = z.infer<typeof Ch6AiBillCheckDtoSchema>;

/** 6.G over-PO decision by Project Head (9003) or CPO (9016). */
export const Ch6OverPoDecisionSchema = z
  .object({
    decision: z.enum(['approve', 'return']),
    expected_version: ExpectedVersionSchema.optional(),
    point_text: z.string().trim().min(1).max(2000).optional(),
  })
  .strict();
export type Ch6OverPoDecision = z.infer<typeof Ch6OverPoDecisionSchema>;

export const Ch6ApprovalTurnDtoSchema = z
  .object({
    cycle_no: z.number().int(),
    approver_role_code: CodeIntSchema,
    status_code: CodeIntSchema,
  })
  .strict();
export type Ch6ApprovalTurnDto = z.infer<typeof Ch6ApprovalTurnDtoSchema>;

/** 6.E Finance payment against a passed bill (9573). */
export const Ch6PaymentCreateSchema = z
  .object({
    final_bill_id: BigIntIdSchema,
    amount_paise: PaiseSchema.positive(),
    tax_paise: PaiseSchema.optional(),
    utr_ref: z.string().trim().min(1).max(80),
    paid_on: IsoDateSchema,
    expected_version: ExpectedVersionSchema.optional(),
    proof_file_id: UuidV7Schema.optional(),
  })
  .strict();
export type Ch6PaymentCreate = z.infer<typeof Ch6PaymentCreateSchema>;

export const Ch6PaymentDtoSchema = z
  .object({
    payment_id: BigIntIdSchema,
    bill_id: BigIntIdSchema,
    bill_status_code: CodeIntSchema,
    bill_version: z.number().int(),
    net_paid_paise: PaiseSchema,
  })
  .strict();
export type Ch6PaymentDto = z.infer<typeof Ch6PaymentDtoSchema>;

/** 6.F post-paid NDC. Provisional NDC is retired (DM-W450). */
export const Ch6NdcCreateSchema = z
  .object({
    final_bill_id: BigIntIdSchema.optional(),
    uploaded_po_id: BigIntIdSchema.optional(),
    signed_file_id: UuidV7Schema,
    signed_on: IsoDateSchema,
    is_provisional: z.literal(false).optional(),
  })
  .strict();
export type Ch6NdcCreate = z.infer<typeof Ch6NdcCreateSchema>;

export const Ch6NdcVerifySchema = z
  .object({
    expected_version: ExpectedVersionSchema.optional(),
    expected_bill_version: ExpectedVersionSchema.optional(),
  })
  .strict();
export type Ch6NdcVerify = z.infer<typeof Ch6NdcVerifySchema>;

/** 6.K retention hold, lift, and release. Release posts payment kind 9574. */
export const Ch6RetentionActionSchema = z
  .object({
    expected_version: ExpectedVersionSchema.optional(),
    hold_reason: z.string().trim().min(1).max(500).optional(),
    utr_ref: z.string().trim().min(1).max(80).optional(),
    paid_on: IsoDateSchema.optional(),
    amount_paise: PaiseSchema.positive().optional(),
  })
  .strict();
export type Ch6RetentionAction = z.infer<typeof Ch6RetentionActionSchema>;

export const Ch6RetentionDtoSchema = z
  .object({
    id: BigIntIdSchema,
    status_code: CodeIntSchema,
    version: z.number().int(),
    held_amount_paise: PaiseSchema,
    final_bill_id: BigIntIdSchema,
  })
  .strict();
export type Ch6RetentionDto = z.infer<typeof Ch6RetentionDtoSchema>;

/** 6.H handover dossier open. */
export const Ch6HandoverCreateSchema = z.object({}).strict();
export type Ch6HandoverCreate = z.infer<typeof Ch6HandoverCreateSchema>;

/** 6.H submit / 6.I FM return or sign. `to_code` 6104 is RETIRED_CODE (DM-W434). */
export const Ch6HandoverTransitionSchema = z
  .object({
    to_code: CodeIntSchema,
    expected_version: ExpectedVersionSchema.optional(),
    payload: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();
export type Ch6HandoverTransition = z.infer<typeof Ch6HandoverTransitionSchema>;

export const Ch6HandoverSlotSchema = z
  .object({
    file_id: UuidV7Schema,
    expected_version: ExpectedVersionSchema.optional(),
  })
  .strict();
export type Ch6HandoverSlot = z.infer<typeof Ch6HandoverSlotSchema>;

export const Ch6PoSnapshotItemSchema = z
  .object({
    po_number: z.string().nullable(),
    po_type_code: CodeIntSchema,
    vendor_name: z.string(),
    base_amount_paise: PaiseSchema,
    tax_paise: PaiseSchema,
    currency_code: z.string(),
    retention_bps: z.number().int(),
    retention_months: z.number().int(),
    issued_date: IsoDateSchema.nullable(),
  })
  .strict();
export type Ch6PoSnapshotItem = z.infer<typeof Ch6PoSnapshotItemSchema>;

export const Ch6HandoverDtoSchema = z
  .object({
    id: BigIntIdSchema,
    version: z.number().int(),
    status_code: CodeIntSchema,
    signoff_due_at: z.string().nullable(),
    document_custodian_role_code: CodeIntSchema,
    technical_closed_at: z.string().nullable(),
    empty_register_declared: z.boolean(),
    po_snapshot: z
      .object({
        currency_code: z.string(),
        po_summary_snapshot_json: z.array(Ch6PoSnapshotItemSchema),
      })
      .strict()
      .nullable(),
  })
  .strict();
export type Ch6HandoverDto = z.infer<typeof Ch6HandoverDtoSchema>;

/** 6.J asset register. Tag is minted, never edited (DM-W452). */
export const Ch6AssetCreateSchema = z
  .object({
    category_code: z.number().int().min(9581).max(9590),
    name: z.string().trim().min(1).max(200),
    make_model: z.string().trim().max(200).optional(),
    serial_no: z.string().trim().max(120).optional(),
    cost_paise: PaiseSchema.optional(),
  })
  .strict();
export type Ch6AssetCreate = z.infer<typeof Ch6AssetCreateSchema>;

export const Ch6AssetDtoSchema = z
  .object({
    id: BigIntIdSchema,
    store_id: BigIntIdSchema,
    asset_tag_code: z.string(),
    category_code: CodeIntSchema,
    status_code: CodeIntSchema,
    version: z.number().int(),
    qr_url: z.string().url(),
    next_qr_check_due_on: IsoDateSchema.nullable(),
  })
  .strict();
export type Ch6AssetDto = z.infer<typeof Ch6AssetDtoSchema>;

export const Ch6AssetChangeSchema = z
  .object({
    is_transfer: z.boolean(),
    target_store_id: BigIntIdSchema.optional(),
    reason: z.string().trim().min(1).max(500),
    origin_proof_file_id: UuidV7Schema.optional(),
    destination_proof_file_id: UuidV7Schema.optional(),
  })
  .strict();
export type Ch6AssetChange = z.infer<typeof Ch6AssetChangeSchema>;

export const Ch6AssetDecisionSchema = z
  .object({
    decision: z.enum(['approve', 'return']),
    expected_version: ExpectedVersionSchema.optional(),
    point_text: z.string().trim().min(1).max(2000).optional(),
  })
  .strict();
export type Ch6AssetDecision = z.infer<typeof Ch6AssetDecisionSchema>;

export const Ch6AssetCompleteSchema = z
  .object({
    expected_version: ExpectedVersionSchema.optional(),
    origin_proof_file_id: UuidV7Schema.optional(),
    destination_proof_file_id: UuidV7Schema.optional(),
    disposition_note: z.string().trim().min(1).max(500).optional(),
  })
  .strict();
export type Ch6AssetComplete = z.infer<typeof Ch6AssetCompleteSchema>;

export const Ch6AssetTransferDtoSchema = z
  .object({
    origin_asset_id: BigIntIdSchema,
    origin_tag: z.string(),
    origin_status_code: CodeIntSchema,
    target_asset_id: BigIntIdSchema.nullable(),
    target_tag: z.string().nullable(),
    target_store_id: BigIntIdSchema.nullable(),
  })
  .strict();
export type Ch6AssetTransferDto = z.infer<typeof Ch6AssetTransferDtoSchema>;

export const Ch6VerificationOpenSchema = z
  .object({ due_on: IsoDateSchema.optional() })
  .strict();
export type Ch6VerificationOpen = z.infer<typeof Ch6VerificationOpenSchema>;

export const Ch6VerificationScanSchema = z
  .object({
    asset_id: BigIntIdSchema.optional(),
    scanned_tag_code: z.string().trim().min(1).max(80),
    photo_file_id: UuidV7Schema,
    gps_lat_e6: z.number().int().min(-90_000_000).max(90_000_000).nullable().optional(),
    gps_lng_e6: z.number().int().min(-180_000_000).max(180_000_000).nullable().optional(),
    gps_accuracy_m: z.number().int().nonnegative().nullable().optional(),
  })
  .strict()
  .refine((v) => (v.gps_lat_e6 == null) === (v.gps_lng_e6 == null), {
    message: 'gps_lat_e6 and gps_lng_e6 must both be present or both be null',
    path: ['gps_lat_e6'],
  });
export type Ch6VerificationScan = z.infer<typeof Ch6VerificationScanSchema>;

/** 6.L / 6.M closure read. */
export const Ch6ClosureDtoSchema = z
  .object({
    commercial_closed: z.boolean(),
    technical_closed: z.boolean(),
    commercial_closed_at: z.string().nullable(),
    technical_closed_at: z.string().nullable(),
    commercial_blocked_by: z.array(z.string()),
    technical_blocked_by: z.array(z.string()),
    features: Ch6FeaturesSchema,
  })
  .strict();
export type Ch6ClosureDto = z.infer<typeof Ch6ClosureDtoSchema>;

/** R3 store review + lesson, gated by FEATURE_CH6_STORE_REVIEW_R3. */
export const Ch6StoreReviewCreateSchema = z
  .object({
    overall_summary: z.string().trim().min(1).max(4000),
    lesson_text: z.string().trim().min(1).max(4000).optional(),
  })
  .strict();
export type Ch6StoreReviewCreate = z.infer<typeof Ch6StoreReviewCreateSchema>;

export const Ch6LessonCreateSchema = z
  .object({
    store_review_id: BigIntIdSchema.optional(),
    original_finding_text: z.string().trim().min(1).max(4000),
    chapter_code: z.number().int().min(9651).max(9657).optional(),
  })
  .strict();
export type Ch6LessonCreate = z.infer<typeof Ch6LessonCreateSchema>;
