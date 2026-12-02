#!/usr/bin/env bash
set -euo pipefail

EXPECTED_SHA="${1:-}"
BASE_URL="${TVASTAR_VERIFY_BASE_URL:-https://tvastar.ops.example.org}"

if [[ -z "$EXPECTED_SHA" ]]; then
  echo "Usage: ops/verify-deploy.sh <EXPECTED_GIT_SHA>" >&2
  exit 2
fi

check_json() {
  local url="$1"
  local expr="$2"
  local body
  body="$(curl -fsS --max-time 10 "$url")"
  python3 - "$body" "$EXPECTED_SHA" "$expr" <<'PY'
import json, sys
data = json.loads(sys.argv[1])
expected = sys.argv[2]
mode = sys.argv[3]
if not data.get("ok"):
    raise SystemExit(f"ok != true: {data}")
if mode in ("healthz", "web") and data.get("git_sha") != expected:
    raise SystemExit(f"git_sha mismatch: got {data.get('git_sha')} != {expected}")
if mode == "readyz" and (not data.get("db_ok") or not data.get("s3_ok")):
    raise SystemExit(f"readyz dependency not ok: {data}")
PY
}

check_json "$BASE_URL/healthz" "healthz"
check_json "$BASE_URL/readyz" "readyz"
check_json "$BASE_URL/healthz-web" "web"
echo "verify-deploy PASS: $BASE_URL serving git_sha=$EXPECTED_SHA"
