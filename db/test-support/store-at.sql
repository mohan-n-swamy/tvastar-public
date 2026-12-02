-- =============================================================================
-- Tvastar Test Support: test_support.store_at()
-- Applied ONLY to isolated *_test databases via TEST_MIGRATOR_DATABASE_URL.
-- Advances a synthetic store cleanly through state_transition to Ch 1..Ch 7
-- entry states so parallel Wave 2 chapter suites run independently without
-- calling earlier chapters' HTTP endpoints (00-HLD §14, 17-repo §14.2).
-- =============================================================================

DO $$
BEGIN
  IF current_database() !~ '(^|[_-])test($|[_-])' THEN
    RAISE EXCEPTION 'test_support/store-at.sql refuses non-test database "%" (DM-W29, D14)', current_database()
      USING ERRCODE = '42501';
  END IF;
END $$;

CREATE SCHEMA IF NOT EXISTS test_support;

CREATE OR REPLACE FUNCTION test_support.store_at(
  p_stage            TEXT,
  p_city_code        TEXT    DEFAULT 'BLR',
  p_cluster_code     TEXT    DEFAULT NULL,
  p_created_by       BIGINT  DEFAULT NULL,
  p_pm_user_id       BIGINT  DEFAULT NULL,
  p_agency_user_id   BIGINT  DEFAULT NULL,
  p_vendor_user_id   BIGINT  DEFAULT NULL,
  p_retail_coord_id  BIGINT  DEFAULT NULL,
  p_city_head_id     BIGINT  DEFAULT NULL,
  p_cpo_user_id      BIGINT  DEFAULT NULL,
  p_store_name       TEXT    DEFAULT NULL
)
RETURNS TABLE (
  store_id           BIGINT,
  property_ref       TEXT,
  store_code         TEXT,
  city_id            BIGINT,
  cluster_id         BIGINT,
  status_code        SMALLINT,
  stage_reached      TEXT,
  design_pack_id     BIGINT,
  store_estimate_id  BIGINT,
  uploaded_po_id     BIGINT,
  boq_line_id        BIGINT,
  walkthrough_id     BIGINT
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = tvastar, test_support, public
AS $$
#variable_conflict use_column
DECLARE
  v_norm_stage       TEXT := lower(btrim(coalesce(p_stage, 'ch1')));
  v_rank             INTEGER;
  v_today            DATE := (now() AT TIME ZONE 'Asia/Kolkata')::date;

  -- Save prior session GUCs so callers' RLS context is untouched after return
  v_prev_scope_all   TEXT := coalesce(current_setting('app.scope_all', true), '');
  v_prev_comm        TEXT := coalesce(current_setting('app.commercial_allowed', true), '');
  v_prev_keeper      TEXT := coalesce(current_setting('app.settings_keeper', true), '');
  v_prev_roles       TEXT := coalesce(current_setting('app.role_codes', true), '');
  v_prev_vendor      TEXT := coalesce(current_setting('app.vendor_company_id', true), '');
  v_prev_uid         TEXT := coalesce(current_setting('app.user_id', true), '');

  v_zone_id          BIGINT;
  v_city_id          BIGINT;
  v_cluster_id       BIGINT;
  v_prop_seq         INTEGER;
  v_store_seq        INTEGER;
  v_property_ref     TEXT;
  v_store_code       TEXT := NULL;
  v_day_limits_mv_id BIGINT;
  v_capex_mv_id      BIGINT;
  v_sched_mv_id      BIGINT;

  v_hunter_id        BIGINT := p_created_by;
  v_pm_id            BIGINT := p_pm_user_id;
  v_proj_head_id     BIGINT;
  v_retail_head_id   BIGINT;
  v_retail_coord_id  BIGINT := p_retail_coord_id;
  v_city_head_id     BIGINT := p_city_head_id;
  v_cpo_id           BIGINT := p_cpo_user_id;
  v_proc_id          BIGINT;
  v_agency_user_id   BIGINT := p_agency_user_id;
  v_vendor_user_id   BIGINT := p_vendor_user_id;
  v_agency_co_id     BIGINT;
  v_vendor_co_id     BIGINT;

  v_store_id         BIGINT;
  v_status_code      SMALLINT := 1001;
  v_cycle_id         BIGINT;
  v_bundle_id        BIGINT;
  v_lease_file_id    UUID;
  v_sdr_file_id      UUID;
  v_render_file_id   UUID;
  v_gfc_file_id      UUID;
  v_boq_file_id      UUID;
  v_po_file_id       UUID;
  v_video_file_id    UUID;
  v_boq_parsed_id    BIGINT;
  v_po_parsed_id     BIGINT;
  v_sdr_id           BIGINT;
  v_render_id        BIGINT;
  v_gfc_id           BIGINT;
  v_boq_deliv_id     BIGINT;
  v_design_pack_id   BIGINT := NULL;
  v_boq_line_id      BIGINT := NULL;
  v_estimate_id      BIGINT := NULL;
  v_po_id            BIGINT := NULL;
  v_walkthrough_id   BIGINT := NULL;
  v_sha_seed         TEXT;
  v_stage_day        SMALLINT;
  v_stage_no         SMALLINT;
BEGIN
  v_rank := CASE v_norm_stage
    WHEN '1001'         THEN 0
    WHEN 'shortlisted'  THEN 0
    WHEN 'ch1'          THEN 1
    WHEN '1002'         THEN 1
    WHEN 'tdd_a'        THEN 1
    WHEN 'ch2'          THEN 2
    WHEN 'm1'           THEN 2
    WHEN 'm2'           THEN 2
    WHEN '1005'         THEN 2
    WHEN 'ch3'          THEN 3
    WHEN 'design_ready' THEN 3
    WHEN '2204'         THEN 3
    WHEN 'ch4'          THEN 4
    WHEN 'po_ready'     THEN 4
    WHEN 'construction' THEN 4
    WHEN '3103'         THEN 4
    WHEN 'ch5'          THEN 5
    WHEN 'takeover'     THEN 5
    WHEN '4203'         THEN 5
    WHEN 'ch6'          THEN 6
    WHEN 'ch7'          THEN 6
    WHEN 'live'         THEN 6
    WHEN '5104'         THEN 6
    ELSE NULL
  END;

  IF v_rank IS NULL THEN
    RAISE EXCEPTION 'test_support.store_at: unsupported stage "%" (expected ch1..ch7, shortlisted, m1, m2, design_ready, po_ready, takeover, live)', p_stage
      USING ERRCODE = '22023';
  END IF;

  -- Temporarily enable internal commercial worker GUCs to assemble fixture rows under FORCE RLS
  PERFORM set_config('app.scope_all', 'on', true);
  PERFORM set_config('app.commercial_allowed', 'on', true);
  PERFORM set_config('app.settings_keeper', 'on', true);
  PERFORM set_config('app.role_codes', '9023', true);
  PERFORM set_config('app.vendor_company_id', '', true);
  PERFORM set_config('app.user_id', '', true);

  -- 1. Ensure city (and optional cluster) exist; lock city row FOR UPDATE to mint unique property_ref / store_code
  SELECT id INTO v_city_id
    FROM tvastar.city
   WHERE city_code = upper(btrim(p_city_code))
     AND active = true
   FOR UPDATE;

  IF v_city_id IS NULL THEN
    INSERT INTO tvastar.zone (zone_code, name, active, extra_fields_json)
    VALUES ('SYN-ZONE', 'Synthetic Test Zone', true, '{"synthetic":true}'::jsonb)
    ON CONFLICT (zone_code) DO UPDATE SET name = EXCLUDED.name
    RETURNING id INTO v_zone_id;

    INSERT INTO tvastar.city (zone_id, city_code, name, active, extra_fields_json)
    VALUES (v_zone_id, upper(btrim(p_city_code)), 'Synthetic ' || upper(btrim(p_city_code)), true, '{"synthetic":true}'::jsonb)
    RETURNING id INTO v_city_id;
  END IF;

  SELECT next_property_seq, next_store_seq
    INTO v_prop_seq, v_store_seq
    FROM tvastar.city
   WHERE id = v_city_id
   FOR UPDATE;

  v_property_ref := upper(btrim(p_city_code)) || '-P-' || lpad(v_prop_seq::text, 4, '0');
  UPDATE tvastar.city SET next_property_seq = v_prop_seq + 1 WHERE id = v_city_id;

  IF v_rank >= 2 THEN
    v_store_code := upper(btrim(p_city_code)) || lpad(v_store_seq::text, 4, '0');
    UPDATE tvastar.city SET next_store_seq = v_store_seq + 1 WHERE id = v_city_id;
  END IF;

  IF p_cluster_code IS NOT NULL AND btrim(p_cluster_code) <> '' THEN
    SELECT id INTO v_cluster_id
      FROM tvastar.cluster
     WHERE city_id = v_city_id
       AND cluster_code = btrim(p_cluster_code)
       AND active = true
     LIMIT 1;
    IF v_cluster_id IS NULL THEN
      INSERT INTO tvastar.cluster (city_id, cluster_code, name, active, extra_fields_json)
      VALUES (v_city_id, btrim(p_cluster_code), 'Synthetic Cluster ' || btrim(p_cluster_code), true, '{"synthetic":true}'::jsonb)
      RETURNING id INTO v_cluster_id;
    END IF;
  END IF;

  -- 2. Resolve Layer 1 Settings versions
  SELECT id INTO v_day_limits_mv_id
    FROM tvastar.master_version
   WHERE kind_code = 9701 AND sub_key = ''
   ORDER BY version_no DESC
   LIMIT 1;
  IF v_day_limits_mv_id IS NULL THEN
    RAISE EXCEPTION 'test_support.store_at: missing day_limits master_version (kind_code=9701)';
  END IF;

  SELECT id INTO v_capex_mv_id
    FROM tvastar.master_version
   WHERE kind_code = 9714 AND sub_key = ''
   ORDER BY version_no DESC
   LIMIT 1;
  IF v_capex_mv_id IS NULL THEN
    v_capex_mv_id := v_day_limits_mv_id;
  END IF;

  -- 3. Resolve or create minimal synthetic actors (.invalid emails only)
  IF v_hunter_id IS NULL THEN
    SELECT id INTO v_hunter_id FROM tvastar.app_user WHERE email_ci = 'ts.hunter@ops.example.invalid' AND active = true LIMIT 1;
    IF v_hunter_id IS NULL THEN
      INSERT INTO tvastar.app_user (email_ci, display_name, is_outside, extra_fields_json)
      VALUES ('ts.hunter@ops.example.invalid', 'Test Support Hunter', false, '{"synthetic":true,"fixture":"store_at"}'::jsonb)
      RETURNING id INTO v_hunter_id;
    END IF;
  END IF;

  IF v_pm_id IS NULL THEN
    SELECT id INTO v_pm_id FROM tvastar.app_user WHERE email_ci = 'ts.pm@ops.example.invalid' AND active = true LIMIT 1;
    IF v_pm_id IS NULL THEN
      INSERT INTO tvastar.app_user (email_ci, display_name, is_outside, extra_fields_json)
      VALUES ('ts.pm@ops.example.invalid', 'Test Support PM', false, '{"synthetic":true,"fixture":"store_at"}'::jsonb)
      RETURNING id INTO v_pm_id;
    END IF;
  END IF;

  SELECT id INTO v_proj_head_id FROM tvastar.app_user WHERE email_ci = 'ts.projhead@ops.example.invalid' AND active = true LIMIT 1;
  IF v_proj_head_id IS NULL THEN
    INSERT INTO tvastar.app_user (email_ci, display_name, is_outside, extra_fields_json)
    VALUES ('ts.projhead@ops.example.invalid', 'Test Support Project Head', false, '{"synthetic":true,"fixture":"store_at"}'::jsonb)
    RETURNING id INTO v_proj_head_id;
  END IF;

  SELECT id INTO v_retail_head_id FROM tvastar.app_user WHERE email_ci = 'ts.retailhead@ops.example.invalid' AND active = true LIMIT 1;
  IF v_retail_head_id IS NULL THEN
    INSERT INTO tvastar.app_user (email_ci, display_name, is_outside, extra_fields_json)
    VALUES ('ts.retailhead@ops.example.invalid', 'Test Support Retail Head', false, '{"synthetic":true,"fixture":"store_at"}'::jsonb)
    RETURNING id INTO v_retail_head_id;
  END IF;

  IF v_retail_coord_id IS NULL THEN
    SELECT id INTO v_retail_coord_id FROM tvastar.app_user WHERE email_ci = 'ts.retailcoord@ops.example.invalid' AND active = true LIMIT 1;
    IF v_retail_coord_id IS NULL THEN
      INSERT INTO tvastar.app_user (email_ci, display_name, is_outside, extra_fields_json)
      VALUES ('ts.retailcoord@ops.example.invalid', 'Test Support Retail Coordinator', false, '{"synthetic":true,"fixture":"store_at"}'::jsonb)
      RETURNING id INTO v_retail_coord_id;
    END IF;
  END IF;

  IF v_city_head_id IS NULL THEN
    SELECT id INTO v_city_head_id FROM tvastar.app_user WHERE email_ci = 'ts.cityhead@ops.example.invalid' AND active = true LIMIT 1;
    IF v_city_head_id IS NULL THEN
      INSERT INTO tvastar.app_user (email_ci, display_name, is_outside, extra_fields_json)
      VALUES ('ts.cityhead@ops.example.invalid', 'Test Support City Head', false, '{"synthetic":true,"fixture":"store_at"}'::jsonb)
      RETURNING id INTO v_city_head_id;
    END IF;
  END IF;

  IF v_cpo_id IS NULL THEN
    SELECT id INTO v_cpo_id FROM tvastar.app_user WHERE email_ci = 'ts.cpo@ops.example.invalid' AND active = true LIMIT 1;
    IF v_cpo_id IS NULL THEN
      INSERT INTO tvastar.app_user (email_ci, display_name, is_outside, extra_fields_json)
      VALUES ('ts.cpo@ops.example.invalid', 'Test Support CPO', false, '{"synthetic":true,"fixture":"store_at"}'::jsonb)
      RETURNING id INTO v_cpo_id;
    END IF;
  END IF;

  SELECT id INTO v_proc_id FROM tvastar.app_user WHERE email_ci = 'ts.procurement@ops.example.invalid' AND active = true LIMIT 1;
  IF v_proc_id IS NULL THEN
    INSERT INTO tvastar.app_user (email_ci, display_name, is_outside, extra_fields_json)
    VALUES ('ts.procurement@ops.example.invalid', 'Test Support Procurement', false, '{"synthetic":true,"fixture":"store_at"}'::jsonb)
    RETURNING id INTO v_proc_id;
  END IF;

  -- 4. Stage 0: Create shortlisted store (0 -> 1001 verified in state_transition)
  IF NOT EXISTS (SELECT 1 FROM tvastar.state_transition WHERE from_code = 0 AND to_code = 1001) THEN
    RAISE EXCEPTION 'test_support.store_at: missing state_transition 0 -> 1001';
  END IF;

  INSERT INTO tvastar.store (
    property_ref,
    store_code,
    project_type_code,
    city_id,
    cluster_id,
    name,
    address,
    carpet_area_sqft,
    template_sqft,
    monthly_rent_paise,
    currency_code,
    landlord_name,
    status_code,
    pm_user_id,
    day_limits_version_id,
    extra_fields_json,
    created_by
  ) VALUES (
    v_property_ref,
    v_store_code,
    9736::smallint,
    v_city_id,
    v_cluster_id,
    coalesce(p_store_name, 'Synthetic Fixture Store ' || v_property_ref),
    'Synthetic Plot ' || v_property_ref,
    220,
    200,
    7000000,
    'INR',
    'Synthetic Fixture Landlord',
    1001::smallint,
    v_pm_id,
    v_day_limits_mv_id,
    jsonb_build_object('synthetic', true, 'fixture', 'store_at', 'target_stage', v_norm_stage),
    v_hunter_id
  )
  RETURNING id INTO v_store_id;

  v_sha_seed := v_property_ref || ':' || v_store_id::text;

  INSERT INTO tvastar.audit_event (
    store_id, actor_user_id, origin_code, event_type_code,
    subject_table, subject_id, from_code, to_code, delta_json, effective_at
  ) VALUES (
    v_store_id, v_hunter_id, 9903::smallint, 9911::smallint,
    'store', v_store_id::text, 0::smallint, 1001::smallint,
    '{"after":{"status_code":1001}}'::jsonb, now()
  );

  INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, assigned_by)
  SELECT v_pm_id, v_store_id, 9002::smallint, v_proj_head_id
   WHERE NOT EXISTS (
     SELECT 1 FROM tvastar.user_store_assignment
      WHERE user_id = v_pm_id AND store_id = v_store_id AND role_code = 9002 AND revoked_at IS NULL
   );

  -- 5. Stage 1 (Ch 1 entry): 1001 -> 1002 (TDD Part A filled)
  IF v_rank >= 1 THEN
    IF NOT EXISTS (SELECT 1 FROM tvastar.state_transition WHERE from_code = 1001 AND to_code = 1002) THEN
      RAISE EXCEPTION 'test_support.store_at: missing state_transition 1001 -> 1002';
    END IF;

    INSERT INTO tvastar.tdd_assessment (
      store_id, part_code, version_no, has_risk, submitted_by, submitted_at, answers_json
    ) VALUES (
      v_store_id, 9761::smallint, 1, false, v_hunter_id, now() - interval '25 days', '{"synthetic":true}'::jsonb
    );

    UPDATE tvastar.store SET status_code = 1002, version = version + 1 WHERE id = v_store_id;
    v_status_code := 1002;

    INSERT INTO tvastar.audit_event (
      store_id, actor_user_id, origin_code, event_type_code,
      subject_table, subject_id, from_code, to_code, delta_json, effective_at
    ) VALUES (
      v_store_id, v_hunter_id, 9903::smallint, 9911::smallint,
      'store', v_store_id::text, 1001::smallint, 1002::smallint,
      '{"before":{"status_code":1001},"after":{"status_code":1002}}'::jsonb, now()
    );
  END IF;

  -- 6. Stage 2 (Ch 2 entry): 1002 -> 1003 -> 1004 -> 1005 (M1) + M2 Signed Lease (1202) + Site Handover Confirmed (1402)
  IF v_rank >= 2 THEN
    INSERT INTO tvastar.tdd_assessment (
      store_id, part_code, version_no, fitment_score, has_risk, submitted_by, submitted_at, answers_json
    ) VALUES (
      v_store_id, 9762::smallint, 1, 84.50, false, v_pm_id, now() - interval '22 days', '{"synthetic":true}'::jsonb
    );

    INSERT INTO tvastar.approval_cycle (
      store_id, kind_code, subject_table, subject_id, subject_version, cycle_no, opened_at, closed_at
    ) VALUES (
      v_store_id, 9771::smallint, 'store', v_store_id, 1, 1, now() - interval '21 days', now() - interval '20 days'
    )
    RETURNING id INTO v_cycle_id;

    INSERT INTO tvastar.approval_turn (
      approval_cycle_id, round_no, approver_role_code, assigned_user_id, status_code, due_at, decided_by, decided_at
    ) VALUES
      (v_cycle_id, 1, 9003::smallint, v_proj_head_id, 1102::smallint, now() - interval '20 days', v_proj_head_id, now() - interval '20 days'),
      (v_cycle_id, 1, 9004::smallint, v_city_head_id, 1102::smallint, now() - interval '20 days', v_city_head_id, now() - interval '20 days'),
      (v_cycle_id, 1, 9005::smallint, v_retail_head_id, 1102::smallint, now() - interval '20 days', v_retail_head_id, now() - interval '20 days');

    -- Walk 1002 -> 1003 -> 1004 -> 1005 cleanly
    UPDATE tvastar.store SET status_code = 1003, fitment_score = 84.50, version = version + 1 WHERE id = v_store_id;
    UPDATE tvastar.store SET status_code = 1004, version = version + 1 WHERE id = v_store_id;
    UPDATE tvastar.store
       SET status_code = 1005,
           m2_emitted_at = now() - interval '19 days',
           committed_handover_date = v_today - 15,
           effective_handover_date = v_today - 14,
           rent_free_start_date = v_today - 14,
           rent_free_days = 45,
           rent_start_date = v_today + 31,
           version = version + 1
     WHERE id = v_store_id;
    v_status_code := 1005;

    INSERT INTO tvastar.file_blob (
      sha256, mime, size_bytes, original_filename, artifact_kind_code,
      capture_source_code, store_id, is_commercial, uploaded_by
    ) VALUES (
      encode(sha256((v_sha_seed || ':lease')::bytea), 'hex'),
      'application/pdf', 4096, v_property_ref || '-lease.pdf',
      9323::smallint, 9302::smallint, v_store_id, false, v_hunter_id
    )
    RETURNING id INTO v_lease_file_id;

    INSERT INTO tvastar.agreement_record (
      store_id, version_no, status_code, signed_file_id, is_signed_confirmed,
      signed_on, committed_handover_date, rent_free_start_date, rent_free_days,
      rent_start_date, melento_ref, recorded_by
    ) VALUES (
      v_store_id, 1, 1202::smallint, v_lease_file_id, true,
      v_today - 19, v_today - 15, v_today - 14, 45,
      v_today + 31, 'SYN-MELENTO-' || v_property_ref, v_hunter_id
    );

    INSERT INTO tvastar.site_handover_claim (
      store_id, claim_no, claimed_by, claimed_by_role_code, claimed_date,
      pm_due_usual_at, pm_due_max_at, status_code, decided_by, decided_at
    ) VALUES (
      v_store_id, 1, v_hunter_id, 9001::smallint, v_today - 14,
      now() - interval '13 days', now() - interval '12 days',
      1402::smallint, v_pm_id, now() - interval '14 days'
    );

    INSERT INTO tvastar.audit_event (
      store_id, actor_user_id, origin_code, event_type_code,
      subject_table, subject_id, from_code, to_code, delta_json, effective_at
    ) VALUES (
      v_store_id, v_proj_head_id, 9903::smallint, 9911::smallint,
      'store', v_store_id::text, 1004::smallint, 1005::smallint,
      '{"before":{"status_code":1004},"after":{"status_code":1005}}'::jsonb, now()
    );
  END IF;

  -- 7. Stage 3 (Ch 3 entry): Approved SDR/3D/GFC/BOQ + Accepted Design Pack (2204) + Unpriced store_boq_line
  IF v_rank >= 3 THEN
    IF v_agency_user_id IS NOT NULL THEN
      SELECT vendor_company_id INTO v_agency_co_id FROM tvastar.app_user WHERE id = v_agency_user_id;
    END IF;
    IF v_agency_co_id IS NULL THEN
      SELECT id INTO v_agency_co_id
        FROM tvastar.vendor_company
       WHERE kind_code = 9732 AND active = true
       ORDER BY id ASC
       LIMIT 1;
      IF v_agency_co_id IS NULL THEN
        INSERT INTO tvastar.vendor_company (kind_code, legal_name, active, extra_fields_json)
        VALUES (9732::smallint, 'Test Support Design Agency', true, '{"synthetic":true}'::jsonb)
        RETURNING id INTO v_agency_co_id;
      END IF;
    END IF;
    IF v_agency_user_id IS NULL THEN
      SELECT id INTO v_agency_user_id FROM tvastar.app_user WHERE email_ci = 'ts.agency@agency-syn.invalid' AND active = true LIMIT 1;
      IF v_agency_user_id IS NULL THEN
        INSERT INTO tvastar.app_user (email_ci, display_name, is_outside, vendor_company_id, extra_fields_json)
        VALUES ('ts.agency@agency-syn.invalid', 'Test Support Agency', true, v_agency_co_id, '{"synthetic":true}'::jsonb)
        RETURNING id INTO v_agency_user_id;
      END IF;
    END IF;

    IF v_vendor_user_id IS NOT NULL THEN
      SELECT vendor_company_id INTO v_vendor_co_id FROM tvastar.app_user WHERE id = v_vendor_user_id;
    END IF;
    IF v_vendor_co_id IS NULL THEN
      SELECT id INTO v_vendor_co_id
        FROM tvastar.vendor_company
       WHERE kind_code = 9731 AND active = true
       ORDER BY id ASC
       LIMIT 1;
      IF v_vendor_co_id IS NULL THEN
        INSERT INTO tvastar.vendor_company (kind_code, legal_name, active, extra_fields_json)
        VALUES (9731::smallint, 'Test Support Build Vendor', true, '{"synthetic":true}'::jsonb)
        RETURNING id INTO v_vendor_co_id;
      END IF;
    END IF;
    IF v_vendor_user_id IS NULL THEN
      SELECT id INTO v_vendor_user_id FROM tvastar.app_user WHERE email_ci = 'ts.vendor@vendor-syn.invalid' AND active = true LIMIT 1;
      IF v_vendor_user_id IS NULL THEN
        INSERT INTO tvastar.app_user (email_ci, display_name, is_outside, vendor_company_id, extra_fields_json)
        VALUES ('ts.vendor@vendor-syn.invalid', 'Test Support Build Vendor', true, v_vendor_co_id, '{"synthetic":true}'::jsonb)
        RETURNING id INTO v_vendor_user_id;
      END IF;
    END IF;

    INSERT INTO tvastar.vendor_allocation (store_id, po_type_code, vendor_company_id, proposal_status_code, selected_by)
    SELECT v_store_id, 9101::smallint, v_vendor_co_id, 2920::smallint, v_proj_head_id
     WHERE NOT EXISTS (
       SELECT 1 FROM tvastar.vendor_allocation
        WHERE store_id = v_store_id AND po_type_code = 9101 AND active = true
     );

    INSERT INTO tvastar.file_blob (sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code, store_id, is_commercial, uploaded_by)
    VALUES (encode(sha256((v_sha_seed || ':sdr')::bytea), 'hex'), 'application/pdf', 2048, 'sdr.pdf', 9317::smallint, 9302::smallint, v_store_id, false, v_agency_user_id)
    RETURNING id INTO v_sdr_file_id;

    INSERT INTO tvastar.file_blob (sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code, store_id, is_commercial, uploaded_by)
    VALUES (encode(sha256((v_sha_seed || ':render')::bytea), 'hex'), 'application/pdf', 4096, '3d.pdf', 9324::smallint, 9302::smallint, v_store_id, false, v_agency_user_id)
    RETURNING id INTO v_render_file_id;

    INSERT INTO tvastar.file_blob (sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code, store_id, is_commercial, uploaded_by)
    VALUES (encode(sha256((v_sha_seed || ':gfc')::bytea), 'hex'), 'application/pdf', 4096, 'gfc.pdf', 9325::smallint, 9302::smallint, v_store_id, false, v_agency_user_id)
    RETURNING id INTO v_gfc_file_id;

    INSERT INTO tvastar.file_blob (sha256, mime, size_bytes, original_filename, artifact_kind_code, capture_source_code, store_id, is_commercial, uploaded_by)
    VALUES (encode(sha256((v_sha_seed || ':boq')::bytea), 'hex'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 8192, 'boq.xlsx', 9318::smallint, 9302::smallint, v_store_id, false, v_agency_user_id)
    RETURNING id INTO v_boq_file_id;

    INSERT INTO tvastar.parsed_document (
      store_id, file_id, document_kind_code, is_commercial, parser_kind_code,
      status_code, extracted_json, confirmed_by, confirmed_at
    ) VALUES (
      v_store_id, v_boq_file_id, 9318::smallint, false, 9810::smallint,
      8730::smallint, '{"lines":1,"synthetic":true}'::jsonb, v_retail_coord_id, now() - interval '10 days'
    )
    RETURNING id INTO v_boq_parsed_id;

    v_bundle_id := nextval('tvastar.design_bundle_seq');

    INSERT INTO tvastar.design_deliverable (
      store_id, vendor_company_id, deliverable_kind_code, version_no, status_code,
      file_id, submitted_by, submitted_at, acked_by, acked_at
    ) VALUES (
      v_store_id, v_agency_co_id, 9746::smallint, 1, 2006::smallint,
      v_sdr_file_id, v_agency_user_id, now() - interval '13 days', v_pm_id, now() - interval '12 days'
    )
    RETURNING id INTO v_sdr_id;

    INSERT INTO tvastar.design_deliverable (
      store_id, vendor_company_id, deliverable_kind_code, submission_bundle_id, version_no, status_code,
      file_id, submitted_by, submitted_at
    ) VALUES (
      v_store_id, v_agency_co_id, 9747::smallint, v_bundle_id, 1, 2004::smallint,
      v_render_file_id, v_agency_user_id, now() - interval '11 days'
    )
    RETURNING id INTO v_render_id;

    INSERT INTO tvastar.design_deliverable (
      store_id, vendor_company_id, deliverable_kind_code, submission_bundle_id, version_no, status_code,
      file_id, submitted_by, submitted_at
    ) VALUES (
      v_store_id, v_agency_co_id, 9748::smallint, v_bundle_id, 1, 2004::smallint,
      v_gfc_file_id, v_agency_user_id, now() - interval '11 days'
    )
    RETURNING id INTO v_gfc_id;

    INSERT INTO tvastar.design_deliverable (
      store_id, vendor_company_id, deliverable_kind_code, submission_bundle_id, version_no, status_code,
      file_id, parsed_document_id, submitted_by, submitted_at
    ) VALUES (
      v_store_id, v_agency_co_id, 9749::smallint, v_bundle_id, 1, 2004::smallint,
      v_boq_file_id, v_boq_parsed_id, v_agency_user_id, now() - interval '11 days'
    )
    RETURNING id INTO v_boq_deliv_id;

    INSERT INTO tvastar.store_boq_line (
      store_id, boq_version_no, line_no, source_file_id, parsed_document_id,
      started_from_sqft, package_code, work_category, item_code, po_type_code,
      title, specification, unit, quantity, extra_fields_json
    ) VALUES (
      v_store_id, 1, 1, v_boq_file_id, v_boq_parsed_id,
      200, 9151::smallint, 'Civil & Partitions', 'SYN-CIV-001', 9101::smallint,
      'Synthetic Partition Wall', 'Synthetic gypsum partition 100mm', 'sqft', 200, '{"synthetic":true}'::jsonb
    )
    RETURNING id INTO v_boq_line_id;

    INSERT INTO tvastar.design_pack (
      store_id, version_no, status_code, started_from_sqft,
      render_deliverable_id, gfc_deliverable_id, boq_deliverable_id,
      released_by, released_at, reviewed_by, accepted_at
    ) VALUES (
      v_store_id, 1, 2204::smallint, 200,
      v_render_id, v_gfc_id, v_boq_deliv_id,
      v_retail_coord_id, now() - interval '9 days', v_pm_id, now() - interval '8 days'
    )
    RETURNING id INTO v_design_pack_id;

    UPDATE tvastar.store
       SET design_accepted_date = v_today - 9,
           design_ready_date = v_today - 8,
           version = version + 1
     WHERE id = v_store_id;
  END IF;

  -- 8. Stage 4 (Ch 4 entry): Priced BOQ + Approved Estimate (3003) + Confirmed/Advance-Paid PO (3103) + 16d Schedule & 5 Quality Stages
  IF v_rank >= 4 THEN
    INSERT INTO tvastar.store_boq_line_commercial (
      store_boq_line_id, store_id, effective_rate_paise, tax_bp,
      line_amount_paise, line_tax_paise, priced_by, priced_at
    ) VALUES (
      v_boq_line_id, v_store_id, 150000, 1800,
      30000000, 5400000, v_pm_id, now() - interval '7 days'
    );

    INSERT INTO tvastar.store_estimate (
      store_id, version_no, boq_version_no, status_code, started_from_sqft,
      boq_total_paise, outside_boq_total_paise, grand_total_paise, tax_paise,
      capex_limit_version_id, approver_role_code, submitted_by, submitted_at, approved_by, approved_at
    ) VALUES (
      v_store_id, 1, 1, 3003::smallint, 200,
      30000000, 0, 30000000, 5400000,
      v_capex_mv_id, 9016::smallint, v_pm_id, now() - interval '7 days', v_cpo_id, now() - interval '6 days'
    )
    RETURNING id INTO v_estimate_id;

    INSERT INTO tvastar.file_blob (
      sha256, mime, size_bytes, original_filename, artifact_kind_code,
      capture_source_code, store_id, is_commercial, vendor_company_id, uploaded_by
    ) VALUES (
      encode(sha256((v_sha_seed || ':po')::bytea), 'hex'),
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 8192,
      'SYN-PO-' || v_property_ref || '.xlsx', 9319::smallint, 9302::smallint,
      v_store_id, true, v_vendor_co_id, v_proc_id
    )
    RETURNING id INTO v_po_file_id;

    INSERT INTO tvastar.parsed_document (
      store_id, file_id, document_kind_code, is_commercial, vendor_company_id,
      parser_kind_code, status_code, extracted_json, confirmed_by, confirmed_at
    ) VALUES (
      v_store_id, v_po_file_id, 9319::smallint, true, v_vendor_co_id,
      9810::smallint, 8730::smallint, '{"po_lines":1,"synthetic":true}'::jsonb,
      v_proc_id, now() - interval '5 days'
    )
    RETURNING id INTO v_po_parsed_id;

    INSERT INTO tvastar.uploaded_po (
      store_id, po_number, po_type_code, vendor_company_id, source_file_id, parsed_document_id,
      status_code, requested_by, issued_date, uploaded_by, uploaded_at, confirmed_by, confirmed_at, advance_recorded_at
    ) VALUES (
      v_store_id, 'SYN-PO-' || v_property_ref || '-01', 9101::smallint, v_vendor_co_id, v_po_file_id, v_po_parsed_id,
      3103::smallint, v_pm_id, v_today - 5, v_proc_id, now() - interval '5 days',
      v_proc_id, now() - interval '5 days', now() - interval '4 days'
    )
    RETURNING id INTO v_po_id;

    INSERT INTO tvastar.uploaded_po_commercial (
      uploaded_po_id, base_amount_paise, tax_paise, held_advance_paise, is_zero_advance,
      currency_code, retention_bps, retention_months, source_file_id, updated_by
    ) VALUES (
      v_po_id, 30000000, 5400000, 0, true, 'INR', 500, 12, v_po_file_id, v_proc_id
    );

    INSERT INTO tvastar.uploaded_po_line (
      uploaded_po_id, store_boq_line_id, line_no, item_code, description,
      unit, quantity, rate_paise, tax_bp, amount_paise, extra_fields_json
    ) VALUES (
      v_po_id, v_boq_line_id, 1, 'SYN-CIV-001', 'Synthetic Partition Wall',
      'sqft', 200, 150000, 1800, 30000000, '{"synthetic":true}'::jsonb
    );

    INSERT INTO tvastar.boq_line_po_coverage (
      store_id, store_boq_line_id, po_type_code, uploaded_po_id, po_number, po_status_code
    ) VALUES (
      v_store_id, v_boq_line_id, 9101::smallint, v_po_id, 'SYN-PO-' || v_property_ref || '-01', 3103::smallint
    );

    -- Ensure ServiceHub 16-day schedule template master_version exists (kind_code = 9707)
    SELECT id INTO v_sched_mv_id
      FROM tvastar.master_version
     WHERE kind_code = 9707 AND sub_key = ''
     ORDER BY version_no DESC
     LIMIT 1;
    IF v_sched_mv_id IS NULL THEN
      INSERT INTO tvastar.master_version (
        kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason, payload_json
      ) VALUES (
        9707, '', 1, 9003, TIMESTAMPTZ '2026-11-27T00:00:00Z',
        'Test support ServiceHub 16-day schedule template (DM-W446, DM-W447)',
        '{"is_occ_store":true,"project_type_code":9736,"max_duration_days":16,"quality_stage_days":[1,6,12,14,16]}'::jsonb
      )
      RETURNING id INTO v_sched_mv_id;
    END IF;

    -- Seed the 5 InfraLead ServiceHub hold-point activities & 5 quality stages (Days 1, 6, 12, 14, 16)
    FOR v_stage_no IN 1..5 LOOP
      v_stage_day := (ARRAY[1, 6, 12, 14, 16])[v_stage_no]::smallint;

      INSERT INTO tvastar.schedule_activity (
        store_id, schedule_master_version_id, activity_code, phase, title,
        responsible_role_code, po_type_code, assigned_vendor_company_id,
        start_day, end_day, planned_start_date, planned_end_date,
        forecast_start_date, forecast_end_date,
        actual_start_date, actual_end_date,
        is_hold_point, quality_stage_no, status_code, sort_order
      ) VALUES (
        v_store_id, v_sched_mv_id, 'HP-' || v_stage_no::text,
        'Phase ' || v_stage_no::text, 'ServiceHub Hold Point Stage ' || v_stage_no::text,
        9002::smallint, 9101::smallint, v_vendor_co_id,
        v_stage_day, v_stage_day,
        v_today + (v_stage_day - 1), v_today + (v_stage_day - 1),
        v_today + (v_stage_day - 1), v_today + (v_stage_day - 1),
        CASE WHEN v_rank >= 5 THEN v_today - (16 - v_stage_day) ELSE NULL END,
        CASE WHEN v_rank >= 5 THEN v_today - (16 - v_stage_day) ELSE NULL END,
        true, v_stage_no,
        CASE WHEN v_rank >= 5 THEN 4003::smallint ELSE 4001::smallint END,
        v_stage_no
      );

      INSERT INTO tvastar.quality_stage (
        store_id, schedule_master_version_id, stage_no, baseline_day, status_code,
        opened_at, signed_complete_at, pm_signed_by, pm_signed_at,
        pm_handover_signed_by, pm_handover_signed_at
      ) VALUES (
        v_store_id, v_sched_mv_id, v_stage_no, v_stage_day,
        CASE
          WHEN v_rank >= 5 THEN 4203::smallint
          WHEN v_stage_no = 1 THEN 4202::smallint
          ELSE 4201::smallint
        END,
        CASE WHEN v_rank >= 5 OR v_stage_no = 1 THEN now() - interval '2 days' ELSE NULL END,
        CASE WHEN v_rank >= 5 THEN now() - interval '1 day' ELSE NULL END,
        CASE WHEN v_rank >= 5 THEN v_pm_id ELSE NULL END,
        CASE WHEN v_rank >= 5 THEN now() - interval '1 day' ELSE NULL END,
        CASE WHEN v_rank >= 5 AND v_stage_no = 5 THEN v_pm_id ELSE NULL END,
        CASE WHEN v_rank >= 5 AND v_stage_no = 5 THEN now() - interval '1 day' ELSE NULL END
      );
    END LOOP;

    UPDATE tvastar.store
       SET construction_start_date = CASE WHEN v_rank >= 5 THEN v_today - 16 ELSE v_today END,
           construction_end_date = CASE WHEN v_rank >= 5 THEN v_today - 1 ELSE NULL END,
           version = version + 1
     WHERE id = v_store_id;
  END IF;

  -- 9. Stage 6 (Ch 6 / Ch 7 / Live entry): Virtual walkthrough signed off (5340) + Go-live record (5104)
  IF v_rank >= 6 THEN
    INSERT INTO tvastar.file_blob (
      sha256, mime, size_bytes, original_filename, artifact_kind_code,
      capture_source_code, captured_at, gps_lat_e6, gps_lng_e6, store_id, is_commercial, uploaded_by
    ) VALUES (
      encode(sha256((v_sha_seed || ':walkthrough')::bytea), 'hex'),
      'video/mp4', 65536, 'walkthrough.mp4', 9326::smallint,
      9301::smallint, now() - interval '1 day', 12971599, 77594563, v_store_id, false, v_pm_id
    )
    RETURNING id INTO v_video_file_id;

    INSERT INTO tvastar.walkthrough_capture (
      store_id, version_no, status_code, video_file_id, video_duration_sec,
      render_deliverable_id, captured_by, captured_at
    ) VALUES (
      v_store_id, 1, 5340::smallint, v_video_file_id, 45,
      v_render_id, v_pm_id, now() - interval '1 day'
    )
    RETURNING id INTO v_walkthrough_id;

    INSERT INTO tvastar.go_live_record (
      store_id, decision_no, status_code, decided_by, go_live_date, snag_snapshot_json
    ) VALUES (
      v_store_id, 1, 5104::smallint, v_city_head_id, v_today, '{"admin_open":0,"retail_critical":0}'::jsonb
    );

    UPDATE tvastar.store
       SET retail_handover_date = v_today - 1,
           go_live_date = v_today,
           version = version + 1
     WHERE id = v_store_id;
  END IF;

  -- Restore prior session GUCs cleanly before returning
  PERFORM set_config('app.scope_all', v_prev_scope_all, true);
  PERFORM set_config('app.commercial_allowed', v_prev_comm, true);
  PERFORM set_config('app.settings_keeper', v_prev_keeper, true);
  PERFORM set_config('app.role_codes', v_prev_roles, true);
  PERFORM set_config('app.vendor_company_id', v_prev_vendor, true);
  PERFORM set_config('app.user_id', v_prev_uid, true);

  RETURN QUERY SELECT
    v_store_id,
    v_property_ref,
    v_store_code,
    v_city_id,
    v_cluster_id,
    v_status_code,
    v_norm_stage,
    v_design_pack_id,
    v_estimate_id,
    v_po_id,
    v_boq_line_id,
    v_walkthrough_id;
END $$;

GRANT USAGE ON SCHEMA test_support TO tvastar_app;
GRANT EXECUTE ON FUNCTION test_support.store_at(
  TEXT, TEXT, TEXT, BIGINT, BIGINT, BIGINT, BIGINT, BIGINT, BIGINT, BIGINT, TEXT
) TO tvastar_app;
