-- =============================================================================
-- Tvastar Migration 0004 Down: Revert Indoor GPS Constraint Relaxation
-- =============================================================================

BEGIN;
SET LOCAL search_path = tvastar, public;

DO $$
DECLARE
  v_null_scans BIGINT;
  v_null_blobs BIGINT;
BEGIN
  SELECT COUNT(*) INTO v_null_scans
    FROM tvastar.asset_verification_scan
   WHERE gps_lat_e6 IS NULL OR gps_lng_e6 IS NULL OR gps_accuracy_m IS NULL;

  SELECT COUNT(*) INTO v_null_blobs
    FROM tvastar.file_blob
   WHERE capture_source_code = 9301
     AND (captured_at IS NULL OR gps_lat_e6 IS NULL OR gps_lng_e6 IS NULL);

  IF v_null_scans > 0 OR v_null_blobs > 0 THEN
    RAISE EXCEPTION
      'Cannot roll back migration 0004 without losing indoor unverified evidence: % asset_verification_scan row(s) and % camera file_blob row(s) have NULL GPS coordinates.',
      v_null_scans,
      v_null_blobs;
  END IF;
END;
$$;

ALTER TABLE asset_verification_scan DROP CONSTRAINT IF EXISTS asset_verification_scan_gps_pair_check;

ALTER TABLE asset_verification_scan
  ALTER COLUMN gps_lat_e6 SET NOT NULL,
  ALTER COLUMN gps_lng_e6 SET NOT NULL,
  ALTER COLUMN gps_accuracy_m SET NOT NULL;

ALTER TABLE file_blob DROP CONSTRAINT IF EXISTS file_blob_check;
ALTER TABLE file_blob ADD CONSTRAINT file_blob_check
  CHECK (
    capture_source_code <> 9301
    OR (captured_at IS NOT NULL AND gps_lat_e6 IS NOT NULL AND gps_lng_e6 IS NOT NULL)
  );

COMMIT;
