# Requirements

## Roles
Employee, Agent, Administrator. Backend authorization is mandatory; hiding UI controls is not security.

## Functional requirements
- FR-01: Secure login and logout; passwords hashed.
- FR-02: Organization membership and strict tenant isolation.
- FR-03: Create tickets with subject, description, category, priority, and generated ticket number.
- FR-04: Ticket statuses: Open, In Progress, Waiting for Requester, Resolved, Closed.
- FR-05: Priorities: Low, Medium, High, Urgent.
- FR-06: Authorized assignment and reassignment.
- FR-07: Ticket comments with author and timestamp.
- FR-08: Activity history for assignment, priority, and status changes.
- FR-09: Persisted notifications and Socket.IO delivery.
- FR-10: Search, filters, pagination.
- FR-11: Organization-scoped dashboard metrics.

## Non-functional requirements
Input validation, centralized error handling, tenant-scoped queries, secrets in environment variables, responsive UI, accessible controls, and tests for auth/authorization/tenant isolation/ticket lifecycle.

## MVP acceptance
An employee can submit a ticket; an authorized agent can be assigned and work on it; participants can communicate; status changes are recorded; and an administrator can see accurate organization-level metrics.
