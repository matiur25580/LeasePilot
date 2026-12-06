# Identity and organization tenancy

## Account and session lifecycle

- Accounts use normalized unique email addresses and scrypt password hashes with independent random salts.
- Access tokens are HMAC-SHA256 signed, short-lived JWTs. The server checks both the token and its persisted active session on protected requests.
- Refresh tokens are random opaque values. MongoDB stores only SHA-256 digests; refresh rotates the digest with a single conditional update, so an old token cannot be reused successfully.
- Refresh cookies are HttpOnly, SameSite=Strict, scoped to `/api/v1/auth`, and Secure in production. Access tokens are returned to the client and should remain in memory.
- Logout revokes the matching session; logout-all revokes every active session for the account.

## Tenant authorization

Every organization-scoped handler resolves membership using the authenticated user ID and the requested organization ID. The organization ID supplied by the client is a resource selector only. No route trusts a browser-supplied user ID or role as authorization.

Roles: owner, admin, lease_manager, analyst, viewer. Membership has a compound unique index on organization and user. Organization creation creates an owner membership. Admins cannot grant admin; owner membership cannot be downgraded through the initial member-role endpoint.

## Data model and limitations

Collections: User, Organization, Membership, Session. Organization provisioning uses compensating cleanup if a later creation step fails; it is not a cross-document transaction. Refresh token rotation is single-token atomic rotation, not family-wide replay detection. Expired sessions are TTL-cleaned asynchronously by MongoDB. No MFA, email verification, password reset, account lockout, rate limiting, invite delivery, SSO, key rotation, or independent penetration test is included. Do not use real lease or personal data until deployment security controls are independently reviewed.
