# API reference — LeasePilot Milestones 1–4

Base path: `/api/v1`. JSON requests and responses unless noted. Errors use `{ error: { code, message } }`; centralized Zod failures return HTTP 422 with `VALIDATION_ERROR` and field issues. Protected routes require `Authorization: Bearer <access-token>`.

## Health

| Method | Path | Access | Contract |
|---|---|---|---|
| GET | `/health` | Public | Process health; returns service identifier and timestamp. Does not perform a MongoDB readiness check. |

## Authentication and sessions

| Method | Path | Access | Contract |
|---|---|---|---|
| POST | `/auth/register` | Public | Body: `name,email,password,organizationName`; creates user, organization, owner membership and session; returns access token, user and organization |
| POST | `/auth/login` | Public | Body: `email,password`; returns access token and user |
| POST | `/auth/refresh` | Refresh cookie | Reads HttpOnly `lp_refresh` cookie, atomically rotates stored digest and returns a new access token and cookie |
| POST | `/auth/logout` | Public/idempotent | Revokes presented refresh session when present, clears cookie and returns 204 |
| POST | `/auth/logout-all` | Authenticated | Revokes all active sessions for the current account, clears cookie and returns 204 |
| GET | `/auth/me` | Authenticated | Returns current user and active organization memberships |
| POST | `/auth/organizations` | Authenticated | Body: `name`; creates organization and owner membership |
| GET | `/auth/organizations/:organizationId/members` | Active organization member | Lists active member profiles and roles |
| PATCH | `/auth/organizations/:organizationId/members/:userId/role` | Owner/admin | Body: `role`; values admin, lease_manager, analyst, viewer. Owner cannot be downgraded; admins cannot grant admin |

Passwords must be 12–128 characters. Email is normalized to lowercase. Access tokens are HMAC-SHA256 signed JWTs with a short lifetime; protected requests also verify the persisted active session and active user. Refresh tokens are opaque random values, stored only as SHA-256 digests and rotated using a conditional database update. Refresh cookie is HttpOnly, SameSite=Strict, scoped to `/api/v1/auth`, and Secure in production.

## Organization and authorization model

Roles: owner, admin, lease_manager, analyst, viewer. Tenant route organization IDs are resource selectors, not authorization. Every organization-scoped route resolves an active membership from the authenticated user ID and requested organization ID on the server. Tenant filters use that resolved membership. No route trusts client-supplied user IDs or roles. Property, counterparty, lease and reminder writes are limited to owner/admin/lease_manager. Membership listing and portfolio/record reads are available to any active member; role changes are owner/admin only.

## Properties

| Method | Path | Access | Contract |
|---|---|---|---|
| GET | `/organizations/:organizationId/properties?page=1&limit=25&status=` | Active member | Tenant-scoped, name-sorted page; limit capped at 100; status active/inactive/disposed |
| POST | `/organizations/:organizationId/properties` | Owner/admin/lease_manager | Creates property; required: `propertyCode,name,propertyType,address`; address requires line1, city, countryCode; optional line2, region, postalCode and status |

Property types: office, retail, industrial, residential, mixed_use, land, other. Property codes are uppercase alphanumeric/hyphen identifiers, unique within an organization. Country code is ISO alpha-2 format.

## Counterparties

| Method | Path | Access | Contract |
|---|---|---|---|
| GET | `/organizations/:organizationId/counterparties` | Active member | Lists up to 100 active counterparties, alphabetically |
| POST | `/organizations/:organizationId/counterparties` | Owner/admin/lease_manager | Creates counterparty; required: `name,counterpartyType`; optional: `businessEmail,phone,notes` |

Types: individual, company, government, nonprofit, other. Counterparty status is active/inactive. The current API exposes no update/delete endpoint for counterparties.

## Leases and embedded schedules

| Method | Path | Access | Contract |
|---|---|---|---|
| GET | `/organizations/:organizationId/leases?page=1&limit=25&status=` | Active member | Tenant-scoped, end-date sorted page; limit capped at 100; status draft/active/expired/terminated |
| POST | `/organizations/:organizationId/leases` | Owner/admin/lease_manager | Creates lease; required: `leaseReference,title,propertyId,counterpartyId,startDate,endDate,currency,baseRent,rentFrequency`; optional rentSchedule, criticalDates, obligations, evidence |
| PATCH | `/organizations/:organizationId/leases/:leaseId` | Owner/admin/lease_manager | Partial title/status/term/base-rent/schedule/critical-date/obligation/evidence update; rejects invalid ID and start date after end date. Writes use an atomic tenant-scoped `updatedAt` compare-and-set; stale concurrent writes return 409 `LEASE_CHANGED_CONCURRENTLY`. Lease creation/update and their audit events commit in one MongoDB transaction. |

Lease references are uppercase alphanumeric/hyphen values unique within the organization. Property and counterparty references must resolve to active records in the same tenant. Lease creation revalidates these relationships inside the transaction. Currency is a three-letter code. Rent schedule is capped at 120 entries; critical dates, obligations and evidence arrays are each capped at 100 entries. Lease status: draft, active, expired, terminated. Obligation status: open, in_progress, fulfilled, waived. Critical-date kinds include commencement, expiry, renewal_option, break_option, rent_review, notice_deadline, inspection and other.

Evidence is metadata only: name, content type, size (maximum 50 MiB) and opaque controlled-storage reference. The API does not upload, store or serve file bytes and does not accept arbitrary local filesystem paths.

## Portfolio intelligence and reminders — Milestone 4

| Method | Path | Access | Contract |
|---|---|---|---|
| GET | `/organizations/:organizationId/portfolio/summary` | Active member | Returns tenant-scoped lease status totals, leases expiring in 30 days, upcoming critical dates within 90 days, overdue obligations and reminder counts |
| GET | `/organizations/:organizationId/reminders?page=1&limit=25&status=open` | Active member | Paginated tenant-scoped reminders; limit capped at 100; optional status open/completed/dismissed |
| POST | `/organizations/:organizationId/reminders` | Owner/admin/lease_manager | Requires `title,dueAt`; optional description, priority low/normal/high and leaseId |
| PATCH | `/organizations/:organizationId/reminders/:reminderId` | Owner/admin/lease_manager | Partial title/description/dueAt/priority/status update; status open/completed/dismissed. Writes use an atomic tenant-scoped `updatedAt` compare-and-set; stale concurrent writes return 409 `REMINDER_CHANGED_CONCURRENTLY`. |

Reminder titles are 3–180 characters; descriptions max 1,000. dueAt must be an ISO datetime with timezone offset. Optional leaseId must identify a lease in the same organization. Reminder writes emit tenant-scoped audit events. Reminders are in-app records only; there is no scheduler or email/SMS/push delivery.

Lease transactions require MongoDB replica-set or sharded-cluster transaction support. CI runs the integration suite against a single-node replica set.\n\n## Product and assurance boundaries

The current application provides lease/property/counterparty records, embedded rent schedules, critical dates, obligations, evidence metadata references and descriptive portfolio reporting. It does not provide rent accounting, payment processing, legal interpretation, document upload/storage, external notifications, calendar integrations, background scheduling or property-management integrations. Portfolio totals are descriptive and currencies are not combined. Use synthetic data only.
