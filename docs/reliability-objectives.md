# Reliability objectives and error budgets

## Objectives
Organizations can define tenant-scoped objectives for dataset freshness or validation quality. Each objective includes a target (90–99.99%), a rolling window (7–90 days), an owner team, and an optional dataset scope. An empty scope includes all active datasets in the organization.

Only owner, admin, data_engineer and data_steward roles can create, update or pause objectives. Dataset references must be unique, active and belong to the authenticated organization. The organization ID in the route is a selector; membership is resolved by the API.

## Evaluation
The API calculates metrics from stored observations in the selected rolling window:
- Freshness passes only when `freshnessStatus=healthy`.
- Quality passes only when `qualityStatus=passed`.
- Observations with an evaluable signal state are eligible; unconfigured freshness or quality states are excluded. Achievement is compliant observations divided by eligible observations.
- Allowed misses are total observations multiplied by (1 − target).
- Remaining error budget is allowed misses minus observed misses, floored at zero.

Status is `no_data` when the window contains no observations, `met` while the error budget remains, `at_risk` when at least 80% of the allowed misses have been consumed, and `breached` when misses exceed the budget. Metrics are rounded for display; calculations use the underlying counts.

## API
- `GET /api/v1/organizations/:organizationId/slo-objectives` lists objectives with current rolling-window metrics.
- `POST /api/v1/organizations/:organizationId/slo-objectives` creates an objective.
- `PATCH /api/v1/organizations/:organizationId/slo-objectives/:objectiveId` updates validated objective fields.
- `DELETE /api/v1/organizations/:organizationId/slo-objectives/:objectiveId` pauses an objective (soft disable).

## Boundaries
Evaluation is request-time and based only on recorded metadata observations. No scheduler, live collector, external uptime probe, alert delivery, contractual SLA calculation or automatic remediation is configured. No observation is not treated as a successful observation. An objective with no eligible observations reports `no_data`. Use synthetic metadata in development.
