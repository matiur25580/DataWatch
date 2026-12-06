# DataWatch

Enterprise data observability platform for monitoring critical datasets and pipelines. DataWatch helps data and platform teams detect freshness regressions, schema changes, quality failures and operational incidents with clear ownership and context.

## Milestones

1. **Enterprise foundation** — typed web/API workspaces, validated configuration, secure API defaults, health checks, tests and CI.
2. **Identity and organization tenancy** — account sessions, organization membership and tenant-scoped authorization.
3. **Dataset and pipeline registry** — organization-scoped catalog for ownership, criticality, source metadata, expected freshness and pipeline-to-dataset references.
4. **Observability signals** — metadata observations with freshness status, schema snapshots and drift, validation outcomes, and deterministic volume anomaly explanations.
5. **Incident operations** — planned: alert routing, triage, resolution history and reliability reporting.

See [identity and tenancy design](docs/identity-and-tenancy.md) and the [dataset and pipeline registry API](docs/dataset-and-pipeline-registry.md) and [observability signal rules](docs/observability-signals.md).

## Local development

Requirements: Node.js 22+ and MongoDB. Copy `.env.example` to `.env`, set a unique `JWT_SECRET` (32+ characters), then run `npm install` and `npm run dev`. The API defaults to port 4000 and Vite to port 5173.

Validation: `npm run typecheck`, `npm test`, `npm run build`.

Use synthetic metadata and sample data only. No production data sources or live observability collectors are configured; use synthetic observations for evaluation.
