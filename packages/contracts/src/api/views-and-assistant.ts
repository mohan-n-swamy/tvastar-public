// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Release 2 & 3 shared views, scorecards, programme packs, lessons, Kaizen, and Ask Tvastar.
 * Request schemas stay strict (unknown keys -> 422). Money stays integer paise (E3).
 */
import { z } from 'zod';
import { BigIntIdSchema, IsoDateSchema, RoleCodeSchema } from '../error-codes.js';

export const ViewPeriodKeySchema = z.enum([
  'this_month',
  'this_quarter',
  'last_90_days',
  'ytd',
  'all_open',
  'custom',
]);

const IdFilter = {
  zone_id: BigIntIdSchema.optional(),
  city_id: BigIntIdSchema.optional(),
  cluster_id: BigIntIdSchema.optional(),
  pm_user_id: BigIntIdSchema.optional(),
  vendor_company_id: BigIntIdSchema.optional(),
} as const;

const PeriodFilter = {
  period: ViewPeriodKeySchema.optional(),
  from_date: IsoDateSchema.optional(),
  to_date: IsoDateSchema.optional(),
} as const;

const PageFilter = {
  cursor: z.string().max(256).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
} as const;

const BoolQuery = z
  .union([z.literal('true'), z.literal('false'), z.boolean()])
  .transform((value) => value === true || value === 'true');

export const VendorListQuerySchema = z
  .object({
    kind_code: z.coerce
      .number()
      .int()
      .refine((value) => value === 9731 || value === 9732)
      .optional(),
    vendor_company_id: BigIntIdSchema.optional(),
    city_id: BigIntIdSchema.optional(),
    pm_user_id: BigIntIdSchema.optional(),
    ...PeriodFilter,
    ...PageFilter,
  })
  .strict();

export const ProcurementViewQuerySchema = z
  .object({
    section: z.enum(['all', 'overdue_po', 'non_rc', 'expired_rates']).default('all'),
    ...IdFilter,
    ...PeriodFilter,
  })
  .strict();

export const NoteProcurementDisagreementBodySchema = z
  .object({
    store_id: BigIntIdSchema,
    uploaded_po_id: BigIntIdSchema.nullable().optional(),
    step_key: z.enum(['3.B', '3.5', '3.6', '3.7']),
    attributed_role_code: RoleCodeSchema,
    note_text: z.string().trim().min(10).max(1000),
  })
  .strict();

export const RecordCauseAndFixBodySchema = z
  .object({
    store_id: BigIntIdSchema,
    uploaded_po_id: BigIntIdSchema.nullable().optional(),
    step_key: z.enum(['3.B', '3.5', '3.6', '3.7']),
    cause_text: z.string().trim().min(5).max(500),
    owner_user_id: BigIntIdSchema,
    fix_by_date: IsoDateSchema,
  })
  .strict();

export const FmViewQuerySchema = z.object({ ...IdFilter, ...PeriodFilter }).strict();

export const AssetListQuerySchema = z
  .object({
    q: z.string().trim().min(1).max(120).optional(),
    city_id: BigIntIdSchema.optional(),
    pm_user_id: BigIntIdSchema.optional(),
    vendor_company_id: BigIntIdSchema.optional(),
    status_code: z.coerce
      .number()
      .int()
      .refine((value) => value === 6201 || value === 6202 || value === 6203)
      .optional(),
    qr_check_due_only: BoolQuery.optional(),
    ...PeriodFilter,
    ...PageFilter,
  })
  .strict();

export const AssetExportQuerySchema = AssetListQuerySchema.omit({ cursor: true, limit: true }).extend({
  format: z.literal('csv'),
});

export const PackListQuerySchema = z
  .object({
    cadence_code: z.coerce
      .number()
      .int()
      .refine((value) => value === 9641 || value === 9642)
      .optional(),
    city_id: BigIntIdSchema.optional(),
    pm_user_id: BigIntIdSchema.optional(),
    vendor_company_id: BigIntIdSchema.optional(),
    period: z.string().trim().max(40).optional(),
    ...PageFilter,
  })
  .strict();

export const PackMembershipRequestBodySchema = z
  .object({
    action_code: z.union([z.literal(9879), z.literal(9880)]),
    reason: z.string().trim().max(300).optional(),
  })
  .strict();

export const PackRetryBodySchema = z
  .object({
    cadence_code: z.union([z.literal(9641), z.literal(9642)]),
    period_key: z.string().trim().min(4).max(40),
  })
  .strict();

export const LessonListQuerySchema = z
  .object({
    city_id: BigIntIdSchema.optional(),
    chapter_code: z.coerce.number().int().min(9651).max(9657).optional(),
    element_tag: z.string().trim().max(80).optional(),
    vendor_company_id: BigIntIdSchema.optional(),
    recurring_only: BoolQuery.optional(),
    reviewed_only: BoolQuery.optional(),
    q: z.string().trim().min(1).max(120).optional(),
    ...PageFilter,
  })
  .strict();

export const LessonCommentBodySchema = z
  .object({
    comment_text: z.string().trim().min(5).max(1000),
  })
  .strict();

export const FinishLessonReviewBodySchema = z
  .object({
    lesson_ids: z.array(BigIntIdSchema).min(1).max(100),
    expected_versions: z.record(z.string(), z.number().int().min(1)),
    review_note: z.string().trim().max(500).optional(),
  })
  .strict();

export const CorrectLessonBodySchema = z
  .object({
    original_finding_text: z.string().trim().min(5).max(4000),
    follow_up_action_text: z.string().trim().max(2000).nullable().optional(),
    element_tag: z.string().trim().min(1).max(80),
    tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
    reason: z.string().trim().min(5).max(500),
  })
  .strict();

export const LessonSourceCorrectionBodySchema = z
  .object({
    source_table: z.string().trim().min(1).max(80),
    source_id: z.string().trim().min(1).max(80),
    note: z.string().trim().min(5).max(1000),
  })
  .strict();

export const InsightsQuerySchema = z.object({ ...IdFilter, ...PeriodFilter }).strict();

export const DecideDisputeBodySchema = z
  .object({
    to_code: z.union([z.literal(7620), z.literal(7630)]),
    expected_version: z.number().int().min(1),
    reason: z.string().trim().min(10).max(500),
    assign_to_user_id: BigIntIdSchema.nullable().optional(),
  })
  .strict();

export const PmScorecardQuerySchema = z.object({ ...IdFilter, ...PeriodFilter }).strict();

export const StakeholderScorecardQuerySchema = z
  .object({
    ...IdFilter,
    ...PeriodFilter,
    role_code: RoleCodeSchema.optional(),
  })
  .strict();

export const VendorScorecardQuerySchema = z
  .object({
    ...IdFilter,
    ...PeriodFilter,
    vendor_kind_code: z.coerce
      .number()
      .int()
      .refine((value) => value === 9731 || value === 9732)
      .optional(),
  })
  .strict();

export const KaizenListQuerySchema = z
  .object({
    ...IdFilter,
    ...PeriodFilter,
    status_code: z.coerce
      .number()
      .int()
      .refine((value) => value === 8101 || value === 8102 || value === 8103)
      .optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();

export const DecideKaizenBodySchema = z
  .object({
    to_code: z.union([z.literal(8102), z.literal(8103)]),
    expected_version: z.number().int().min(1),
    reason: z.string().trim().max(500).optional(),
    effective_from_utc: z.string().regex(/Z$/, 'must be an ISO-8601 UTC instant').optional(),
  })
  .strict();

export const AssistantContextQuerySchema = z
  .object({
    current_screen_id: z.string().trim().min(1).max(80).optional(),
    store_id: BigIntIdSchema.optional(),
  })
  .strict();

export const AssistantQueryBodySchema = z
  .object({
    question: z.string().trim().min(3).max(1000),
    store_id: BigIntIdSchema.nullable().optional(),
    input_source: z.enum(['typed', 'dictated']),
  })
  .strict();

export type VendorListQuery = z.infer<typeof VendorListQuerySchema>;
export type ProcurementViewQuery = z.infer<typeof ProcurementViewQuerySchema>;
export type NoteProcurementDisagreementBody = z.infer<typeof NoteProcurementDisagreementBodySchema>;
export type RecordCauseAndFixBody = z.infer<typeof RecordCauseAndFixBodySchema>;
export type FmViewQuery = z.infer<typeof FmViewQuerySchema>;
export type AssetListQuery = z.infer<typeof AssetListQuerySchema>;
export type PackListQuery = z.infer<typeof PackListQuerySchema>;
export type PackMembershipRequestBody = z.infer<typeof PackMembershipRequestBodySchema>;
export type PackRetryBody = z.infer<typeof PackRetryBodySchema>;
export type LessonListQuery = z.infer<typeof LessonListQuerySchema>;
export type InsightsQuery = z.infer<typeof InsightsQuerySchema>;
export type PmScorecardQuery = z.infer<typeof PmScorecardQuerySchema>;
export type StakeholderScorecardQuery = z.infer<typeof StakeholderScorecardQuerySchema>;
export type VendorScorecardQuery = z.infer<typeof VendorScorecardQuerySchema>;
export type KaizenListQuery = z.infer<typeof KaizenListQuerySchema>;
export type AssistantQueryBody = z.infer<typeof AssistantQueryBodySchema>;
