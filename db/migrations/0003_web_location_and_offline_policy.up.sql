-- =============================================================================
-- Tvastar Migration 0003: Web Store Location Pin Event & Role Policy (DM-W461..DM-W463)
-- 1. Seeds non-colliding audit_event_type 9988 ('Event: store master location pinned')
--    so store GPS pinning never overloads 9993 (session revocation).
-- 2. Grants 'store.location.pin' in tvastar.role_policy.allowed_actions for
--    authorized store/programme/FM/admin roles (DM-W459 — zero hardcoded TS role maps).
-- =============================================================================

BEGIN;
SET LOCAL search_path = tvastar, public;

INSERT INTO state_codes (code, vocabulary, alias, meaning, sort_order, active)
VALUES (
  9988,
  'audit_event_type',
  'Event: store master location pinned',
  'Store master GPS coordinates (gps_lat_e6, gps_lng_e6) pinned or updated via Ch 1 TDD-A or Store detail (DM-W462)',
  9988,
  true
)
ON CONFLICT (code) DO NOTHING;

UPDATE role_policy
SET allowed_actions = array_append(allowed_actions, 'store.location.pin'),
    version = version + 1,
    updated_at = now()
WHERE role_code IN (9001, 9002, 9003, 9005, 9006, 9012, 9013, 9016, 9020)
  AND NOT ('store.location.pin' = ANY(allowed_actions));

COMMIT;
