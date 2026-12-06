# Identity and organization tenancy

## Account and session lifecycle

- Accounts use normalized unique email addresses and scrypt password hashes with independent random salts.
- Access tokens are short-lived HMAC-SHA256 JWTs. Protected requests validate the token, active user and persisted session.
- Refresh tokens are random opaque values. MongoDB stores only SHA-256 digests; refresh rotates the digest with a conditional atomic update.
- Refresh cookies are HttpOnly, SameSite=Strict, scoped to `/api/v1/auth`, and Secure in production. Access tokens should remain in frontend memory.
- Logout revokes the matching session; logout-all revokes every active session for the account.

## Tenant authorization

Every organization-scoped route resolves membership using the authenticated user ID and requested organization ID. The client-supplied organization ID is a selector only; browser-supplied roles and user IDs are never trusted for authorization.

Roles: owner, admin, data_engineer, data_steward, analyst, viewer. Membership has a compound unique index on organization and user. Only owners can grant admin; owner membership is protected from role changes.

## Limitations

Organization provisioning uses compensating cleanup, not a cross-document transaction. Refresh rotation is single-token atomic rotation, not family-wide replay detection. Expired sessions are TTL-cleaned asynchronously by MongoDB. MFA, email verification, password reset, rate limiting, invitations, SSO, key rotation and independent penetration testing are not included. No production data source integrations are configured; keep synthetic data only until deployment controls are independently reviewed.
