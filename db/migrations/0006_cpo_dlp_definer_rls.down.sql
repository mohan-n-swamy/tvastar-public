BEGIN;
SET LOCAL search_path = tvastar, public;
-- Restores non-elevated function definitions from 0005 if rolled back in dev/test
COMMIT;
