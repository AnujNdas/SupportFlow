# Changelog

## 2026-12-04

### Added

- Organization model with owner, status, slug, and timezone settings.
- Organization-scoped User model.
- Organization registration with automatic first Admin creation.
- Transactional organization and Admin creation.
- Organization-scoped authentication and login.
- Active-user and active-organization authentication checks.
- Role-based authorization middleware.
- Invitation model with status, expiry, and audit timestamps.
- Cryptographically secure invitation token generation.
- SHA-256 invitation token hashing.
- 72-hour invitation expiry.
- Invitation creation and resend services.
- Invitation acceptance service.
- Admin-only invitation creation endpoint (`POST /api/invitations`).
- Public invitation acceptance endpoint (`POST /api/invitations/accept`).
- Transactional account creation from valid invitations.
- Resend email service integration using the Resend SDK.
- Frontend invitation acceptance page and form.
- Frontend API client and invitation acceptance routing.
- Dedicated invitation service test suite.
- Invitation API integration test suite.
- Expanded automated test coverage.

### Changed

- Replaced standalone Employee registration with self-service organization registration.
- The first registered user now becomes the organization Admin.
- Login now requires an organization slug.
- Email uniqueness is enforced within an organization rather than globally.
- Invitation membership is restricted to Employee and Agent roles.
- Invitation creation derives organization and inviter identity from authenticated user context.
- Invitation API responses exclude raw invitation tokens.
- Test execution is configured to avoid parallel access to the shared test database.

### Security and Validation

- Organization registration rejects arbitrary role injection.
- Invitation creation rejects client-supplied `organizationId` and `invitedBy`.
- Invitation tokens are never stored in plaintext.
- Invitation token hashes are excluded from normal Mongoose queries.
- Expired, revoked, and previously accepted invitation tokens cannot be reused.
- Only organization Admins can create invitations.
- Employee and Agent users receive HTTP 403 when attempting to create invitations.
- Suspended organizations and inactive users cannot authenticate.
- Organization registration and invitation acceptance use MongoDB transactions.
- Automated tests verify that destructive test operations use `supportflow_test`.

### Verification

- Authentication API tests: 12 passed.
- Invitation service tests: 17 passed.
- Invitation API tests: 11 passed.
- Total backend automated tests: 40 passed, 0 failed.
- All backend test files passed.
- Backend production TypeScript build: successful, 0 errors.
- Frontend invitation acceptance page successfully tested.
- Resend testing-mode email delivery successfully verified.
- Employee account creation and invitation acceptance successfully verified.
- Employee login successfully verified.
- Employee organization membership and role assignment successfully verified.

### Pending

- Configure a verified production sender domain for email delivery.
- Frontend organization registration and login workflows.
- Admin dashboard and user management.
- Ticket assignment and reassignment.
- Ticket status transitions and lifecycle timestamps.
- Ticket comments and activity history.
- Persisted notifications and realtime delivery.
- Analytics and advanced search.

### Security and Validation

- Restricted JWT verification to HS256.
- Validated JWT subject and organization claims.
- Enforced consistency between JWT organization claims and database membership.
- Enforced the bcrypt 72-byte password limit using UTF-8 byte length.
- Added password validation boundary tests, including multibyte characters.

### Verification

- Authentication and password validation regression tests passed.
- Complete backend automated test suite: 50 passed, 0 failed.
- Backend production build: successful.
- Frontend production build: successful.

## 2026-12-05 — Invitation Security and Lifecycle Completion

- Added Admin-only invitation revocation endpoint.
- Implemented atomic, organization-scoped invitation revocation.
- Added API tests for authorization and tenant isolation.
- Added concurrent invitation acceptance test.
- Verified that only one account can be created from simultaneous acceptance attempts.
- Completed invitation lifecycle security review.
- Verified complete backend test suite.
- Verified backend production TypeScript build.

## 2026-12-07 — M4.1 Ticket Creation Foundation

### Added

- Ticket model with title, description, category, priority, status, creator, assignee, and lifecycle timestamps.
- TicketCounter model for organization-scoped sequential numbering.
- Atomic ticket counter generation.
- Ticket number format using the SF- prefix and six-digit sequence.
- Fixed ticket categories: hardware, software, network, access, email, and other.
- Ticket creation service.
- Authenticated POST /api/tickets endpoint.
- Employee, Agent, and Admin ticket creation support.
- Automatic self-assignment for Agent-created tickets.
- Ticket number service tests.
- Ticket creation service tests.
- Ticket API integration tests.

### Security and Validation

- Ticket organization identity is derived from the authenticated user.
- Ticket creator identity is derived from the authenticated user.
- Client-supplied organizationId, createdBy, and assignedTo fields are rejected.
- Ticket creation validates user and organization membership.
- Ticket numbering is isolated by organization.
- API access requires authentication.

### Verification

- Ticket number service tests: 4 passed.
- Ticket creation service tests: 6 passed.
- Ticket API integration tests: 13 passed.
- Complete backend test suite: 77 passed, 0 failed, across 7 test files.
- Backend production TypeScript build: successful.

### Remaining

- Ticket listing and detail APIs.
- Role-based ticket visibility.
- Admin-only assignment and reassignment.
- Ticket status transitions and lifecycle timestamps.
- Additional ticket lifecycle security and integration tests.


## 2026-12-07 — M4.2 Ticket Listing and Detail APIs

### Added

- Ticket listing service with role-based visibility.
- Authenticated `GET /api/tickets` endpoint.
- Ticket listing filters for status, priority, and category.
- Ticket search by ticket number and title.
- Pagination with configurable page and limit.
- Newest-first ticket sorting.
- Ticket detail retrieval service.
- Authenticated `GET /api/tickets/:ticketId` endpoint.
- Role-based ticket detail access control.
- Organization-scoped ticket listing and detail queries.
- Ticket listing service tests.
- Ticket detail and listing API integration tests.

### Security and Validation

- Employees can access only tickets they created.
- Agents can access only tickets assigned to them.
- Admins can access all tickets within their organization.
- Cross-organization ticket access is prevented.
- Inaccessible and nonexistent tickets return a generic HTTP 404 response.
- Invalid ticket IDs are rejected.
- Invalid pagination and filter values are rejected.
- Search input is escaped before regular-expression matching.
- All ticket listing and detail endpoints require authentication.
- Organization identity is derived from the authenticated user context.

### Verification

- Ticket service tests: 14 passed.
- Ticket API integration tests: 19 passed.
- Complete backend regression suite: 91 passed, 0 failed.
- Backend production TypeScript build: successful, 0 errors.

### Remaining

- Admin-only ticket assignment and reassignment.
- Assignment validation for active Agents within the same organization.
- Ticket status transition workflow.
- Server-maintained resolution and closure timestamps.
- Ticket lifecycle integration and authorization tests.




---

## 2026-12-08 — M4.3 Ticket Assignment and Reassignment

### Added
- Admin-only ticket assignment and reassignment service.
- Authenticated `PATCH /api/tickets/:ticketId/assignment` endpoint.
- Support for assigning, reassigning, and unassigning tickets.
- Validation of active Agent assignment targets.
- Organization-scoped assignment operations.
- Ticket assignment service and API integration tests.

### Security and Validation
- Only organization Admins can modify ticket assignments.
- Employees and Agents cannot assign or reassign tickets.
- Assignment targets must be active Agents in the same organization.
- Cross-organization assignment and ticket modification are rejected.
- Invalid ticket IDs and Agent IDs are rejected.
- Unexpected request fields are rejected.

### Verification
- Ticket assignment service tests: 26 passed.
- Ticket API integration tests: 36 passed.
- Complete backend regression suite: 120 passed, 0 failed.
- Backend production TypeScript build: successful.

## 2026-12-09 — M4.4 Ticket Status Management

### Added
- Ticket status update service.
- Authenticated `PATCH /api/tickets/:ticketId/status` endpoint.
- Server-enforced ticket status transition rules.
- Resolution and closure timestamp management.
- Conditional database updates for concurrent status changes.
- Ticket status service and API integration tests.

### Changed
- Admins can update statuses for tickets within their organization.
- Agents can update statuses only for tickets assigned to them.
- Resolved tickets can be reopened to In Progress.
- Closed tickets cannot be reopened.

### Security and Validation
- Employees cannot update ticket status.
- Invalid status transitions are rejected.
- Cross-organization ticket modifications are prevented.
- Invalid ticket IDs, status values, and unexpected request fields are rejected.

### Verification
- Ticket status service tests: 42 passed.
- Ticket API integration tests: 58 passed.
- Complete backend regression suite: 158 passed, 0 failed.
- Backend production TypeScript build: successful.

## 2026-12-10 — M4.5 Ticket Comments and Activity History

### Added
- TicketComment model for storing user comments.
- TicketActivity model for immutable system-generated audit events.
- Comment creation service and listing service.
- Activity history retrieval service.
- Authenticated comment creation endpoint.
- Authenticated comment listing endpoint.
- Authenticated ticket activity endpoint.
- Activity recording for ticket creation, assignment, reassignment, unassignment, and status changes.
- Transactional ticket activity recording.
- Ticket comment and activity integration tests.

### Security and Validation
- Employees can access comments and activity only for tickets they created.
- Agents can access comments and activity only for tickets assigned to them.
- Admins can access comments and activity for tickets within their organization.
- Cross-organization access is prevented.
- Comment bodies are trimmed and validated.
- Comments cannot be edited or deleted in the MVP.
- Activity records are immutable.

### Verification
- Ticket service tests: 51 passed.
- Ticket API integration tests: 58 passed.
- Complete backend regression suite: 167 passed, 0 failed, across 7 test files.
- Backend production TypeScript build: successful.

## 2026-12-14 — M4.6 Notifications and Realtime Updates

### Added
- Persistent Notification model.
- Notification creation service.
- Notification listing service with pagination.
- Unread notification count service.
- Mark-as-read service with read timestamp.
- Authenticated notification listing endpoint.
- Authenticated unread notification count endpoint.
- Authenticated mark-as-read endpoint.
- Socket.IO JWT authentication.
- Organization and user-specific Socket.IO rooms.
- Realtime `notification:new` event delivery.
- Notification triggers for ticket assignment and reassignment.
- Notification triggers for ticket status changes.
- Notification triggers for ticket comments.
- Notification service test suite.

### Security and Validation
- Notification records are scoped to an organization and recipient.
- Users can retrieve only their own notifications.
- Cross-organization notification access is prevented.
- Socket.IO connections require a valid JWT.
- Socket authentication verifies active user and organization membership.
- Realtime notifications are emitted after successful database transaction commits.

### Verification
- Notification service tests: 8 passed.
- Complete backend regression suite: 175 passed, 0 failed, across 8 test files.
- Backend production TypeScript build: successful.

### Remaining
- M4.7 — Ticket Dashboard, Search and Reporting Refinements.
- M4.8 — Frontend Ticket Management Integration.
- M4.9 — Final Testing, Security Review and Milestone Sign-off.
