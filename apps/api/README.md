# DataWatch API

Express 5 + TypeScript service. Run `npm run dev:api` from the repository root after configuring `.env` and starting MongoDB.

## Identity endpoints

- `POST /api/v1/auth/register` — create an account, organization, owner membership and session.
- `POST /api/v1/auth/login` — authenticate and issue a short-lived access token.
- `POST /api/v1/auth/refresh` — atomically rotate the HttpOnly refresh cookie.
- `POST /api/v1/auth/logout` and `/logout-all` — revoke sessions.
- `GET /api/v1/auth/me` — current account and active organizations.
- `POST /api/v1/auth/organizations` — create an organization.
- `GET /api/v1/auth/organizations/:organizationId/members` — tenant-scoped member list.
- `PATCH /api/v1/auth/organizations/:organizationId/members/:userId/role` — owner/admin role management.

Access tokens use `Authorization: Bearer <token>`. Refresh tokens are HttpOnly, SameSite=Strict cookies and are never returned in JSON. Membership is resolved server-side; client organization IDs are selectors, not proof of access.

Roles: owner, admin, data_engineer, data_steward, analyst, viewer. Only owners can grant admin; owner membership cannot be changed through member administration.

Set a unique `JWT_SECRET` (32+ characters) in production. MFA, email verification, password reset, rate limiting, invitations, external SSO, refresh-family replay detection and independent security review are not included.

## Observability signals

- `GET /api/v1/organizations/:organizationId/signals` — latest freshness/schema/quality/volume signals for active datasets.
- `GET /api/v1/organizations/:organizationId/assets/:assetId/observations?limit=20` — recent observation history, capped at 100.
- `POST /api/v1/organizations/:organizationId/assets/:assetId/observations` — submit a metadata-only observation with timestamp, row count, schema columns and validation-check outcomes.

Writes require owner, admin, data_engineer or data_steward. The API validates unique schema column names, bounded check counts and future timestamps, then calculates deterministic freshness, schema fingerprint, quality and volume signals. Volume anomaly evaluation uses the median of up to seven prior observations and requires at least three historical samples. The initial thresholds are a 50% row-count drop and 200% spike. Every anomaly includes observed/baseline values and a rule version.

No warehouse connector, SQL execution, live collector, alert delivery or incident workflow is included.
