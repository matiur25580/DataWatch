# Observability signals

## Observation ingestion
`POST /api/v1/organizations/:organizationId/assets/:assetId/observations` accepts a synthetic or externally collected metadata observation containing:
- observation timestamp and non-negative row count
- schema snapshot (1–500 unique column names, type and nullability)
- up to 50 validation-check outcomes with failed-record counts

The API resolves organization membership from the authenticated session and verifies that the dataset is active and belongs to that organization. Writes require owner, admin, data_engineer or data_steward.

## Deterministic signal rules
Each observation stores four explainable signal dimensions:
- **Freshness:** healthy when observation age is within the dataset's configured expected freshness; stale when older; unconfigured when no expectation exists.
- **Schema:** baseline for the first snapshot; unchanged when the normalized schema fingerprint matches the prior observation; changed otherwise. Fingerprints are SHA-256 hashes of normalized, sorted column metadata.
- **Quality:** failed when any supplied validation check failed; passed when checks exist and all pass; unconfigured when no checks are supplied.
- **Volume anomaly:** compares row count with the median of up to seven prior observations. Evaluation starts only after at least three prior samples and a positive median. A drop below 50% or a spike above 200% of the median creates an explainable anomaly with observed value, baseline and model version `row-count-median-v1`.

No machine-learning model is used. The rules are deterministic and versioned so results can be reproduced. Thresholds are initial product defaults, not universal data-quality guarantees.

## Read APIs
- `GET /api/v1/organizations/:organizationId/signals` — latest observation and signals per active dataset.
- `GET /api/v1/organizations/:organizationId/assets/:assetId/observations?limit=20` — recent history (limit capped at 100).

## Boundaries
The milestone records metadata observations and evaluates deterministic signals only. It does not connect to warehouses, execute SQL, run schedules, inspect customer data, send alerts or create incidents. Use synthetic metadata in development; any future collector needs least-privilege credentials, explicit retention, redaction, retry/idempotency and security review.
