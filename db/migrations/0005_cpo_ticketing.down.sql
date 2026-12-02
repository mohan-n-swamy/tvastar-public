BEGIN;
SET LOCAL search_path = tvastar, public;

ALTER TABLE fm_action_item DROP COLUMN IF EXISTS cpo_issue_id;

DROP TABLE IF EXISTS cpo_osticket_sync_run CASCADE;
DROP TABLE IF EXISTS osticket_form_field_map CASCADE;
DROP TABLE IF EXISTS osticket_sync_map CASCADE;
DROP TABLE IF EXISTS cpo_weekly_report CASCADE;
DROP TABLE IF EXISTS cpo_issue_cost CASCADE;
DROP TABLE IF EXISTS cpo_issue_override CASCADE;
DROP TABLE IF EXISTS cpo_issue_link CASCADE;
DROP TABLE IF EXISTS cpo_issue_report CASCADE;
DROP TABLE IF EXISTS cpo_issue CASCADE;
DROP TABLE IF EXISTS cpo_taxonomy_proposal CASCADE;
DROP TABLE IF EXISTS cpo_ticket CASCADE;
DROP TABLE IF EXISTS cpo_repair_rate_card_row CASCADE;
DROP TABLE IF EXISTS cpo_policy_matrix_row CASCADE;
DROP TABLE IF EXISTS cpo_fault CASCADE;
DROP TABLE IF EXISTS cpo_component CASCADE;

DROP FUNCTION IF EXISTS flag_cpo_retention_defect(BIGINT, BIGINT, TEXT);
DROP FUNCTION IF EXISTS get_store_dlp_retention_for_po_type(BIGINT, SMALLINT);
DROP FUNCTION IF EXISTS app_upkeep_cost_allowed();
DROP FUNCTION IF EXISTS cpo_issue_cost_verified_freeze_guard();
DROP FUNCTION IF EXISTS cpo_issue_sticky_clock_guard();
DROP FUNCTION IF EXISTS cpo_component_orphan_rule_guard();

ALTER TABLE store
  DROP COLUMN IF EXISTS site_kind_conflict_rationale,
  DROP COLUMN IF EXISTS site_kind_confirmed_at,
  DROP COLUMN IF EXISTS site_kind_confirmed_by,
  DROP COLUMN IF EXISTS site_kind_has_conflict,
  DROP COLUMN IF EXISTS site_kind_code;

COMMIT;
