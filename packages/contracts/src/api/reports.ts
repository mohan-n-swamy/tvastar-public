// rigor: small (leaf worker under repo-root .rigor.md)
/**
 * Slice 013-tvastra-reports (Release 2) — Zod query + response schemas for `/api/v1/reports/*`
 * (29-reports §2.3, §3.1–§3.7). Money is integer paise (E3); `null` marks redacted commercial fields (DM-W307).
 */
import { z } from 'zod';
import { BigIntIdSchema, CodeIntSchema, ExtraFieldsMapSchema, IsoDateSchema } from '../error-codes.js';

export const ReportScreenIdSchema = z.enum([
  's_rep_progress',
  's_rep_payments',
  's_rep_bottlenecks',
  's_rep_photos',
  's_rep_timeline',
  's_rep_documents',
  's_rep_risks',
]);
export type ReportScreenIdValue = z.infer<typeof ReportScreenIdSchema>;

export const ReportPeriodKeySchema = z.enum([
  'this_month',
  'this_quarter',
  'last_90_days',
  'ytd',
  'all_open',
  'custom',
]);
export const RiskKindKeySchema = z.enum([
  'tdd_risk',
  'hard_blocker',
  'late_store',
  'unfit_store',
  'bill_over_po',
  'compliance_gap',
]);

const PaiseSchema = z.number().int();
const NullablePaiseSchema = PaiseSchema.nullable();
const UtcInstantSchema = z.string().regex(/Z$/, 'must be an ISO-8601 UTC instant');
export const ToneSchema = z.enum(['green', 'amber', 'red']).nullable();

// ---------------------------------------------------------------------------
// Query schemas (strict: unknown keys -> 422 VALIDATION_FAILED)
// ---------------------------------------------------------------------------

const GeoFilterShape = {
  zone_id: BigIntIdSchema.optional(),
  city_id: BigIntIdSchema.optional(),
  cluster_id: BigIntIdSchema.optional(),
} as const;

const PeriodShape = {
  period: ReportPeriodKeySchema.optional(),
  from_date: IsoDateSchema.optional(),
  to_date: IsoDateSchema.optional(),
} as const;

export const ReportFiltersQuerySchema = z
  .object({ screen_id: ReportScreenIdSchema, ...GeoFilterShape })
  .strict();
export type ReportFiltersQuery = z.infer<typeof ReportFiltersQuerySchema>;

export const ProgrammeProgressQuerySchema = z
  .object({
    project_type_code: z.coerce
      .number()
      .int()
      .refine((v) => v === 9736 || v === 9737, 'must be 9736 or 9737')
      .optional(),
    ...GeoFilterShape,
    pm_user_id: BigIntIdSchema.optional(),
    vendor_company_id: BigIntIdSchema.optional(),
    ...PeriodShape,
    health_code: z.coerce
      .number()
      .int()
      .refine((v) => v === 8001 || v === 8002 || v === 8003, 'must be 8001, 8002, or 8003')
      .optional(),
    stage_key: z.enum(['site', 'design', 'buy', 'build', 'go_live', 'closure', 'live']).optional(),
    sort: z.enum(['worst_first', 'forecast_go_live', 'store_name']).optional(),
    format: z.literal('csv').optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    cursor: z.string().max(256).optional(),
  })
  .strict();
export type ProgrammeProgressQuery = z.infer<typeof ProgrammeProgressQuerySchema>;

export const PaymentsReportQuerySchema = z
  .object({
    ...GeoFilterShape,
    pm_user_id: BigIntIdSchema.optional(),
    vendor_company_id: BigIntIdSchema.optional(),
    ...PeriodShape,
    format: z.literal('csv').optional(),
    filter_flag: z
      .enum(['due_now', 'over_po', 'held_advance', 'missing_ndc', 'retention_30d'])
      .optional(),
    sort: z.enum(['due_desc', 'over_po_desc', 'store_name']).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    cursor: z.string().max(256).optional(),
  })
  .strict();
export type PaymentsReportQuery = z.infer<typeof PaymentsReportQuerySchema>;

export const BottlenecksQuerySchema = z
  .object({
    ...GeoFilterShape,
    pm_user_id: BigIntIdSchema.optional(),
    vendor_company_id: BigIntIdSchema.optional(),
    step_key: z.string().trim().min(1).max(40).optional(),
    holder_role_code: z.coerce.number().int().min(9001).max(9099).optional(),
    ...PeriodShape,
    sort: z.enum(['worst_first', 'days_waited', 'store_name']).optional(),
    format: z.literal('csv').optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    cursor: z.string().max(256).optional(),
  })
  .strict();
export type BottlenecksQuery = z.infer<typeof BottlenecksQuerySchema>;

export const DailyPhotosQuerySchema = z
  .object({
    report_date: IsoDateSchema.optional(),
    store_id: BigIntIdSchema.optional(),
    vendor_company_id: BigIntIdSchema.optional(),
    ...GeoFilterShape,
    limit: z.coerce.number().int().min(1).max(100).optional(),
    cursor: z.string().max(256).optional(),
  })
  .strict();
export type DailyPhotosQuery = z.infer<typeof DailyPhotosQuerySchema>;

export const StoreReportParamsSchema = z.object({ storeId: BigIntIdSchema }).strict();

export const StoreTimelineEventsQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).optional(),
    cursor: z.string().max(256).optional(),
  })
  .strict();
export type StoreTimelineEventsQuery = z.infer<typeof StoreTimelineEventsQuerySchema>;

export const StoreDocumentsVersionsQuerySchema = z
  .object({
    artifact_kind_code: z.coerce.number().int().min(1000).max(9999),
    subject_table: z.string().trim().min(1).max(80),
    subject_id: z.string().trim().min(1).max(120),
  })
  .strict();
export type StoreDocumentsVersionsQuery = z.infer<typeof StoreDocumentsVersionsQuerySchema>;

export const RiskRegisterQuerySchema = z
  .object({
    ...GeoFilterShape,
    risk_kind: RiskKindKeySchema.optional(),
    owner_role_code: z.coerce.number().int().min(9001).max(9099).optional(),
    owner_user_id: BigIntIdSchema.optional(),
    format: z.literal('csv').optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    cursor: z.string().max(256).optional(),
  })
  .strict();
export type RiskRegisterQuery = z.infer<typeof RiskRegisterQuerySchema>;

// ---------------------------------------------------------------------------
// Response schemas
// ---------------------------------------------------------------------------

export const CodePairSchema = z.object({ code: CodeIntSchema, alias: z.string() }).strict();

export const ReportOmissionSchema = z
  .object({ code: z.string(), count: z.number().int().min(0), message: z.string() })
  .strict();

export const MasterVersionRefSchema = z
  .object({
    kind_code: CodeIntSchema,
    kind_alias: z.string(),
    version_id: BigIntIdSchema,
    version_no: z.number().int(),
    effective_from_utc: UtcInstantSchema,
  })
  .strict();

export const AppliedReportFiltersSchema = z
  .object({
    project_type_code: CodeIntSchema.nullable(),
    zone_id: BigIntIdSchema.nullable(),
    city_id: BigIntIdSchema.nullable(),
    cluster_id: BigIntIdSchema.nullable(),
    pm_user_id: BigIntIdSchema.nullable(),
    vendor_company_id: BigIntIdSchema.nullable(),
    store_id: BigIntIdSchema.nullable(),
    period: ReportPeriodKeySchema,
    from_date: IsoDateSchema.nullable(),
    to_date: IsoDateSchema.nullable(),
  })
  .strict();

export const ReportMetaSchema = z
  .object({
    screen_id: ReportScreenIdSchema,
    data_as_of_utc: UtcInstantSchema,
    period_label: z.string(),
    applied_filters: AppliedReportFiltersSchema,
    audience_roles: z.array(CodePairSchema),
    master_versions: z.array(MasterVersionRefSchema),
    omissions: z.array(ReportOmissionSchema),
    commercial_visible: z.boolean(),
  })
  .strict();
export type ReportMetaValue = z.infer<typeof ReportMetaSchema>;

export const HealthBandCountsSchema = z
  .object({
    green_count: z.number().int(),
    amber_count: z.number().int(),
    red_count: z.number().int(),
    total_count: z.number().int(),
  })
  .strict();

export const PercentileTripletSchema = z
  .object({
    p50_days: z.number().nullable(),
    p90_days: z.number().nullable(),
    store_count: z.number().int(),
    unit: z.literal('calendar_days'),
    limit_days: z.number().nullable(),
    tone: ToneSchema,
  })
  .strict();

const SnagBandSchema = z
  .object({
    p50_per_store: z.number().nullable(),
    p90_per_store: z.number().nullable(),
    total_count: z.number().int(),
    open_count: z.number().int(),
  })
  .strict();

const CostPerSqftBandSchema = z
  .object({
    p50_paise_per_sqft: NullablePaiseSchema,
    p90_paise_per_sqft: NullablePaiseSchema,
    weighted_paise_per_sqft: NullablePaiseSchema,
    total_paise: PaiseSchema,
    total_sqft: z.number(),
    store_count: z.number().int(),
  })
  .strict();

export const ProgrammeProgressResponseSchema = z
  .object({
    report_meta: ReportMetaSchema,
    health_counts: HealthBandCountsSchema,
    openings: z
      .object({
        opened_count: z.number().int(),
        target_count: z.number().int(),
        slipping_out_of_quarter_count: z.number().int(),
        target_version_no: z.number().int().nullable(),
        target_effective_from_utc: UtcInstantSchema.nullable(),
      })
      .strict(),
    site_to_retail: z
      .object({
        overall: PercentileTripletSchema,
        by_city: z.array(z.record(z.unknown())),
        by_pm: z.array(z.record(z.unknown())),
        by_vendor: z.array(z.record(z.unknown())),
      })
      .strict(),
    rent_metrics: z
      .object({
        rent_free_lost_before_handover: PercentileTripletSchema,
        rent_paid_before_golive: PercentileTripletSchema,
      })
      .strict(),
    cost_summary: z
      .object({
        currency_code: z.literal('INR'),
        approved_estimate_paise: PaiseSchema,
        committed_po_paise: PaiseSchema,
        paid_paise: PaiseSchema,
        variance_paise: PaiseSchema,
        variance_pct: z.number().nullable(),
        tone: ToneSchema,
        drilldown_href: z.literal('/reports/payments'),
      })
      .strict()
      .nullable(),
    // DM-W453 — all eight restored InfraLead metrics
    signoff_to_golive: PercentileTripletSchema,
    stores_within_16_days: z
      .object({
        completed_count: z.number().int(),
        cap_evaluated_count: z.number().int(),
        delivered_within_cap_count: z.number().int(),
        occ_completed_count: z.number().int(),
        occ_within_16_days_count: z.number().int(),
        share_pct: z.number().nullable(),
        p50_build_days: z.number().nullable(),
        p90_build_days: z.number().nullable(),
        occ_cap_days: z.literal(16),
        tone: ToneSchema,
      })
      .strict(),
    day16_to_golive: PercentileTripletSchema,
    property_funnel: z
      .object({
        shortlisted_count: z.number().int(),
        approved_count: z.number().int(),
        rejected_count: z.number().int(),
        in_evaluation_count: z.number().int(),
        approval_rate_pct: z.number().nullable(),
        tone: ToneSchema,
      })
      .strict(),
    design_deviations: z
      .object({
        raised_count: z.number().int(),
        approved_count: z.number().int(),
        rejected_count: z.number().int(),
        open_count: z.number().int(),
        superseded_count: z.number().int(),
        affected_stores_count: z.number().int(),
        approved_days_delta_total: z.number().int(),
        approved_days_delta_p50: z.number().nullable(),
        approved_days_delta_p90: z.number().nullable(),
        commercial_cost_delta: z
          .object({
            currency_code: z.literal('INR'),
            approved_cost_delta_total_paise: PaiseSchema,
            approved_cost_delta_p50_paise: NullablePaiseSchema,
            approved_cost_delta_p90_paise: NullablePaiseSchema,
            assessed_approved_count: z.number().int(),
          })
          .strict()
          .nullable(),
        tone: ToneSchema,
      })
      .strict(),
    snags_per_store: z
      .object({
        store_count: z.number().int(),
        critical: SnagBandSchema,
        non_critical: SnagBandSchema,
        admin_snags_total: z.number().int(),
        retail_snags_total: z.number().int(),
        tone: ToneSchema,
      })
      .strict(),
    cost_per_sqft: z
      .object({
        currency_code: z.literal('INR'),
        unit: z.literal('paise_per_sqft'),
        estimated: CostPerSqftBandSchema,
        committed_po: CostPerSqftBandSchema,
        actual_billed: CostPerSqftBandSchema,
        tone: ToneSchema,
      })
      .strict()
      .nullable(),
    stores_above_capex_threshold: z
      .object({
        currency_code: z.literal('INR'),
        threshold_paise: PaiseSchema,
        threshold_version_no: z.number().int().nullable(),
        threshold_effective_from_utc: UtcInstantSchema.nullable(),
        evaluated_store_count: z.number().int(),
        stores_above_threshold_count: z.number().int(),
        above_by_estimate_count: z.number().int(),
        above_by_committed_po_count: z.number().int(),
        above_by_billed_count: z.number().int(),
        share_pct: z.number().nullable(),
        tone: ToneSchema,
      })
      .strict()
      .nullable(),
    stage_bars: z.array(z.record(z.unknown())),
    monthly_openings: z.array(z.record(z.unknown())),
    pm_load: z.array(z.record(z.unknown())),
    vendor_load: z.array(z.record(z.unknown())),
  })
  .strict();
export type ProgrammeProgressResponse = z.infer<typeof ProgrammeProgressResponseSchema>;

export const ReportFiltersResponseSchema = z
  .object({
    zones: z.array(
      z
        .object({
          id: BigIntIdSchema,
          zone_code: z.string(),
          name: z.string(),
          extra_fields_json: ExtraFieldsMapSchema,
        })
        .passthrough(),
    ),
    cities: z.array(
      z
        .object({
          id: BigIntIdSchema,
          zone_id: BigIntIdSchema.nullable(),
          city_code: z.string(),
          name: z.string(),
          extra_fields_json: ExtraFieldsMapSchema,
        })
        .passthrough(),
    ),
    clusters: z.array(
      z
        .object({
          id: BigIntIdSchema,
          city_id: BigIntIdSchema,
          cluster_code: z.string(),
          name: z.string(),
          extra_fields_json: ExtraFieldsMapSchema,
        })
        .passthrough(),
    ),
    pms: z.array(
      z
        .object({
          id: BigIntIdSchema,
          display_name: z.string(),
          extra_fields_json: ExtraFieldsMapSchema,
        })
        .passthrough(),
    ),
    vendors: z.array(
      z
        .object({
          id: BigIntIdSchema,
          legal_name: z.string(),
          vendor_kind_code: CodeIntSchema,
          extra_fields_json: ExtraFieldsMapSchema,
        })
        .passthrough(),
    ),
    stores: z.array(
      z
        .object({
          id: BigIntIdSchema,
          name: z.string(),
          property_ref: z.string(),
          extra_fields_json: ExtraFieldsMapSchema,
        })
        .passthrough(),
    ),
    project_types: z.array(CodePairSchema),
    risk_kinds: z.array(z.object({ key: RiskKindKeySchema, label: z.string() }).strict()),
    default_period: ReportPeriodKeySchema,
  })
  .strict();
export type ReportFiltersResponse = z.infer<typeof ReportFiltersResponseSchema>;

export const PaymentsReportResponseSchema = z
  .object({
    report_meta: ReportMetaSchema,
    currency_code: z.literal('INR'),
    retention_policy: z
      .object({
        version_no: z.number().int().nullable(),
        effective_from_utc: UtcInstantSchema.nullable(),
        default_bps: z.number().int().nullable(),
        periods_months: z.array(z.number().int()),
      })
      .strict(),
    tiles: z.record(z.number().int()),
    watch_flags: z.record(z.number().int()),
    held_cancelled_po_advances: z.array(z.record(z.unknown())),
    paid_vs_due_by_store: z.array(z.record(z.unknown())),
  })
  .strict();

export const BottlenecksResponseSchema = z
  .object({
    report_meta: ReportMetaSchema,
    summary: z.record(z.unknown()),
    ageing_by_gate: z.array(z.record(z.unknown())),
    site_to_retail: z
      .object({ overall: PercentileTripletSchema, by_city: z.array(z.record(z.unknown())) })
      .strict(),
    kaizen_href: z.literal('/insights/kaizen'),
  })
  .strict();

export const DailyPhotosResponseSchema = z
  .object({
    report_meta: ReportMetaSchema,
    report_date_ist: IsoDateSchema,
    review_due_at_utc: UtcInstantSchema,
    single_store_stage_line: z.record(z.unknown()).nullable(),
    counts: z.record(z.number().int()),
    no_report_rows: z.array(z.record(z.unknown())),
    store_cards: z.array(z.record(z.unknown())),
    page: z
      .object({
        limit: z.number().int(),
        has_more: z.boolean(),
        next_cursor: z.string().nullable(),
      })
      .strict(),
    primary_action_href: z.string(),
  })
  .strict();

export const StoreTimelineResponseSchema = z
  .object({
    report_meta: ReportMetaSchema,
    store_id: BigIntIdSchema,
    store_code: z.string().nullable(),
    store_name: z.string(),
    zone_name: z.string().nullable(),
    city_name: z.string(),
    cluster_name: z.string().nullable(),
    cluster_store_manager_name: z.string().nullable(),
    store_extra_fields: ExtraFieldsMapSchema,
    stage_line: z.record(z.unknown()),
    clocks: z.record(z.unknown()),
    stages: z.array(z.record(z.unknown())).length(7),
    construction_gantt: z.record(z.unknown()),
    recent_events: z.array(z.record(z.unknown())),
    events_has_more: z.boolean(),
    actions: z.record(z.string()),
  })
  .strict();

export const StoreDocumentsResponseSchema = z
  .object({
    report_meta: ReportMetaSchema,
    store_id: BigIntIdSchema,
    store_code: z.string().nullable(),
    store_name: z.string(),
    zone_name: z.string().nullable(),
    city_name: z.string(),
    cluster_name: z.string().nullable(),
    cluster_store_manager_name: z.string().nullable(),
    store_extra_fields: ExtraFieldsMapSchema,
    custodian_role: CodePairSchema,
    stage_line: z.record(z.unknown()),
    counts: z.record(z.number().int()),
    stages: z.array(z.record(z.unknown())).length(4),
    handover: z.record(z.unknown()),
    commercial_slots: z.array(
      z
        .object({
          slot_key: z.string(),
          exists_flag: z.boolean(),
          latest_version: z.number().int().nullable(),
          status_code: CodeIntSchema.nullable(),
          actor_user_id: BigIntIdSchema.nullable(),
          recorded_at_utc: UtcInstantSchema.nullable(),
        })
        .strict(),
    ),
  })
  .strict();

export const RiskRegisterResponseSchema = z
  .object({
    report_meta: ReportMetaSchema,
    health_counts: HealthBandCountsSchema,
    tiles: z.array(
      z
        .object({
          risk_kind: RiskKindKeySchema,
          label: z.string(),
          open_count: z.number().int(),
          p50_age_days: z.number().nullable(),
          p90_age_days: z.number().nullable(),
          oldest_age_days: z.number().int().nullable(),
        })
        .strict(),
    ),
    rows: z.array(z.record(z.unknown())),
    page: z
      .object({
        limit: z.number().int(),
        has_more: z.boolean(),
        next_cursor: z.string().nullable(),
      })
      .strict(),
  })
  .strict();
