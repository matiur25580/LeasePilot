# LeasePilot API

Express 5 + TypeScript API. Run `npm run dev:api` from the repository root after configuring `.env` and starting MongoDB.

## Identity endpoints

- `POST /api/v1/auth/register` — create account, organization, owner membership and session.
- `POST /api/v1/auth/login` — authenticate and issue a short-lived access token.
- `POST /api/v1/auth/refresh` — atomically rotate the HttpOnly refresh cookie.
- `POST /api/v1/auth/logout` and `/logout-all` — revoke sessions.
- `GET /api/v1/auth/me` — current account and active organizations.
- `POST /api/v1/auth/organizations` — create an organization.
- `GET /api/v1/auth/organizations/:organizationId/members` — tenant-scoped member list.
- `PATCH /api/v1/auth/organizations/:organizationId/members/:userId/role` — owner/admin role management.

Send access tokens in `Authorization: Bearer <token>`. Refresh tokens are HttpOnly, SameSite=Strict cookies and are never returned in JSON. Organization membership is resolved server-side for every organization route; a client-provided organization ID is only a selector, never proof of access.

## Roles

`owner`, `admin`, `lease_manager`, `analyst`, `viewer`. The initial milestone exposes member listing to active members and role assignment to owners/admins. Only owners can grant admin. Owner role cannot be changed through this endpoint.

Use a unique `JWT_SECRET` (at least 32 characters) in production. Passwords are scrypt-hashed with random salts. This is an initial identity baseline, not a completed security review; MFA, email verification, password reset, rate limiting, invitation delivery, and external SSO are not included.
