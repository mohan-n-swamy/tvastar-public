# Product Requirements Document — Tvastar — Multi-Site Build-Out & Facilities Control Tower

A full-stack multi-site retail, clinic, and store build-out control tower combining stage-gate technical due diligence (`G1-G4`), automated Bill-of-Quantities (`BOQ`) variance checking, dual-hierarchy authentication (OIDC SSO for internal staff + scoped OTP for external contractors), PostgreSQL Row-Level Security, and a post-launch Facilities SOS SLA radar.

## 1. Problem

Rolling out 10 to 200 physical locations simultaneously breaks spreadsheet and WhatsApp coordination: civil contractors bill milestones without photo proof, unit rates for identical HVAC/electrical items vary wildly across cities, and external vendors cannot be added to internal SSO tools without leaking confidential capex budgets. `tvastar-public` gives physical expansion and facilities teams one auditable system from property scouting through live store maintenance.

## 2. Users and Jobs-to-be-Done

| Persona | Job-to-be-Done |
|---|---|
| VP Expansion / Projects Director | Track every site across G1 Due Diligence, G2 BOQ Lock, G3 Execution, and G4 Handover with hard artifact gates. |
| External Civil / MEP Vendor | Log in via zero-license OTP to upload milestone evidence and close snag items strictly on assigned sites. |
| Facilities & Operations Lead | Monitor post-opening P0 SOS and P1 maintenance SLAs across all live locations. |

## 3. Core Capabilities

- TypeScript monorepo (`packages/core`, `packages/contracts`, `packages/db`, `api/`, `worker/`, `web/`) with strict boundary parsing and integer currency math.
- Dual-hierarchy auth (`api/src/http/google-auth.ts` + `otp-auth.ts`) backed by PostgreSQL Row-Level Security (`RLS`) and immutable audit logs.
- Automated BOQ checker (`boqcheck/`) and declarative stage-gate definitions (`stage-gates/site_buildout_gates.yaml`).
- Post-handover Facilities SLA & SOS breach evaluator (`facilities_radar/sla_radar.py`) + synthetic database seed (`db/seeds/synthetic-seed.ts`).

## 4. Configurable Inputs

Adopters configure the system for their own organization without editing core application logic:

| Variable | Default / Example | Purpose |
|---|---|---|
| `PORT` | `4000` | Fastify API server port |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/tvastar` | PostgreSQL connection string (enforces RLS policies) |
| `STORAGE_PROVIDER` | `local` | Artifact storage backend (`local` for dev, `s3` for production) |
| `OTP_PROVIDER` | `console` | Vendor OTP delivery adapter (`console`, `smtp`, or `sms`) |
| `HRMS_SYNC_URL` | `https://hrms.ops.example.org/api/employees` | Optional HRMS roster synchronization endpoint |

## 5. Phasing and Stability Exit Criteria

1. **Phase 1 (Local Synthetic Run):** Clone the repository, copy `.env.example` to `.env`, and run the quickstart commands against synthetic seed data. Exit criterion: smoke checks pass with zero external credentials.
2. **Phase 2 (Read-Only Shadow Wiring):** Connect read-only credentials or webhook listeners in shadow/dry-run mode. Exit criterion: 100 consecutive events or queries reconcile cleanly against source records.
3. **Phase 3 (Production Cutover):** Enable live writes, alerts, or routing behind bounded retry and idempotency guards.

## 6. Non-Goals

- Shipping organization-specific business rules hardcoded in application source.
- Storing credentials, personal customer records, or tenant URLs inside version control.
- Replacing deterministic validation or arithmetic with unconstrained model prompts.
