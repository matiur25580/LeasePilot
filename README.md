# LeasePilot

Commercial lease administration for property owners and occupiers.

## Milestone status

1. **Enterprise foundation** — typed React/Vite and Express workspaces, validated configuration, API health, security defaults and CI.
2. **Identity and organization tenancy** — account registration/login, scrypt password hashing, short-lived access JWTs, rotating HttpOnly refresh sessions, organization provisioning, membership and role checks.
3. **Lease operations** — organization-scoped property and counterparty registers, lease lifecycle, rent schedules, critical dates, obligations and evidence metadata references.
4. **Portfolio intelligence** — organization-scoped lease summary, upcoming critical dates and expirations, overdue obligation signals, and persisted operational reminders with lifecycle tracking.

Capabilities are considered implemented only when represented in code and verified by tests or CI. See [portfolio intelligence](docs/portfolio-intelligence.md) for dashboard and reminder APIs. Lease evidence is metadata and a controlled storage reference only; file upload/serving is not included. See [identity and tenancy design](docs/identity-and-tenancy.md).

## Local development

Use Node.js 22+, MongoDB, and a local `.env` based on `.env.example`. Set a unique `JWT_SECRET` (32+ characters). Then run `npm install`, `npm run dev`. The API listens on port 4000 and Vite on port 5173 by default.

Use synthetic data only. MFA, email verification, password recovery, rate limiting, external SSO, and independent security review remain outside the current scope.


---

## Enterprise project guide

### Product positioning
Commercial real estate teams coordinate lease records, critical dates, rent schedules, obligations, renewals, service requests and portfolio exposure.

### Capability map
- Lease portfolio command center
- Property and unit registry
- Lease abstract workspace
- Critical date calendar
- Rent and escalation schedule
- Tenant and landlord directory
- Obligation and covenant tracker
- Renewal and option review
- Maintenance and service requests
- Document reference library
- Portfolio cost and exposure
- Lease audit and reporting

### Architecture and engineering approach
Build on the repository's existing React, TypeScript, Express and MongoDB/Mongoose foundation. Keep domain rules and authorization in the API, validate untrusted input at boundaries, and preserve tenant scope and auditable workflow decisions where implemented.

### Security and operational guidance
- Keep production secrets outside source control; use managed secret injection and HTTPS.
- Apply least privilege, bounded pagination, validated lifecycle transitions and server-side authorization.
- Treat the frontend as a user-experience layer, not a security boundary.
- The feature and integration boundaries documented in the milestone notes remain authoritative.

### Quality gates
Run the repository's documented typecheck, test, lint/format and build commands before release. Verify CI against the exact commit being reviewed.

### Industry-aligned roadmap candidates
Potential future investments include SSO/MFA, lifecycle-based provisioning, event-driven integrations with retry/idempotency contracts, richer observability and service objectives, accessibility verification, retention controls, recovery exercises and threat-model review. These are candidates, not claims of delivered functionality.

## Illustrative dashboard gallery
The 12 dashboard concepts below are arranged in a **single vertical column**. All records, counts and chart values are fictional sample data. These are illustrative mockups, not captured product screenshots, live metrics or proof that every pictured workflow is implemented.

![LeasePilot — 12 illustrative dashboard concepts](docs/assets/dashboard-gallery.svg)

1. **Lease portfolio command center** — A concept view showing the workflow context, operational signals and review priorities for lease portfolio command center.
2. **Property and unit registry** — A concept view showing the workflow context, operational signals and review priorities for property and unit registry.
3. **Lease abstract workspace** — A concept view showing the workflow context, operational signals and review priorities for lease abstract workspace.
4. **Critical date calendar** — A concept view showing the workflow context, operational signals and review priorities for critical date calendar.
5. **Rent and escalation schedule** — A concept view showing the workflow context, operational signals and review priorities for rent and escalation schedule.
6. **Tenant and landlord directory** — A concept view showing the workflow context, operational signals and review priorities for tenant and landlord directory.
7. **Obligation and covenant tracker** — A concept view showing the workflow context, operational signals and review priorities for obligation and covenant tracker.
8. **Renewal and option review** — A concept view showing the workflow context, operational signals and review priorities for renewal and option review.
9. **Maintenance and service requests** — A concept view showing the workflow context, operational signals and review priorities for maintenance and service requests.
10. **Document reference library** — A concept view showing the workflow context, operational signals and review priorities for document reference library.
11. **Portfolio cost and exposure** — A concept view showing the workflow context, operational signals and review priorities for portfolio cost and exposure.
12. **Lease audit and reporting** — A concept view showing the workflow context, operational signals and review priorities for lease audit and reporting.
