-- =============================================================================
-- Tvastar Migration 0006: Scoped FORCE-RLS Elevation Inside Non-Rupee DLP Helpers
-- Allows Central FM (9013) & Store Manager (9014) to inspect non-rupee DLP dates
-- via get_store_dlp_retention_for_po_type and allows Central FM (9013) to place
-- 6303 defect holds via flag_cpo_retention_defect while keeping direct SELECT on
-- retention_record / uploaded_po 100% commercial-only (DM-W307, R10).
-- =============================================================================

BEGIN;
SET LOCAL search_path = tvastar, public;

CREATE OR REPLACE FUNCTION get_store_dlp_retention_for_po_type(
  p_store_id BIGINT,
  p_build_po_type_code SMALLINT
) RETURNS TABLE (
  retention_record_id BIGINT,
  retention_status_code SMALLINT,
  retention_release_due_date DATE,
  build_vendor_company_id BIGINT
) LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = tvastar, pg_catalog AS $$
DECLARE
  v_prev_comm TEXT;
BEGIN
  IF NOT tvastar.app_can_see_store(p_store_id) THEN
    RETURN;
  END IF;
  v_prev_comm := current_setting('app.commercial_allowed', true);
  PERFORM set_config('app.commercial_allowed', 'on', true);
  BEGIN
    RETURN QUERY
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
     ORDER BY rr.release_due_date DESC, rr.id DESC
     LIMIT 1;
    PERFORM set_config('app.commercial_allowed', COALESCE(v_prev_comm, ''), true);
  EXCEPTION WHEN OTHERS THEN
    PERFORM set_config('app.commercial_allowed', COALESCE(v_prev_comm, ''), true);
    RAISE;
  END;
END $$;

CREATE OR REPLACE FUNCTION flag_cpo_retention_defect(
  p_issue_id BIGINT,
  p_retention_record_id BIGINT,
  p_hold_reason TEXT
) RETURNS TABLE (
  store_id BIGINT,
  status_code SMALLINT
)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = tvastar, pg_catalog AS $$
DECLARE
  v_store_id BIGINT;
  v_prev_comm TEXT;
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

  v_prev_comm := current_setting('app.commercial_allowed', true);
  PERFORM set_config('app.commercial_allowed', 'on', true);
  BEGIN
    RETURN QUERY
    UPDATE tvastar.retention_record rr
       SET status_code = 6303,
           hold_reason = btrim(p_hold_reason),
           version = rr.version + 1
     WHERE rr.id = p_retention_record_id
       AND rr.store_id = v_store_id
       AND rr.status_code IN (6301, 6302, 6303)
    RETURNING rr.store_id, rr.status_code;
    PERFORM set_config('app.commercial_allowed', COALESCE(v_prev_comm, ''), true);
  EXCEPTION WHEN OTHERS THEN
    PERFORM set_config('app.commercial_allowed', COALESCE(v_prev_comm, ''), true);
    RAISE;
  END;
END $$;

REVOKE EXECUTE ON FUNCTION
  get_store_dlp_retention_for_po_type(BIGINT, SMALLINT),
  flag_cpo_retention_defect(BIGINT, BIGINT, TEXT)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
  get_store_dlp_retention_for_po_type(BIGINT, SMALLINT),
  flag_cpo_retention_defect(BIGINT, BIGINT, TEXT)
TO tvastar_app;

COMMIT;
