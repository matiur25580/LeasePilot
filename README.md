# LeasePilot

Commercial lease administration for property owners and occupiers.

## Milestone status

1. **Enterprise foundation** — typed React/Vite and Express workspaces, validated configuration, API health, security defaults and CI.
2. **Identity and organization tenancy** — account registration/login, scrypt password hashing, short-lived access JWTs, rotating HttpOnly refresh sessions, organization provisioning, membership and role checks.
3. **Lease operations** — organization-scoped property and counterparty registers, lease lifecycle, rent schedules, critical dates, obligations and evidence metadata references.
4. **Portfolio intelligence** — planned: reminders, reporting and operational dashboards.

Capabilities are considered implemented only when represented in code and verified by tests or CI. Lease evidence is metadata and a controlled storage reference only; file upload/serving is not included. See [identity and tenancy design](docs/identity-and-tenancy.md).

## Local development

Use Node.js 22+, MongoDB, and a local `.env` based on `.env.example`. Set a unique `JWT_SECRET` (32+ characters). Then run `npm install`, `npm run dev`. The API listens on port 4000 and Vite on port 5173 by default.

Use synthetic data only. MFA, email verification, password recovery, rate limiting, external SSO, and independent security review are not included in this milestone.
