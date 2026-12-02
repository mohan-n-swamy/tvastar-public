# AGENTS.md — Tvastar — Multi-Site Build-Out & Facilities Control Tower

Read this file first before modifying `tvastar-public`.

## Purpose

A full-stack multi-site retail, clinic, and store build-out control tower combining stage-gate technical due diligence (`G1-G4`), automated Bill-of-Quantities (`BOQ`) variance checking, dual-hierarchy authentication (OIDC SSO for internal staff + scoped OTP for external contractors), PostgreSQL Row-Level Security, and a post-launch Facilities SOS SLA radar.

## Commands

```bash
pytest -q tests_platform/                   # verify stage-gate schema & facilities SOS SLA radar
pnpm install && pnpm run test:unit          # run TypeScript core & contract unit suites
pnpm run db:migrate:dev && pnpm run db:seed:synthetic
pnpm run dev                                # launch API, worker, and web control tower
```

## Module Map

  - `packages/core & packages/contracts`: Domain state primitives, access policies, and shared API schemas
  - `api/ & worker/`: Fastify HTTP server, SSO/OTP auth middleware, RLS session context, and async workers
  - `web/`: React/Vite multi-site build-out board, site drilldown, and snag review UI
  - `boqcheck/`: Bill-of-Quantities parser and line-item rate outlier detector
  - `stage-gates/site_buildout_gates.yaml`: Declarative G1-G4 artifact and approver gate specification
  - `facilities_radar/sla_radar.py`: Post-launch P0 SOS and P1/P2 maintenance SLA evaluator
  - `db/`: SQL migrations, RLS policies, and `seeds/synthetic-seed.ts`

## Invariants

1. Keep all organization names, credentials, domains, and thresholds in `.env` or external config files. Never hardcode company names, host IPs, or secrets in source files.
2. Deterministic business logic belongs in code and lookup tables, not inside LLM prompts.
3. Update `docs/HLD.md`, `docs/LLD.md`, and `.env.example` in the same commit whenever an interface or environment variable changes.
4. Run the repository smoke check and secret scan before opening a pull request.
