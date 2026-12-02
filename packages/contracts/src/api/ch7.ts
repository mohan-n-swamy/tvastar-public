// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Chapter 7 request schemas and DTOs (slice 011, screens 7.A–7.I, 7.B, 7.C–7.E, 7.F, 7.H).
 * The API keeps a local copy until the parent wave rebuilds this barrel.
 * Paise are safe-integer numbers on the wire (E3); estimate fields exist only for commercial roles (DM-W307).
 */
import { z } from 'zod';
import { BigIntIdSchema, CodeIntSchema, IsoDateSchema, UuidV7Schema } from '../error-codes.js';

const ExpectedVersionSchema = z.number().int().min(1);
const PaiseSchema = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const ReasonSchema = z.string().trim().min(1).max(2000);
const UtcInstantSchema = z.string().datetime();

export const Ch7StoreParamsSchema = z.object({ storeId: BigIntIdSchema }).strict();
export const Ch7VisitParamsSchema = z.object({ storeId: BigIntIdSchema, visitId: BigIntIdSchema }).strict();
export const Ch7ConflictParamsSchema = z
  .object({ storeId: BigIntIdSchema, visitId: BigIntIdSchema, conflictId: BigIntIdSchema })
  .strict();
export const Ch7ActionParamsSchema = z.object({ storeId: BigIntIdSchema, actionId: BigIntIdSchema }).strict();
export const Ch7EventParamsSchema = z.object({ storeId: BigIntIdSchema, eventId: BigIntIdSchema }).strict();
export const Ch7ReminderParamsSchema = z.object({ storeId: BigIntIdSchema, reminderId: BigIntIdSchema }).strict();
export const Ch7ModParamsSchema = z.object({ storeId: BigIntIdSchema, modId: BigIntIdSchema }).strict();

// 7.A / 7.I — FM visits ------------------------------------------------------

export const Ch7VisitAnswerSchema = z
  .object({
    template_item_id: BigIntIdSchema,
    result_code: z.number().int().min(4101).max(4103),
    photo_file_id: UuidV7Schema.optional(),
    remark: z.string().trim().max(2000).optional(),
    fix_needed_text: z.string().trim().max(2000).optional(),
  })
  .strict();
export const Ch7VisitSubmitSchema = z
  .object({
    expected_version: ExpectedVersionSchema.optional(),
    submitted_at: UtcInstantSchema.optional(),
    answers: z.array(Ch7VisitAnswerSchema).min(1).max(300),
  })
  .strict();
export const Ch7VisitDelegateSchema = z
  .object({
    store_mgr_user_id: BigIntIdSchema,
    scope_code: z.union([z.literal(9593), z.literal(9594)]),
    expected_version: ExpectedVersionSchema.optional(),
  })
  .strict();
export const Ch7VisitDeclineSchema = z
  .object({ decline_reason: ReasonSchema, expected_version: ExpectedVersionSchema.optional() })
  .strict();
export const Ch7VisitRescheduleSchema = z
  .object({ scheduled_for_at: UtcInstantSchema, expected_version: ExpectedVersionSchema.optional() })
  .strict();
export const Ch7ConflictResolveSchema = z
  .object({ choice: z.enum(['keep_existing', 'adopt_submission']), resolution_note: ReasonSchema })
  .strict();

// 7.B — action items ---------------------------------------------------------

export const Ch7ActionDefaultSchema = z
  .object({
    city_id: BigIntIdSchema.nullable(),
    default_executor_role_code: z.union([z.literal(9012), z.literal(9014), z.literal(9021)]),
    default_vendor_company_id: BigIntIdSchema.nullable().optional(),
  })
  .strict();
export const Ch7ActionExecutorSchema = z
  .object({
    assigned_to_user_id: BigIntIdSchema,
    assigned_vendor_company_id: BigIntIdSchema.nullable().optional(),
    promised_visit_at: UtcInstantSchema.optional(),
    expected_version: ExpectedVersionSchema.optional(),
  })
  .strict();
export const Ch7ActionProofSchema = z
  .object({ photo_file_id: UuidV7Schema, expected_version: ExpectedVersionSchema.optional() })
  .strict();
export const Ch7ActionVersionSchema = z.object({ expected_version: ExpectedVersionSchema.optional() }).strict();
export const Ch7ActionReasonSchema = z
  .object({ reason: ReasonSchema, expected_version: ExpectedVersionSchema.optional() })
  .strict();
export const Ch7ActionBatchAcceptSchema = z
  .object({
    items: z
      .array(z.object({ action_id: BigIntIdSchema, expected_version: ExpectedVersionSchema.optional() }).strict())
      .min(1)
      .max(100),
  })
  .strict();

// 7.C–7.E — upkeep events ----------------------------------------------------

export const Ch7EventPhotoSchema = z
  .object({ file_id: UuidV7Schema, photo_slot_code: z.number().int().min(9381).max(9384) })
  .strict();
export const Ch7EventBookSchema = z
  .object({ opt_in_booked: z.boolean(), expected_version: ExpectedVersionSchema.optional() })
  .strict();
export const Ch7EventTransitionSchema = z
  .object({
    to_code: z.literal(7202),
    expected_version: ExpectedVersionSchema.optional(),
    paint_choice_code: z.union([z.literal(9614), z.literal(9615)]).optional(),
    note: z.string().trim().max(2000).optional(),
    severity_code: z.number().int().min(9511).max(9514).optional(),
  })
  .strict();

// 7.F — rolling service reminders -------------------------------------------

export const Ch7ServiceMarkDoneSchema = z
  .object({
    service_date: IsoDateSchema,
    expected_version: ExpectedVersionSchema.optional(),
    evidence_file_id: UuidV7Schema.optional(),
    note: z.string().trim().max(2000).optional(),
    control_evidence_kind_code: z.number().int().min(9688).max(9690).optional(),
    control_evidence_reason: z.string().trim().min(1).max(500).optional(),
  })
  .strict();

// 7.H — asset modifications --------------------------------------------------

export const Ch7ModRequestSchema = z
  .object({
    kind_code: z.number().int().min(9631).max(9634),
    urgency_code: z.union([z.literal(9681), z.literal(9682)]).optional(),
    title: z.string().trim().min(1).max(200),
    justification: ReasonSchema,
    asset_id: BigIntIdSchema.optional(),
    external_ticket_ref: z.string().trim().max(80).optional(),
  })
  .strict();
export const Ch7ModEstimateSchema = z
  .object({
    pre_tax_amount_paise: PaiseSchema,
    tax_paise: PaiseSchema.optional(),
    breakdown: z.array(z.record(z.string().max(60), z.union([z.string().max(300), z.number(), z.boolean(), z.null()]))).max(100).optional(),
    source_file_id: UuidV7Schema.optional(),
    expected_version: ExpectedVersionSchema.optional(),
  })
  .strict();
export const Ch7ModDecisionSchema = z
  .object({
    decision: z.enum(['approve', 'return']),
    expected_version: ExpectedVersionSchema.optional(),
    point_text: ReasonSchema.optional(),
    direction_note: ReasonSchema.optional(),
  })
  .strict();
export const Ch7ModAnswerSchema = z
  .object({
    expected_version: ExpectedVersionSchema.optional(),
    replies: z.array(z.object({ revision_point_id: BigIntIdSchema, reply_text: ReasonSchema }).strict()).min(1).max(50),
  })
  .strict();
export const Ch7ModExecutionSchema = z
  .object({
    expected_version: ExpectedVersionSchema.optional(),
    proof_file_id: UuidV7Schema.optional(),
    asset_outcome_code: z.union([z.literal(9685), z.literal(9686), z.literal(9687)]).optional(),
    linked_asset_ids: z.array(BigIntIdSchema).max(100).optional(),
  })
  .strict();
export const Ch7ModReturnExecutionSchema = z
  .object({ reason: ReasonSchema, expected_version: ExpectedVersionSchema.optional() })
  .strict();
export const Ch7ModWithdrawSchema = z
  .object({
    reason: ReasonSchema,
    no_commitment_confirmed: z.boolean(),
    has_po_or_payment: z.boolean().optional(),
    expected_version: ExpectedVersionSchema.optional(),
  })
  .strict();
export const Ch7ModCancelRequestSchema = z
  .object({ reason: ReasonSchema, expected_version: ExpectedVersionSchema.optional() })
  .strict();
export const Ch7ModCancelDecisionSchema = z
  .object({ decision: z.literal('approve'), expected_version: ExpectedVersionSchema.optional() })
  .strict();

// DTOs -----------------------------------------------------------------------

export const Ch7CodedSchema = z.object({ code: CodeIntSchema, alias: z.string() }).strict();

export const Ch7VisitDtoSchema = z
  .object({
    id: BigIntIdSchema,
    store_id: BigIntIdSchema,
    visit_no: z.number().int(),
    due_on: IsoDateSchema,
    status_code: CodeIntSchema,
    status_alias: z.string(),
    version: z.number().int(),
    delegation_id: BigIntIdSchema.nullable(),
    scheduled_for_at: UtcInstantSchema.nullable(),
    visited_by: BigIntIdSchema.nullable(),
    server_received_at: UtcInstantSchema.nullable(),
    has_unresolved_conflict: z.boolean(),
    action_item_ids: z.array(BigIntIdSchema),
  })
  .passthrough();
export type Ch7VisitDto = z.infer<typeof Ch7VisitDtoSchema>;

export const Ch7ActionDtoSchema = z
  .object({
    id: BigIntIdSchema,
    store_id: BigIntIdSchema,
    status_code: CodeIntSchema,
    status_alias: z.string(),
    due_on: IsoDateSchema,
    version: z.number().int(),
    assigned_to_user_id: BigIntIdSchema.nullable(),
    promised_visit_at: UtcInstantSchema.nullable(),
    return_count: z.number().int(),
    reopen_count: z.number().int(),
  })
  .passthrough();
export type Ch7ActionDto = z.infer<typeof Ch7ActionDtoSchema>;

export const Ch7EventDtoSchema = z
  .object({
    id: BigIntIdSchema,
    store_id: BigIntIdSchema,
    event_kind_code: CodeIntSchema,
    status_code: CodeIntSchema,
    due_on: IsoDateSchema,
    opt_in_booked: z.boolean(),
    paint_choice_code: CodeIntSchema.nullable(),
    version: z.number().int(),
  })
  .passthrough();
export type Ch7EventDto = z.infer<typeof Ch7EventDtoSchema>;

export const Ch7ReminderDtoSchema = z
  .object({
    id: BigIntIdSchema,
    store_id: BigIntIdSchema,
    service_kind_code: CodeIntSchema,
    status_code: z.literal(7201),
    last_serviced_on: IsoDateSchema.nullable(),
    next_due_on: IsoDateSchema,
    version: z.number().int(),
  })
  .passthrough();
export type Ch7ReminderDto = z.infer<typeof Ch7ReminderDtoSchema>;

/** `estimate` is null for 9012 / 9013 / 9014 / 9021 — RLS hides every paise figure (DM-W307). */
export const Ch7ModDtoSchema = z
  .object({
    id: BigIntIdSchema,
    store_id: BigIntIdSchema,
    status_code: CodeIntSchema,
    status_alias: z.string(),
    kind_code: CodeIntSchema,
    version: z.number().int(),
    current_estimate_version_no: z.number().int(),
    estimate: z
      .object({
        version_no: z.number().int(),
        pre_tax_amount_paise: PaiseSchema,
        tax_paise: PaiseSchema,
        approver_sequence_codes: z.array(CodeIntSchema),
      })
      .strict()
      .nullable(),
  })
  .passthrough();
export type Ch7ModDto = z.infer<typeof Ch7ModDtoSchema>;
