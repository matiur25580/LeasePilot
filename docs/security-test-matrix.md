# Security test matrix — LeasePilot

This matrix describes automated regression coverage and known assurance gaps; it is not an independent security certification.

| Priority | Threat / control | Current implementation or automated coverage | Remaining assurance |
|---|---|---|---|
| P0 | Unauthenticated access to protected APIs | Existing tests cover property list/create, counterparty create, lease list/create, portfolio summary and reminder list/create | Expand coverage to all methods/routes, including membership, role update and reminder patch |
| P0 | Forged tenant selector / cross-tenant access and stale concurrent writes | Server resolves membership by authenticated user and route organization; lease and reminder updates atomically match tenant ID and observed `updatedAt` before writing | Add two-tenant persisted integration tests for every read/write and concurrent PATCH requests proving stale writes receive 409 |
| P0 | Role escalation | Write routes enforce owner/admin/lease_manager; owner role is protected and admin cannot grant admin | Add complete persisted role matrix and negative self/owner mutation cases |
| P0 | Invalid access token parsing | Token parser validates canonical base64url, exactly three segments, HS256/JWT header, signature, claims and expiry | Add middleware-level tests for malformed, expired, revoked-session and inactive-account tokens |
| P1 | Lease relationship isolation | Lease creation checks active property and counterparty in same tenant; reminders validate linked lease tenant | Add database-backed cross-tenant relationship tests |
| P1 | Refresh token lifecycle | Opaque hashed tokens, atomic rotation, logout/logout-all; token primitive tests | Add concurrent rotation, replay and revocation API integration tests |
| P1 | Input and resource bounds | Zod schemas, 1 MiB JSON body limit, bounded pagination, embedded array and field-size limits | Add systematic fuzzing and boundary tests; implement rate limiting |
| P1 | Evidence/document safety | API accepts metadata and opaque storage reference only; no byte upload or arbitrary path support | Review storage provider integration, authorization, malware scanning, retention and signed URL expiry before adding uploads |
| P1 | Audit integrity | Tenant-scoped audit records for core writes | Add failure-path tests; evaluate immutable storage and retention |
| P2 | Browser/session hardening | Helmet, explicit CORS, HttpOnly SameSite=Strict cookie, Secure in production | Review CSP, CSRF, cookie topology and deployment headers |
| P2 | Operational resilience | Health endpoint and CI typecheck/test/audit/build gates | Add database readiness, alerting, backup/restore and incident recovery exercises |

## CI commands

- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm audit --omit=dev --audit-level=high`

Database-backed tenant isolation, session revocation and role checks require an isolated test database; unauthenticated HTTP smoke tests alone do not prove these guarantees.
