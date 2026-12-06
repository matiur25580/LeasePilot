# Milestone 4 — portfolio intelligence

## Delivered capabilities

- Organization-scoped portfolio summary with lease status counts, active leases, leases expiring within 30 days, open/overdue reminders and overdue obligations.
- Upcoming critical dates within a 90-day window, sorted by date.
- Persisted operational reminders with due date/time, priority and open/completed/dismissed lifecycle.
- Reminder creation and completion/update APIs with organization membership and owner/admin/lease-manager write authorization.
- Reminder-to-lease links are validated against the active organization; organization identifiers are always resolved from server-side membership.
- Reminder writes produce organization-scoped audit events.
- React dashboard for portfolio metrics, upcoming expirations, critical dates, overdue obligations and reminder management.

## API

- GET /api/v1/organizations/:organizationId/portfolio/summary
- GET /api/v1/organizations/:organizationId/reminders?page=1&limit=25&status=open
- POST /api/v1/organizations/:organizationId/reminders
- PATCH /api/v1/organizations/:organizationId/reminders/:reminderId

Reminder creation accepts title, optional description, ISO-8601 dueAt, priority (low/normal/high), and optional leaseId. Updates accept title, description, dueAt, priority, and/or status (open/completed/dismissed).

## Boundaries

- Reminders are in-app operational records only. No email, SMS, push notification, calendar integration or background scheduler is implemented.
- Metrics are descriptive summaries of entered records, not rent accounting, payment reconciliation, legal advice or legal interpretation.
- Currency totals are intentionally not combined because leases may use different currencies.
- Use synthetic data only.
