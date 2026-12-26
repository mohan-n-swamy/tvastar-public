.PHONY: start

VENV := .venv
PNPM_ENV := CI=1 COREPACK_ENABLE_DOWNLOAD_PROMPT=0 COREPACK_HOME=$(CURDIR)/.corepack-cache XDG_CACHE_HOME=$(CURDIR)/.cache XDG_STATE_HOME=$(CURDIR)/.state XDG_DATA_HOME=$(CURDIR)/.local-share npm_config_cache=$(CURDIR)/.cache/npm

.env:
	cp .env.example .env

$(VENV)/.deps: requirements-dev.txt
	[ -x $(VENV)/bin/python ] || python3 -m venv $(VENV)
	PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1 $(VENV)/bin/pip install --no-cache-dir -q -r requirements-dev.txt
	touch $@

node_modules/.deps: package.json pnpm-lock.yaml
	$(PNPM_ENV) pnpm install --frozen-lockfile --store-dir $(CURDIR)/.pnpm-store
	touch $@

start: .env $(VENV)/.deps node_modules/.deps
	$(VENV)/bin/pytest -q tests_platform/
	$(PNPM_ENV) pnpm --filter @tvastar/core --filter @tvastar/contracts --filter @tvastar/ai build
	$(PNPM_ENV) pnpm run test:unit
