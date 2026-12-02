#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APPLIED_FILE="$ROOT_DIR/db/migrations/APPLIED.sha256"

if [[ ! -f "$APPLIED_FILE" ]]; then
  exit 0
fi

while IFS= read -r line || [[ -n "$line" ]]; do
  [[ -z "$line" || "$line" =~ ^# ]] && continue
  expected_sha="$(awk '{print $1}' <<<"$line")"
  rel_file="$(awk '{print $2}' <<<"$line")"
  target="$ROOT_DIR/db/migrations/$rel_file"
  if [[ ! -f "$target" ]]; then
    echo "ERROR: applied migration file missing on disk: $rel_file" >&2
    exit 13
  fi
  actual_sha="$(sha256sum "$target" | awk '{print $1}')"
  if [[ "$expected_sha" != "$actual_sha" ]]; then
    echo "ERROR: applied migration checksum drift for $rel_file: expected $expected_sha, got $actual_sha" >&2
    exit 13
  fi
done <"$APPLIED_FILE"
