# High-Level Design (HLD) — Tvastar — Multi-Site Build-Out & Facilities Control Tower

A full-stack multi-site retail, clinic, and store build-out control tower combining stage-gate technical due diligence (`G1-G4`), automated Bill-of-Quantities (`BOQ`) variance checking, dual-hierarchy authentication (OIDC SSO for internal staff + scoped OTP for external contractors), PostgreSQL Row-Level Security, and a post-launch Facilities SOS SLA radar.

## 1. System Topology

```mermaid
flowchart LR
    Staff["Internal Staff (SSO)"] --> API["Fastify API + Access Policy"]
    Vendor["Contractors (Scoped OTP)"] --> API
    API --> RLS["PostgreSQL + Row-Level Security"]
    BOQ["boqcheck/ Analyzer"] --> API
    Gates["stage-gates/ G1..G4 YAML"] --> API
    Live["Live Store Tickets"] --> Radar["facilities_radar/ P0 SOS Engine"]
```

## 2. Architectural Decisions and Rejected Alternatives

| Decision | Why It Holds | Rejected Alternative |
|---|---|---|
| PostgreSQL RLS + Dual Auth (SSO + Vendor OTP) | Enables external contractors to work in the same system of record without per-seat SaaS fees or cross-site data exposure. | Separate vendor portal syncing over brittle webhooks |
| Declarative Stage-Gate YAML (`1010..1040` integer codes) | Adapts cleanly from medical clinics to retail stores, cafés, or EV charging hubs without changing state-machine code. | Hardcoded string stage names scattered across UI and SQL |
| Unified Build-Out + Post-Launch Facilities Radar | Preserves MEP drawings, vendor warranties, and snag history when a site transitions from Projects to Facilities. | Throwing handover PDFs over the wall into a disconnected ticketing tool |

## 3. Data Flow and Failure Boundaries

1. **Configuration Boundary:** Startup validates `.env` variables and declarative config schemas before accepting traffic or running scheduled jobs.
2. **Adapter Boundary:** External services (databases, chat channels, HRMS, warehouses, or LLM providers) sit behind explicit adapter modules so failures stay isolated and testable with local mocks.
3. **Observability and Audit:** State transitions and job executions emit structured logs and deterministic status records rather than mutating state silently.

## 4. Scaling Notes

- **1x to 10x load:** Single-node Docker Compose or process supervisor handles standard team workloads with indexed database queries and bounded worker concurrency.
- **First bottleneck at 10x+:** High-frequency webhook or batch ingestion queues; mitigate by separating the stateless HTTP receiver from background worker processes sharing Redis or PostgreSQL locks.
