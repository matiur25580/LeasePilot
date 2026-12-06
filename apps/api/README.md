# LeasePilot API

Express 5 + TypeScript API foundation.

- `npm run dev:api` from the repository root starts the API.
- `GET /api/v1/health` returns process health without a database dependency.
- Runtime configuration is validated in `src/config/env.ts`.

MongoDB connection lifecycle and domain models will be introduced with the relevant milestones; the current health endpoint does not imply database readiness.
