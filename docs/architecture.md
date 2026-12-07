# Architecture baseline

## Workspace boundaries

- `apps/web`: React + TypeScript UI, built with Vite.
- `apps/api`: Express + TypeScript HTTP API.
- MongoDB/Mongoose persists identity, organizations, memberships and sessions.

## API conventions

- Version routes under `/api/v1`.
- Return structured JSON errors with stable machine-readable codes.
- Validate environment variables at process startup.
- Apply Helmet, bounded JSON parsing and explicit credentialed CORS.
- Health checks do not depend on MongoDB availability.
- See the [API reference](API.md) for implemented routes and contracts.

## Security and tenancy

- Never trust organization or tenant identifiers supplied by a browser as authorization.
- Passwords use scrypt with random per-account salts.
- Access JWTs are short-lived and signed with HMAC-SHA256; protected requests also check persisted session and active account state.
- Refresh tokens are opaque random values, stored as SHA-256 digests and rotated atomically.
- Refresh cookies are HttpOnly, SameSite=Strict and Secure in production.
- Membership is resolved server-side for every organization-scoped request.
- Do not commit secrets or real lease/tenant data. Use synthetic data.
- Future lease documents should store evidence metadata and controlled storage references, not arbitrary filesystem paths.

## Current limitations

No MFA/SSO, email verification, password reset, rate limiting, account lockout, invitation delivery, key rotation, independent security review, payment processing, document storage, external notifications or production deployment configuration.

## Milestone 3 — lease operations

- Property and counterparty records are partitioned by organization and accessed through the authenticated membership middleware.
- Lease records reference active properties and counterparties in the same organization; lease references are unique within that tenant.
- Rent schedules, critical dates, obligations and evidence metadata are embedded lease subdocuments with bounded field validation.
- Evidence is metadata plus an opaque controlled-storage reference only. This API does not accept arbitrary local paths or upload/serve file bytes.
- Lease changes are recorded in organization-scoped append-oriented audit events. No payment processing, rent accounting, legal interpretation or document storage provider is implemented.

## Milestone 4 — portfolio intelligence

- Dashboard aggregation is scoped by the authenticated organization membership and reports lease lifecycle counts, upcoming expirations, critical dates and overdue obligations.
- Operational reminders are persisted with due date, priority and open/completed/dismissed state; writes are role-gated and audited.
- Optional reminder-to-lease relationships are validated against the same organization.
- No email/SMS/push delivery, scheduler, rent accounting, payment processing or legal interpretation is implemented.
