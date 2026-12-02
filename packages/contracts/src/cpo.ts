// packages/contracts/src/cpo.ts
// Zod DTO/request/response contracts for Phase 2 CPO ticketing (016-tvastra-cpo-ticketing, C01).
// CPO_CODE_MAPS / CPO_SCREEN_CONTRACTS are a 1-to-1 mirror of design/cpo-data-contract.js (U3 lock).
// Zero hand-rolled UI values: every field maps to a real tvastar.* column or derived query.

import { z } from 'zod';
import { BigIntIdSchema, IsoDateSchema, UuidV7Schema } from './error-codes.js';

export { CPO_CODE_MAPS, CPO_SCREEN_CONTRACTS } from './cpo-data-contract-mirror.js';

// --- Code-family schemas + write-route request bodies (C01 §5) -----------------------------------

export const CpoZone3dCodeSchema = z.union([
  z.literal(3610), z.literal(3620), z.literal(3630), z.literal(3640),
  z.literal(3650), z.literal(3660), z.literal(3670),
]);

export const CpoTradeCodeSchema = z.union([
  z.literal(3710), z.literal(3720), z.literal(3730), z.literal(3740), z.literal(3750),
  z.literal(3760), z.literal(3770), z.literal(3780), z.literal(3790),
]);

export const SiteKindCodeSchema = z.union([
  z.literal(4710), z.literal(4720), z.literal(4730), z.literal(4740),
]);

export const CpoSeverityCodeSchema = z.union([
  z.literal(4810), z.literal(4820), z.literal(4830), z.literal(4840), z.literal(4850),
]);

export const CpoEntitlementBandCodeSchema = z.union([
  z.literal(4910), z.literal(4920), z.literal(4930), z.literal(4940), z.literal(4950),
]);

export const CpoAffectedCodeSchema = z.number().int().min(5910).max(5925);
export const CpoExtentCodeSchema = z.union([z.literal(5981), z.literal(5982), z.literal(5983)]);

export const CpoCreateIssueRequestSchema = z.object({
  store_id: z.string().regex(/^[1-9]\d*$/),
  intake_source_code: z.union([z.literal(4610), z.literal(4620), z.literal(4650)]).default(4610),
  source_fm_action_id: z.string().regex(/^[1-9]\d*$/).nullable().optional(),
  walkthrough_photo_pair_id: z.string().uuid().nullable().optional(),
  zone_3d_code: CpoZone3dCodeSchema.nullable().optional(),
  pin_x_bp: z.number().int().min(0).max(10000).nullable().optional(),
  pin_y_bp: z.number().int().min(0).max(10000).nullable().optional(),
  store_boq_line_id: z.string().regex(/^[1-9]\d*$/).nullable().optional(),
  retention_record_id: z.string().regex(/^[1-9]\d*$/).nullable().optional(),
  asset_id: z.string().regex(/^[1-9]\d*$/).nullable().optional(),
  trade_code: CpoTradeCodeSchema,
  component_id: z.string().regex(/^[1-9]\d*$/),
  fault_id: z.string().regex(/^[1-9]\d*$/),
  affected_code: CpoAffectedCodeSchema,
  extent_code: CpoExtentCodeSchema,
  safety_risk: z.boolean(),
  needs_restoration: z.boolean().default(false),
  note_text: z.string().max(240).default(''),
  photo_file_ids: z.array(z.string().uuid()).max(3).default([]),
  idempotency_key: z.string().uuid(),
});

export const CpoGuestFloorIssueRequestSchema = CpoCreateIssueRequestSchema.extend({
  reporter_email_ci: z.string().email().max(254),
  honeypot_website: z.literal('').default(''),
});

export const CpoSosWalkSubmitSchema = z.object({
  store_id: z.string().regex(/^[1-9]\d*$/),
  idempotency_key: z.string().uuid(),
  checked_item_codes: z.array(z.string().min(1)).min(1).max(76),
  category_photo_file_ids: z.record(z.string(), z.array(z.string().uuid()).max(3)).default({}),
  category_notes: z.record(z.string(), z.string().max(240)).default({}),
});

export const CpoAssignIssueSchema = z.object({
  assigned_to_user_id: z.string().regex(/^[1-9]\d*$/).nullable().optional(),
  assigned_vendor_company_id: z.string().regex(/^[1-9]\d*$/).nullable().optional(),
  promised_visit_at: z.string().datetime().nullable().optional(),
  expected_version: z.number().int().positive(),
});

export const CpoPromiseVisitSchema = z.object({
  promised_visit_at: z.string().datetime(),
  expected_version: z.number().int().positive(),
});

export const CpoCameraProofActionSchema = z.object({
  proof_file_id: z.string().uuid(),
  expected_version: z.number().int().positive(),
});

export const CpoConfirmOrRefuseFixSchema = z.object({
  decision: z.enum(['confirm', 'refuse']),
  reason: z.string().min(5).max(500).optional(),
  expected_version: z.number().int().positive(),
});

export const CpoBatchAcceptCloseSchema = z.object({
  action: z.enum(['accept_close', 'return_rework']),
  items: z.array(z.object({
    issue_id: z.string().regex(/^[1-9]\d*$/),
    expected_version: z.number().int().positive(),
  })).min(1).max(50),
  reason: z.string().min(10).max(500).optional(),
});

export const CpoReopenIssueSchema = z.object({
  reason: z.string().min(5).max(500),
  expected_version: z.number().int().positive(),
});

export const CpoIssueOverrideCreateSchema = z.object({
  overridden_trade_code: CpoTradeCodeSchema.nullable().optional(),
  overridden_component_id: z.string().regex(/^[1-9]\d*$/).nullable().optional(),
  overridden_fault_id: z.string().regex(/^[1-9]\d*$/).nullable().optional(),
  overridden_affected_code: CpoAffectedCodeSchema.nullable().optional(),
  overridden_severity_code: CpoSeverityCodeSchema.nullable().optional(),
  overridden_safety_risk: z.boolean().nullable().optional(),
  reason: z.string().trim().min(10).max(500),
});

export const CpoIssueCostCreateSchema = z.object({
  cost_kind_code: z.union([z.literal(5791), z.literal(5792), z.literal(5793)]),
  uploaded_po_id: z.string().regex(/^[1-9]\d*$/).nullable().optional(),
  uploaded_po_line_id: z.string().regex(/^[1-9]\d*$/).nullable().optional(),
  invoice_file_id: z.string().uuid().nullable().optional(),
  parsed_document_id: z.string().regex(/^[1-9]\d*$/).nullable().optional(),
  vendor_company_id: z.string().regex(/^[1-9]\d*$/).nullable().optional(),
  unit_code: z.number().int().min(9161).max(9174).default(9164),
  taxable_paise: z.string().regex(/^\d+$/).nullable().optional(),
  gst_paise: z.string().regex(/^\d+$/).nullable().optional(),
  gross_paise: z.string().regex(/^\d+$/),
  zero_cost_reason_code: z.union([z.literal(5781), z.literal(5782), z.literal(5783)]).nullable().optional(),
  warranty_exception_reason: z.string().trim().min(10).max(500).nullable().optional(),
  incurred_at: z.string().datetime(),
  extra_fields_json: z.record(z.string(), z.unknown()).default({}),
});

export const CpoCeilingDecisionSchema = z.object({
  decision: z.enum(['approve', 'refuse']),
  reason: z.string().trim().min(10).max(500),
});

export const CpoFinanceHandoffBatchSchema = z.object({
  cost_ids: z.array(z.string().regex(/^[1-9]\d*$/)).min(1).max(100),
});

export const CpoOsTicketStudioActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('introspect') }),
  z.object({ action: z.literal('sync_lists_and_stores'), dry_run: z.boolean().default(false) }),
  z.object({
    action: z.literal('sync_form_schema'),
    form_type: z.enum(['T', 'G']).default('T'),
    fields: z.array(z.object({
      name: z.string().min(1).max(64),
      label: z.string().min(1).max(128),
      type: z.string().min(1).max(64),
      visibility_preset_code: z.union([z.literal(3810), z.literal(3820), z.literal(3830), z.literal(3840)]),
      sort: z.number().int().min(0),
      hint: z.string().max(255).default(''),
      configuration: z.record(z.string(), z.unknown()).default({}),
    })).min(1),
  }),
  z.object({ action: z.literal('sync_sla_and_topics') }),
  z.object({ action: z.literal('sync_departments_and_teams'), payload: z.record(z.string(), z.unknown()) }),
  z.object({ action: z.literal('sync_filters'), filters: z.array(z.record(z.string(), z.unknown())) }),
  z.object({ action: z.literal('update_settings'), settings: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])) }),
]);

export const CpoClassifiedFreeTextSchema = z.object({
  trade_code: CpoTradeCodeSchema,
  component_name: z.string().min(1),
  fault_name: z.string().min(1),
  affected_code: CpoAffectedCodeSchema,
  extent_code: CpoExtentCodeSchema,
  safety_risk: z.boolean(),
  evidence_span: z.string().min(1).max(280),
});

// --- Screen response / payload schemas (lld §3.4; every CPO_SCREEN_CONTRACTS field covered) -------

// S01 / S02: s_cpo_intake + S20: s_cpo_adoption_flyer
export const CpoIntakePayloadSchema = z.object({
  store_id: BigIntIdSchema,
  site_kind_code: z.number().int().min(4710).max(4740),
  walkthrough_photo_pair_id: UuidV7Schema.nullable().optional(),
  zone_3d_code: z.number().int().min(3610).max(3670).nullable().optional(),
  pin_x_bp: z.number().int().min(0).max(10000).nullable().optional(),
  pin_y_bp: z.number().int().min(0).max(10000).nullable().optional(),
  store_boq_line_id: BigIntIdSchema.nullable().optional(),
  boq_package_code: z.number().int().min(9151).max(9159).nullable().optional(),
  build_po_type_code: z.number().int().min(9101).max(9149).nullable().optional(),
  build_vendor_company_id: BigIntIdSchema.nullable().optional(),
  retention_record_id: BigIntIdSchema.nullable().optional(),
  retention_release_due_date: IsoDateSchema.nullable().optional(),
  asset_id: BigIntIdSchema.nullable().optional(),
  warranty_expiry_on: IsoDateSchema.nullable().optional(),
  trade_code: z.number().int().min(3710).max(3790),
  component_id: BigIntIdSchema,
  fault_id: BigIntIdSchema,
  affected_code: z.number().int().min(5910).max(5925),
  extent_code: z.number().int().min(5981).max(5983),
  safety_risk: z.boolean(),
  note_text: z.string().trim().max(240),
  photo_file_ids: z.array(UuidV7Schema).max(3),
  idempotency_key: UuidV7Schema,
  reporter_email_ci: z.string().email().max(180).nullable().optional(),
  derived_severity_code: z.number().int().min(4810).max(4850).optional(),
  derived_entitlement_band_code: z.number().int().min(4910).max(4950).optional(),
  derived_containment_hours: z.number().int().positive().nullable().optional(),
  derived_sla_due_at: z.string().datetime().nullable().optional(),
  derived_restoration_hours: z.number().int().positive().nullable().optional(),
}).strict();

export const CpoAdoptionFlyerSchema = z.object({
  store_id: BigIntIdSchema,
  store_code: z.string().nullable(),
  site_kind_code: z.number().int().min(4710).max(4740),
  qr_poster_url: z.string().url(),
  walkthrough_video_url: z.string().url(),
}).strict();

// S03 / S04: s_cpo_sos_checklist
export const CpoSosWalkSchema = z.object({
  store_id: BigIntIdSchema,
  idempotency_key: UuidV7Schema,
  checked_item_codes: z.array(z.string().min(1).max(160)).min(1).max(76),
  category_photo_file_ids: z.record(z.string(), z.array(UuidV7Schema).max(3)),
  category_notes: z.record(z.string(), z.string().max(240)),
  parent_ticket_id: BigIntIdSchema.optional(),
  spawned_issue_ids: z.array(BigIntIdSchema).optional(),
  tightest_sla_band_code: z.number().int().min(4910).max(4950).optional(),
}).strict();

// S05 / S06: s_cpo_my_tickets
export const CpoMyIssueRowSchema = z.object({
  issue_id: BigIntIdSchema,
  osticket_number: z.string().nullable(),
  store_code: z.string().nullable(),
  site_kind_code: z.number().int().min(4710).max(4740),
  zone_3d_code: z.number().int().min(3610).max(3670).nullable(),
  component_name: z.string(),
  fault_name: z.string(),
  status_code: z.number().int().min(7410).max(7480),
  holder_display: z.string(),
  promised_visit_at: z.string().datetime().nullable(),
  missed_promise_escalated_at: z.string().datetime().nullable(),
  sla_due_at: z.string().datetime().nullable(),
  containment_met_at: z.string().datetime().nullable(),
  repair_proof_file_id: UuidV7Schema.nullable(),
  sm_confirmed_at: z.string().datetime().nullable(),
  reopen_count: z.number().int().nonnegative(),
  version: z.number().int().positive().optional(),
}).strict();

// S07 / S08: s_cpo_cockpit
export const CpoCockpitResponseSchema = z.object({
  tile_counts: z.object({
    breached: z.number().int().nonnegative(),
    at_risk: z.number().int().nonnegative(),
    sev_1_2_open: z.number().int().nonnegative(),
    awaiting_closure_7450: z.number().int().nonnegative(),
    pending_5820: z.number().int().nonnegative(),
    underivable_5830: z.number().int().nonnegative(),
    quarantined_5840: z.number().int().nonnegative(),
  }),
  subfilter_counts: z.object({
    over_ceiling_5730: z.number().int().nonnegative(),
    dlp_warranty_active: z.number().int().nonnegative(),
    closed_cost_unknown: z.number().int().nonnegative(),
  }),
  clock_mode: z.enum(['containment', 'restoration']),
  coverage: z.object({
    cost_known_count: z.number().int().nonnegative(),
    closed_total: z.number().int().nonnegative(),
    vendor_assigned_count: z.number().int().nonnegative(),
    open_total: z.number().int().nonnegative(),
  }),
  rows: z.array(z.record(z.string(), z.unknown())),
  next_cursor: z.string().nullable(),
}).strict();

// S09 / S10: s_cpo_ticket_detail
export const CpoIssueDossierSchema = z.object({
  issue_id: BigIntIdSchema,
  ticket_id: BigIntIdSchema,
  osticket_number: z.string().nullable(),
  store_id: BigIntIdSchema,
  walkthrough_photo_pair_id: UuidV7Schema.nullable(),
  zone_3d_code: z.number().int().min(3610).max(3670).nullable(),
  pin_x_bp: z.number().int().min(0).max(10000).nullable(),
  pin_y_bp: z.number().int().min(0).max(10000).nullable(),
  store_boq_line_id: BigIntIdSchema.nullable(),
  boq_specification: z.string().nullable(),
  retention_record_id: BigIntIdSchema.nullable(),
  retention_status_code: z.number().int().min(6301).max(6304).nullable(),
  asset_id: BigIntIdSchema.nullable(),
  source_fm_action_id: BigIntIdSchema.nullable(),
  status_code: z.number().int().min(7410).max(7480),
  severity_code: z.number().int().min(4810).max(4850),
  entitlement_band_code: z.number().int().min(4910).max(4950),
  sla_due_at: z.string().datetime().nullable(),
  containment_met_at: z.string().datetime().nullable(),
  restoration_due_at: z.string().datetime().nullable(),
  promised_visit_at: z.string().datetime().nullable(),
  containment_proof_file_id: UuidV7Schema.nullable(),
  repair_proof_file_id: UuidV7Schema.nullable(),
  sm_confirmed_by: BigIntIdSchema.nullable(),
  gross_paise: z.string().regex(/^\d+$/).nullable(),
  zero_cost_reason_code: z.number().int().min(5781).max(5783).nullable(),
  uploaded_po_line_id: BigIntIdSchema.nullable(),
  benchmark_delta_bp: z.number().int().nullable(),
  cost_status_code: z.number().int().min(5710).max(5770).nullable(),
  thread_sanitized_html: z.string(),
  reports: z.array(z.record(z.string(), z.unknown())).optional(),
  overrides: z.array(z.record(z.string(), z.unknown())).optional(),
  links: z.array(z.record(z.string(), z.unknown())).optional(),
  costs: z.array(z.record(z.string(), z.unknown())).optional(),
}).strict();

// S11: s_cpo_analytics, S12: s_cpo_cost_tco, S13: s_cpo_health_matrix, S14: s_cpo_weekly_digest
export const CpoSlaAdherenceSchema = z.object({
  band_adherence: z.object({
    e1_pct: z.number().nullable(),
    e2_pct: z.number().nullable(),
    e3_pct: z.number().nullable(),
    e4_pct: z.number().nullable(),
    e5_pct: z.number().nullable(),
  }),
  p50_resolution_hours: z.number().nullable(),
  p90_resolution_hours: z.number().nullable(),
  tail_gt_336h_pct: z.number().nullable(),
  adherence_matrix_rows: z.array(z.record(z.string(), z.unknown())),
  monthly_band_trend: z.array(z.record(z.string(), z.unknown())),
  worst_open_breaches: z.array(z.record(z.string(), z.unknown())),
}).strict();

export const CpoCostTcoSchema = z.object({
  verified_upkeep_paise: z.string().regex(/^\d+$/),
  median_store_tco_paise: z.string().regex(/^\d+$/).nullable(),
  dlp_warranty_saved_paise: z.string().regex(/^\d+$/).nullable(),
  cost_known_closed_count: z.number().int().nonnegative(),
  closed_maintenance_total: z.number().int().nonnegative(),
  spend_by_trade: z.array(z.record(z.string(), z.unknown())),
  store_tco_rows: z.array(z.record(z.string(), z.unknown())),
  rate_card_variance_rows: z.array(z.record(z.string(), z.unknown())),
  missing_cost_reason_rows: z.array(z.record(z.string(), z.unknown())),
  finance_handoff_ready_rows: z.array(z.record(z.string(), z.unknown())),
}).strict();

export const CpoHealthMatrixSchema = z.object({
  matrix_axis_mode: z.enum(['month_x_trade', 'components', 'severity']),
  matrix_value_mode: z.enum(['issues', 'sev_1_2', 'recurrence_pct', 'cost_known_pct']),
  site_matrix_rows: z.array(z.record(z.string(), z.unknown())),
  chronic_pair_count: z.number().int().nonnegative(),
  failed_fix_rows: z.array(z.record(z.string(), z.unknown())),
  selected_recurrence_chain: z.array(z.record(z.string(), z.unknown())),
  store_downtime_scorecards: z.array(z.record(z.string(), z.unknown())),
}).strict();

export const CpoWeeklyDigestSchema = z.object({
  week_start_ist: IsoDateSchema,
  weekly_report_status_code: z.number().int().min(6910).max(6940),
  slack_sent_at: z.string().datetime().nullable(),
  email_sent_at: z.string().datetime().nullable(),
  headline_kpis: z.record(z.string(), z.unknown()),
  six_week_trend: z.array(z.record(z.string(), z.unknown())),
  eight_indicators: z.array(z.record(z.string(), z.unknown())),
  mtd_comparison: z.record(z.string(), z.unknown()),
  city_kind_trade_splits: z.record(z.string(), z.unknown()),
  sev_1_2_and_dlp_highlights: z.array(z.record(z.string(), z.unknown())),
  hotspot_and_cost_chains: z.array(z.record(z.string(), z.unknown())),
}).strict();

// S15: s_cpo_policy_admin & S16: s_cpo_osticket_studio
export const CpoGovernanceResponseSchema = z.object({
  proposals: z.array(z.object({
    proposal_id: BigIntIdSchema,
    proposed_trade_code: z.number().int().min(3710).max(3790),
    proposed_name: z.string(),
    referencing_rule_count: z.number().int().nonnegative(),
  })),
  underivable_tickets: z.array(z.record(z.string(), z.unknown())),
  quarantined_tickets: z.array(z.record(z.string(), z.unknown())),
  conflict_stores: z.array(z.object({
    store_id: BigIntIdSchema,
    site_kind_code: z.number().int().min(4710).max(4740),
    conflict_rationale: z.string().nullable(),
  })),
}).strict();

export const CpoOsTicketStudioResponseSchema = z.object({
  drift_summary: z.object({
    missing_stores_count: z.number().int().nonnegative(),
    retired_facility_types: z.number().int().nonnegative(),
    pending_sla_plans: z.number().int().nonnegative(),
  }),
  form_fields: z.array(z.object({
    variable_name: z.string(),
    label_text: z.string(),
    ost_field_type: z.string(),
    visibility_preset_code: z.number().int().min(3810).max(3840),
    flags_int: z.number().int().nonnegative(),
    sort_order: z.number().int().nonnegative(),
  })),
  custom_lists: z.array(z.record(z.string(), z.unknown())),
  help_topics: z.array(z.record(z.string(), z.unknown())),
  sla_plans: z.array(z.record(z.string(), z.unknown())),
  routing_filters: z.array(z.record(z.string(), z.unknown())),
  ost_config_settings: z.record(z.string(), z.unknown()),
  sync_runs: z.array(z.record(z.string(), z.unknown())),
}).strict();

// S17: s_ml_61, S18: s_ml_62, S19: s_ml_63
export const MasterList61RowSchema = z.object({
  master_version_id: BigIntIdSchema,
  version_no: z.number().int().positive(),
  effective_from_ist: IsoDateSchema,
  change_reason: z.string(),
  rule_code: z.string(),
  site_kind_code: z.number().int().min(4710).max(4740),
  trade_code: z.number().int().min(3710).max(3790),
  component_id: BigIntIdSchema,
  fault_id: BigIntIdSchema.nullable(),
  affected_code: z.number().int().min(5910).max(5925).nullable(),
  extent_code: z.number().int().min(5981).max(5983).nullable(),
  severity_code: z.number().int().min(4810).max(4850),
  entitlement_band_code: z.number().int().min(4910).max(4950),
  containment_hours: z.number().int().positive(),
  restoration_hours: z.number().int().positive().nullable(),
  bis_standard_ref: z.string().nullable(),
  status_code: z.number().int().min(6810).max(6840),
  extra_fields_json: z.record(z.string(), z.unknown()),
  osticket_sla_sync_status: z.number().int().min(3860).max(3890).nullable(),
}).strict();

export const MasterList62RowSchema = z.object({
  master_version_id: BigIntIdSchema,
  version_no: z.number().int().positive(),
  effective_from_ist: IsoDateSchema,
  change_reason: z.string(),
  city_id: BigIntIdSchema.nullable(),
  vendor_company_id: BigIntIdSchema.nullable(),
  trade_code: z.number().int().min(3710).max(3790),
  component_id: BigIntIdSchema,
  fault_id: BigIntIdSchema,
  unit_code: z.number().int().min(9161).max(9174),
  repair_rate_paise: z.string().regex(/^\d+$/).nullable(),
  boq_ceiling_paise: z.string().regex(/^\d+$/).nullable(),
  tax_bp: z.number().int().min(0).max(10000),
  is_plausible: z.boolean(),
  extra_fields_json: z.record(z.string(), z.unknown()),
}).strict();

export const MasterList63RowSchema = z.object({
  master_version_id: BigIntIdSchema,
  trade_code: z.number().int().min(3710).max(3790),
  boq_package_code: z.number().int().min(9151).max(9159),
  build_po_type_code: z.number().int().min(9101).max(9149),
  asset_category_code: z.number().int().min(9581).max(9590).nullable(),
  default_zone_3d_code: z.number().int().min(3610).max(3670),
  component_id: BigIntIdSchema,
  component_name: z.string(),
  fault_id: BigIntIdSchema.nullable(),
  fault_name: z.string().nullable(),
  default_affected_code: z.number().int().min(5910).max(5925).nullable(),
  site_exclusion_mask: z.number().int().min(0).max(15),
  active: z.boolean(),
  extra_fields_json: z.record(z.string(), z.unknown()),
  osticket_list_sync_status: z.number().int().min(3860).max(3890).nullable(),
}).strict();
