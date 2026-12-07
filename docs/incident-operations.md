# Incident operations

## Alert rules
Create organization-scoped rules for freshness, schema, quality or volume signals. Each rule sets severity, an owning team, an optional active organization member, and an optional dataset scope. An empty dataset scope applies to all active datasets. Only owner, admin, data_engineer and data_steward roles can create or update rules.

When a new observation matches an enabled rule, DataWatch opens or updates one active incident for that rule, dataset and signal. Repeated observations increment the occurrence count and update last-seen context. Active incidents are deduplicated with a tenant-scoped unique key. A resolved incident releases that key; a later matching observation can open a new incident. Healthy observations do not auto-resolve incidents.

## Incident triage
- `GET /api/v1/organizations/:organizationId/incidents?page=1&limit=20&status=&severity=&signal=&q=` lists tenant-scoped incidents.
- `GET /api/v1/organizations/:organizationId/incidents/:incidentId` returns incident details and its append-only event history.
- `PATCH /api/v1/organizations/:organizationId/incidents/:incidentId` updates status, owner team or assignee. Status changes require a note and follow explicit transitions: open → acknowledged/investigating/resolved; acknowledged → investigating/resolved; investigating → acknowledged/resolved; resolved → open (reopen).
- `POST /api/v1/organizations/:organizationId/incidents/:incidentId/events` adds a timeline note.

Assignees must be active members of the same organization. Every status, assignment and note action is attributed to the authenticated actor. Incident PATCH mutations and their corresponding append-only audit events commit in one MongoDB transaction; optimistic version matching rejects stale concurrent edits with `409 INCIDENT_CHANGED`. Therefore, this endpoint requires a replica-set or sharded MongoDB deployment. On standalone MongoDB it returns `503 INCIDENT_TRANSACTIONS_REQUIRED` without applying the mutation.

## Reliability reporting
`GET /api/v1/organizations/:organizationId/reliability?days=30` returns bounded (1–90 day) incident totals by severity, status and signal, plus mean time to resolution for incidents resolved in the selected creation window. It is an operational summary, not an SLA or SLO guarantee.

## Data and operational boundaries
Alert rules evaluate only the deterministic metadata signals already stored by the observability milestone. There are no live collectors, external alert delivery, paging integrations, email notifications or automatic remediation. Incidents require a human to acknowledge, investigate and resolve them. Use synthetic observations in development.
