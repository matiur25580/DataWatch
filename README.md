# DataWatch

**Enterprise data observability and reliability operations platform** for data and platform teams. DataWatch brings dataset ownership, pipeline context, deterministic quality signals, incident workflows and measurable reliability objectives into a secure, organization-scoped workspace.

> **Demo safety:** Use synthetic metadata only. Dashboard illustrations are conceptual mockups, not screenshots of a running production system. No production data sources, warehouse credentials, live collectors, external paging or alert-delivery integrations are configured.

## Product capabilities

1. **Identity and organization tenancy** — account sessions, rotating refresh tokens, active organization membership and server-resolved role authorization.
2. **Dataset and pipeline registry** — tenant-scoped catalog, ownership, criticality, source metadata, expected freshness, pipeline links and lifecycle status.
3. **Data observability signals** — freshness evaluation, schema fingerprints and drift, validation outcomes, and deterministic row-count anomaly explanations.
4. **Incident operations** — alert rules, deduplicated incidents, assignment, explicit lifecycle transitions, append-only event history and reliability summaries.
5. **SLO management and error budgets** — configurable freshness/quality targets, rolling 7–90 day evaluation, achievement, allowed misses, remaining error budget and at-risk/breached visibility.
6. **Security and API discipline** — validated request schemas, tenant-scoped queries, bounded pagination, structured errors, Helmet, credentialed CORS and testable domain logic.

## Reliability objectives

Organizations can define freshness or quality objectives with a 90–99.99% target, a 7–90 day rolling window, and an owner team. Objectives can apply to all active datasets or a validated set of datasets within the same organization.

- **Achievement:** compliant observations / eligible observations.
- **Allowed misses:** eligible observations × (1 − target).
- **Remaining budget:** allowed misses minus observed misses, floored at zero.
- **Status:** no data, met, at risk (80% or more of the budget consumed), or breached.

Unconfigured signals are excluded rather than counted as failures. No observation is not interpreted as success. Evaluation happens on request using stored metadata; it is not a scheduled uptime monitor or contractual SLA. See [reliability objectives](docs/reliability-objectives.md).

## Dashboard illustrations

The following 12 images are **illustrative dashboard mockups** created to communicate intended product workflows. They are not captured application screenshots, do not represent live customer data, and do not imply integrations or features beyond the documented implementation.

### 1. Executive reliability overview

![Illustrative DataWatch executive reliability overview](docs/dashboard-illustrations/01-executive-overview.svg)

A high-level view of monitored assets, signal health, active incidents and reliability posture.

### 2. Dataset health and freshness

![Illustrative DataWatch dataset health and freshness](docs/dashboard-illustrations/02-dataset-health.svg)

A dataset-focused screen for owners to inspect expected freshness, latest observations and stale signals.

### 3. Schema drift review

![Illustrative DataWatch schema drift review](docs/dashboard-illustrations/03-schema-drift.svg)

A schema comparison workspace highlighting changed columns and normalized fingerprint context.

### 4. Data quality validation

![Illustrative DataWatch data quality validation](docs/dashboard-illustrations/04-quality-validation.svg)

A validation view summarizing passed and failed checks without exposing source records.

### 5. Pipeline ownership registry

![Illustrative DataWatch pipeline ownership registry](docs/dashboard-illustrations/05-pipeline-registry.svg)

A catalog view connecting datasets to pipeline metadata, ownership teams and criticality.

### 6. Alert routing configuration

![Illustrative DataWatch alert routing configuration](docs/dashboard-illustrations/06-alert-routing.svg)

A rule-management view showing signal types, severity, dataset scope and routing ownership.

### 7. Incident command queue

![Illustrative DataWatch incident command queue](docs/dashboard-illustrations/07-incident-queue.svg)

A triage queue for filtering incidents by state and severity, with assignment context.

### 8. Incident investigation timeline

![Illustrative DataWatch incident investigation timeline](docs/dashboard-illustrations/08-incident-timeline.svg)

A chronological investigation history showing status transitions, notes and responsible actors.

### 9. SLO objective portfolio

![Illustrative DataWatch slo objective portfolio](docs/dashboard-illustrations/09-slo-portfolio.svg)

A portfolio view of organization-defined freshness and quality objectives and their rolling targets.

### 10. Error budget consumption

![Illustrative DataWatch error budget consumption](docs/dashboard-illustrations/10-error-budget.svg)

An error-budget view explaining allowed misses, consumed budget and remaining reliability headroom.

### 11. Organization and access control

![Illustrative DataWatch organization and access control](docs/dashboard-illustrations/11-access-control.svg)

An organization administration view emphasizing membership-based access and role boundaries.

### 12. Operational audit and governance

![Illustrative DataWatch operational audit and governance](docs/dashboard-illustrations/12-audit-governance.svg)

An audit-oriented view summarizing ownership changes, incident events and governance context.

## Architecture

- `apps/web` — React, TypeScript, Vite.
- `apps/api` — Node.js, Express 5, TypeScript, Zod, Mongoose.
- MongoDB — organizations, memberships, sessions, datasets, pipelines, observations, alert rules, incidents, incident events and reliability objectives.
- GitHub Actions — typecheck, test and build validation.

## Repository structure

```text
apps/
  api/src/{config,middleware,models,routes,security}/
  web/src/{App,RegistryWorkspace,ObservabilityWorkspace,IncidentWorkspace,SloWorkspace}.tsx
docs/
  architecture.md
  identity-and-tenancy.md
  dataset-and-pipeline-registry.md
  observability-signals.md
  incident-operations.md
  reliability-objectives.md
  dashboard-illustrations/
```

## Local development

**Requirements:** Node.js 22+ and MongoDB.

1. Copy `.env.example` to `.env`.
2. Set a unique `JWT_SECRET` with at least 32 characters and configure the MongoDB connection.
3. Install dependencies with `npm install`.
4. Start the workspaces with `npm run dev`.

The API defaults to port 4000 and Vite to port 5173.

## Validation

```bash
npm run typecheck
npm test
npm run build
```

## Security and operational boundaries

- Organization IDs in URLs are selectors, never proof of access; the API resolves active membership from the authenticated session.
- Dataset references and assignees are validated within the current tenant.
- Passwords use salted scrypt; access tokens are short-lived; refresh tokens are opaque, hashed at rest and rotated.
- Incident mutations and their audit events use MongoDB transactions; configure a replica set or sharded cluster for incident status/ownership updates.
- Use synthetic metadata only. Do not add production records, secrets, proprietary query results or customer identifiers.
- No MFA/SSO, email verification, password reset, external alert delivery, paging, live collectors or automatic remediation are claimed as implemented.

## Project status

Milestones 1–5 provide the foundation, tenancy, registry, observability and incident operations. The SLO/error-budget extension adds measurable reliability objectives on top of stored observations. The system remains an evaluation/demo platform until integrations, operational controls, security review, deployment hardening and production data governance are implemented.