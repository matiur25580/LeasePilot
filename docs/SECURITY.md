# Security baseline — LeasePilot

## Implemented controls

- Helmet security headers, explicit credentialed CORS origin, Express fingerprint disabled and JSON body parsing bounded to 1 MiB.
- Zod validation at request boundaries; centralized validation errors use HTTP 422 and a stable machine-readable response.
- Scrypt password hashing with independent random salts; normalized unique email identity.
- HMAC-SHA256 signed short-lived access JWTs with canonical base64url decoding, strict three-segment structure, algorithm/type checks, signature verification and claim/expiry validation.
- Persisted active session and active account checks on protected requests.
- Opaque random refresh tokens stored as SHA-256 digests and rotated atomically through conditional database updates; logout and logout-all revocation.
- HttpOnly SameSite=Strict refresh cookie scoped to the auth path and Secure in production.
- Server-side active membership resolution for every tenant route; role checks for writes and membership administration.
- Tenant-scoped record filters, same-tenant property/counterparty validation for leases and same-tenant lease validation for reminders.
- Tenant-scoped audit events for property, counterparty, lease and reminder writes.
- Lease creation/update and their corresponding audit events commit in the same MongoDB transaction; update writes retain the tenant-scoped optimistic concurrency guard.
- Lease evidence accepts metadata and opaque storage reference only, not file bytes or arbitrary local paths.
- Bounded pagination and schema limits for embedded schedules, dates, obligations and evidence.

## Important limitations and deployment requirements

- No MFA, SSO, email verification, password reset, rate limiting, account lockout, invitation delivery, managed secret rotation, refresh-token family replay detection or independent security review.
- Logout revokes the refresh session; existing access JWTs remain usable until expiry because no per-request access-token revocation list is implemented.
- Organization provisioning uses compensating cleanup rather than a multi-document transaction. Property, counterparty and reminder audit writes remain separate from their primary writes. Lease creation/update and their audit writes are transactionally coupled.
- Audit events are append-oriented by application convention, not cryptographically immutable or tamper-proof.
- No document upload/serving, external storage integration, notification delivery, scheduler, payment processing, rent accounting or legal interpretation is implemented.
- Health endpoint confirms process response only; it does not prove MongoDB readiness.
- Refresh cookie is SameSite=Strict and intended for same-site deployment. Cross-site use requires explicit CSRF and cookie architecture review.
- Configure a unique high-entropy `JWT_SECRET` of at least 32 characters, use HTTPS, secure MongoDB network access/authentication, managed secrets, backups and monitoring in production.

## Tenant and data handling

- Route organization IDs are selectors; authorization is based on persisted active membership for the authenticated account.
- Writes are role-gated and related property/counterparty/lease references are checked against the resolved organization.
- Do not store complete sensitive lease documents in the application unless an approved secure storage integration, access controls, retention policy and audit requirements have been reviewed.
- Lease write transactions require MongoDB replica-set or sharded-cluster transaction support. CI initializes a single-node replica set for integration tests.
- Use synthetic data only. A passing CI suite is not an independent penetration test or production security certification.
