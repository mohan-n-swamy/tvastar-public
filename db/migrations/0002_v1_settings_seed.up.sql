-- =============================================================================
-- Tvastar Migration 0002: Layer 1 v1 Settings Seed
-- Seeds initial master_version headers, day_limit_row (14-worker-and-clocks §2.2),
-- watched_threshold_row (DM-W395), house_rule_row H1-H27 (PRD.md & DM-W426),
-- and v1 money/calendar/upkeep/checklist scalar payloads (28-master.md).
-- =============================================================================

BEGIN;
SET LOCAL search_path = tvastar, public;

-- 1. Day limits v1 (kind_code = 9701, keeper = 9016 CPO)
WITH mv_dl AS (
  INSERT INTO master_version (kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason)
  VALUES (9701, '', 1, 9016, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 calendar-day limits seed (00-HLD §5.1, 14-worker §2.2, DM-W430..DM-W447)')
  RETURNING id
)
INSERT INTO day_limit_row (master_version_id, step_key, work_kind_code, usual_days, max_days, remind_every_days)
SELECT mv_dl.id, v.step_key, v.work_kind_code, v.usual_days, v.max_days, v.remind_every_days
FROM mv_dl
CROSS JOIN (VALUES
  ('programme.plan_total',   9430::smallint, 43::smallint,   43::smallint,   NULL::smallint),
  ('programme.site_to_retail', 9430::smallint, NULL::smallint, 30::smallint, NULL::smallint),
  ('stage.design_total',     9420::smallint, 10::smallint,   13::smallint,   NULL::smallint),
  ('1.3',                    9410::smallint, NULL::smallint, 3::smallint,    1::smallint),
  ('1.4',                    9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('1.B',                    9420::smallint, NULL::smallint, 0::smallint,    1::smallint),
  ('1.5',                    9420::smallint, NULL::smallint, NULL::smallint, 3::smallint),
  ('1.5.esc',                9420::smallint, NULL::smallint, 2::smallint,    1::smallint),
  ('1.6',                    9420::smallint, NULL::smallint, NULL::smallint, 3::smallint),
  ('1.7',                    9410::smallint, 1::smallint,    2::smallint,    1::smallint),
  ('1.7.refused',            9410::smallint, NULL::smallint, 2::smallint,    1::smallint),
  ('1.C',                    9420::smallint, NULL::smallint, 2::smallint,    1::smallint),
  ('2.1',                    9410::smallint, NULL::smallint, 2::smallint,    1::smallint),
  ('2.1.access',             9410::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('2.3',                    9420::smallint, 10::smallint,   13::smallint,   1::smallint),
  ('2.3.esc',                9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('2.A',                    9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('2.B',                    9420::smallint, NULL::smallint, 0::smallint,    1::smallint),
  ('2.C',                    9420::smallint, NULL::smallint, 2::smallint,    1::smallint),
  ('2.D',                    9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('2.F',                    9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('2.G',                    9410::smallint, NULL::smallint, 3::smallint,    1::smallint),
  ('3.1',                    9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('3.2',                    9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('3.3',                    9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('3.B',                    9420::smallint, NULL::smallint, 2::smallint,    1::smallint),
  ('3.4',                    9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('3.5',                    9420::smallint, NULL::smallint, 0::smallint,    1::smallint),
  ('3.6',                    9420::smallint, NULL::smallint, 3::smallint,    1::smallint),
  ('4.A',                    9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('4.B',                    9410::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('4.C',                    9410::smallint, NULL::smallint, 0::smallint,    1::smallint),
  ('4.D',                    9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('4.F',                    9410::smallint, NULL::smallint, 6::smallint,    1::smallint),
  ('4.G',                    9410::smallint, NULL::smallint, 12::smallint,   1::smallint),
  ('4.H',                    9410::smallint, NULL::smallint, 14::smallint,   1::smallint),
  ('4.I',                    9410::smallint, NULL::smallint, 16::smallint,   1::smallint),
  ('4.J',                    9420::smallint, NULL::smallint, 2::smallint,    1::smallint),
  ('4.L',                    9410::smallint, NULL::smallint, 16::smallint,   1::smallint),
  ('5.1',                    9410::smallint, NULL::smallint, 2::smallint,    1::smallint),
  ('5.2',                    9410::smallint, NULL::smallint, 2::smallint,    1::smallint),
  ('5.3',                    9410::smallint, NULL::smallint, 2::smallint,    1::smallint),
  ('5.A',                    9410::smallint, NULL::smallint, 7::smallint,    1::smallint),
  ('5.5',                    9420::smallint, NULL::smallint, 0::smallint,    1::smallint),
  ('5.6',                    9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('5.C',                    9420::smallint, NULL::smallint, 2::smallint,    1::smallint),
  ('5.7',                    9420::smallint, NULL::smallint, NULL::smallint, 3::smallint),
  ('6.A',                    9410::smallint, NULL::smallint, 15::smallint,   1::smallint),
  ('6.C',                    9410::smallint, NULL::smallint, 7::smallint,    1::smallint),
  ('6.D',                    9410::smallint, NULL::smallint, 7::smallint,    1::smallint),
  ('6.F',                    9420::smallint, NULL::smallint, NULL::smallint, 3::smallint),
  ('6.G',                    9420::smallint, NULL::smallint, 2::smallint,    1::smallint),
  ('6.H',                    9410::smallint, NULL::smallint, 7::smallint,    1::smallint),
  ('6.I',                    9420::smallint, NULL::smallint, 3::smallint,    1::smallint),
  ('7.A',                    9410::smallint, NULL::smallint, 30::smallint,   1::smallint),
  ('7.B',                    9410::smallint, NULL::smallint, 7::smallint,    1::smallint),
  ('7.C',                    9410::smallint, NULL::smallint, 180::smallint,  1::smallint),
  ('7.D',                    9410::smallint, NULL::smallint, 180::smallint,  1::smallint),
  ('7.E',                    9410::smallint, NULL::smallint, 180::smallint,  1::smallint),
  ('7.F',                    9430::smallint, NULL::smallint, 90::smallint,   1::smallint),
  ('7.H',                    9420::smallint, NULL::smallint, NULL::smallint, 3::smallint),
  ('7.H.cost',               9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('7.close_assets',         9420::smallint, NULL::smallint, NULL::smallint, 3::smallint),
  ('X.4',                    9420::smallint, NULL::smallint, 2::smallint,    1::smallint),
  ('sys.user_change',        9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('sys.lockout_recovery',   9420::smallint, NULL::smallint, 0::smallint,    1::smallint),
  ('sys.pack_reader_req',    9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('sys.delivery_repair',    9420::smallint, NULL::smallint, 1::smallint,    1::smallint),
  ('store.undo_close',       9420::smallint, NULL::smallint, 1::smallint,    NULL::smallint)
) AS v(step_key, work_kind_code, usual_days, max_days, remind_every_days);

-- 2. Watched thresholds v1 (kind_code = 9702, keeper = 9016 CPO, DM-W395; retired PO pool omitted per DM-W428)
WITH mv_wt AS (
  INSERT INTO master_version (kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason)
  VALUES (9702, '', 1, 9016, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 watched thresholds seed (DM-W395, DM-W428)')
  RETURNING id
)
INSERT INTO watched_threshold_row (master_version_id, measure_key, amber_at, red_at, unit)
SELECT mv_wt.id, v.measure_key, v.amber_at, v.red_at, v.unit
FROM mv_wt
CROSS JOIN (VALUES
  ('vendor_repeated_miss',            NULL::numeric(14,4), 3::numeric(14,4), 'count'),
  ('pm_load_high',                    5::numeric(14,4),    6::numeric(14,4), 'stores'),
  ('store_at_risk_days_before_limit', 2::numeric(14,4),    3::numeric(14,4), 'days')
) AS v(measure_key, amber_at, red_at, unit);

-- 3. House rules H1..H27 v1 (kind_code = 9705, keeper = 9016 CPO, DM-W366, DM-W426)
WITH mv_hr AS (
  INSERT INTO master_version (kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason)
  VALUES (9705, '', 1, 9016, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 house rules H1-H27 seed (PRD.md §2, DM-W366, DM-W426)')
  RETURNING id
)
INSERT INTO house_rule_row (master_version_id, rule_key, rule_text, screen_ids)
SELECT mv_hr.id, v.rule_key, v.rule_text, v.screen_ids
FROM mv_hr
CROSS JOIN (VALUES
  ('H1',  'Time ladder where no limit is ruled: decision/approval by one person = 2 days; routine staff entry/assignment = 1 day; anything blocking others = same day; outside supply due inside the step window. Steps 1.5 and 1.6 remind with no limit.', ARRAY['*']),
  ('H2',  'Every number on a view shows its period and data date, opens the counted records, and names who else sees the same number.', ARRAY['*']),
  ('H3',  'Every claim a person relies on or signs shows who made it and when, with its proof beside it.', ARRAY['*']),
  ('H4',  'Anyone relying on a claim can return it point by point with a reason. Only the returned part is reviewed again; after two returns it escalates.', ARRAY['*']),
  ('H5',  'After any act the screen says who holds the work now and by when; when an act is closed it says why and who holds it.', ARRAY['*']),
  ('H6',  'Every screen has four states: empty (states purpose + first act), loading (keeps last snapshot), failed (keeps entries + one retry), and offline (field queues on phone; desk actions disabled).', ARRAY['*']),
  ('H7',  'A main act is one tap once filled, and one tap for a batch. Nothing already held by Tvastar is asked twice.', ARRAY['*']),
  ('H8',  'Ask Tvastar, Export this view, and Add event proof are open to every role allowed on the screen.', ARRAY['*']),
  ('H9',  'Parallel approvals are distinct single-owner decisions by scope; OOO routing to reporting manager is not a deputy.', ARRAY['*']),
  ('H10', 'Between-visit faults and repairs follow dedicated live-store upkeep workflows.', ARRAY['s_ch7_action','s_ch7_visit_review']),
  ('H11', 'The locked list of needs is frozen; unrequested scope is not added.', ARRAY['*']),
  ('H12', 'Every store view shows its stage line and rent-free band below the answer line; rent starting before go-live is shown in words, never as a late colour.', ARRAY['*']),
  ('H13', 'Daily site photos are reviewed on Confirm daily updates with Request correction as the single review act.', ARRAY['s_ch4_confirm_updates','s_rep_photos']),
  ('H14', 'Strict camera-first on Quality stages, Admin & Retail takeovers, Guided walkthrough, and FM 30-day visits: no result saves before its camera photo is captured.', ARRAY['s_ch4_quality','s_ch5_takeover_admin','s_ch5_takeover_retail','s_ch5_walkthrough','s_ch7_visit_checklist']),
  ('H15', 'Every master save creates an append-only dated version with reason; running stores keep pinned day-limit, rate-card, and checklist versions.', ARRAY['s_settings','s_settings_home','s_settings_calendar','s_settings_rates']),
  ('H16', 'Tool admin uploads existing open stores from Master ServiceHub Data and Project Head settles duplicates to enter Chapter 7.', ARRAY['s_settings_home']),
  ('H17', 'Hollow dot = not started, ringed = active, filled = done; colour always pairs with words.', ARRAY['*']),
  ('H18', 'At go-live cutover, Procurement loads open externally issued purchase orders for stores in build or closure.', ARRAY['s_settings_home','s_ch3_proc_tracker']),
  ('H19', 'Programme views show green, amber, and red store counts only — never a single programme colour.', ARRAY['s_board','s_rep_progress']),
  ('H20', 'Every limit counts calendar days in IST with zero holiday list.', ARRAY['*']),
  ('H21', 'A late task escalates to the owner reporting manager; if away or unset, it waits there and never climbs higher.', ARRAY['*']),
  ('H22', 'First-version store plan is 43 calendar days from design start to go-live (10 design + 5 Ch 3 + 16 build + 7 snag + 5 buffer), read from Settings.', ARRAY['s_store','s_board','s_settings_calendar']),
  ('H23', 'Every screen shows active work and blockers up front, with rules and limits inside this shared closed Rules drawer.', ARRAY['*']),
  ('H24', 'ServiceHub construction is capped at 16 calendar days (Days 1..16) with quality hold points on Days 1, 6, 12, 14, and 16, gated on Ch 3 POs and advances.', ARRAY['s_ch4_schedule','s_ch4_quality','s_ml_16']),
  ('H25', 'Day limits are versioned in Settings by the VP of Projects; running stores keep the limits they started with.', ARRAY['s_settings_calendar']),
  ('H26', 'Cross-store time measurements use median (P50) and P90 with store count — zero averages anywhere.', ARRAY['s_rep_progress','s_rep_bottlenecks','s_x_views_insights']),
  ('H27', 'Every step is tagged visit or desk; visit steps carry at least 1 calendar day more than equivalent desk work.', ARRAY['s_settings_calendar'])
) AS v(rule_key, rule_text, screen_ids);

-- 4. Initial scalar Settings defaults (9714, 9715, 9717, 9718, 9722, 9733, 9734, 9750; 9735/qr_recheck already seeded in 0001)
INSERT INTO master_version (kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason, payload_json)
VALUES
  (9714, '', 1, 9016, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 CEO capex approval threshold ₹12,00,000 (md_14)',
    '{"capex_ceo_threshold_paise": 120000000, "currency_code": "INR"}'::jsonb),
  (9715, '', 1, 9016, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 retention 5% (500 bps), 6m/12m release (md_41, DM-W279)',
    '{"retention_bps": 500, "default_release_months": 6, "major_release_months": 12}'::jsonb),
  (9717, '', 1, 9013, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 upkeep calendar 30d/180d/90d/24m (md_45)',
    '{"first_fm_visit_days": 30, "upkeep_cycle_days": 180, "pest_midpoint_days": 90, "ac_inverter_water_days": 90, "battery_life_months": 24}'::jsonb),
  (9718, '', 1, 9016, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 GC early advance cap ₹6,00,000 (md_32, DM-W432)',
    '{"gc_advance_cap_paise": 60000000, "currency_code": "INR"}'::jsonb),
  (9733, 'boq_thresholds', 1, 9016, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 BOQ variance thresholds (md_35)',
    '{"qty_variance_pct_bp": 1000, "rate_variance_pct_bp": 500, "area_outlier_pct_bp": 1500}'::jsonb),
  (9733, 'kaizen_window', 1, 9016, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 Kaizen lookback window (md_51)',
    '{"min_finished_stores": 5, "lookback_months": 6}'::jsonb),
  (9733, 'health_rules', 1, 9016, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 project health rules — counts only (md_50, DM-W302)',
    '{"amber_grace_days": 2, "red_over_days": 3, "programme_single_colour": false}'::jsonb),
  (9733, 'fitment_scale', 1, 9003, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 TDD fitment score scale (md_4)',
    '{"scale": [{"code": "HIGH", "label": "Ready with routine fit-out", "points": 80}, {"code": "MEDIUM", "label": "Needs condition clearance", "points": 60}, {"code": "LOW", "label": "Structural or MEP risk", "points": 40}]}'::jsonb),
  (9734, 'returns_limit', 1, 9016, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 returns before escalation = 2 (DM-W32)',
    '{"max_returns_before_escalation": 2}'::jsonb),
  (9734, 'eng_limits', 1, 9003, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 property engineering visit/desk limits (DM-W350)',
    '{"visit_days": 3, "desk_days": 1}'::jsonb),
  (9734, 'pack_schedule', 1, 9016, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 automatic Monday & 1st-of-month pack schedule (md_49, DM-W423)',
    '{"weekly_day_of_week": 1, "weekly_time_ist": "09:00", "monthly_day": 1, "monthly_time_ist": "09:00"}'::jsonb),
  (9734, 'delivery_retries', 1, 9020, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 outbox retry & 30d outside phone session TTL (md_52..54, DM-W332)',
    '{"max_attempts": 5, "backoff_minutes": [1, 5, 15, 60, 240], "outside_session_days": 30, "push_to_email_backup_hours": 4}'::jsonb),
  (9734, 'reminder_ladder', 1, 9016, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 3-day open-step reminder cadence (DM-W356)',
    '{"no_limit_remind_every_days": 3}'::jsonb),
  (9734, 'ooo_waits', 1, 9016, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 away/unset reporting manager hold rule (H21, DM-W314)',
    '{"hold_with_away_manager": true}'::jsonb),
  (9735, 'paint_and_photos', 1, 9002, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 paint shades and minimum 2 photos per event (md_47)',
    '{"allowed_paint_shades": [{"code": "ORG-WHITE", "name": "Warm Clinical White"}, {"code": "ORG-ACCENT", "name": "NorthstarOps Accent"}], "min_photos_per_event": 2}'::jsonb),
  (9735, 'repeat_fault', 1, 9013, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 30-day repeat-fault detection window (md_48)',
    '{"repeat_fault_window_days": 30}'::jsonb),
  (9738, '', 1, 9005, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 clubbed design pack file kinds (md_29, DM-W351)',
    '{"file_kinds": [{"key": "render_3d", "label": "3D renders & fixture layout", "allowed_extensions": [".pdf", ".png", ".jpg"], "required_in_clubbed_pack": true}, {"key": "gfc_drawings", "label": "GFC architectural & MEP drawings", "allowed_extensions": [".pdf"], "required_in_clubbed_pack": true}, {"key": "unpriced_boq", "label": "Unpriced store BOQ workbook", "allowed_extensions": [".xlsx"], "required_in_clubbed_pack": true}]}'::jsonb),
  (9750, '', 1, 9003, TIMESTAMPTZ '2026-11-27T00:00:00Z', 'Initial v1 GFC drawing legend categories (md_36)',
    '{"categories": [{"code": "01", "name": "Demolition & Civil"}, {"code": "02", "name": "Electrical & Lighting"}, {"code": "03", "name": "HVAC & Exhaust"}, {"code": "04", "name": "Plumbing & Drainage"}, {"code": "05", "name": "Furniture & Millwork"}, {"code": "06", "name": "Signage & Branding"}, {"code": "07", "name": "IT, CCTV & Networking"}, {"code": "08", "name": "Fire & Safety"}]}'::jsonb);

COMMIT;
