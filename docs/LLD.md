# Low-Level Design (LLD) & Operations Runbook — Tvastar — Multi-Site Build-Out & Facilities Control Tower

This document defines the module responsibilities, environment contract, and operational procedures for `tvastar-public`.

## 1. Module and File Inventory

| Path | Responsibility |
|---|---|
| `packages/core & packages/contracts` | Domain state primitives, access policies, and shared API schemas |
| `api/ & worker/` | Fastify HTTP server, SSO/OTP auth middleware, RLS session context, and async workers |
| `web/` | React/Vite multi-site build-out board, site drilldown, and snag review UI |
| `boqcheck/` | Bill-of-Quantities parser and line-item rate outlier detector |
| `stage-gates/site_buildout_gates.yaml` | Declarative G1-G4 artifact and approver gate specification |
| `facilities_radar/sla_radar.py` | Post-launch P0 SOS and P1/P2 maintenance SLA evaluator |
| `db/` | SQL migrations, RLS policies, and `seeds/synthetic-seed.ts` |

## 2. Environment Variable Contract

| Variable | Default / Example | Required | Description |
|---|---|---|---|
| `PORT` | `4000` | Yes | Fastify API server port |
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/tvastar` | Yes | PostgreSQL connection string (enforces RLS policies) |
| `STORAGE_PROVIDER` | `local` | Yes | Artifact storage backend (`local` for dev, `s3` for production) |
| `OTP_PROVIDER` | `console` | Yes | Vendor OTP delivery adapter (`console`, `smtp`, or `sms`) |
| `HRMS_SYNC_URL` | `https://hrms.ops.example.org/api/employees` | Yes | Optional HRMS roster synchronization endpoint |

## 3. Extension Recipe

1. Edit `stage-gates/site_buildout_gates.yaml` to match your industry's permits, inspections, and handover documents.
2. Copy `.env.example` to `.env`, run PostgreSQL + Redis via `docker compose up -d`, and seed sample sites with `pnpm run db:seed:synthetic`.
3. Connect your OIDC identity provider for staff login and your SMS/SMTP adapter for contractor OTPs.

## 4. Operations Runbook

### 1. Run platform Python & BOQ verification

```bash
pytest -q tests_platform/
```

### 2. Seed synthetic multi-city build-out portfolio

```bash
pnpm run db:seed:synthetic
```

### 3. Run full monorepo lint & unit checks

```bash
pnpm run test:unit
```
