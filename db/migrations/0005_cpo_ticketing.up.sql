-- =============================================================================
-- Tvastar Migration 0005: Phase 2 CPO Facilities Ticketing, Policy & Upkeep Spine
-- Spec: specs/016-tvastra-cpo-ticketing/lld.md
-- Rules: E1, E1a, E3, E4, E5, DM-W307, DMW-185..465, CPO-01..17
-- =============================================================================

BEGIN;
SET LOCAL search_path = tvastar, public;

-- -----------------------------------------------------------------------------
-- 1. Collision-free 4-digit xxyy state_codes (E1, E1a; zero 85xx codes)
-- -----------------------------------------------------------------------------
INSERT INTO state_codes (code, vocabulary, alias, meaning, sort_order, active)
VALUES
  -- Place 36: Store 3D View Zones (R11)
  (3610, 'zone_3d', 'facade_entry', 'Facade, Signage & Entry 3D zone', 3610, true),
  (3620, 'zone_3d', 'reception_waiting', 'Reception & Waiting Area 3D zone', 3620, true),
  (3630, 'zone_3d', 'collection_room', 'Phlebotomy / Collection Room 3D zone', 3630, true),
  (3640, 'zone_3d', 'lab_processing', 'Lab & Sample Processing 3D zone', 3640, true),
  (3650, 'zone_3d', 'washroom_utility', 'Washroom & Water Utility 3D zone', 3650, true),
  (3660, 'zone_3d', 'power_it_rack', 'Electrical DB, UPS & IT Rack 3D zone', 3660, true),
  (3670, 'zone_3d', 'whole_facility', 'Whole Store / Multi-Zone', 3670, true),

  -- Place 37: CPO Ticketing Trades (R10)
  (3710, 'cpo_trade', 'civil', 'Civil trade (BOQ 9151, PO 9101)', 3710, true),
  (3720, 'cpo_trade', 'plumbing', 'Plumbing trade (BOQ 9153/9159, PO 9101)', 3720, true),
  (3730, 'cpo_trade', 'electrical', 'Electrical trade (BOQ 9152/9158, PO 9101/9107)', 3730, true),
  (3740, 'cpo_trade', 'hvac', 'HVAC trade (BOQ 9154/9158, PO 9103)', 3740, true),
  (3750, 'cpo_trade', 'furniture', 'Furniture trade (BOQ 9156, PO 9101)', 3750, true),
  (3760, 'cpo_trade', 'signage', 'Signage trade (BOQ 9155, PO 9104)', 3760, true),
  (3770, 'cpo_trade', 'it', 'IT & Clinical Hardware trade (BOQ 9158, PO 9110)', 3770, true),
  (3780, 'cpo_trade', 'safety', 'Fire & Life Safety trade (BOQ 9158, PO 9113)', 3780, true),
  (3790, 'cpo_trade', 'housekeeping', 'Housekeeping & Pest trade (BOQ 9157, PO 9111)', 3790, true),

  -- Place 38: osTicket Control Plane Presets, Entity Kinds & Sync Run Status (CPO-16, R12)
  (3810, 'osticket_field_preset', 'public_and_agent_required', 'osTicket DynamicFormField bitmask 0x07701 (30465)', 3810, true),
  (3820, 'osticket_field_preset', 'public_and_agent_optional', 'osTicket DynamicFormField bitmask 0x03301 (13057)', 3820, true),
  (3830, 'osticket_field_preset', 'agent_and_api_only', 'osTicket DynamicFormField bitmask 0x03001 (12289)', 3830, true),
  (3840, 'osticket_field_preset', 'retired_disabled', 'osTicket DynamicFormField bitmask 0x00000 (0)', 3840, true),
  (3845, 'osticket_entity_kind', 'city', 'Mapped Tvastar city -> ost_list_items', 3845, true),
  (3846, 'osticket_entity_kind', 'site_kind', 'Mapped Tvastar site_kind -> ost_list_items', 3846, true),
  (3847, 'osticket_entity_kind', 'store', 'Mapped Tvastar store -> ost_list_items (bldg)', 3847, true),
  (3848, 'osticket_entity_kind', 'trade', 'Mapped Tvastar cpo_trade -> ost_list_items', 3848, true),
  (3849, 'osticket_entity_kind', 'component', 'Mapped Tvastar cpo_component -> ost_list_items', 3849, true),
  (3850, 'osticket_entity_kind', 'fault', 'Mapped Tvastar cpo_fault -> ost_list_items', 3850, true),
  (3851, 'osticket_entity_kind', 'zone_3d', 'Mapped Tvastar zone_3d -> ost_list_items', 3851, true),
  (3852, 'osticket_entity_kind', 'sla_plan', 'Mapped Tvastar E1..E5 -> ost_sla', 3852, true),
  (3853, 'osticket_entity_kind', 'help_topic', 'Mapped Tvastar topic -> ost_help_topic', 3853, true),
  (3854, 'osticket_entity_kind', 'email_filter', 'Mapped Tvastar filter rule -> ost_filter', 3854, true),
  (3855, 'osticket_entity_kind', 'department', 'Mapped Tvastar department/team -> ost_department / ost_team', 3855, true),
  (3860, 'osticket_sync_run_status', 'preview_diff_ready', 'osTicket control-plane introspect diff captured', 3860, true),
  (3870, 'osticket_sync_run_status', 'applied_and_verified', 'osTicket control-plane mutation applied with snapshot', 3870, true),
  (3880, 'osticket_sync_run_status', 'rolled_back_to_snapshot', 'osTicket control-plane mutation rolled back cleanly', 3880, true),
  (3890, 'osticket_sync_run_status', 'failed_retryable', 'osTicket control-plane call failed; outbox retryable', 3890, true),

  -- Place 46: CPO Intake Source (CPO-03, CPO-04, CPO-05, R09)
  (4610, 'cpo_intake_source', 'tvastar_web_phone', 'Raised in Tvastar structured web/phone intake', 4610, true),
  (4620, 'cpo_intake_source', 'tvastar_qr_asset', 'Raised via Ch 6 Tvastar Asset QR scan', 4620, true),
  (4630, 'cpo_intake_source', 'sos_10_cat_walk', 'Spawned from 10-category (76-item) SOS store walk', 4630, true),
  (4640, 'cpo_intake_source', 'osticket_legacy_inbound', 'Pulled from legacy osTicket inbound sync', 4640, true),
  (4650, 'cpo_intake_source', 'ch7_fm_action_promoted', 'Promoted from Ch 7 30-day visit fm_action_item', 4650, true),

  -- Place 47: Facility Site Kind (CPO-01, CPO-16)
  (4710, 'site_kind', 'ServiceHub', 'Service Hub / Clinic', 4710, true),
  (4720, 'site_kind', 'Lab', 'Processing Laboratory', 4720, true),
  (4730, 'site_kind', 'Office', 'Corporate or Regional Office', 4730, true),
  (4740, 'site_kind', 'Hub', 'Logistics / Collection Hub', 4740, true),

  -- Place 48: CPO Severity Ladder (CPO-01, CPO-07)
  (4810, 'cpo_severity', 'sev_1', 'Sev 1: Business stopped', 4810, true),
  (4820, 'cpo_severity', 'sev_2', 'Sev 2: Business impaired / Safety hazard floor', 4820, true),
  (4830, 'cpo_severity', 'sev_3', 'Sev 3: Customer impression', 4830, true),
  (4840, 'cpo_severity', 'sev_4', 'Sev 4: Operator inconvenience', 4840, true),
  (4850, 'cpo_severity', 'sev_5', 'Sev 5: Preventive / Cosmetic', 4850, true),

  -- Place 49: CPO Entitlement Containment Bands (CPO-06, R05)
  (4910, 'cpo_entitlement_band', 'E1', 'E1 containment within 8 raw calendar hours', 4910, true),
  (4920, 'cpo_entitlement_band', 'E2', 'E2 containment within 24 raw calendar hours', 4920, true),
  (4930, 'cpo_entitlement_band', 'E3', 'E3 containment within 72 raw calendar hours', 4930, true),
  (4940, 'cpo_entitlement_band', 'E4', 'E4 containment within 168 raw calendar hours (7d)', 4940, true),
  (4950, 'cpo_entitlement_band', 'E5', 'E5 containment within 336 raw calendar hours (14d)', 4950, true),

  -- Place 57: CPO Issue Cost Lifecycle, Zero-Cost Reasons & Cost Kinds (CPO-10, DMW-233)
  (5710, 'cpo_cost_status', 'draft_parsed', 'Draft / parsed invoice preview', 5710, true),
  (5720, 'cpo_cost_status', 'verified_within_rate_card', 'Verified within active List 62 rate card', 5720, true),
  (5730, 'cpo_cost_status', 'awaiting_over_ceiling_approval', 'Exceeds rate card or BOQ ceiling; awaits approval', 5730, true),
  (5740, 'cpo_cost_status', 'verified_over_ceiling_approved', 'Over-ceiling repair cost approved', 5740, true),
  (5750, 'cpo_cost_status', 'linked_upkeep_po', 'Linked single-count to external Upkeep PO line (9111)', 5750, true),
  (5760, 'cpo_cost_status', 'handed_off_finance_tracker', 'Handed off to Finance payment tracker', 5760, true),
  (5770, 'cpo_cost_status', 'superseded_or_refused', 'Superseded by correction, refused ceiling, or closed store', 5770, true),
  (5781, 'cpo_zero_cost_reason', 'warranty_claim', 'Zero-charge repair under active asset/build warranty', 5781, true),
  (5782, 'cpo_zero_cost_reason', 'amc_covered', 'Zero-charge repair covered under active AMC', 5782, true),
  (5783, 'cpo_zero_cost_reason', 'in_house_zero_bill', 'Zero-charge in-house FM fix with no external bill', 5783, true),
  (5791, 'cpo_cost_kind', 'vendor_repair_invoice', 'Direct vendor repair bill/invoice', 5791, true),
  (5792, 'cpo_cost_kind', 'upkeep_po_allocation', 'Existing live-store Upkeep PO line link', 5792, true),
  (5793, 'cpo_cost_kind', 'zero_cost_declaration', 'Audited zero-paise warranty/AMC/in-house resolution', 5793, true),

  -- Place 58: CPO Ticket Triage & Outbox State (CPO-05, CPO-09)
  (5810, 'cpo_triage_state', 'classified_routed', 'Classified deterministically and synced', 5810, true),
  (5820, 'cpo_triage_state', 'pending_ai_classification', 'Inbound free-text awaiting async worker classification', 5820, true),
  (5830, 'cpo_triage_state', 'underivable_site', 'Missing or unconfirmed facility; awaits admin binding', 5830, true),
  (5840, 'cpo_triage_state', 'quarantined_classifier_failure', '3x classifier schema failure; awaits human reset', 5840, true),
  (5850, 'cpo_triage_state', 'outbox_pending_osticket_create', 'Committed in Tvastar; queued for osTicket outbox push', 5850, true),

  -- Place 59: Operational Impact & Extent (CPO-01, R06)
  (5910, 'cpo_affected', 'sample_flow', 'Sample transport or processing flow', 5910, true),
  (5911, 'cpo_affected', 'lab_analyser_equipment', 'Lab analyser or clinical processing equipment', 5911, true),
  (5912, 'cpo_affected', 'sample_integrity_cold_chain', 'Sample integrity or cold-chain storage', 5912, true),
  (5913, 'cpo_affected', 'sample_collection_clinical', 'Phlebotomy / clinical blood collection', 5913, true),
  (5914, 'cpo_affected', 'sample_collection_washroom', 'Urine / patient washroom collection', 5914, true),
  (5915, 'cpo_affected', 'patient_registration_ops', 'Patient registration, billing, or Wi-Fi ops', 5915, true),
  (5916, 'cpo_affected', 'report_generation_delivery', 'Diagnostic report generation or delivery', 5916, true),
  (5917, 'cpo_affected', 'payment', 'POS or digital payment collection', 5917, true),
  (5918, 'cpo_affected', 'site_security_access', 'Shutter, lock, CCTV, or access control', 5918, true),
  (5919, 'cpo_affected', 'safety_hygiene', 'Fire, electrical shock, waste, or clinical hygiene', 5919, true),
  (5920, 'cpo_affected', 'customer_experience', 'Signage, waiting comfort, or visual impression', 5920, true),
  (5921, 'cpo_affected', 'staff_working_conditions', 'Operator comfort or back-office convenience', 5921, true),
  (5922, 'cpo_affected', 'building_fabric_only', 'Wall, paint, or non-operational surface', 5922, true),
  (5923, 'cpo_affected', 'preventive_scheduled', 'Preventive upkeep or cosmetic item', 5923, true),
  (5924, 'cpo_affected', 'reserved', 'Reserved operational impact slot', 5924, false),
  (5925, 'cpo_affected', 'not_stated', 'Impact not stated (legacy inbound fallback only)', 5925, true),
  (5981, 'cpo_extent', 'one_redundant_or_hotspot_working', 'Single redundant unit failed or mobile hotspot working', 5981, true),
  (5982, 'cpo_extent', 'several_units', 'Multiple units degraded with partial capacity left', 5982, true),
  (5983, 'cpo_extent', 'all_or_sole_unit_no_workaround', 'Sole unit or all units down with zero workaround', 5983, true),

  -- Place 67: Taxonomy Proposal Lifecycle (CPO-12)
  (6710, 'cpo_proposal_status', 'pending_review', 'Taxonomy proposal awaiting Central FM / CPO decision', 6710, true),
  (6720, 'cpo_proposal_status', 'approved_minted', 'Approved and minted into cpo_component', 6720, true),
  (6730, 'cpo_proposal_status', 'merged_existing', 'Merged into existing component with FK re-anchor', 6730, true),
  (6740, 'cpo_proposal_status', 'rejected_with_reason', 'Rejected with recorded rationale', 6740, true),

  -- Place 68: Policy Matrix Row Lifecycle (CPO-01, CPO-12)
  (6810, 'cpo_policy_row_status', 'draft_contested', 'Draft or contested rule awaiting CPO ratification', 6810, true),
  (6820, 'cpo_policy_row_status', 'ratified_active', 'Ratified active deterministic scoring rule', 6820, true),
  (6830, 'cpo_policy_row_status', 'inactive_paused', 'Temporarily paused policy rule', 6830, true),
  (6840, 'cpo_policy_row_status', 'superseded_version', 'Superseded by newer List 61 master_version', 6840, true),

  -- Place 69: Weekly Monday Digest Lifecycle (CPO-13)
  (6910, 'cpo_weekly_report_status', 'generated', '7-section Monday digest generated and persisted', 6910, true),
  (6920, 'cpo_weekly_report_status', 'slack_and_email_dispatched', 'Delivered to both Slack and leadership email', 6920, true),
  (6930, 'cpo_weekly_report_status', 'partial_dispatch_retryable', 'One channel delivered; failed channel queued for retry', 6930, true),
  (6940, 'cpo_weekly_report_status', 'dispatch_failed_stored_accessible', 'External dispatch failed; in-app report live', 6940, true),

  -- Place 74: CPO Issue Operational Lifecycle & Link Kinds (DMW-188..232)
  (7410, 'cpo_issue_status', 'open_awaiting_assignment', 'Open — awaiting executor assignment', 7410, true),
  (7420, 'cpo_issue_status', 'assigned_in_progress', 'Assigned — promised visit / repair in progress', 7420, true),
  (7430, 'cpo_issue_status', 'contained_awaiting_restoration', 'Active harm contained; BIS restoration cure running', 7430, true),
  (7440, 'cpo_issue_status', 'fix_recorded_awaits_confirmer', 'Camera repair proof uploaded; awaits site confirmation', 7440, true),
  (7450, 'cpo_issue_status', 'confirmer_accepted_awaits_central_fm', 'Site confirmer verified; awaits Central FM acceptance', 7450, true),
  (7460, 'cpo_issue_status', 'closed_accepted', 'Closed and accepted by Central FM', 7460, true),
  (7470, 'cpo_issue_status', 'reopened_failed_fix', 'Reopened after closure due to failed repair', 7470, true),
  (7480, 'cpo_issue_status', 'retired_store_permanently_closed', 'Retired cleanly after permanent store closure (1009)', 7480, true),
  (7491, 'cpo_issue_link_kind', 'failed_fix', 'Reopen failed-fix link on reopened issue (DMW-188)', 7491, true),
  (7492, 'cpo_issue_link_kind', 'recurrence_30d', 'Same site+asset/component fault within 30d of close (DMW-232)', 7492, true),
  (7493, 'cpo_issue_link_kind', 'sos_walk_sibling', 'Spawned together from a 10-category SOS walk (CPO-04)', 7493, true),
  (7494, 'cpo_issue_link_kind', 'twin_filing_dedupe', 'Inbound helpdesk twin linked within 2h window', 7494, true),

  -- Extensions in Places 90, 93, 97, 98, 99
  (9026, 'role', 'Facility Floor Reporter', 'Signed-in lab/office/hub/ServiceHub floor staff raising & confirming site faults (R08)', 9026, true),
  (9369, 'document_kind', 'CPO Policy Matrix or Taxonomy workbook', 'Versioned List 61 Policy Matrix or List 63 Taxonomy Excel/CSV', 9369, true),
  (9380, 'document_kind', 'CPO Repair & BOQ Ceiling Rate Card', 'Commercial List 62 Repair & BOQ Ceiling Rate Card Excel/CSV', 9380, true),
  (9755, 'master_kind', 'Master: CPO Severity & Entitlement Policy Matrix', 'Versioned List 61 policy rules (s_ml_61)', 9755, true),
  (9756, 'master_kind', 'Master: CPO Repair & BOQ Ceiling Rate Card', 'Commercial List 62 repair & BOQ ceiling rates (s_ml_62)', 9756, true),
  (9757, 'master_kind', 'Master: CPO Ticketing Taxonomy', 'Versioned List 63 Trade x Component x Fault spine (s_ml_63)', 9757, true),
  (9790, 'finance_handoff_kind', 'Finance handoff: CPO repair bill', 'Verified CPO repair invoice passed to Finance tracker (5760)', 9790, true),
  (9858, 'ai_feature_kind', 'Map unmatched Excel/CSV layout to canonical schema', 'Two-track workbook header fallback (DM-W457; idempotent ON CONFLICT)', 9858, true),
  (9859, 'ai_feature_kind', 'Classify legacy osTicket free-text ticket', 'Worker-only Bedrock India Haiku classification of 4640 tickets', 9859, true),
  (9860, 'ai_feature_kind', 'Parse CPO repair invoice PDF/image', 'Worker-only Bedrock India Haiku extraction of repair bills', 9860, true),
  (9942, 'audit_event_type', 'Event: CPO issue created or triaged', 'Facility issue created, linked as duplicate, or triaged', 9942, true),
  (9943, 'audit_event_type', 'Event: CPO issue transition, escalation, or reopen', 'Promised visit, missed-promise escalation, contain, proof, confirm, close, or reopen', 9943, true),
  (9944, 'audit_event_type', 'Event: CPO issue cost, PO link, or ceiling decision', 'Repair bill parsed, linked to Upkeep PO, approved/refused, or handed to Finance', 9944, true),
  (9945, 'audit_event_type', 'Event: CPO policy matrix version or ratification', 'List 61 Policy Matrix uploaded or rule ratified by CPO', 9945, true),
  (9946, 'audit_event_type', 'Event: CPO repair rate card version published', 'List 62 Repair & BOQ Ceiling Rate Card confirmed', 9946, true),
  (9947, 'audit_event_type', 'Event: CPO taxonomy proposal or List 63 updated', 'Taxonomy proposal approved/merged/rejected or List 63 confirmed', 9947, true),
  (9948, 'audit_event_type', 'Event: CPO weekly digest generated or dispatched', 'Monday 7-section facility health report generated or sent', 9948, true),
  (9949, 'audit_event_type', 'Event: osTicket control-plane or ticket sync', 'tvastar-control.php schema push, rollback, or ticket sync', 9949, true)
ON CONFLICT (code) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 2. Deterministic state_transition graph (same-place E1a enforced; C01 guards)
-- -----------------------------------------------------------------------------
INSERT INTO state_transition (from_code, to_code, guard_key, allowed_role_codes)
VALUES
  -- 74xx cpo_issue
  (0,    7410, NULL,                               ARRAY[9012,9013,9014,9016,9023,9026]::smallint[]),
  (7410, 7420, NULL,                               ARRAY[9012,9013,9016,9023]::smallint[]),
  (7410, 7480, 'cpo_store_closed_past_undo',       ARRAY[9013,9023]::smallint[]),
  (7420, 7430, 'cpo_camera_proof_required',        ARRAY[9012,9013,9019,9021]::smallint[]),
  (7420, 7440, 'cpo_camera_proof_required',        ARRAY[9012,9013,9019,9021]::smallint[]),
  (7420, 7480, 'cpo_store_closed_past_undo',       ARRAY[9013,9023]::smallint[]),
  (7430, 7440, 'cpo_bis_cure_restoration_floor',   ARRAY[9012,9013,9019,9021]::smallint[]),
  (7430, 7480, 'cpo_store_closed_past_undo',       ARRAY[9013,9023]::smallint[]),
  (7440, 7450, 'cpo_site_confirmer_or_reporter',   ARRAY[9012,9013,9014,9026]::smallint[]),
  (7440, 7420, 'cpo_refuse_reason_min_5',          ARRAY[9012,9013,9014,9026]::smallint[]),
  (7440, 7480, 'cpo_store_closed_past_undo',       ARRAY[9013,9023]::smallint[]),
  (7450, 7460, NULL,                               ARRAY[9013,9016]::smallint[]),
  (7450, 7420, 'cpo_rework_reason_min_10',         ARRAY[9013,9016]::smallint[]),
  (7450, 7480, 'cpo_store_closed_past_undo',       ARRAY[9013,9023]::smallint[]),
  (7460, 7470, 'cpo_reopen_fresh_proof',           ARRAY[9013,9014,9016,9026]::smallint[]),
  (7470, 7430, 'cpo_camera_proof_required',        ARRAY[9012,9013,9019,9021]::smallint[]),
  (7470, 7440, 'cpo_reopen_fresh_proof',           ARRAY[9012,9013,9019,9021]::smallint[]),
  (7470, 7480, 'cpo_store_closed_past_undo',       ARRAY[9013,9023]::smallint[]),

  -- 58xx cpo_ticket triage
  (0,    5850, NULL,                               ARRAY[9012,9013,9014,9016,9023,9026]::smallint[]),
  (0,    5820, NULL,                               ARRAY[9023]::smallint[]),
  (0,    5830, NULL,                               ARRAY[9023]::smallint[]),
  (5850, 5810, NULL,                               ARRAY[9023]::smallint[]),
  (5820, 5810, NULL,                               ARRAY[9013,9020,9023]::smallint[]),
  (5820, 5830, NULL,                               ARRAY[9023]::smallint[]),
  (5820, 5840, NULL,                               ARRAY[9023]::smallint[]),
  (5830, 5810, NULL,                               ARRAY[9013,9016,9020]::smallint[]),
  (5830, 5820, NULL,                               ARRAY[9013,9016,9020]::smallint[]),
  (5840, 5820, NULL,                               ARRAY[9013,9016,9020]::smallint[]),

  -- 57xx cpo_issue_cost
  (0,    5710, NULL,                               ARRAY[9008,9009,9010,9012,9013,9015,9016,9019,9021,9023]::smallint[]),
  (0,    5720, NULL,                               ARRAY[9008,9009,9010,9012,9013,9015,9016,9019,9021,9023]::smallint[]),
  (0,    5730, NULL,                               ARRAY[9008,9009,9010,9012,9013,9015,9016,9019,9021,9023]::smallint[]),
  (0,    5750, NULL,                               ARRAY[9008,9009,9010,9012,9013,9015,9016]::smallint[]),
  (5710, 5720, NULL,                               ARRAY[9008,9009,9010,9012,9013,9015,9016,9023]::smallint[]),
  (5710, 5730, NULL,                               ARRAY[9008,9009,9010,9012,9013,9015,9016,9023]::smallint[]),
  (5710, 5770, NULL,                               ARRAY[9008,9009,9010,9012,9013,9015,9016,9023]::smallint[]),
  (5730, 5740, 'cpo_over_ceiling_decision_reason', ARRAY[9003,9009,9015,9016]::smallint[]),
  (5730, 5770, 'cpo_over_ceiling_decision_reason', ARRAY[9003,9009,9015,9016,9023]::smallint[]),
  (5720, 5760, NULL,                               ARRAY[9010,9015]::smallint[]),
  (5720, 5770, NULL,                               ARRAY[9010,9013,9015,9016]::smallint[]),
  (5740, 5760, NULL,                               ARRAY[9010,9015]::smallint[]),
  (5740, 5770, NULL,                               ARRAY[9010,9013,9015,9016]::smallint[]),
  (5750, 5770, NULL,                               ARRAY[9008,9009,9010,9013,9015,9016]::smallint[]),

  -- 67xx cpo_taxonomy_proposal
  (0,    6710, NULL,                               ARRAY[9012,9013,9016,9020,9023]::smallint[]),
  (6710, 6720, NULL,                               ARRAY[9013,9016,9020]::smallint[]),
  (6710, 6730, NULL,                               ARRAY[9013,9016,9020]::smallint[]),
  (6710, 6740, NULL,                               ARRAY[9013,9016,9020]::smallint[]),

  -- 68xx cpo_policy_matrix_row
  (0,    6810, NULL,                               ARRAY[9013,9016,9023]::smallint[]),
  (0,    6820, NULL,                               ARRAY[9016,9023]::smallint[]),
  (6810, 6820, NULL,                               ARRAY[9016]::smallint[]),
  (6810, 6830, NULL,                               ARRAY[9016]::smallint[]),
  (6820, 6830, NULL,                               ARRAY[9016]::smallint[]),
  (6820, 6840, NULL,                               ARRAY[9016,9023]::smallint[]),
  (6830, 6820, NULL,                               ARRAY[9016]::smallint[]),
  (6830, 6840, NULL,                               ARRAY[9016,9023]::smallint[]),

  -- 69xx cpo_weekly_report
  (0,    6910, NULL,                               ARRAY[9013,9016,9023]::smallint[]),
  (6910, 6920, NULL,                               ARRAY[9013,9016,9023]::smallint[]),
  (6910, 6930, NULL,                               ARRAY[9013,9016,9023]::smallint[]),
  (6910, 6940, NULL,                               ARRAY[9013,9016,9023]::smallint[]),
  (6930, 6920, NULL,                               ARRAY[9013,9016,9023]::smallint[]),
  (6930, 6940, NULL,                               ARRAY[9013,9016,9023]::smallint[]),
  (6940, 6920, NULL,                               ARRAY[9013,9016,9023]::smallint[]),
  (6940, 6930, NULL,                               ARRAY[9013,9016,9023]::smallint[])
ON CONFLICT (from_code, to_code) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 3. DB-driven role_policy: add 9026 reporter & grant CPO screens/actions (DMW-459)
-- -----------------------------------------------------------------------------
INSERT INTO role_policy (
  role_code, scope_kind_code, commercial_allowed, settings_keeper,
  allowed_screens, allowed_actions, extra_fields_json
)
VALUES (
  9026, 9884, false, false,
  ARRAY['s_tasks','s_store','s_cpo_intake','s_cpo_sos_checklist','s_cpo_my_tickets','s_cpo_ticket_detail','s_cpo_adoption_flyer','s_profile'],
  ARRAY['cpo.issue.create','cpo.issue.sos_walk','cpo.issue.escalate_promise','cpo.issue.confirm_fix','cpo.issue.reopen'],
  '{"label":"Facility Floor Reporter"}'::jsonb
)
ON CONFLICT (role_code) DO NOTHING;

-- Helper to append distinct screen/action tokens cleanly
CREATE OR REPLACE FUNCTION _tmp_grant_role_tokens(
  p_roles SMALLINT[],
  p_screens TEXT[],
  p_actions TEXT[]
) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  UPDATE role_policy
     SET allowed_screens = (
           SELECT COALESCE(array_agg(DISTINCT s ORDER BY s), '{}'::text[])
             FROM unnest(allowed_screens || p_screens) AS s
         ),
         allowed_actions = (
           SELECT COALESCE(array_agg(DISTINCT a ORDER BY a), '{}'::text[])
             FROM unnest(allowed_actions || p_actions) AS a
         ),
         version = version + 1,
         updated_at = now()
   WHERE role_code = ANY(p_roles);
END $$;

-- Store Manager (9014): intake, SOS, my issues, dossier (commercial stripped), flyer
SELECT _tmp_grant_role_tokens(
  ARRAY[9014]::smallint[],
  ARRAY['s_cpo_intake','s_cpo_sos_checklist','s_cpo_my_tickets','s_cpo_ticket_detail','s_cpo_adoption_flyer'],
  ARRAY['cpo.issue.create','cpo.issue.sos_walk','cpo.issue.escalate_promise','cpo.issue.confirm_fix','cpo.issue.reopen']
);

-- City FM (9012): intake, SOS, cockpit, dossier, SLA/health/cost TCO (upkeep.cost.read per DMW-185, zero s_ml_62)
SELECT _tmp_grant_role_tokens(
  ARRAY[9012]::smallint[],
  ARRAY['s_cpo_intake','s_cpo_sos_checklist','s_cpo_my_tickets','s_cpo_cockpit','s_cpo_ticket_detail','s_cpo_analytics','s_cpo_cost_tco','s_cpo_health_matrix','s_cpo_adoption_flyer'],
  ARRAY['cpo.issue.create','cpo.issue.sos_walk','cpo.issue.assign','cpo.issue.promise_visit','cpo.issue.mark_contained','cpo.issue.record_proof','cpo.issue.confirm_fix','cpo.issue.promote_ch7','cpo.cost.upload','upkeep.cost.read']
);

-- Central FM (9013): full cockpit, batch close, governance, studio, List 61 upload, List 63 keeper, upkeep.cost.read (DMW-186)
SELECT _tmp_grant_role_tokens(
  ARRAY[9013]::smallint[],
  ARRAY['s_cpo_intake','s_cpo_sos_checklist','s_cpo_my_tickets','s_cpo_cockpit','s_cpo_ticket_detail','s_cpo_analytics','s_cpo_cost_tco','s_cpo_health_matrix','s_cpo_weekly_digest','s_cpo_policy_admin','s_cpo_osticket_studio','s_ml_61','s_ml_63','s_cpo_adoption_flyer'],
  ARRAY['cpo.issue.create','cpo.issue.sos_walk','cpo.issue.assign','cpo.issue.promise_visit','cpo.issue.mark_contained','cpo.issue.record_proof','cpo.issue.confirm_fix','cpo.issue.accept_close','cpo.issue.reopen','cpo.issue.promote_ch7','cpo.issue.override','cpo.retention.hold','cpo.cost.upload','cpo.cost.link_po','cpo.governance.manage','cpo.osticket.studio','cpo.digest.resend','upkeep.cost.read']
);

-- VP of Projects / CPO (9016): sole List 61 keeper & ratifier + full cockpit/analytics/ceiling/studio
SELECT _tmp_grant_role_tokens(
  ARRAY[9016]::smallint[],
  ARRAY['s_cpo_intake','s_cpo_sos_checklist','s_cpo_my_tickets','s_cpo_cockpit','s_cpo_ticket_detail','s_cpo_analytics','s_cpo_cost_tco','s_cpo_health_matrix','s_cpo_weekly_digest','s_cpo_policy_admin','s_cpo_osticket_studio','s_ml_61','s_ml_62','s_ml_63','s_cpo_adoption_flyer'],
  ARRAY['cpo.issue.create','cpo.issue.assign','cpo.issue.accept_close','cpo.issue.reopen','cpo.issue.override','cpo.retention.hold','cpo.cost.upload','cpo.cost.link_po','cpo.cost.decide_ceiling','cpo.policy.ratify','cpo.governance.manage','cpo.osticket.studio','cpo.digest.resend','upkeep.cost.read']
);

-- Project Head (9003): analytics, dossier, override, co-approve over-ceiling (never ratifies List 61)
SELECT _tmp_grant_role_tokens(
  ARRAY[9003]::smallint[],
  ARRAY['s_cpo_cockpit','s_cpo_ticket_detail','s_cpo_analytics','s_cpo_cost_tco','s_cpo_health_matrix','s_cpo_weekly_digest','s_cpo_adoption_flyer'],
  ARRAY['cpo.issue.override','cpo.cost.decide_ceiling','upkeep.cost.read']
);

-- Retail Head (9005), City Head (9004), VP Retail (9024): strictly read-only SLA, Health Matrix & Scorecards (zero cost/write)
SELECT _tmp_grant_role_tokens(
  ARRAY[9004, 9005, 9024]::smallint[],
  ARRAY['s_cpo_analytics','s_cpo_health_matrix','s_cpo_weekly_digest','s_cpo_adoption_flyer'],
  ARRAY[]::text[]
);

-- Procurement (9008, 9009): List 62 keeper + PO link + 9009 ceiling approval
SELECT _tmp_grant_role_tokens(
  ARRAY[9008]::smallint[],
  ARRAY['s_cpo_ticket_detail','s_cpo_cost_tco','s_ml_62'],
  ARRAY['cpo.cost.upload','cpo.cost.link_po','upkeep.cost.read']
);
SELECT _tmp_grant_role_tokens(
  ARRAY[9009]::smallint[],
  ARRAY['s_cpo_ticket_detail','s_cpo_cost_tco','s_ml_62'],
  ARRAY['cpo.cost.upload','cpo.cost.link_po','cpo.cost.decide_ceiling','upkeep.cost.read']
);

-- Finance (9010) & CFO (9015): sole writers of 5760 Finance handoff + CFO ceiling approval
SELECT _tmp_grant_role_tokens(
  ARRAY[9010]::smallint[],
  ARRAY['s_cpo_ticket_detail','s_cpo_cost_tco','s_ml_62'],
  ARRAY['cpo.cost.link_po','cpo.cost.handoff_finance','upkeep.cost.read']
);
SELECT _tmp_grant_role_tokens(
  ARRAY[9015, 9017]::smallint[],
  ARRAY['s_cpo_ticket_detail','s_cpo_analytics','s_cpo_cost_tco','s_cpo_health_matrix','s_cpo_weekly_digest','s_ml_62'],
  ARRAY['cpo.cost.decide_ceiling','cpo.cost.handoff_finance','upkeep.cost.read']
);

-- Repair Vendors (9019, 9021): assigned dossier proof + own invoice upload
SELECT _tmp_grant_role_tokens(
  ARRAY[9019, 9021]::smallint[],
  ARRAY['s_cpo_ticket_detail'],
  ARRAY['cpo.issue.promise_visit','cpo.issue.mark_contained','cpo.issue.record_proof','cpo.cost.upload']
);

-- Tool Admin (9020): site-kind confirm, 5830/5840 drain & osTicket Studio (zero commercial access)
SELECT _tmp_grant_role_tokens(
  ARRAY[9020]::smallint[],
  ARRAY['s_cpo_policy_admin','s_cpo_osticket_studio'],
  ARRAY['cpo.governance.manage','cpo.osticket.studio']
);

DROP FUNCTION _tmp_grant_role_tokens(SMALLINT[], TEXT[], TEXT[]);

-- -----------------------------------------------------------------------------
-- 4. Widen existing tvastar constraints & extend store / fm_action_item
-- -----------------------------------------------------------------------------
ALTER TABLE store
  ADD COLUMN IF NOT EXISTS site_kind_code SMALLINT NOT NULL DEFAULT 4710
    REFERENCES state_codes(code) CHECK (site_kind_code BETWEEN 4710 AND 4740),
  ADD COLUMN IF NOT EXISTS site_kind_has_conflict BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS site_kind_confirmed_by BIGINT REFERENCES app_user(id),
  ADD COLUMN IF NOT EXISTS site_kind_confirmed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS site_kind_conflict_rationale TEXT;

DO $$
DECLARE
  r RECORD;
BEGIN
  -- Widen master_version.kind_code to include 9755, 9756, 9757
  FOR r IN
    SELECT conname FROM pg_constraint
     WHERE conrelid = 'tvastar.master_version'::regclass
       AND contype = 'c'
       AND pg_get_constraintdef(oid) LIKE '%9750%'
  LOOP
    EXECUTE format('ALTER TABLE tvastar.master_version DROP CONSTRAINT %I', r.conname);
  END LOOP;

  -- Widen parsed_document & file_policy_row document_kind_code to include 9380
  FOR r IN
    SELECT conname FROM pg_constraint
     WHERE conrelid = 'tvastar.parsed_document'::regclass
       AND contype = 'c'
       AND pg_get_constraintdef(oid) LIKE '%9379%'
  LOOP
    EXECUTE format('ALTER TABLE tvastar.parsed_document DROP CONSTRAINT %I', r.conname);
  END LOOP;

  FOR r IN
    SELECT conname FROM pg_constraint
     WHERE conrelid = 'tvastar.file_policy_row'::regclass
       AND contype = 'c'
       AND pg_get_constraintdef(oid) LIKE '%9379%'
  LOOP
    EXECUTE format('ALTER TABLE tvastar.file_policy_row DROP CONSTRAINT %I', r.conname);
  END LOOP;

  -- Widen always-commercial checks on file_blob, file_upload_session, parsed_document to include 9380
  FOR r IN
    SELECT conrelid::regclass AS tbl, conname FROM pg_constraint
     WHERE conrelid IN ('tvastar.file_blob'::regclass, 'tvastar.file_upload_session'::regclass, 'tvastar.parsed_document'::regclass)
       AND contype = 'c'
       AND pg_get_constraintdef(oid) LIKE '%9345%'
  LOOP
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', r.tbl, r.conname);
  END LOOP;

  -- Widen finance_tracker_handoff.handoff_kind_code to include 9790
  FOR r IN
    SELECT conname FROM pg_constraint
     WHERE conrelid = 'tvastar.finance_tracker_handoff'::regclass
       AND contype = 'c'
       AND pg_get_constraintdef(oid) LIKE '%9797%'
  LOOP
    EXECUTE format('ALTER TABLE tvastar.finance_tracker_handoff DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE master_version
  ADD CONSTRAINT master_version_kind_code_cpo_chk
  CHECK (
    kind_code BETWEEN 9701 AND 9730
    OR kind_code BETWEEN 9733 AND 9735
    OR kind_code IN (9738, 9739, 9740, 9745, 9750, 9755, 9756, 9757)
  );

ALTER TABLE parsed_document
  ADD CONSTRAINT parsed_document_kind_code_cpo_chk
  CHECK (document_kind_code BETWEEN 9311 AND 9380),
  ADD CONSTRAINT parsed_document_commercial_kinds_cpo_chk
  CHECK (document_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345, 9380) OR is_commercial = true);

ALTER TABLE file_policy_row
  ADD CONSTRAINT file_policy_row_kind_code_cpo_chk
  CHECK (document_kind_code BETWEEN 9311 AND 9380);

ALTER TABLE file_blob
  ADD CONSTRAINT file_blob_commercial_kinds_cpo_chk
  CHECK (artifact_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345, 9380) OR is_commercial = true);

ALTER TABLE file_upload_session
  ADD CONSTRAINT file_upload_session_commercial_kinds_cpo_chk
  CHECK (artifact_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345, 9380) OR is_commercial = true);

ALTER TABLE finance_tracker_handoff
  ADD CONSTRAINT finance_tracker_handoff_kind_cpo_chk
  CHECK (handoff_kind_code IN (9790, 9797, 9798, 9799));

-- Harden file_blob_scope & parsed_document_scope so 9380 cannot pass the non-commercial arm
DROP POLICY IF EXISTS file_blob_scope ON file_blob;
CREATE POLICY file_blob_scope ON file_blob FOR ALL
  USING (
    (NOT is_commercial
     AND artifact_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345, 9380)
     AND (
       (store_id IS NOT NULL AND app_can_see_store(store_id))
       OR (store_id IS NULL AND (app_scope_all() OR app_settings_keeper() OR (app_has_role(9018::smallint) AND artifact_kind_code = 9342)))
     ))
    OR (is_commercial AND (
      (app_commercial_allowed() AND (
        app_scope_all()
        OR (store_id IS NOT NULL AND store_id = ANY (app_store_ids()))
        OR (store_id IS NULL AND city_id IS NOT NULL AND (
          city_id = ANY (app_city_ids())
          OR EXISTS (SELECT 1 FROM city c WHERE c.id = file_blob.city_id AND c.zone_id IS NOT NULL AND c.zone_id = ANY (app_zone_ids()))
          OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = file_blob.city_id AND s.id = ANY (app_store_ids()))
        ))
      ))
      OR (app_vendor_id() IS NOT NULL AND NOT app_has_role(9018::smallint) AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids()))
    ))
  )
  WITH CHECK (
    (NOT is_commercial
     AND artifact_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345, 9380)
     AND (
       (store_id IS NOT NULL AND app_can_see_store(store_id))
       OR (store_id IS NULL AND (app_scope_all() OR app_settings_keeper() OR (app_has_role(9018::smallint) AND artifact_kind_code = 9342)))
     ))
    OR (is_commercial AND (
      (app_commercial_allowed() AND (
        app_scope_all()
        OR (store_id IS NOT NULL AND store_id = ANY (app_store_ids()))
        OR (store_id IS NULL AND city_id IS NOT NULL AND (
          city_id = ANY (app_city_ids())
          OR EXISTS (SELECT 1 FROM city c WHERE c.id = file_blob.city_id AND c.zone_id IS NOT NULL AND c.zone_id = ANY (app_zone_ids()))
          OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = file_blob.city_id AND s.id = ANY (app_store_ids()))
        ))
      ))
      OR (app_vendor_id() IS NOT NULL AND NOT app_has_role(9018::smallint) AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids()))
    ))
  );

DROP POLICY IF EXISTS parsed_document_scope ON parsed_document;
CREATE POLICY parsed_document_scope ON parsed_document FOR ALL
  USING (
    (NOT is_commercial
     AND document_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345, 9380)
     AND (
       (store_id IS NOT NULL AND app_can_see_store(store_id))
       OR (store_id IS NULL AND (app_scope_all() OR app_settings_keeper() OR (app_has_role(9018::smallint) AND document_kind_code = 9342)))
     ))
    OR (is_commercial AND (
      (app_commercial_allowed() AND (
        app_scope_all()
        OR (store_id IS NOT NULL AND store_id = ANY (app_store_ids()))
        OR (store_id IS NULL AND city_id IS NOT NULL AND (
          city_id = ANY (app_city_ids())
          OR EXISTS (SELECT 1 FROM city c WHERE c.id = parsed_document.city_id AND c.zone_id IS NOT NULL AND c.zone_id = ANY (app_zone_ids()))
          OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = parsed_document.city_id AND s.id = ANY (app_store_ids()))
        ))
      ))
      OR (app_vendor_id() IS NOT NULL AND NOT app_has_role(9018::smallint) AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids()))
    ))
  )
  WITH CHECK (
    (NOT is_commercial
     AND document_kind_code NOT IN (9311, 9313, 9319, 9320, 9321, 9322, 9333, 9345, 9380)
     AND (
       (store_id IS NOT NULL AND app_can_see_store(store_id))
       OR (store_id IS NULL AND (app_scope_all() OR app_settings_keeper() OR (app_has_role(9018::smallint) AND document_kind_code = 9342)))
     ))
    OR (is_commercial AND (
      (app_commercial_allowed() AND (
        app_scope_all()
        OR (store_id IS NOT NULL AND store_id = ANY (app_store_ids()))
        OR (store_id IS NULL AND city_id IS NOT NULL AND (
          city_id = ANY (app_city_ids())
          OR EXISTS (SELECT 1 FROM city c WHERE c.id = parsed_document.city_id AND c.zone_id IS NOT NULL AND c.zone_id = ANY (app_zone_ids()))
          OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = parsed_document.city_id AND s.id = ANY (app_store_ids()))
        ))
      ))
      OR (app_vendor_id() IS NOT NULL AND NOT app_has_role(9018::smallint) AND vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids()))
    ))
  );

-- -----------------------------------------------------------------------------
-- 5. Create 15 CPO Ticketing, Policy, Rate-Card, Digest & osTicket Tables
-- -----------------------------------------------------------------------------

-- 5.1 Taxonomy Component (List 63 / 9757)
CREATE TABLE cpo_component (
  id                       BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id        BIGINT      NOT NULL REFERENCES master_version(id),
  trade_code               SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (trade_code BETWEEN 3710 AND 3790),
  component_name           TEXT        NOT NULL CHECK (
    char_length(btrim(component_name)) BETWEEN 2 AND 160
    AND lower(btrim(component_name)) NOT IN ('other','others','general','miscellaneous','misc','unclassified','unknown','na','n/a')
  ),
  boq_package_code         SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (boq_package_code BETWEEN 9151 AND 9159),
  build_po_type_code       SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (build_po_type_code BETWEEN 9101 AND 9149 AND build_po_type_code <> 9112),
  upkeep_po_type_code      SMALLINT    NOT NULL DEFAULT 9111 REFERENCES state_codes(code) CHECK (upkeep_po_type_code = 9111),
  asset_category_code      SMALLINT    REFERENCES state_codes(code) CHECK (asset_category_code IS NULL OR asset_category_code BETWEEN 9581 AND 9590),
  default_zone_3d_code     SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (default_zone_3d_code BETWEEN 3610 AND 3670),
  catalogue_code_prefix    TEXT,
  default_affected_code    SMALLINT    REFERENCES state_codes(code) CHECK (default_affected_code IS NULL OR default_affected_code BETWEEN 5910 AND 5925),
  site_exclusion_mask      SMALLINT    NOT NULL DEFAULT 0 CHECK (site_exclusion_mask BETWEEN 0 AND 15),
  checks_dlp_retention     BOOLEAN     NOT NULL DEFAULT false,
  checks_asset_warranty    BOOLEAN     NOT NULL DEFAULT false,
  active                   BOOLEAN     NOT NULL DEFAULT true,
  retired_in_version_id    BIGINT      REFERENCES master_version(id),
  extra_fields_json        JSONB       NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'),
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  version                  INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);

CREATE UNIQUE INDEX cpo_component_active_trade_name_uidx
  ON cpo_component (trade_code, lower(btrim(component_name)))
  WHERE active = true;

-- 5.2 Taxonomy Fault (List 63 / 9757)
CREATE TABLE cpo_fault (
  id                       BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id        BIGINT      NOT NULL REFERENCES master_version(id),
  fault_name               TEXT        NOT NULL CHECK (
    char_length(btrim(fault_name)) BETWEEN 2 AND 120
    AND lower(btrim(fault_name)) NOT IN ('other','others','general','miscellaneous','misc','unclassified','unknown','na','n/a')
  ),
  requires_location_prompt BOOLEAN     NOT NULL DEFAULT false,
  is_service_only          BOOLEAN     NOT NULL DEFAULT false,
  active                   BOOLEAN     NOT NULL DEFAULT true,
  retired_in_version_id    BIGINT      REFERENCES master_version(id),
  extra_fields_json        JSONB       NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'),
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  version                  INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);

CREATE UNIQUE INDEX cpo_fault_active_name_uidx
  ON cpo_fault (lower(btrim(fault_name)))
  WHERE active = true;

-- 5.3 Policy Matrix Row (List 61 / 9755)
CREATE TABLE cpo_policy_matrix_row (
  id                           BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id            BIGINT      NOT NULL REFERENCES master_version(id),
  rule_code                    TEXT        NOT NULL CHECK (char_length(btrim(rule_code)) BETWEEN 3 AND 40),
  site_kind_code               SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (site_kind_code BETWEEN 4710 AND 4740),
  hub_fallback_site_kind_code  SMALLINT    REFERENCES state_codes(code) CHECK (hub_fallback_site_kind_code IS NULL OR hub_fallback_site_kind_code IN (4710, 4720, 4730)),
  trade_code                   SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (trade_code BETWEEN 3710 AND 3790),
  component_id                 BIGINT      NOT NULL REFERENCES cpo_component(id),
  fault_id                     BIGINT      REFERENCES cpo_fault(id),
  affected_code                SMALLINT    REFERENCES state_codes(code) CHECK (affected_code IS NULL OR affected_code BETWEEN 5910 AND 5925),
  extent_code                  SMALLINT    REFERENCES state_codes(code) CHECK (extent_code IS NULL OR extent_code BETWEEN 5981 AND 5983),
  severity_code                SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (severity_code BETWEEN 4810 AND 4850),
  entitlement_band_code        SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (entitlement_band_code BETWEEN 4910 AND 4950),
  containment_hours            INTEGER     NOT NULL CHECK (containment_hours > 0),
  restoration_hours            INTEGER     CHECK (restoration_hours IS NULL OR restoration_hours >= containment_hours),
  bis_standard_ref             TEXT,
  is_physics_override          BOOLEAN     NOT NULL DEFAULT false,
  status_code                  SMALLINT    NOT NULL DEFAULT 6820 REFERENCES state_codes(code) CHECK (status_code BETWEEN 6810 AND 6840),
  ratified_by                  BIGINT      REFERENCES app_user(id),
  ratified_at                  TIMESTAMPTZ,
  rationale                    TEXT,
  extra_fields_json            JSONB       NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'),
  created_at                   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (master_version_id, rule_code),
  CHECK (
    is_physics_override = true
    OR (entitlement_band_code = 4910 AND containment_hours = 8)
    OR (entitlement_band_code = 4920 AND containment_hours = 24)
    OR (entitlement_band_code = 4930 AND containment_hours = 72)
    OR (entitlement_band_code = 4940 AND containment_hours = 168)
    OR (entitlement_band_code = 4950 AND containment_hours = 336)
  )
);

CREATE INDEX cpo_policy_matrix_lookup_idx
  ON cpo_policy_matrix_row (master_version_id, site_kind_code, component_id, status_code);

-- 5.4 Repair & BOQ Ceiling Rate Card Row (List 62 / 9756 — Commercial FORCE RLS)
CREATE TABLE cpo_repair_rate_card_row (
  id                  BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  master_version_id   BIGINT      NOT NULL REFERENCES master_version(id),
  rate_code           TEXT        NOT NULL CHECK (char_length(btrim(rate_code)) BETWEEN 3 AND 40),
  city_id             BIGINT      REFERENCES city(id),
  vendor_company_id   BIGINT      REFERENCES vendor_company(id),
  trade_code          SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (trade_code BETWEEN 3710 AND 3790),
  component_id        BIGINT      NOT NULL REFERENCES cpo_component(id),
  fault_id            BIGINT      NOT NULL REFERENCES cpo_fault(id),
  fault_subtype       TEXT        NOT NULL DEFAULT '',
  unit_code           SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (unit_code BETWEEN 9161 AND 9174),
  repair_rate_paise   BIGINT      CHECK (repair_rate_paise IS NULL OR repair_rate_paise > 0),
  boq_ceiling_paise   BIGINT      CHECK (boq_ceiling_paise IS NULL OR boq_ceiling_paise > 0),
  currency_code       CHAR(3)     NOT NULL DEFAULT 'INR',
  tax_bp              INTEGER     NOT NULL DEFAULT 1800 CHECK (tax_bp BETWEEN 0 AND 10000),
  is_plausible        BOOLEAN     NOT NULL DEFAULT true,
  extra_fields_json   JSONB       NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX cpo_repair_rate_card_unique_scope_uidx
  ON cpo_repair_rate_card_row (
    master_version_id,
    COALESCE(city_id, 0),
    COALESCE(vendor_company_id, 0),
    component_id,
    fault_id,
    unit_code,
    fault_subtype
  );

-- 5.5 CPO Ticket (External osTicket Container & Tvastar-First Outbox)
CREATE TABLE cpo_ticket (
  id                       BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  osticket_number          TEXT        UNIQUE,
  idempotency_key          UUID        NOT NULL UNIQUE,
  store_id                 BIGINT      REFERENCES store(id),
  triage_state_code        SMALLINT    NOT NULL DEFAULT 5850 REFERENCES state_codes(code) CHECK (triage_state_code BETWEEN 5810 AND 5850),
  triage_state_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_historical_backfill   BOOLEAN     NOT NULL DEFAULT false,
  reporter_user_id         BIGINT      REFERENCES app_user(id),
  reporter_email_ci        TEXT        CHECK (reporter_email_ci IS NULL OR reporter_email_ci = lower(btrim(reporter_email_ci))),
  subject                  TEXT        NOT NULL CHECK (char_length(btrim(subject)) BETWEEN 1 AND 300),
  thread_sanitized_html    TEXT        NOT NULL DEFAULT '',
  thread_sha256            CHAR(64)    CHECK (thread_sha256 IS NULL OR thread_sha256 ~ '^[0-9a-f]{64}$'),
  classify_failure_count   SMALLINT    NOT NULL DEFAULT 0 CHECK (classify_failure_count >= 0),
  outbox_attempt_count     SMALLINT    NOT NULL DEFAULT 0 CHECK (outbox_attempt_count >= 0),
  outbox_next_retry_at     TIMESTAMPTZ,
  outbox_last_error_text   TEXT,
  osticket_created_at      TIMESTAMPTZ,
  osticket_updated_at      TIMESTAMPTZ,
  osticket_closed_at       TIMESTAMPTZ,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  version                  INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK (store_id IS NOT NULL OR triage_state_code IN (5820, 5830, 5840))
);

CREATE INDEX cpo_ticket_triage_queue_idx
  ON cpo_ticket (triage_state_code, triage_state_at)
  WHERE triage_state_code IN (5820, 5830, 5840, 5850);

-- 5.6 Taxonomy Proposal (CPO-12)
CREATE TABLE cpo_taxonomy_proposal (
  id                       BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  proposed_trade_code      SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (proposed_trade_code BETWEEN 3710 AND 3790),
  proposed_name            TEXT        NOT NULL CHECK (
    char_length(btrim(proposed_name)) BETWEEN 2 AND 160
    AND lower(btrim(proposed_name)) NOT IN ('other','others','general','miscellaneous','misc','unclassified','unknown')
  ),
  rationale                TEXT        NOT NULL DEFAULT '',
  source_ticket_id         BIGINT      REFERENCES cpo_ticket(id),
  proposed_by              BIGINT      REFERENCES app_user(id),
  status_code              SMALLINT    NOT NULL DEFAULT 6710 REFERENCES state_codes(code) CHECK (status_code BETWEEN 6710 AND 6740),
  minted_component_id      BIGINT      REFERENCES cpo_component(id),
  merged_into_component_id BIGINT      REFERENCES cpo_component(id),
  decided_by               BIGINT      REFERENCES app_user(id),
  decided_at               TIMESTAMPTZ,
  reason                   TEXT,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  version                  INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK ((status_code = 6710) = (decided_by IS NULL AND decided_at IS NULL)),
  CHECK (status_code <> 6720 OR minted_component_id IS NOT NULL),
  CHECK (status_code <> 6730 OR merged_into_component_id IS NOT NULL),
  CHECK (status_code <> 6740 OR (reason IS NOT NULL AND char_length(btrim(reason)) >= 5))
);

-- 5.7 CPO Issue (Primary Counting, Dual-Clock & Two-Step Closure Spine)
CREATE TABLE cpo_issue (
  id                          BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ticket_id                   BIGINT      NOT NULL REFERENCES cpo_ticket(id),
  ordinal                     SMALLINT    NOT NULL DEFAULT 0 CHECK (ordinal >= 0),
  store_id                    BIGINT      NOT NULL REFERENCES store(id),
  intake_source_code          SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (intake_source_code BETWEEN 4610 AND 4650),
  source_fm_action_id         BIGINT      REFERENCES fm_action_item(id),
  walkthrough_photo_pair_id   UUID        REFERENCES walkthrough_photo_pair(id),
  zone_3d_code                SMALLINT    REFERENCES state_codes(code) CHECK (zone_3d_code IS NULL OR zone_3d_code BETWEEN 3610 AND 3670),
  pin_x_bp                    SMALLINT    CHECK (pin_x_bp IS NULL OR pin_x_bp BETWEEN 0 AND 10000),
  pin_y_bp                    SMALLINT    CHECK (pin_y_bp IS NULL OR pin_y_bp BETWEEN 0 AND 10000),
  store_boq_line_id           BIGINT      REFERENCES store_boq_line(id),
  retention_record_id         BIGINT      REFERENCES retention_record(id),
  trade_code                  SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (trade_code BETWEEN 3710 AND 3790),
  component_id                BIGINT      NOT NULL REFERENCES cpo_component(id),
  fault_id                    BIGINT      NOT NULL REFERENCES cpo_fault(id),
  asset_id                    BIGINT      REFERENCES asset(id),
  affected_code               SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (affected_code BETWEEN 5910 AND 5925),
  extent_code                 SMALLINT    NOT NULL DEFAULT 5983 REFERENCES state_codes(code) CHECK (extent_code BETWEEN 5981 AND 5983),
  safety_risk                 BOOLEAN     NOT NULL DEFAULT false,
  needs_restoration           BOOLEAN     NOT NULL DEFAULT false,
  note_text                   TEXT        NOT NULL DEFAULT '' CHECK (char_length(note_text) <= 2000),
  photo_file_ids              UUID[]      NOT NULL DEFAULT '{}',
  evidence_span               TEXT,
  policy_master_version_id    BIGINT      NOT NULL REFERENCES master_version(id),
  winning_rule_id             BIGINT      REFERENCES cpo_policy_matrix_row(id),
  severity_code               SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (severity_code BETWEEN 4810 AND 4850),
  entitlement_band_code       SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (entitlement_band_code BETWEEN 4910 AND 4950),
  is_clock_ratified           BOOLEAN     NOT NULL DEFAULT true,
  containment_hours           INTEGER     CHECK (containment_hours IS NULL OR containment_hours > 0),
  sla_due_at                  TIMESTAMPTZ,
  containment_met_at          TIMESTAMPTZ,
  restoration_hours           INTEGER     CHECK (restoration_hours IS NULL OR restoration_hours > 0),
  restoration_due_at          TIMESTAMPTZ,
  status_code                 SMALLINT    NOT NULL DEFAULT 7410 REFERENCES state_codes(code) CHECK (status_code BETWEEN 7410 AND 7480),
  assigned_to_user_id         BIGINT      REFERENCES app_user(id),
  assigned_vendor_company_id  BIGINT      REFERENCES vendor_company(id),
  promised_visit_at           TIMESTAMPTZ,
  handover_reconfirm_required BOOLEAN     NOT NULL DEFAULT false,
  missed_promise_escalated_at TIMESTAMPTZ,
  containment_proof_file_id   UUID        REFERENCES file_blob(id),
  repair_proof_file_id        UUID        REFERENCES file_blob(id),
  sm_confirmed_by             BIGINT      REFERENCES app_user(id),
  sm_confirmed_at             TIMESTAMPTZ,
  refusal_or_rework_reason    TEXT,
  closed_by                   BIGINT      REFERENCES app_user(id),
  first_closed_at             TIMESTAMPTZ,
  last_closed_at              TIMESTAMPTZ,
  reopen_count                INTEGER     NOT NULL DEFAULT 0 CHECK (reopen_count >= 0),
  duplicate_report_count      INTEGER     NOT NULL DEFAULT 1 CHECK (duplicate_report_count >= 1),
  outbound_synced_version     INTEGER     NOT NULL DEFAULT 0 CHECK (outbound_synced_version >= 0),
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
  version                     INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  UNIQUE (ticket_id, ordinal),
  CHECK ((pin_x_bp IS NULL) = (pin_y_bp IS NULL)),
  CHECK (NOT safety_risk OR severity_code <= 4820),
  CHECK (status_code <> 7430 OR (containment_met_at IS NOT NULL AND containment_proof_file_id IS NOT NULL)),
  CHECK (status_code <> 7440 OR repair_proof_file_id IS NOT NULL),
  CHECK (status_code <> 7450 OR (sm_confirmed_by IS NOT NULL AND sm_confirmed_at IS NOT NULL)),
  CHECK (status_code <> 7460 OR (closed_by IS NOT NULL AND first_closed_at IS NOT NULL AND last_closed_at IS NOT NULL))
);

ALTER TABLE fm_action_item
  ADD COLUMN IF NOT EXISTS cpo_issue_id BIGINT UNIQUE REFERENCES cpo_issue(id);

CREATE INDEX cpo_issue_cockpit_urgency_idx
  ON cpo_issue (status_code, sla_due_at ASC NULLS LAST)
  WHERE status_code IN (7410, 7420, 7430, 7440, 7450, 7470);

CREATE INDEX cpo_issue_store_dup_recurrence_idx
  ON cpo_issue (store_id, component_id, fault_id, asset_id, status_code, last_closed_at DESC);

CREATE INDEX cpo_issue_vendor_scope_idx
  ON cpo_issue (assigned_vendor_company_id, status_code)
  WHERE assigned_vendor_company_id IS NOT NULL;

-- 5.8 Linked Duplicate Reports (Append-Only, CPO-03, CPO-07)
CREATE TABLE cpo_issue_report (
  id                       BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  issue_id                 BIGINT      NOT NULL REFERENCES cpo_issue(id),
  store_id                 BIGINT      NOT NULL REFERENCES store(id),
  idempotency_key          UUID        NOT NULL UNIQUE,
  reporter_user_id         BIGINT      REFERENCES app_user(id),
  reporter_email_ci        TEXT        CHECK (reporter_email_ci IS NULL OR reporter_email_ci = lower(btrim(reporter_email_ci))),
  safety_risk              BOOLEAN     NOT NULL DEFAULT false,
  note_text                TEXT        NOT NULL DEFAULT '' CHECK (char_length(note_text) <= 500),
  photo_file_ids           UUID[]      NOT NULL DEFAULT '{}',
  is_component_level_match BOOLEAN     NOT NULL DEFAULT false,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5.9 Recurrence, Failed-Fix & SOS Issue Links (Append-Only, DMW-188, DMW-192, DMW-232)
CREATE TABLE cpo_issue_link (
  id                       BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id                 BIGINT      NOT NULL REFERENCES store(id),
  parent_issue_id          BIGINT      NOT NULL REFERENCES cpo_issue(id),
  child_issue_id           BIGINT      NOT NULL REFERENCES cpo_issue(id),
  link_kind_code           SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (link_kind_code BETWEEN 7491 AND 7494),
  days_since_parent_close  INTEGER     CHECK (days_since_parent_close IS NULL OR days_since_parent_close >= 0),
  reason                   TEXT,
  created_by               BIGINT      REFERENCES app_user(id),
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (parent_issue_id, child_issue_id, link_kind_code)
);

-- 5.10 Reasoned Sticky Issue Override (Append-Only E5, CPO-12)
CREATE TABLE cpo_issue_override (
  id                        BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  issue_id                  BIGINT      NOT NULL REFERENCES cpo_issue(id),
  store_id                  BIGINT      NOT NULL REFERENCES store(id),
  overridden_trade_code     SMALLINT    REFERENCES state_codes(code) CHECK (overridden_trade_code IS NULL OR overridden_trade_code BETWEEN 3710 AND 3790),
  overridden_component_id   BIGINT      REFERENCES cpo_component(id),
  overridden_fault_id       BIGINT      REFERENCES cpo_fault(id),
  overridden_affected_code  SMALLINT    REFERENCES state_codes(code) CHECK (overridden_affected_code IS NULL OR overridden_affected_code BETWEEN 5910 AND 5925),
  overridden_extent_code    SMALLINT    REFERENCES state_codes(code) CHECK (overridden_extent_code IS NULL OR overridden_extent_code BETWEEN 5981 AND 5983),
  overridden_severity_code  SMALLINT    REFERENCES state_codes(code) CHECK (overridden_severity_code IS NULL OR overridden_severity_code BETWEEN 4810 AND 4850),
  overridden_safety_risk    BOOLEAN,
  reason                    TEXT        NOT NULL CHECK (char_length(btrim(reason)) >= 10),
  actor_user_id             BIGINT      NOT NULL REFERENCES app_user(id),
  supersedes_override_id    BIGINT      REFERENCES cpo_issue_override(id),
  created_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX cpo_issue_override_latest_idx ON cpo_issue_override (issue_id, id DESC);

-- 5.11 Issue Cost & Upkeep PO Deduplication (CPO-10, DMW-185, DMW-186, DMW-233)
CREATE TABLE cpo_issue_cost (
  id                          BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  issue_id                    BIGINT      NOT NULL REFERENCES cpo_issue(id),
  store_id                    BIGINT      NOT NULL REFERENCES store(id),
  cost_kind_code              SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (cost_kind_code BETWEEN 5791 AND 5793),
  uploaded_po_id              BIGINT      REFERENCES uploaded_po(id),
  uploaded_po_line_id         BIGINT      REFERENCES uploaded_po_line(id),
  invoice_file_id             UUID        REFERENCES file_blob(id),
  parsed_document_id          BIGINT      REFERENCES parsed_document(id),
  vendor_company_id           BIGINT      REFERENCES vendor_company(id),
  unit_code                   SMALLINT    NOT NULL DEFAULT 9164 REFERENCES state_codes(code) CHECK (unit_code BETWEEN 9161 AND 9174),
  taxable_paise               BIGINT      CHECK (taxable_paise IS NULL OR taxable_paise >= 0),
  gst_paise                   BIGINT      CHECK (gst_paise IS NULL OR gst_paise >= 0),
  gross_paise                 BIGINT      CHECK (
    gross_paise IS NULL
    OR gross_paise > 0
    OR (gross_paise = 0 AND zero_cost_reason_code IS NOT NULL)
  ),
  currency_code               CHAR(3)     NOT NULL DEFAULT 'INR',
  zero_cost_reason_code       SMALLINT    REFERENCES state_codes(code) CHECK (zero_cost_reason_code IS NULL OR zero_cost_reason_code BETWEEN 5781 AND 5783),
  warranty_exception_reason   TEXT        CHECK (warranty_exception_reason IS NULL OR char_length(btrim(warranty_exception_reason)) >= 10),
  rate_card_row_id            BIGINT      REFERENCES cpo_repair_rate_card_row(id),
  benchmark_delta_bp          INTEGER,
  status_code                 SMALLINT    NOT NULL DEFAULT 5710 REFERENCES state_codes(code) CHECK (status_code BETWEEN 5710 AND 5770),
  ceiling_decided_by          BIGINT      REFERENCES app_user(id),
  ceiling_decided_at          TIMESTAMPTZ,
  ceiling_decision_reason     TEXT,
  finance_tracker_handoff_id  BIGINT      REFERENCES finance_tracker_handoff(id),
  supersedes_cost_id          BIGINT      REFERENCES cpo_issue_cost(id),
  incurred_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
  recorded_at                 TIMESTAMPTZ NOT NULL DEFAULT now(),
  recorded_by                 BIGINT      NOT NULL REFERENCES app_user(id),
  extra_fields_json           JSONB       NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(extra_fields_json) = 'object'),
  version                     INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1),
  CHECK (status_code <> 5750 OR (uploaded_po_id IS NOT NULL AND uploaded_po_line_id IS NOT NULL)),
  CHECK (status_code <> 5760 OR finance_tracker_handoff_id IS NOT NULL)
);

-- Single-count Upkeep PO line deduplication (DMW-233)
CREATE UNIQUE INDEX cpo_issue_cost_upkeep_po_line_uidx
  ON cpo_issue_cost (uploaded_po_line_id)
  WHERE uploaded_po_line_id IS NOT NULL AND status_code <> 5770;

CREATE INDEX cpo_issue_cost_issue_active_idx
  ON cpo_issue_cost (issue_id, status_code)
  WHERE status_code <> 5770;

-- 5.12 Weekly Monday 7-Section Digest (CPO-13)
CREATE TABLE cpo_weekly_report (
  id                    BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  week_start_ist        DATE        NOT NULL UNIQUE,
  summary_payload_json  JSONB       NOT NULL CHECK (jsonb_typeof(summary_payload_json) = 'object'),
  rendered_html         TEXT        NOT NULL,
  png_file_id           UUID        REFERENCES file_blob(id),
  status_code           SMALLINT    NOT NULL DEFAULT 6910 REFERENCES state_codes(code) CHECK (status_code BETWEEN 6910 AND 6940),
  slack_sent_at         TIMESTAMPTZ,
  email_sent_at         TIMESTAMPTZ,
  last_error_text       TEXT,
  generated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  version               INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);

-- 5.13 osTicket Canonical Entity Sync Map (entity_kind_code SMALLINT 3845..3855, CPO-16)
CREATE TABLE osticket_sync_map (
  id                 BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entity_kind_code   SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (entity_kind_code BETWEEN 3845 AND 3855),
  tvastar_id         BIGINT      NOT NULL,
  osticket_id        INTEGER     NOT NULL CHECK (osticket_id > 0),
  osticket_list_id   INTEGER     CHECK (osticket_list_id IS NULL OR osticket_list_id > 0),
  osticket_label     TEXT        NOT NULL,
  properties_json    JSONB       NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(properties_json) = 'object'),
  active             BOOLEAN     NOT NULL DEFAULT true,
  synced_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (entity_kind_code, tvastar_id),
  UNIQUE (entity_kind_code, osticket_id)
);

-- 5.14 osTicket Dynamic Form Field Blueprint Map (CPO-16, R12)
CREATE TABLE osticket_form_field_map (
  id                      BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ost_form_id             INTEGER     NOT NULL CHECK (ost_form_id > 0),
  ost_field_id            INTEGER     CHECK (ost_field_id IS NULL OR ost_field_id > 0),
  variable_name           TEXT        NOT NULL UNIQUE CHECK (variable_name ~ '^[A-Za-z_][A-Za-z0-9_]{0,63}$'),
  label_text              TEXT        NOT NULL,
  ost_field_type          TEXT        NOT NULL,
  visibility_preset_code  SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (visibility_preset_code IN (3810, 3820, 3830, 3840)),
  flags_int               INTEGER     NOT NULL CHECK (flags_int >= 0),
  sort_order              INTEGER     NOT NULL CHECK (sort_order >= 0),
  hint_text               TEXT,
  configuration_json      JSONB       NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(configuration_json) = 'object'),
  synced_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  version                 INTEGER     NOT NULL DEFAULT 1 CHECK (version >= 1)
);

-- 5.15 Append-Only osTicket Control-Plane Run & Snapshot Ledger (E5, R12)
CREATE TABLE cpo_osticket_sync_run (
  id                       BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  idempotency_key          UUID        NOT NULL UNIQUE,
  action_name              TEXT        NOT NULL,
  actor_user_id            BIGINT      REFERENCES app_user(id),
  status_code              SMALLINT    NOT NULL REFERENCES state_codes(code) CHECK (status_code IN (3860, 3870, 3880, 3890)),
  request_payload_json     JSONB       NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(request_payload_json) = 'object'),
  before_snapshot_json     JSONB       NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(before_snapshot_json) = 'object'),
  after_snapshot_json      JSONB       NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(after_snapshot_json) = 'object'),
  diff_summary_json        JSONB       NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(diff_summary_json) = 'object'),
  rolled_back_from_run_id  BIGINT      REFERENCES cpo_osticket_sync_run(id),
  error_text               TEXT,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 6. Integrity Triggers & SECURITY DEFINER Helpers (E5, 0018 Orphan Guard, R10 DLP)
-- -----------------------------------------------------------------------------

-- Append-only triggers (E5)
CREATE TRIGGER cpo_issue_override_append_only_trg
  BEFORE UPDATE OR DELETE ON cpo_issue_override
  FOR EACH ROW EXECUTE FUNCTION append_only();

CREATE TRIGGER cpo_osticket_sync_run_append_only_trg
  BEFORE UPDATE OR DELETE ON cpo_osticket_sync_run
  FOR EACH ROW EXECUTE FUNCTION append_only();

CREATE TRIGGER cpo_issue_report_append_only_trg
  BEFORE UPDATE OR DELETE ON cpo_issue_report
  FOR EACH ROW EXECUTE FUNCTION append_only();

CREATE TRIGGER cpo_issue_link_append_only_trg
  BEFORE UPDATE OR DELETE ON cpo_issue_link
  FOR EACH ROW EXECUTE FUNCTION append_only();

-- 0018 guard: forbid retiring a cpo_component referenced by an active ratified/draft policy rule
CREATE OR REPLACE FUNCTION cpo_component_orphan_rule_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.active = true AND NEW.active = false THEN
    IF EXISTS (
      SELECT 1
        FROM tvastar.cpo_policy_matrix_row r
        JOIN tvastar.master_version mv ON mv.id = r.master_version_id
       WHERE r.component_id = OLD.id
         AND mv.effective_to IS NULL
         AND r.status_code IN (6810, 6820)
    ) THEN
      RAISE EXCEPTION 'cpo_component (%): cannot deactivate while referenced by active List 61 policy rules (CPO-12)', OLD.id
        USING ERRCODE = '23503';
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER cpo_component_orphan_rule_guard_trg
  BEFORE UPDATE ON cpo_component
  FOR EACH ROW EXECUTE FUNCTION cpo_component_orphan_rule_guard();

-- Preserve sticky intake clocks & first_closed_at / containment_met_at once settled (E5, CPO-06)
CREATE OR REPLACE FUNCTION cpo_issue_sticky_clock_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.containment_met_at IS NOT NULL AND NEW.containment_met_at IS DISTINCT FROM OLD.containment_met_at THEN
    RAISE EXCEPTION 'cpo_issue (%): containment_met_at is immutable once recorded', OLD.id USING ERRCODE = '55000';
  END IF;
  IF OLD.first_closed_at IS NOT NULL AND NEW.first_closed_at IS DISTINCT FROM OLD.first_closed_at THEN
    RAISE EXCEPTION 'cpo_issue (%): first_closed_at is immutable across reopens', OLD.id USING ERRCODE = '55000';
  END IF;
  IF OLD.policy_master_version_id IS DISTINCT FROM NEW.policy_master_version_id THEN
    RAISE EXCEPTION 'cpo_issue (%): policy_master_version_id is pinned at creation', OLD.id USING ERRCODE = '55000';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER cpo_issue_sticky_clock_guard_trg
  BEFORE UPDATE ON cpo_issue
  FOR EACH ROW EXECUTE FUNCTION cpo_issue_sticky_clock_guard();

-- Prevent in-place paise mutation on verified cost rows (E5, CPO-10)
CREATE OR REPLACE FUNCTION cpo_issue_cost_verified_freeze_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status_code IN (5720, 5740, 5750, 5760) THEN
    IF NEW.gross_paise IS DISTINCT FROM OLD.gross_paise
       OR NEW.taxable_paise IS DISTINCT FROM OLD.taxable_paise
       OR NEW.gst_paise IS DISTINCT FROM OLD.gst_paise
       OR NEW.uploaded_po_line_id IS DISTINCT FROM OLD.uploaded_po_line_id THEN
      RAISE EXCEPTION 'cpo_issue_cost (%): verified cost figures cannot be mutated in place; supersede via 5770', OLD.id
        USING ERRCODE = '55000';
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER cpo_issue_cost_verified_freeze_guard_trg
  BEFORE UPDATE ON cpo_issue_cost
  FOR EACH ROW EXECUTE FUNCTION cpo_issue_cost_verified_freeze_guard();

-- DB-driven upkeep.cost.read helper (DMW-185 City FM, DMW-186 Central FM, DMW-459)
CREATE OR REPLACE FUNCTION app_upkeep_cost_allowed() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = tvastar, pg_catalog AS $$
  SELECT tvastar.app_commercial_allowed()
      OR EXISTS (
           SELECT 1
             FROM tvastar.role_policy rp
            WHERE rp.role_code = ANY (tvastar.app_role_codes())
              AND 'upkeep.cost.read' = ANY (rp.allowed_actions)
         );
$$;

-- Non-commercial Ch 6 Retention DLP lookup (R10): exposes status & due date, NEVER held_amount_paise
CREATE OR REPLACE FUNCTION get_store_dlp_retention_for_po_type(
  p_store_id BIGINT,
  p_build_po_type_code SMALLINT
) RETURNS TABLE (
  retention_record_id BIGINT,
  retention_status_code SMALLINT,
  retention_release_due_date DATE,
  build_vendor_company_id BIGINT
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = tvastar, pg_catalog AS $$
  SELECT rr.id,
         rr.status_code,
         rr.release_due_date,
         rr.vendor_company_id
    FROM tvastar.retention_record rr
    JOIN tvastar.uploaded_po up ON up.id = rr.uploaded_po_id
   WHERE rr.store_id = p_store_id
     AND up.po_type_code = p_build_po_type_code
     AND rr.status_code IN (6301, 6302, 6303)
     AND rr.release_due_date >= (now() AT TIME ZONE 'Asia/Kolkata')::date
     AND tvastar.app_can_see_store(p_store_id)
   ORDER BY rr.release_due_date DESC, rr.id DESC
   LIMIT 1;
$$;

-- Authorized Central FM (9013) / CPO (9016) 6303 defect-hold trigger on Ch 6 retention_record (R10)
CREATE OR REPLACE FUNCTION flag_cpo_retention_defect(
  p_issue_id BIGINT,
  p_retention_record_id BIGINT,
  p_hold_reason TEXT
) RETURNS TABLE (
  store_id BIGINT,
  status_code SMALLINT
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = tvastar, pg_catalog AS $$
DECLARE
  v_store_id BIGINT;
BEGIN
  IF NOT (tvastar.app_has_role(9013::smallint) OR tvastar.app_has_role(9016::smallint)) THEN
    RAISE EXCEPTION 'Only Central FM (9013) or CPO (9016) may place a 6303 retention defect hold'
      USING ERRCODE = '42501';
  END IF;
  SELECT ci.store_id INTO v_store_id FROM tvastar.cpo_issue ci WHERE ci.id = p_issue_id;
  IF v_store_id IS NULL OR NOT tvastar.app_can_see_store(v_store_id) THEN
    RAISE EXCEPTION 'Issue % not found or outside caller scope', p_issue_id USING ERRCODE = '42501';
  END IF;
  IF p_hold_reason IS NULL OR char_length(btrim(p_hold_reason)) < 10 THEN
    RAISE EXCEPTION 'hold_reason must be >= 10 characters' USING ERRCODE = '23514';
  END IF;

  RETURN QUERY
  UPDATE tvastar.retention_record rr
     SET status_code = 6303,
         hold_reason = btrim(p_hold_reason),
         version = rr.version + 1
   WHERE rr.id = p_retention_record_id
     AND rr.store_id = v_store_id
     AND rr.status_code IN (6301, 6302, 6303)
  RETURNING rr.store_id, rr.status_code;
END $$;

-- -----------------------------------------------------------------------------
-- 7. ENABLE + FORCE ROW LEVEL SECURITY & NOBYPASSRLS Policies on All 15 Tables
-- -----------------------------------------------------------------------------
ALTER TABLE cpo_component            ENABLE ROW LEVEL SECURITY;
ALTER TABLE cpo_component            FORCE ROW LEVEL SECURITY;
ALTER TABLE cpo_fault                ENABLE ROW LEVEL SECURITY;
ALTER TABLE cpo_fault                FORCE ROW LEVEL SECURITY;
ALTER TABLE cpo_taxonomy_proposal    ENABLE ROW LEVEL SECURITY;
ALTER TABLE cpo_taxonomy_proposal    FORCE ROW LEVEL SECURITY;
ALTER TABLE cpo_policy_matrix_row    ENABLE ROW LEVEL SECURITY;
ALTER TABLE cpo_policy_matrix_row    FORCE ROW LEVEL SECURITY;
ALTER TABLE cpo_repair_rate_card_row ENABLE ROW LEVEL SECURITY;
ALTER TABLE cpo_repair_rate_card_row FORCE ROW LEVEL SECURITY;
ALTER TABLE cpo_ticket               ENABLE ROW LEVEL SECURITY;
ALTER TABLE cpo_ticket               FORCE ROW LEVEL SECURITY;
ALTER TABLE cpo_issue                ENABLE ROW LEVEL SECURITY;
ALTER TABLE cpo_issue                FORCE ROW LEVEL SECURITY;
ALTER TABLE cpo_issue_report         ENABLE ROW LEVEL SECURITY;
ALTER TABLE cpo_issue_report         FORCE ROW LEVEL SECURITY;
ALTER TABLE cpo_issue_link           ENABLE ROW LEVEL SECURITY;
ALTER TABLE cpo_issue_link           FORCE ROW LEVEL SECURITY;
ALTER TABLE cpo_issue_override       ENABLE ROW LEVEL SECURITY;
ALTER TABLE cpo_issue_override       FORCE ROW LEVEL SECURITY;
ALTER TABLE cpo_issue_cost           ENABLE ROW LEVEL SECURITY;
ALTER TABLE cpo_issue_cost           FORCE ROW LEVEL SECURITY;
ALTER TABLE cpo_weekly_report        ENABLE ROW LEVEL SECURITY;
ALTER TABLE cpo_weekly_report        FORCE ROW LEVEL SECURITY;
ALTER TABLE osticket_sync_map        ENABLE ROW LEVEL SECURITY;
ALTER TABLE osticket_sync_map        FORCE ROW LEVEL SECURITY;
ALTER TABLE osticket_form_field_map  ENABLE ROW LEVEL SECURITY;
ALTER TABLE osticket_form_field_map  FORCE ROW LEVEL SECURITY;
ALTER TABLE cpo_osticket_sync_run    ENABLE ROW LEVEL SECURITY;
ALTER TABLE cpo_osticket_sync_run    FORCE ROW LEVEL SECURITY;

-- Non-commercial master reference tables: readable by signed-in/guest-intake tx; writable by keepers/system
CREATE POLICY cpo_component_scope ON cpo_component FOR ALL
  USING (true)
  WITH CHECK (app_settings_keeper() OR app_has_role(9013::smallint) OR app_has_role(9016::smallint) OR app_has_role(9023::smallint));

CREATE POLICY cpo_fault_scope ON cpo_fault FOR ALL
  USING (true)
  WITH CHECK (app_settings_keeper() OR app_has_role(9013::smallint) OR app_has_role(9016::smallint) OR app_has_role(9023::smallint));

CREATE POLICY cpo_policy_matrix_row_scope ON cpo_policy_matrix_row FOR ALL
  USING (true)
  WITH CHECK (app_has_role(9013::smallint) OR app_has_role(9016::smallint) OR app_has_role(9023::smallint));

-- Strictly commercial List 62 rate card (DM-W307: NEVER visible to City/Central FM, Store Mgr, Retail Head, Tool Admin, or Vendors)
CREATE POLICY cpo_repair_rate_card_row_scope ON cpo_repair_rate_card_row FOR ALL
  USING (
    app_commercial_allowed()
    AND (
      app_scope_all()
      OR city_id IS NULL
      OR city_id = ANY (app_city_ids())
      OR EXISTS (SELECT 1 FROM store s WHERE s.city_id = cpo_repair_rate_card_row.city_id AND s.id = ANY (app_store_ids()))
    )
  )
  WITH CHECK (
    app_commercial_allowed()
    AND (app_has_role(9008::smallint) OR app_has_role(9009::smallint) OR app_has_role(9016::smallint) OR app_has_role(9023::smallint))
  );

-- Taxonomy proposals: internal ops/admin read & decide
CREATE POLICY cpo_taxonomy_proposal_scope ON cpo_taxonomy_proposal FOR ALL
  USING (app_is_internal_user() OR app_has_role(9020::smallint) OR app_has_role(9023::smallint))
  WITH CHECK (app_has_role(9012::smallint) OR app_has_role(9013::smallint) OR app_has_role(9016::smallint) OR app_has_role(9023::smallint));

-- cpo_ticket: store-scoped + explicit store_id IS NULL honesty arm for 9013/9020/9016/9023 + own vendor assigned issue
CREATE POLICY cpo_ticket_scope ON cpo_ticket FOR ALL
  USING (
    (store_id IS NOT NULL AND (
      (app_vendor_id() IS NULL AND app_can_see_store(store_id))
      OR (app_vendor_id() IS NOT NULL AND EXISTS (
        SELECT 1 FROM cpo_issue ci
         WHERE ci.ticket_id = cpo_ticket.id
           AND ci.assigned_vendor_company_id = app_vendor_id()
      ))
    ))
    OR (store_id IS NULL AND triage_state_code IN (5820, 5830, 5840) AND (
      app_has_role(9013::smallint) OR app_has_role(9016::smallint) OR app_has_role(9020::smallint) OR app_has_role(9023::smallint)
    ))
  )
  WITH CHECK (
    (store_id IS NOT NULL AND app_vendor_id() IS NULL AND app_can_see_store(store_id))
    OR app_has_role(9013::smallint)
    OR app_has_role(9016::smallint)
    OR app_has_role(9020::smallint)
    OR app_has_role(9023::smallint)
  );

-- cpo_issue: internal users scoped by open Zone->City->Cluster->Store; vendors strictly assigned_vendor_company_id = app_vendor_id()
CREATE POLICY cpo_issue_scope ON cpo_issue FOR ALL
  USING (
    (app_vendor_id() IS NULL AND app_can_see_store(store_id))
    OR (app_vendor_id() IS NOT NULL AND assigned_vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids()))
  )
  WITH CHECK (
    (app_vendor_id() IS NULL AND app_can_see_store(store_id))
    OR (app_vendor_id() IS NOT NULL AND assigned_vendor_company_id = app_vendor_id() AND store_id = ANY (app_store_ids()))
  );

CREATE POLICY cpo_issue_report_scope ON cpo_issue_report FOR ALL
  USING (app_vendor_id() IS NULL AND app_can_see_store(store_id))
  WITH CHECK (app_vendor_id() IS NULL AND app_can_see_store(store_id));

CREATE POLICY cpo_issue_link_scope ON cpo_issue_link FOR ALL
  USING (app_vendor_id() IS NULL AND app_can_see_store(store_id))
  WITH CHECK (app_vendor_id() IS NULL AND app_can_see_store(store_id));

CREATE POLICY cpo_issue_override_scope ON cpo_issue_override FOR ALL
  USING (app_vendor_id() IS NULL AND app_can_see_store(store_id))
  WITH CHECK (
    app_vendor_id() IS NULL
    AND app_can_see_store(store_id)
    AND (app_has_role(9003::smallint) OR app_has_role(9013::smallint) OR app_has_role(9016::smallint) OR app_has_role(9023::smallint))
  );

-- cpo_issue_cost: commercial roles OR upkeep.cost.read (City FM 9012 / Central FM 9013) OR own vendor on assigned issue (zero rows for 9014, 9026, 9005, 9020)
CREATE POLICY cpo_issue_cost_scope ON cpo_issue_cost FOR ALL
  USING (
    (app_vendor_id() IS NULL AND app_upkeep_cost_allowed() AND app_can_see_store(store_id))
    OR (
      app_vendor_id() IS NOT NULL
      AND vendor_company_id = app_vendor_id()
      AND store_id = ANY (app_store_ids())
      AND EXISTS (
        SELECT 1 FROM cpo_issue ci
         WHERE ci.id = cpo_issue_cost.issue_id
           AND ci.assigned_vendor_company_id = app_vendor_id()
      )
    )
  )
  WITH CHECK (
    (app_vendor_id() IS NULL AND app_upkeep_cost_allowed() AND app_can_see_store(store_id))
    OR (
      app_vendor_id() IS NOT NULL
      AND vendor_company_id = app_vendor_id()
      AND status_code IN (5710, 5730)
      AND store_id = ANY (app_store_ids())
      AND EXISTS (
        SELECT 1 FROM cpo_issue ci
         WHERE ci.id = cpo_issue_cost.issue_id
           AND ci.assigned_vendor_company_id = app_vendor_id()
      )
    )
  );

-- Weekly digest: readable by leadership & FM; writable by Central FM / CPO / worker
CREATE POLICY cpo_weekly_report_scope ON cpo_weekly_report FOR ALL
  USING (
    app_vendor_id() IS NULL
    AND (
      app_scope_all()
      OR app_has_role(9004::smallint)
      OR app_has_role(9005::smallint)
      OR app_has_role(9012::smallint)
    )
  )
  WITH CHECK (app_has_role(9013::smallint) OR app_has_role(9016::smallint) OR app_has_role(9023::smallint));

-- osTicket control-plane tables: Central FM (9013), CPO (9016), Tool Admin (9020), and Worker (9023)
CREATE POLICY osticket_sync_map_scope ON osticket_sync_map FOR ALL
  USING (app_has_role(9013::smallint) OR app_has_role(9016::smallint) OR app_has_role(9020::smallint) OR app_has_role(9023::smallint))
  WITH CHECK (app_has_role(9013::smallint) OR app_has_role(9016::smallint) OR app_has_role(9020::smallint) OR app_has_role(9023::smallint));

CREATE POLICY osticket_form_field_map_scope ON osticket_form_field_map FOR ALL
  USING (app_has_role(9013::smallint) OR app_has_role(9016::smallint) OR app_has_role(9020::smallint) OR app_has_role(9023::smallint))
  WITH CHECK (app_has_role(9013::smallint) OR app_has_role(9016::smallint) OR app_has_role(9020::smallint) OR app_has_role(9023::smallint));

CREATE POLICY cpo_osticket_sync_run_scope ON cpo_osticket_sync_run FOR ALL
  USING (app_has_role(9013::smallint) OR app_has_role(9016::smallint) OR app_has_role(9020::smallint) OR app_has_role(9023::smallint))
  WITH CHECK (app_has_role(9013::smallint) OR app_has_role(9016::smallint) OR app_has_role(9020::smallint) OR app_has_role(9023::smallint));

-- -----------------------------------------------------------------------------
-- 8. Privilege Grants & Append-Only Revokes for tvastar_app (NOBYPASSRLS, E5)
-- -----------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION
  cpo_component_orphan_rule_guard(),
  cpo_issue_sticky_clock_guard(),
  cpo_issue_cost_verified_freeze_guard(),
  app_upkeep_cost_allowed(),
  get_store_dlp_retention_for_po_type(BIGINT, SMALLINT),
  flag_cpo_retention_defect(BIGINT, BIGINT, TEXT)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
  app_upkeep_cost_allowed(),
  get_store_dlp_retention_for_po_type(BIGINT, SMALLINT),
  flag_cpo_retention_defect(BIGINT, BIGINT, TEXT)
TO tvastar_app;

GRANT SELECT, INSERT, UPDATE ON
  cpo_component,
  cpo_fault,
  cpo_taxonomy_proposal,
  cpo_policy_matrix_row,
  cpo_repair_rate_card_row,
  cpo_ticket,
  cpo_issue,
  cpo_issue_cost,
  cpo_weekly_report,
  osticket_sync_map,
  osticket_form_field_map
TO tvastar_app;

GRANT SELECT, INSERT ON
  cpo_issue_override,
  cpo_osticket_sync_run,
  cpo_issue_report,
  cpo_issue_link
TO tvastar_app;

REVOKE UPDATE, DELETE ON
  cpo_issue_override,
  cpo_osticket_sync_run,
  cpo_issue_report,
  cpo_issue_link
FROM tvastar_app;

REVOKE DELETE ON
  cpo_component,
  cpo_fault,
  cpo_taxonomy_proposal,
  cpo_policy_matrix_row,
  cpo_repair_rate_card_row,
  cpo_ticket,
  cpo_issue,
  cpo_issue_cost,
  cpo_weekly_report,
  osticket_sync_map,
  osticket_form_field_map
FROM tvastar_app;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA tvastar TO tvastar_app;

COMMIT;
