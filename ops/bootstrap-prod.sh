#!/usr/bin/env bash
set -euo pipefail

# Layer 3 post-DM-W29 production bootstrap: creates initial tool_admin (9020) from env vars only (zero hardcoded emails, E14).
if [[ -z "${DATABASE_URL:-}" || -z "${BOOTSTRAP_ADMIN_EMAIL:-}" || -z "${BOOTSTRAP_ADMIN_NAME:-}" ]]; then
  echo "Usage: DATABASE_URL=... BOOTSTRAP_ADMIN_EMAIL=... BOOTSTRAP_ADMIN_NAME=... ops/bootstrap-prod.sh" >&2
  exit 2
fi

if [[ -x "/opt/app/.local/pg18/usr/lib/postgresql/18/bin/psql" ]]; then
  export LD_LIBRARY_PATH="/opt/app/.local/pg18/usr/lib/x86_64-linux-gnu:/opt/app/.local/pg18/usr/lib/postgresql/18/lib:${LD_LIBRARY_PATH:-}"
  PSQL_BIN="/opt/app/.local/pg18/usr/lib/postgresql/18/bin/psql"
else
  PSQL_BIN="psql"
fi

"$PSQL_BIN" "$DATABASE_URL" -v ON_ERROR_STOP=1 \
  -v admin_email="$BOOTSTRAP_ADMIN_EMAIL" \
  -v admin_name="$BOOTSTRAP_ADMIN_NAME" <<'SQL'
BEGIN;
SET LOCAL search_path = tvastar, public;
SET LOCAL app.scope_all = 'on';
SET LOCAL app.role_codes = '9020';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM user_role_grant g
    JOIN app_user u ON u.id = g.user_id
    WHERE g.role_code = 9020 AND g.revoked_at IS NULL AND u.active = true
  ) THEN
    RAISE EXCEPTION 'bootstrap-prod refused: an active tool_admin (9020) already exists';
  END IF;
END $$;

WITH ins_user AS (
  INSERT INTO app_user (email_ci, display_name, is_outside, active)
  VALUES (lower(btrim(:'admin_email')), btrim(:'admin_name'), false, true)
  RETURNING id
), ins_grant AS (
  INSERT INTO user_role_grant (user_id, role_code)
  SELECT id, 9020 FROM ins_user
  RETURNING user_id
)
INSERT INTO audit_event (origin_code, event_type_code, subject_table, subject_id, delta_json)
SELECT 9903, 9922, 'app_user', user_id::text, jsonb_build_object('after', jsonb_build_object('role_code', 9020))
FROM ins_grant;

COMMIT;
SQL
echo "bootstrap-prod OK: initial tool_admin (9020) provisioned"
