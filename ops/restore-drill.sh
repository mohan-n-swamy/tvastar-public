#!/usr/bin/env bash
set -euo pipefail

# D9 PostgreSQL 18 scratch-DB restore & security/RLS parity verification script (17-repo-build-deploy.md §11.2)
if [[ -z "${LIVE_DATABASE_URL:-}" || -z "${SCRATCH_DATABASE_URL:-}" ]]; then
  echo "Usage: LIVE_DATABASE_URL=... SCRATCH_DATABASE_URL=... ops/restore-drill.sh" >&2
  exit 2
fi

if [[ "$LIVE_DATABASE_URL" == "$SCRATCH_DATABASE_URL" ]]; then
  echo "REFUSING RESTORE DRILL: SCRATCH_DATABASE_URL equals LIVE_DATABASE_URL" >&2
  exit 20
fi

scratch_db="$(python3 -c 'import sys, urllib.parse; print(urllib.parse.urlparse(sys.argv[1]).path.lstrip("/"))' "$SCRATCH_DATABASE_URL")"
if [[ ! "$scratch_db" =~ (^|[_-])(drill|scratch)($|[_-]) ]]; then
  echo "REFUSING RESTORE DRILL: scratch DB name '$scratch_db' must match /(^|[_-])(drill|scratch)($|[_-])/" >&2
  exit 20
fi

if [[ -x "/opt/app/.local/pg18/usr/lib/postgresql/18/bin/psql" ]]; then
  export LD_LIBRARY_PATH="/opt/app/.local/pg18/usr/lib/x86_64-linux-gnu:/opt/app/.local/pg18/usr/lib/postgresql/18/lib:${LD_LIBRARY_PATH:-}"
  PG_BIN="/opt/app/.local/pg18/usr/lib/postgresql/18/bin"
else
  PG_BIN="$(dirname "$(command -v psql)")"
fi

live_migs="$("$PG_BIN/psql" "$LIVE_DATABASE_URL" -Atqc "SELECT COALESCE(string_agg(number::text || '|' || name || '|' || sha256, ',' ORDER BY number), '') FROM tvastar.migration")"
if [[ -z "$live_migs" ]]; then
  echo "REFUSING RESTORE DRILL: source database has zero applied migrations" >&2
  exit 21
fi

tmp_dump="$(mktemp --suffix=.dump)"
trap 'rm -f "$tmp_dump"' EXIT

"$PG_BIN/pg_dump" --format=custom --no-owner --no-privileges "$LIVE_DATABASE_URL" -f "$tmp_dump"
"$PG_BIN/pg_restore" --clean --if-exists --no-owner --no-privileges --exit-on-error -d "$SCRATCH_DATABASE_URL" "$tmp_dump"

scratch_migs="$("$PG_BIN/psql" "$SCRATCH_DATABASE_URL" -Atqc "SELECT COALESCE(string_agg(number::text || '|' || name || '|' || sha256, ',' ORDER BY number), '') FROM tvastar.migration")"
if [[ "$live_migs" != "$scratch_migs" ]]; then
  echo "FAIL: migration ledger mismatch after restore" >&2
  exit 22
fi

rls_count="$("$PG_BIN/psql" "$SCRATCH_DATABASE_URL" -Atqc "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'tvastar' AND c.relforcerowsecurity = true")"
if (( rls_count < 85 )); then
  echo "FAIL: expected >= 85 FORCE RLS tables on scratch DB, got $rls_count" >&2
  exit 23
fi

echo "restore-drill PASS: migrations matched, force_rls_tables=$rls_count"
