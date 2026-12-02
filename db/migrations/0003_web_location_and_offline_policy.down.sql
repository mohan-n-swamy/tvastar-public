-- =============================================================================
-- Tvastar Migration 0003 Down: Retire 9988 (E1: never delete state_codes) & remove action
-- =============================================================================

BEGIN;
SET LOCAL search_path = tvastar, public;

UPDATE role_policy
SET allowed_actions = array_remove(allowed_actions, 'store.location.pin'),
    version = version + 1,
    updated_at = now()
WHERE 'store.location.pin' = ANY(allowed_actions);

UPDATE state_codes
SET active = false
WHERE code = 9988;

COMMIT;
