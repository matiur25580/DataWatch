# DataWatch architecture

## Initial boundaries

- `apps/web`: React + TypeScript + Vite observability overview.
- `apps/api`: Express 5 + TypeScript HTTP API.
- MongoDB/Mongoose connection is configured as the persistence foundation; domain collections are introduced in later milestones.

## API conventions

- Version all application routes under `/api/v1`.
- Validate runtime configuration at startup.
- Apply Helmet, bounded JSON parsing and explicit CORS.
- Return stable structured errors.
- Keep the process health endpoint independent of database availability.

## Data safety

Use synthetic metadata and generated sample records only. Do not commit production dataset samples, customer identifiers, credentials, secrets, or proprietary query results. Future collectors should use least-privilege credentials, explicit retention, redaction and tenant-aware access controls.

## Roadmap boundaries

Dataset ownership/criticality, pipeline schedules, freshness SLO evaluation, schema drift, data quality checks, anomaly detection, alert routing, incident workflow and reliability reporting are not included in the foundation milestone. UI sample metrics are illustrative and are not connected to a telemetry backend.
