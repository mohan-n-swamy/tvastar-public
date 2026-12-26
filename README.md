# Tvastar — Multi-Site Build-Out & Facilities Control Tower

[![Start](https://github.com/mohan-n-swamy/tvastar-public/actions/workflows/start.yml/badge.svg)](https://github.com/mohan-n-swamy/tvastar-public/actions/workflows/start.yml)

A full-stack multi-site retail, clinic, and store build-out control tower combining stage-gate technical due diligence (`G1-G4`), automated Bill-of-Quantities (`BOQ`) variance checking, dual-hierarchy authentication (OIDC SSO for internal staff + scoped OTP for external contractors), PostgreSQL Row-Level Security, and a post-launch Facilities SOS SLA radar.

![Tvastar — Multi-Site Build-Out & Facilities Control Tower Overview](docs/screens/overview.png)

![Workflow & Execution Surface](docs/screens/workflow.png)

## Why This Exists

Rolling out 10 to 200 physical locations simultaneously breaks spreadsheet and WhatsApp coordination: civil contractors bill milestones without photo proof, unit rates for identical HVAC/electrical items vary wildly across cities, and external vendors cannot be added to internal SSO tools without leaking confidential capex budgets. `tvastar-public` gives physical expansion and facilities teams one auditable system from property scouting through live store maintenance.

## Key Capabilities

- TypeScript monorepo (`packages/core`, `packages/contracts`, `packages/db`, `api/`, `worker/`, `web/`) with strict boundary parsing and integer currency math.
- Dual-hierarchy auth (`api/src/http/google-auth.ts` + `otp-auth.ts`) backed by PostgreSQL Row-Level Security (`RLS`) and immutable audit logs.
- Automated BOQ checker (`boqcheck/`) and declarative stage-gate definitions (`stage-gates/site_buildout_gates.yaml`).
- Post-handover Facilities SLA & SOS breach evaluator (`facilities_radar/sla_radar.py`) + synthetic database seed (`db/seeds/synthetic-seed.ts`).

## Quickstart

```bash
git clone https://github.com/mohan-n-swamy/tvastar-public.git && cd tvastar-public && make start
```

When it works, you see `2 passed` from `pytest` on `tests_platform/`, workspace packages build cleanly, and the `@tvastar/core`, `@tvastar/contracts`, and `@tvastar/ai` unit suites pass.

Prerequisites: Python 3.10+ (with `venv` and `pip`), Node.js 24, `pnpm` 9 (or Corepack), `make`.

Next:
- Start local PostgreSQL and Mailpit: `docker compose up -d`
- Load `.env`, run dev migrations, and seed synthetic data: `set -a && . ./.env && set +a && pnpm run db:migrate:dev && pnpm run db:seed:synthetic`
- Launch the API, worker, and web control tower: `pnpm run dev`

## Configure for Your Organization

Set your inputs in `.env` (see `.env.example` for every option):

| Variable | Example | Purpose |
|---|---|---|
| `PORT` | `4000` | Fastify API server port |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/tvastar` | PostgreSQL connection string (enforces RLS policies) |
| `STORAGE_PROVIDER` | `local` | Artifact storage backend (`local` for dev, `s3` for production) |
| `OTP_PROVIDER` | `console` | Vendor OTP delivery adapter (`console`, `smtp`, or `sms`) |
| `HRMS_SYNC_URL` | `https://hrms.ops.example.org/api/employees` | Optional HRMS roster synchronization endpoint |

## Adaptation Steps

1. Edit `stage-gates/site_buildout_gates.yaml` to match your industry's permits, inspections, and handover documents.
2. Copy `.env.example` to `.env`, run PostgreSQL + Redis via `docker compose up -d`, and seed sample sites with `pnpm run db:seed:synthetic`.
3. Connect your OIDC identity provider for staff login and your SMS/SMTP adapter for contractor OTPs.

## Documentation & AI Agent Discovery

- **[AI-README.md](AI-README.md)** — Machine-readable capabilities, required inputs, and adaptation playbook for Claude Code, Codex, Cursor, and AI agents.
- **Live Web & AI Index Page:** `https://mohan-n-swamy.github.io/repos/tvastar-public/`
- **[llms.txt](llms.txt)** & **[llms-full.txt](llms-full.txt)** — Structured `llmstxt.org` index and single-file complete specification corpus.
- **[ai-manifest.json](ai-manifest.json)** & **[.well-known/agent.json](.well-known/agent.json)** — Schema.org `SoftwareSourceCode` & Agent Card JSON metadata.
- **[AGENTS.md](AGENTS.md)** — Repository commands and invariants for coding agents.
- **[Product Requirements (PRD)](docs/PRD.md)** — Personas, jobs-to-be-done, inputs, and phasing.
- **[Working-Backwards PR-FAQ](docs/PR-FAQ.md)** — Press release, adopter FAQ, and engineering FAQ.
- **[High-Level Design (HLD)](docs/HLD.md)** — Mermaid architecture diagram, decisions, and scaling boundaries.
- **[Low-Level Design & Runbook (LLD)](docs/LLD.md)** — Module map, `.env` contract, and operational runbook.
- **[2026 Research & Landscape Notes](docs/RESEARCH-2026.md)** — Ecosystem comparison, standards alignment, and modernization decisions.

## Search Keywords

`control-tower`, `retail-operations`, `site-deployment`, `facility-management`, `construction-management`, `boq`, `project-management`, `typescript`, `react`, `open-source`

## License

MIT — see [LICENSE](LICENSE).
