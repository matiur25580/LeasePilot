# Architecture baseline

## Workspace boundaries

- `apps/web`: React + TypeScript user interface, built with Vite.
- `apps/api`: Express + TypeScript HTTP API.
- MongoDB is the intended persistence layer; Mongoose is included at the API boundary but no domain collections are claimed in this milestone.

## API conventions

- Version routes under `/api/v1`.
- Return structured JSON errors with stable machine-readable codes.
- Validate environment variables at process startup.
- Apply Helmet, a bounded JSON body parser, and an explicit web-origin CORS policy.
- Health checks must not depend on MongoDB being available.

## Security and data handling

- Never trust organization or tenant identifiers supplied by a browser as authorization.
- Do not commit secrets or real lease/tenant data.
- Future lease documents should store evidence metadata and controlled storage references, not expose arbitrary filesystem paths.
- Tenant isolation, identity, auditability and retention rules must be implemented before production use.

## Current limitations

This foundation does not yet provide authentication, organization tenancy, lease CRUD, rent calculations, reminders, document storage, reporting, monitoring, or production deployment configuration.
