# DataWatch API

Express 5 + TypeScript service. Run `npm run dev:api` from the repository root. The service connects to MongoDB using `MONGODB_URI` and exposes `GET /api/v1/health` as a process-level health check.

## Baseline

- Versioned routes under `/api/v1`.
- Zod-validated environment configuration.
- Helmet security headers, explicit CORS origin and bounded JSON payloads.
- Stable JSON error envelopes.

Dataset registry, freshness evaluation, schema snapshots, validation execution, anomaly detection and incident management are roadmap capabilities, not implemented API features in this milestone.
