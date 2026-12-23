
# Decision Log

| ID | Date | Decision | Reason / impact |
|---|---|---|---|
| D-001 | 2026-11-28 | React + TypeScript, Express + TypeScript, MongoDB, Socket.IO | Aligns with resume stack; separate client/server applications |
| D-002 | 2026-11-28 | Focused IT service desk MVP | Avoids full ITSM scope and unnecessary complexity |
| D-003 | 2026-11-28 | Persist changes before emitting realtime events | Database remains the source of truth |
| D-004 | 2026-12-04 | Self-service organization registration | The registering user creates an organization and becomes its first Admin |
| D-005 | 2026-12-04 | Invitation-based organization membership | Additional Employees and Agents join through Admin-issued invitations; no public standalone employee registration |
| D-006 | 2026-12-04 | One organization per user in the initial MVP | Simplifies membership, authentication, and tenant isolation |
| D-007 | 2026-12-04 | Organization-scoped email uniqueness | The same email may belong to different organizations, but only once within an organization |
| D-008 | 2026-12-04 | Invitation tokens are stored as hashes | Prevents database disclosure from directly exposing usable invitation credentials |
| D-009 | 2026-12-04 | Invitation validity is 72 hours | Provides a defined expiry period for outstanding invitations |
| D-010 | 2026-12-04 | One pending invitation per email and organization | Prevents duplicate active invitations |
| D-011 | 2026-12-04 | Resending updates the pending invitation | Invalidates its previous token, generates a new token, and resets the 72-hour expiry; accepted and revoked invitations are retained |
| D-012 | 2026-12-04 | Organization registration and first Admin creation are transactional | Prevents partially created organizations or owner accounts |
| D-013 | 2026-12-04 | MongoDB transactions use a replica-set deployment | Supports atomic multi-document registration and invitation acceptance |
| D-014 | 2026-12-07 | Organization-scoped sequential ticket numbering | Each organization maintains an independent counter using the SF-000001 format |
| D-015 | 2026-12-07 | Fixed ticket categories for the initial MVP | Provides consistent ticket classification and validation |
| D-016 | 2026-12-07 | All organization roles can create tickets | Employees and Admins create unassigned tickets; Agents create tickets assigned to themselves |
| D-017 | 2026-12-07 | Role-scoped ticket visibility and assignment permissions | Employees see their own tickets, Agents see assigned tickets, and Admins see all tickets in their organization; only Admins can assign tickets |
## Decision Details

### D-004 — Self-service organization registration

- The first user registers an organization.
- That user automatically becomes the organization's Admin.
- Organization and Admin creation occur together.
- Arbitrary role assignment during public registration is rejected.

### D-005 — Invitation-based membership

- Only organization Admins can invite additional members.
- Invitation roles are limited to `employee` and `agent`.
- Admin privileges cannot be granted through the invitation request.
- The invited user joins the organization by accepting a valid invitation.

### D-006 — Single organization per user

- Each user belongs to exactly one organization in the initial MVP.
- Multi-organization membership is deferred.

### D-008 and D-009 — Invitation security

- Tokens are generated using cryptographically secure random bytes.
- Only SHA-256 token hashes are persisted.
- Tokens expire after 72 hours.
- Accepted invitations cannot be reused.
- Expired and revoked invitations cannot be accepted.

### D-010 and D-011 — Invitation resend behavior

- Only one pending invitation exists for a given organization and email.
- Resending replaces the pending token hash.
- The previous token becomes invalid.
- The expiry is reset to 72 hours.
- Accepted and revoked invitations remain available for audit history.
- Expired pending invitations can be reused through the resend flow.

### D-012 and D-013 — Transactional consistency

- Organization registration and invitation acceptance use MongoDB transactions.
- MongoDB must run as a replica set for these operations.

## Deferred Decisions

- Multiple organizations per user.
- Platform super-admin management interface.
- Advanced organization provisioning and SSO.
- Invitation delivery reliability and retry strategy beyond the initial implementation.

New decisions should record context, alternatives, rationale, trade-offs, date, and affected requirements.

### D-014 — Organization-scoped sequential ticket numbering

- Each organization maintains an independent ticket counter.
- Ticket numbers use the `SF-` prefix followed by a six-digit, zero-padded sequence.
- Examples: `SF-000001`, `SF-000002`.
- A separate TicketCounter collection maintains the sequence.
- Counter increments use an atomic database operation.
- Gaps are accepted if a ticket number is generated but ticket creation subsequently fails.

### D-015 — Fixed ticket categories

Initial ticket categories:
- `hardware`
- `software`
- `network`
- `access`
- `email`
- `other`

Categories are validated against a fixed enum in the initial MVP.

### D-016 — Ticket creation permissions and assignment defaults

- Employees can create tickets; new tickets remain unassigned.
- Agents can create tickets; new tickets are automatically assigned to the creating Agent.
- Admins can create tickets; new tickets remain unassigned.
- New tickets default to `open` status.
- Priority defaults to `medium`.
- The client cannot supply `organizationId`, `createdBy`, or `assignedTo` during ticket creation.

### D-017 — Ticket access and assignment rules

- Employees can access only their own tickets.
- Agents can access only tickets assigned to them.
- Admins can access all tickets in their organization, including unassigned tickets.
- Only Admins can assign or reassign tickets.
- Only active Agents belonging to the same organization can be assigned.
- Ticket queries must be scoped using the authenticated user's organization ID.
- Cross-organization ticket access must be rejected.

| D-018 | 2026-12-07 | Role-scoped ticket listing and detail access | Employees can view only tickets they created, Agents can view only tickets assigned to them, and Admins can view all tickets in their organization; inaccessible tickets return HTTP 404 |

### D-018 — Role-scoped ticket listing and detail access

- Ticket listing and detail endpoints enforce role-based visibility.
- Employees can retrieve only tickets they created.
- Agents can retrieve only tickets assigned to them.
- Admins can retrieve all tickets within their organization.
- All ticket queries are scoped by the authenticated user's organization ID.
- Cross-organization tickets are never exposed.
- Inaccessible and nonexistent tickets return the same HTTP 404 response to avoid revealing ticket existence.
- Ticket listing supports filtering by status, priority, and category.
- Ticket search supports ticket number and title.
- Ticket listing uses pagination with a default page size of 10 and a maximum of 100.
- Tickets are sorted newest first using `createdAt` descending, followed by `_id` descending.
- Creator and assignee details are initially returned as IDs rather than populated user objects.