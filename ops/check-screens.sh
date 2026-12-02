#!/usr/bin/env bash
# Verify vendored design boards, manifest, and zero compiler drift (E7, U0, D4).
# rigor: small (bounded Wave 0 Job 0G worker; parent repo .rigor.md owns Wave 0 plan)
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

export PATH="$HOME/.local/bin:$PATH"

# 1. Manifest + generated TSX presence check (always runs, no browser needed)
python3 ops/check-design-assets.py

# 2. Compiler drift check (uses CHROME_PATH or known local Chromium paths; honest UNRUN if absent)
CHROME_BIN="${CHROME_PATH:-}"
if [[ -z "$CHROME_BIN" ]]; then
  for candidate in \
    "$HOME/.local/bin/chromium" \
    "$HOME/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome" \
    /usr/bin/chromium \
    /usr/bin/chromium-browser \
    /usr/bin/google-chrome \
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; do
    if [[ -x "$candidate" ]]; then
      CHROME_BIN="$candidate"
      break
    fi
  done
fi

if [[ -z "$CHROME_BIN" || ! -x "$CHROME_BIN" ]]; then
  echo "UNRUN: Chromium not found for dc-to-tsx drift check (set CHROME_PATH)." >&2
  exit 0
fi

CHROME_PATH="$CHROME_BIN" node ops/dc-to-tsx.mjs --check
echo "ops/check-screens.sh OK"
