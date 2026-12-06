# Dataset and pipeline registry

## Scope
Milestone 3 introduces an organization-scoped metadata catalog. It stores dataset identity, domain, source metadata, ownership, criticality, expected freshness, tags and lifecycle status. Pipeline records capture source/destination, schedule metadata, owning team, criticality, lifecycle and links to registered datasets.

## API
All endpoints are under `/api/v1/organizations/:organizationId`. The API resolves the caller's active membership from the authenticated session; a client-supplied organization ID is only a selector and never grants access.

### Datasets
- `GET /assets?page=1&limit=20&q=&status=&criticality=` — paginated search/list.
- `POST /assets` — create.
- `GET /assets/:assetId` — detail.
- `PATCH /assets/:assetId` — update validated fields.
- `DELETE /assets/:assetId` — soft-deprecate.

### Pipelines
- `GET /pipelines?page=1&limit=20&q=&status=&criticality=` — paginated search/list.
- `POST /pipelines` — create; linked datasets are checked against the same organization.
- `PATCH /pipelines/:pipelineId` — update; changed dataset links are revalidated.
- `DELETE /pipelines/:pipelineId` — soft-deprecate.

Writes require owner, admin, data_engineer or data_steward. Read access is available to any active organization member. Registry keys are unique within an organization, not globally. List limits are capped at 100.

## Data model and safety
MongoDB unique indexes enforce `(organizationId, key)` for both collections. Queries always include the resolved organization ID. Dataset and pipeline references are validated against that same tenant before writes. Deletion is a lifecycle transition to deprecated, preserving metadata history. No live data collectors, warehouse credentials, query results or customer data are ingested. Source references are descriptive metadata only.

## Known limitations
The registry does not yet execute schedules, inspect schemas, evaluate freshness, run data-quality assertions, infer anomalies or create incidents. Those belong to subsequent milestones. No production integrations are configured.
