# DataWatch

Enterprise data observability platform for monitoring critical datasets and pipelines. DataWatch is designed to help data and platform teams detect freshness regressions, schema changes, quality failures and operational incidents with clear ownership and context.

## Milestones

1. **Enterprise foundation** — typed web/API workspaces, validated configuration, secure API defaults, health checks, tests and CI.
2. **Identity and organization tenancy** — planned: secure sessions, organization membership and tenant-scoped authorization.
3. **Dataset and pipeline registry** — planned: ownership, criticality, schedules and source metadata.
4. **Observability signals** — planned: freshness, schema snapshots, validation checks and explainable anomaly signals.
5. **Incident operations** — planned: alert routing, triage, resolution history and reliability reporting.

## Local development

Requirements: Node.js 22+ and MongoDB. Copy `.env.example` to `.env`, then run `npm install` and `npm run dev`. The API defaults to port 4000 and Vite to port 5173.

Validation: `npm run typecheck`, `npm test`, `npm run build`.

Use synthetic metadata and sample data only. This repository does not yet connect to production data systems or provide live observability.
