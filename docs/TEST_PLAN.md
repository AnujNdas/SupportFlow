### Invitation Workflow — Frontend and End-to-End Verification

- [x] Configure the frontend API URL.
- [x] Verify the invitation acceptance route renders correctly.
- [x] Verify invalid or missing invitation tokens are rejected.
- [x] Verify the invitation acceptance form validates password length.
- [x] Verify password confirmation validation.
- [x] Submit an invitation using the frontend.
- [x] Verify successful invitation acceptance in the frontend.
- [x] Verify invitation email delivery through Resend testing mode.
- [x] Verify the invited employee account is created.
- [x] Verify employee login through the authentication API.
- [x] Verify the employee receives the correct organization ID.
- [x] Verify the employee receives the correct role.

### Authentication and Password Security Regression Tests

- [x] Reject JWTs signed with unexpected algorithms.
- [x] Reject malformed JWT subject IDs.
- [x] Reject malformed JWT organization IDs.
- [x] Reject JWT organization claims that do not match the user's organization.
- [x] Accept passwords within the 72-byte bcrypt limit.
- [x] Reject passwords exceeding 72 UTF-8 bytes.
- [x] Verify multibyte UTF-8 password boundaries.
- [x] Verify the complete backend test suite passes (50 tests).
- [x] Verify backend production build.
- [x] Verify frontend production build.

- [x] Admin can revoke a pending invitation.
- [x] Employee cannot revoke an invitation.
- [x] Admin cannot revoke another organization's invitation.
- [x] Revoked invitation cannot be accepted.
- [x] Concurrent acceptance attempts create only one account.
- [x] Full backend test suite passes.
- [x] Backend production build succeeds.


### M4.1 — Ticket Creation and Number Generation

Ticket number service tests:
- [x] Generates sequential ticket numbers for the same organization.
- [x] Maintains independent counters for different organizations.
- [x] Generates unique numbers during concurrent requests.
- [x] Creates only one counter document during simultaneous first requests.

Ticket service tests:
- [x] Employee-created tickets remain unassigned.
- [x] Agent-created tickets are assigned to the creating Agent.
- [x] Admin-created tickets remain unassigned.
- [x] Rejects titles shorter than the minimum length.
- [x] Rejects unsupported ticket categories.
- [x] Rejects a requester whose organization does not match the supplied context.

Ticket API integration tests:
- [x] Rejects requests without authentication.
- [x] Rejects invalid authentication tokens.
- [x] Allows Employees to create tickets.
- [x] Allows Agents to create tickets.
- [x] Allows Admins to create tickets.
- [x] Rejects client-supplied organizationId.
- [x] Rejects client-supplied createdBy.
- [x] Rejects client-supplied assignedTo.
- [x] Rejects invalid titles.
- [x] Rejects unsupported categories.
- [x] Rejects invalid priorities.
- [x] Rejects invalid descriptions.
- [x] Rejects tokens whose organization claim does not match the user's organization.

M4.1 verification:
- [x] Ticket number service tests passed.
- [x] Ticket service tests passed.
- [x] Ticket API integration tests passed.
- [x] Complete backend test suite passed: 77 tests, 0 failures, across 7 test files.
- [x] Backend production TypeScript build succeeded.

### M4.2 — Ticket Listing and Detail

Ticket listing service tests:
- [x] Employees can retrieve only tickets they created.
- [x] Agents can retrieve only tickets assigned to them.
- [x] Admins can retrieve all tickets within their organization.
- [x] Cross-organization tickets are excluded from Admin results.
- [x] Filters tickets by status.
- [x] Filters tickets by priority.
- [x] Filters tickets by category.
- [x] Searches tickets by ticket number.
- [x] Searches tickets by title.
- [x] Returns correct pagination metadata.
- [x] Applies default pagination values.
- [x] Rejects invalid pagination values.
- [x] Rejects unsupported ticket statuses.
- [x] Verifies role-based ticket visibility and organization scoping.

Ticket detail service:
- [x] Retrieves tickets using their ID and authenticated organization.
- [x] Restricts Employee access to tickets they created.
- [x] Restricts Agent access to tickets assigned to them.
- [x] Allows Admins to retrieve tickets within their organization.
- [x] Rejects inaccessible and cross-organization tickets with a generic not-found response.
- [x] Rejects invalid ticket and user context identifiers.

Ticket API integration tests:
- [x] Rejects ticket detail requests without authentication.
- [x] Rejects invalid ticket IDs.
- [x] Allows Employees to retrieve their own tickets.
- [x] Prevents Employees from retrieving other Employees' tickets.
- [x] Allows Agents to retrieve assigned tickets.
- [x] Prevents Agents from retrieving tickets assigned to other Agents.
- [x] Prevents Agents from retrieving unassigned tickets.
- [x] Allows Admins to retrieve tickets within their organization.
- [x] Prevents access to tickets belonging to another organization.
- [x] Verifies ticket listing authentication and role-based visibility.
- [x] Verifies listing filters, search, and pagination.
- [x] Verifies cross-organization listing isolation.
- [x] Verifies invalid query parameters are rejected.

M4.2 verification:
- [x] Ticket listing service tests passed: 14 tests in the ticket service test file.
- [x] Ticket API integration tests passed: 19 tests.
- [x] Complete backend regression suite passed: 91 tests, 0 failures.
- [x] Backend production TypeScript build completed with 0 errors.

---

### M4.3 — Ticket Assignment and Reassignment

Status: Completed

Ticket assignment service tests:
- [x] Admin can assign an unassigned ticket to an active Agent in the same organization.
- [x] Admin can reassign a ticket to another active Agent.
- [x] Admin can unassign a ticket by setting assignedTo to null.
- [x] Verifies assignment persistence in MongoDB.
- [x] Employee cannot assign or reassign tickets.
- [x] Agent cannot assign or reassign tickets.
- [x] Rejects assignment to inactive Agents.
- [x] Rejects assignment to Employees.
- [x] Rejects assignment to Admins.
- [x] Rejects assignment to Agents from another organization.
- [x] Rejects malformed Agent IDs.
- [x] Rejects assignment to nonexistent tickets.
- [x] Rejects assignment across organization boundaries.
- [x] Rejects invalid ticket IDs.

Ticket API integration tests:
- [x] Rejects assignment requests without authentication.
- [x] Allows Admins to assign unassigned tickets.
- [x] Allows Admins to reassign tickets.
- [x] Allows Admins to unassign tickets.
- [x] Verifies assignment changes are persisted in MongoDB.
- [x] Prevents Employees from assigning or reassigning tickets.
- [x] Prevents Agents from assigning or reassigning tickets.
- [x] Rejects assignment to inactive Agents.
- [x] Rejects assignment to Employees and Admins.
- [x] Rejects assignment to Agents from another organization.
- [x] Rejects malformed Agent IDs.
- [x] Rejects malformed ticket IDs.
- [x] Rejects assignment to nonexistent tickets.
- [x] Prevents assignment of tickets belonging to another organization.
- [x] Rejects missing assignedTo fields.
- [x] Rejects unexpected request fields.
- [x] Rejects invalid assignedTo data types.

M4.3 verification:
- [x] Ticket assignment service tests passed: 26 tests in the ticket service test file.
- [x] Ticket API integration tests passed: 36 tests.
- [x] Complete backend regression suite passed: 120 tests, 0 failures.
- [x] Backend production TypeScript build completed with 0 errors.

### M4.4 — Ticket Status Management

Status: Completed

Ticket status service tests:
- [x] Admin can transition Open to In Progress.
- [x] Admin can transition In Progress to Waiting for Requester.
- [x] Admin can transition In Progress to Resolved.
- [x] Admin can transition Waiting for Requester to In Progress.
- [x] Admin can transition Waiting for Requester to Resolved.
- [x] Admin can transition Resolved to Closed.
- [x] Admin can reopen Resolved tickets to In Progress.
- [x] Assigned Agent can update ticket status.
- [x] Rejects status updates by Agents who are not assigned to the ticket.
- [x] Rejects status updates by Employees.
- [x] Rejects invalid status transitions.
- [x] Sets resolvedAt when a ticket becomes Resolved.
- [x] Clears resolvedAt when a Resolved ticket returns to In Progress.
- [x] Sets closedAt when a ticket becomes Closed.
- [x] Rejects reopening Closed tickets.
- [x] Rejects status updates across organization boundaries.
- [x] Verifies conditional updates to prevent conflicting concurrent transitions.

Ticket API integration tests:
- [x] Allows Admins to perform all permitted status transitions.
- [x] Allows assigned Agents to update ticket status.
- [x] Rejects status updates by unassigned Agents.
- [x] Rejects status updates by Employees.
- [x] Rejects unauthenticated status update requests.
- [x] Rejects invalid status transitions.
- [x] Verifies resolvedAt timestamp handling.
- [x] Verifies resolvedAt is cleared when reopening a ticket.
- [x] Verifies closedAt timestamp handling.
- [x] Rejects reopening Closed tickets.
- [x] Prevents cross-organization status updates.
- [x] Rejects updates to nonexistent tickets.
- [x] Rejects malformed ticket IDs.
- [x] Rejects missing status fields.
- [x] Rejects unsupported status values.
- [x] Rejects unexpected request fields.

M4.4 verification:
- [x] Ticket status service tests passed: 42 tests in the ticket service test file.
- [x] Ticket API integration tests passed: 58 tests.
- [x] Complete backend regression suite passed: 158 tests, 0 failures.
- [x] Backend production TypeScript build completed without errors.



---

### M4.5 — Ticket Comments and Activity History

Status: Completed

Ticket comment service tests:
- [x] Creates comments on accessible tickets.
- [x] Trims leading and trailing whitespace.
- [x] Rejects empty comment bodies.
- [x] Rejects comment bodies exceeding 5,000 characters.
- [x] Restricts Employee comments to tickets they created.
- [x] Restricts Agent comments to tickets assigned to them.
- [x] Allows Admin comments on tickets within their organization.
- [x] Prevents cross-organization comment access.
- [x] Retrieves comments in chronological order.

Ticket activity tests:
- [x] Records ticket creation activity.
- [x] Records assignment activity.
- [x] Records reassignment activity.
- [x] Records unassignment activity.
- [x] Records status-change activity.
- [x] Retrieves activity for accessible tickets.
- [x] Prevents cross-organization activity access.
- [x] Verifies activity records are created transactionally with ticket operations.

Ticket API integration tests:
- [x] Allows authorized users to create comments.
- [x] Allows authorized users to retrieve comments.
- [x] Allows authorized users to retrieve ticket activity.
- [x] Rejects unauthorized comment and activity access.
- [x] Rejects invalid ticket IDs and comment bodies.
- [x] Verifies role-based ticket visibility.

M4.5 verification:
- [x] Ticket service tests passed: 51 tests.
- [x] Ticket API integration tests passed: 58 tests.
- [x] Complete backend regression suite passed: 167 tests across 7 files.
- [x] Backend production TypeScript build succeeded.

### M4.6 — Notifications and Realtime Updates

Status: Completed

Notification service tests:
- [x] Creates notifications with unread status by default.
- [x] Lists notifications belonging to the authenticated recipient.
- [x] Prevents access to notifications belonging to another user.
- [x] Returns the correct unread notification count.
- [x] Marks notifications as read.
- [x] Records the read timestamp.
- [x] Supports notification pagination.
- [x] Prevents access to notifications belonging to another organization.
- [x] Rejects invalid requester identities.

Notification implementation checks:
- [x] Persistent Notification model implemented.
- [x] Notification creation service implemented.
- [x] Notification listing service implemented.
- [x] Unread notification count service implemented.
- [x] Mark-as-read service implemented.
- [x] Assignment notification trigger implemented.
- [x] Reassignment notification trigger implemented.
- [x] Ticket status-change notification trigger implemented.
- [x] Ticket comment notification trigger implemented.
- [x] Authenticated notification API routes implemented.
- [x] Socket.IO JWT authentication implemented.
- [x] User-specific notification rooms implemented.
- [x] Realtime notification event emission implemented after transaction commits.

M4.6 verification:
- [x] Notification service tests passed: 8 tests.
- [x] Complete backend regression suite passed: 175 tests across 8 files.
- [x] Backend production TypeScript build succeeded.



---

### M8.1 — Dashboard Metrics API

Dashboard API integration tests:

- [x] Rejects dashboard requests without authentication.
- [x] Returns organization-wide ticket metrics for Admins.
- [x] Restricts Agent metrics to tickets assigned to that Agent.
- [x] Restricts Employee metrics to tickets created by that Employee.
- [x] Prevents cross-organization ticket data from appearing in dashboard metrics.
- [x] Returns zero-valued totals when the organization has no tickets.

Dashboard implementation checks:

- [x] Authenticated `GET /api/dashboard/summary` endpoint implemented.
- [x] Total ticket count aggregation verified.
- [x] Unassigned ticket count aggregation verified.
- [x] Tickets created within the last seven days aggregation verified.
- [x] Ticket counts grouped by status verified.
- [x] Ticket counts grouped by priority verified.
- [x] Ticket counts grouped by category verified.
- [x] Organization scoping enforced using authenticated user context.
- [x] Role-based dashboard visibility enforced.

M8.1 verification:

- [x] Dashboard API integration tests passed: 6 tests.
- [x] Complete backend regression suite passed: 181 tests across 9 files, 0 failures.
- [x] Backend production TypeScript build succeeded.
