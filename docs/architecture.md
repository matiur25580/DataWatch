# DataWatch architecture baseline

## Workspace boundaries

- `apps/web`: React + TypeScript interface.
- `apps/api`: Express + TypeScript HTTP API.
- MongoDB/Mongoose persists accounts, organizations, memberships and sessions. Dataset and pipeline domain collections arrive in later milestones.

## API conventions

- Version routes under `/api/v1`.
- Validate environment variables at process startup.
- Apply Helmet, bounded JSON parsing and explicit credentialed CORS.
- Return stable structured errors.
- Keep health checks independent of MongoDB availability.

## Identity and tenant security

Passwords use scrypt with independent random salts. Access JWTs are short-lived HMAC-SHA256 tokens; protected requests also validate the persisted session and active account. Refresh tokens are opaque random values stored only as SHA-256 digests and rotated atomically. Refresh cookies are HttpOnly, SameSite=Strict and Secure in production.

Organization membership is resolved server-side for every organization-scoped endpoint. Client organization IDs are selectors only. Roles: owner, admin, data_engineer, data_steward, analyst, viewer.

## Data safety

Use synthetic metadata and generated sample records only. Do not commit production dataset samples, customer identifiers, credentials, secrets or proprietary query results. Future collectors should use least-privilege credentials, explicit retention, redaction and tenant-aware access controls.

## Current limitations

No MFA/SSO, email verification, password reset, rate limiting, account lockout, invitation delivery, key rotation, refresh-family replay detection, independent security review, live data collectors, external alert delivery, paging integrations, automatic remediation, MFA/SSO or independent security review. Alert rules evaluate only stored deterministic metadata signals; incident triage and resolution are human-driven.
