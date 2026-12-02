#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

fail=0

check_zero() {
  local label="$1"
  shift
  local out
  out="$("$@" 2>/dev/null || true)"
  if [[ -n "$out" ]]; then
    echo "FAIL [$label]:" >&2
    echo "$out" >&2
    fail=1
  fi
}

# 1. No averages (DM-W343, H26) — strip trailing -- and // comments first
avg_hits="$(python3 - <<'PY'
import pathlib, re
pat = re.compile(r'\bAVG\s*\(', re.IGNORECASE)
hits = []
for root in ('api', 'worker', 'packages', 'db/migrations'):
    p = pathlib.Path(root)
    if not p.exists():
        continue
    for f in p.rglob('*'):
        if not f.is_file() or '.test.' in f.name or 'node_modules' in f.parts or 'dist' in f.parts:
            continue
        if f.suffix not in ('.ts', '.tsx', '.sql', '.js', '.mjs'):
            continue
        for lineno, line in enumerate(f.read_text(encoding='utf-8', errors='ignore').splitlines(), 1):
            code = line.split('--', 1)[0] if f.suffix == '.sql' else line.split('//', 1)[0]
            if pat.search(code):
                hits.append(f"{f}:{lineno}:{line}")
if hits:
    print('\n'.join(hits))
PY
)"
if [[ -n "$avg_hits" ]]; then
  echo "FAIL [no-avg]:" >&2
  echo "$avg_hits" >&2
  fail=1
fi

# 2. No TS percentile helpers (00-HLD dec. 10)
check_zero "no-ts-percentile" rg -n --glob '!**/*.test.*' 'function\s+percentile|const\s+percentile' api/ web/ worker/ packages/

# 3. No TEXT status/state/category/severity/kind/role columns in migrations (E1, E1a)
check_zero "no-text-status-col" rg -in '^\s*(status|state|category|severity|kind|role)\s+text\b' db/migrations/

# 4. No float money or naive timestamp in migrations (E3, E4)
check_zero "no-float-money-or-naive-ts" rg -inP '^\s*[a-z0-9_]+_paise\s+(real|double|float|numeric)\b|^\s*[a-z0-9_]+\s+timestamp\b(?!\s+with\s+time\s+zone)' db/migrations/

# 5. Deterministic packages/core & async-only Bedrock (A1, 15-files §7.1)
check_zero "core-pure" rg -n '@aws-sdk/client-bedrock|from ['"'"'"]pg['"'"'"]' packages/core/src/
check_zero "api-no-bedrock" rg -n '@aws-sdk/client-bedrock|@tvastar/ai' api/src/

# 6. Portal boundary & retired codes (DM-W428, DM-W434) — allow blocklist definitions in codes.ts and error handlers
check_zero "no-po-pool" rg -n --glob '!**/codes.ts' --glob '!**/*.test.*' '\bpo_number_pool\b' api/src/ web/src/ worker/src/ packages/

# 7. No dev auth in deploy config (D4)
if [[ -d ops/k8s || -f api/Dockerfile || -f worker/Dockerfile ]]; then
  targets=()
  [[ -d ops/k8s ]] && targets+=(ops/k8s)
  [[ -f api/Dockerfile ]] && targets+=(api/Dockerfile)
  [[ -f worker/Dockerfile ]] && targets+=(worker/Dockerfile)
  if (( ${#targets[@]} > 0 )); then
    check_zero "no-prod-dev-auth" rg -n 'TVASTAR_ENABLE_DEV_AUTH.*true' "${targets[@]}"
  fi
fi

# 8. Applied migration immutability (D3, D14)
if ! bash ops/check-applied.sh; then
  fail=1
fi

# 9. Design assets clean (E7, U0)
if ! python3 ops/check-design-assets.py; then
  fail=1
fi

# 10. Secret & email hygiene (E13, E14, I12, DM-W29)
check_zero "no-real-org-emails" rg -n '[A-Za-z0-9._%+-]+@NorthstarOps\.in\b' db/migrations/ api/src/ packages/ worker/src/ web/src/

# 11. DB-driven role policies — no hardcoded TS role maps (DM-W459)
check_zero "no-hardcoded-role-maps" rg -n 'COMMERCIAL_ROLES|SETTINGS_KEEPER_ROLES|ROLE_SCREEN_MAP|ROLE_ACTION_MAP' api/src/ web/src/ worker/src/ packages/core/src/

if (( fail != 0 )); then
  echo "ops/lint-guards.sh FAILED" >&2
  exit 1
fi
echo "ops/lint-guards.sh OK"
