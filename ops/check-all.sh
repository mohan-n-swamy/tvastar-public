#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

export PATH="$HOME/.local/bin:$PATH"
export COREPACK_ENABLE_STRICT="0"
export NODE_OPTIONS="${NODE_OPTIONS:---max-old-space-size=1536}"
export TVASTAR_REQUIRE_TEST_DB="true"
export TEST_DATABASE_URL="${TEST_DATABASE_URL:-postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test}"

echo "==> [1/6] Lint guards & applied migration check"
bash ops/lint-guards.sh

echo "==> [2/6] Workspace TypeScript check"
pnpm --workspace-concurrency=2 typecheck

echo "==> [3/6] Unit tests (@tvastar/core, @tvastar/contracts, @tvastar/ai, @tvastar/web)"
pnpm --workspace-concurrency=2 test:unit
pnpm --filter @tvastar/web test

echo "==> [4/6] Database, RLS, Worker, and API slice tests (PostgreSQL 18)"
pnpm --filter @tvastar/db test
pnpm test:api

echo "==> [5/6] Compiled responsive desktop & mobile web boards parity"
bash ops/check-screens.sh

echo "==> [6/6] Production build (@tvastar/web, @tvastar/api, @tvastar/worker)"
pnpm --workspace-concurrency=2 build

echo "check-all PASS"
