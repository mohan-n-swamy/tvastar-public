-- =============================================================================
-- Tvastar Migration 0004: Indoor GPS Signal Timeout & Last-Known Location Support (DM-W464)
-- 1. Relaxes tvastar.file_blob camera check so indoor/basement camera captures (9301)
--    with Location permission granted but zero satellite/OS/cached GPS signal can
--    record captured_at IS NOT NULL with paired NULL (gps_lat_e6, gps_lng_e6) while
--    burning red 'HEY: NO GPS SIGNAL — LOCATION UNVERIFIED' onto the JPEG pixels.
-- 2. Relaxes tvastar.asset_verification_scan.(gps_lat_e6, gps_lng_e6, gps_accuracy_m)
--    NOT NULL constraints with an atomic coordinate-pair check for basement QR scans.
-- =============================================================================

BEGIN;
SET LOCAL search_path = tvastar, public;

ALTER TABLE file_blob DROP CONSTRAINT IF EXISTS file_blob_check;
ALTER TABLE file_blob ADD CONSTRAINT file_blob_check
  CHECK (
    capture_source_code <> 9301
    OR (captured_at IS NOT NULL AND (gps_lat_e6 IS NULL) = (gps_lng_e6 IS NULL))
  );

ALTER TABLE asset_verification_scan
  ALTER COLUMN gps_lat_e6 DROP NOT NULL,
  ALTER COLUMN gps_lng_e6 DROP NOT NULL,
  ALTER COLUMN gps_accuracy_m DROP NOT NULL;

ALTER TABLE asset_verification_scan DROP CONSTRAINT IF EXISTS asset_verification_scan_gps_pair_check;
ALTER TABLE asset_verification_scan ADD CONSTRAINT asset_verification_scan_gps_pair_check
  CHECK ((gps_lat_e6 IS NULL) = (gps_lng_e6 IS NULL));

COMMIT;
