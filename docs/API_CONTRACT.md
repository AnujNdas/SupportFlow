## Invitations

### POST /api/invitations

Access: Authenticated Admin only.

Request:
{
  "email": "employee@example.com",
  "role": "employee"
}

Allowed roles:
- employee
- agent

Behavior:
- Authenticates the requesting Admin.
- Uses the Admin's organization and user ID from the authenticated session.
- Rejects unauthorized roles and client-supplied organization or inviter IDs.
- Checks whether the email already belongs to the organization.
- Generates a cryptographically random invitation token.
- Stores only the SHA-256 hash of the invitation token.
- Sends the invitation email through Resend.
- Creates a pending invitation with a 72-hour expiration.
- Resending a pending invitation updates the existing invitation with a new token and expiration.

Success: 201 Created

Response data includes:
- Invitation ID
- Email
- Assigned role
- Expiration timestamp
- Whether the invitation was resent

The raw invitation token is never returned by the API.

### POST /api/invitations/accept

Access: Public (invitation token required).

Request:
{
  "token": "64-character invitation token",
  "name": "Invited User",
  "password": "Minimum 8 characters, maximum 72"
}

Behavior:
- Validates the invitation token.
- Rejects invalid, expired, revoked, or previously accepted invitations.
- Retrieves email, organization, and role from the stored invitation.
- Creates the user account with a hashed password.
- Marks the invitation as accepted.
- Performs user creation and invitation acceptance transactionally.
- Does not issue an authentication token; the newly created user must log in separately.

Success: 201 Created

The response returns the created user's public details.
The raw invitation token and password hash are never returned.

### Invitation Workflow Verification

Verified through local integration testing:
- Admin successfully creates an employee invitation.
- Resend successfully accepts and delivers the invitation email.
- Invited employee successfully opens the frontend invitation link.
- Invitation acceptance successfully creates the employee account.
- Employee login succeeds through the authentication API.
- Employee receives the correct organization ID and employee role.

### Revoke Invitation

**DELETE /api/invitations/:invitationId**

Access: Organization Admin only.

Behavior:
- Revokes a pending invitation belonging to the authenticated Admin's organization.
- Sets invitation status to `revoked`.
- Records the revocation timestamp in `revokedAt`.
- Rejects nonexistent, already processed, or cross-organization invitations.
- Revoked invitation tokens cannot be used for acceptance.

Success response:
- HTTP 200
- `success: true`
- Returns invitation ID and revocation timestamp.

Error responses:
- HTTP 401: Authentication required.
- HTTP 403: Insufficient permissions.
- HTTP 404: Pending invitation not found in the authenticated organization.


## Tickets

### POST /api/tickets

Access: Authenticated Employee, Agent, or Admin.

Request:

{
  "title": "Laptop is not working",
  "description": "My laptop is not starting after the latest update.",
  "category": "hardware",
  "priority": "high"
}

Required fields:
- title: 5–150 characters.
- description: 10–5,000 characters.
- category: one of the fixed ticket categories.

Optional fields:
- priority: low, medium, high, or urgent.
- Defaults to medium when omitted.

Allowed categories:
- hardware
- software
- network
- access
- email
- other

Behavior:
- Requires authentication.
- Accepts Employee, Agent, and Admin roles.
- Derives organizationId and createdBy from the authenticated user.
- Generates a sequential ticket number scoped to the organization.
- Sets the initial status to open.
- Defaults priority to medium.
- Employee-created tickets remain unassigned.
- Admin-created tickets remain unassigned.
- Agent-created tickets are automatically assigned to the creating Agent.
- Initializes resolvedAt and closedAt as null.
- Rejects client-supplied organizationId, createdBy, and assignedTo fields.
- Rejects invalid ticket fields and unsupported categories.

Success: 201 Created

Response:
- success
- message
- data.ticket containing the created ticket's public details:
  - id
  - ticketNumber
  - title
  - description
  - category
  - priority
  - status
  - createdBy
  - assignedTo
  - resolvedAt
  - closedAt
  - createdAt
  - updatedAt

Error responses:
- HTTP 400: Invalid request data.
- HTTP 401: Authentication required or invalid token.
- HTTP 403: Insufficient permissions.

### GET /api/tickets

Access: Authenticated Employee, Agent, or Admin.

Query parameters:

| Parameter | Type | Rules |
|---|---|---|
| page | number | Optional; defaults to 1; minimum 1 |
| limit | number | Optional; defaults to 10; range 1–100 |
| status | string | Optional; valid ticket status |
| priority | string | Optional; low, medium, high, urgent |
| category | string | Optional; valid ticket category |
| search | string | Optional; maximum 100 characters |

Allowed statuses:
- open
- in_progress
- waiting_for_requester
- resolved
- closed

Behavior:
- Requires authentication.
- Uses organizationId from the authenticated user context.
- Employees can retrieve only tickets they created.
- Agents can retrieve only tickets assigned to them.
- Admins can retrieve all tickets belonging to their organization.
- Supports filtering by status, priority, and category.
- Supports case-insensitive search by ticket number and title.
- Escapes search input before constructing regular expressions.
- Returns tickets sorted by newest first (`createdAt` descending, followed by `_id` descending).
- Supports pagination.
- Returns creator and assignee IDs without populating user details.
- Prevents cross-organization ticket access.

Success: 200 OK

Response:
- success
- message
- data.tickets: array of ticket details
- data.pagination:
  - page
  - limit
  - total
  - totalPages

Error responses:
- HTTP 400: Invalid pagination or filter values.
- HTTP 401: Authentication required or invalid token.
- HTTP 403: Insufficient permissions.

### GET /api/tickets/:ticketId

Access: Authenticated Employee, Agent, or Admin.

Path parameter:
- ticketId: MongoDB ObjectId of the requested ticket.

Behavior:
- Requires authentication.
- Validates the ticket ID.
- Uses organizationId from the authenticated user context.
- Employees can retrieve only tickets they created.
- Agents can retrieve only tickets assigned to them.
- Admins can retrieve any ticket in their organization.
- Prevents access to tickets belonging to another organization.
- Returns the same not-found response for nonexistent and inaccessible tickets.
- Does not expose tickets outside the requester's permitted scope.

Success: 200 OK

Response:
- success
- message
- data.ticket containing:
  - id
  - ticketNumber
  - title
  - description
  - category
  - priority
  - status
  - createdBy
  - assignedTo
  - resolvedAt
  - closedAt
  - createdAt
  - updatedAt

Error responses:
- HTTP 400: Invalid ticket ID.
- HTTP 401: Authentication required or invalid token.
- HTTP 403: Insufficient permissions.
- HTTP 404: Ticket not found or inaccessible within the authenticated user's permitted scope.

### Ticket Listing and Detail Verification

Verified through local API integration and service testing:
- Employees retrieve only their own tickets.
- Agents retrieve only tickets assigned to them.
- Admins retrieve all tickets in their organization.
- Cross-organization ticket access is rejected.
- Ticket listing filters work for status, priority, and category.
- Search works against ticket number and title.
- Pagination and metadata are returned correctly.
- Invalid pagination, status, and ticket IDs are rejected.
- Unauthenticated requests are rejected.
- Full backend regression suite: 91 tests passed.
- Backend production TypeScript build completed without errors.

### PATCH /api/tickets/:ticketId/assignment

Access: Authenticated organization Admin only.

Path parameter:
- `ticketId`: MongoDB ObjectId of the ticket.

Request — Assign or reassign:

```json
{
  "assignedTo": "AGENT_USER_ID"
}
```

Request — Unassign:

```json
{
  "assignedTo": null
}
```

Behavior:
- Requires authentication.
- Only organization Admins can assign, reassign, or unassign tickets.
- Uses the Admin's organization ID from the authenticated user context.
- Validates the ticket ID.
- Verifies that the ticket belongs to the Admin's organization.
- Assignment targets must be active users with the `agent` role.
- Assignment targets must belong to the same organization as the ticket.
- Supports assigning an unassigned ticket to an Agent.
- Supports reassigning a ticket from one Agent to another.
- Supports unassigning a ticket by setting `assignedTo` to `null`.
- Employees and Agents cannot modify ticket assignments.
- Rejects client-supplied unexpected fields.
- Does not allow cross-organization assignment or ticket modification.

Success: 200 OK

Response:
- success
- message
- data.ticket containing the updated ticket's public details:
  - id
  - ticketNumber
  - title
  - description
  - category
  - priority
  - status
  - createdBy
  - assignedTo
  - resolvedAt
  - closedAt
  - createdAt
  - updatedAt

Error responses:
- HTTP 400: Invalid ticket ID, invalid Agent ID, inactive Agent, invalid assignment target, or invalid request body.
- HTTP 401: Authentication required or invalid token.
- HTTP 403: Insufficient permissions; Employees and Agents cannot modify assignments.
- HTTP 404: Ticket not found or inaccessible within the authenticated Admin's organization.

### Ticket Assignment Verification

Verified through local API integration and service testing:
- Admin successfully assigns an unassigned ticket to an active Agent.
- Admin successfully reassigns a ticket to another active Agent.
- Admin successfully unassigns a ticket.
- Assignment changes are persisted in MongoDB.
- Employees and Agents cannot assign or reassign tickets.
- Inactive Agents cannot be assigned.
- Employees and Admins cannot be assignment targets.
- Agents belonging to another organization cannot be assigned.
- Malformed Agent IDs and ticket IDs are rejected.
- Nonexistent and cross-organization tickets cannot be modified.
- Missing or unexpected request fields are rejected.
- Complete backend regression suite: 120 tests passed.
- Backend production TypeScript build completed without errors.

### PATCH /api/tickets/:ticketId/status

Access: Authenticated organization Admin or assigned Agent.

Path parameter:
- `ticketId`: MongoDB ObjectId of the ticket.

Request:

```json
{
  "status": "in_progress"
}
```

Allowed statuses:
- `open`
- `in_progress`
- `waiting_for_requester`
- `resolved`
- `closed`

Allowed transitions:

| Current status | Allowed next status |
|---|---|
| open | in_progress |
| in_progress | waiting_for_requester, resolved |
| waiting_for_requester | in_progress, resolved |
| resolved | closed, in_progress |
| closed | None |

Behavior:
- Requires authentication.
- Admins can update the status of any ticket within their organization.
- Agents can update only tickets assigned to them.
- Employees cannot update ticket status.
- Uses organizationId from the authenticated user context.
- Validates the ticket ID and requested status.
- Rejects transitions that are not permitted by the status transition rules.
- Sets `resolvedAt` when a ticket becomes resolved.
- Clears `resolvedAt` when a resolved ticket returns to in_progress.
- Sets `closedAt` when a ticket becomes closed.
- Closed tickets cannot be reopened in the MVP.
- Uses a conditional database update to prevent conflicting concurrent status changes.
- Rejects client-supplied unexpected fields.
- Prevents cross-organization ticket modification.

Success: 200 OK

Response:
- success
- message
- data.ticket containing the updated ticket's public details:
  - id
  - ticketNumber
  - title
  - description
  - category
  - priority
  - status
  - createdBy
  - assignedTo
  - resolvedAt
  - closedAt
  - createdAt
  - updatedAt

Error responses:
- HTTP 400: Invalid ticket ID, invalid status, invalid transition, or invalid request body.
- HTTP 401: Authentication required or invalid token.
- HTTP 403: Insufficient permissions; Employees cannot update ticket status.
- HTTP 404: Ticket not found or inaccessible within the authenticated user's permitted scope.
- HTTP 409: Concurrent status update conflict.

### Ticket Status Management Verification

Verified through local API integration and service testing:
- Admins successfully perform all permitted status transitions.
- Assigned Agents can update ticket status.
- Agents cannot update unassigned tickets or tickets assigned to another Agent.
- Employees cannot update ticket status.
- Invalid status transitions are rejected.
- `resolvedAt` is set when resolving and cleared when reopening.
- `closedAt` is set when closing.
- Closed tickets cannot be reopened.
- Cross-organization ticket modifications are rejected.
- Malformed ticket IDs and invalid request bodies are rejected.
- Unauthenticated requests are rejected.
- Complete backend regression suite: 158 tests passed.
- Backend production TypeScript build completed without errors.



### POST /api/tickets/:ticketId/comments

Access: Authenticated Employee, Agent, or Admin with access to the ticket.

Path parameter:
- `ticketId`: MongoDB ObjectId of the ticket.

Request:

```json
{
  "body": "The laptop is still not starting after restarting."
}
```

Validation:
- `body` is required.
- Leading and trailing whitespace is removed.
- Body must contain 1–5,000 characters after trimming.
- Unexpected request fields are rejected.

Behavior:
- Requires authentication.
- Validates the ticket ID.
- Uses organizationId and requester identity from the authenticated user context.
- Employees can comment only on tickets they created.
- Agents can comment only on tickets assigned to them.
- Admins can comment on any ticket in their organization.
- Stores the comment with its ticket, organization, author, and creation timestamp.
- Prevents cross-organization comment creation.
- Comments cannot be edited or deleted in the MVP.

Success: 201 Created

Response:
- success
- message
- data.comment containing the created comment's public details.

Error responses:
- HTTP 400: Invalid ticket ID or comment body.
- HTTP 401: Authentication required or invalid token.
- HTTP 404: Ticket not found or inaccessible within the authenticated user's permitted scope.

### GET /api/tickets/:ticketId/comments

Access: Authenticated Employee, Agent, or Admin with access to the ticket.

Path parameter:
- `ticketId`: MongoDB ObjectId of the ticket.

Behavior:
- Requires authentication.
- Validates the ticket ID.
- Uses organizationId from the authenticated user context.
- Employees can retrieve comments only for tickets they created.
- Agents can retrieve comments only for tickets assigned to them.
- Admins can retrieve comments for any ticket in their organization.
- Returns comments in chronological order.
- Prevents cross-organization comment access.
- Does not support comment editing or deletion in the MVP.

Success: 200 OK

Response:
- success
- message
- data.comments: array of comment details.

Error responses:
- HTTP 400: Invalid ticket ID.
- HTTP 401: Authentication required or invalid token.
- HTTP 404: Ticket not found or inaccessible within the authenticated user's permitted scope.

### GET /api/tickets/:ticketId/activity

Access: Authenticated Employee, Agent, or Admin with access to the ticket.

Path parameter:
- `ticketId`: MongoDB ObjectId of the ticket.

Behavior:
- Requires authentication.
- Validates the ticket ID.
- Uses organizationId from the authenticated user context.
- Employees can retrieve activity only for tickets they created.
- Agents can retrieve activity only for tickets assigned to them.
- Admins can retrieve activity for any ticket in their organization.
- Returns system-generated activity records in chronological order.
- Prevents cross-organization activity access.
- Activity records are immutable in the MVP.

Recorded activity types:
- `created`: Ticket creation.
- `assigned`: Initial assignment to an Agent.
- `reassigned`: Assignment changed from one Agent to another.
- `unassigned`: Existing assignment removed.
- `status_changed`: Ticket status updated.

Activity records include:
- Ticket ID.
- Organization ID.
- Actor ID.
- Activity type.
- Previous value.
- New value.
- Creation timestamp.

Ticket creation, assignment changes, and status changes record their corresponding activity events transactionally with the ticket operation.

Success: 200 OK

Response:
- success
- message
- data.activities: array of activity records.

Error responses:
- HTTP 400: Invalid ticket ID.
- HTTP 401: Authentication required or invalid token.
- HTTP 404: Ticket not found or inaccessible within the authenticated user's permitted scope.

### Ticket Comments and Activity History Verification

Verified through local service and API integration testing:
- Authorized users can create comments on accessible tickets.
- Empty comments are rejected.
- Comment body whitespace is trimmed.
- Employees cannot comment on another employee's ticket.
- Agents cannot comment on unassigned tickets.
- Comments are returned in chronological order.
- Cross-organization comment access is rejected.
- Ticket creation activity is recorded.
- Activity history is returned for accessible tickets.
- Cross-organization activity access is rejected.
- Assignment and status activity recording is implemented transactionally.
- Ticket service tests: 51 passed.
- Ticket API integration tests: 58 passed.
- Complete backend regression suite: 167 tests passed across 7 files.
- Backend production TypeScript build completed without errors.


---

## Notifications

### GET /api/notifications

Access: Authenticated user.

Query parameters:

| Parameter | Type | Rules |
|---|---|---|
| page | number | Optional; defaults to 1; minimum 1 |
| limit | number | Optional; defaults to 20; range 1–100 |

Behavior:
- Requires authentication.
- Retrieves notifications belonging to the authenticated user and organization.
- Returns notifications sorted newest first.
- Supports pagination.
- Includes the total unread notification count.
- Prevents access to notifications belonging to other users or organizations.

Success: 200 OK

Response:
- success
- message
- data.notifications: array of notification records.
- data.pagination:
  - page
  - limit
  - total
  - totalPages
- data.unreadCount

Error responses:
- HTTP 400: Invalid pagination values.
- HTTP 401: Authentication required or invalid token.

### GET /api/notifications/unread-count

Access: Authenticated user.

Behavior:
- Requires authentication.
- Returns the unread notification count for the authenticated user.
- Scopes the count to the authenticated user's organization and user ID.

Success: 200 OK

Response:
- success
- message
- data.unreadCount

Error responses:
- HTTP 400: Invalid requester identity.
- HTTP 401: Authentication required or invalid token.

### PATCH /api/notifications/:notificationId/read

Access: Authenticated notification recipient.

Path parameter:
- `notificationId`: MongoDB ObjectId of the notification.

Behavior:
- Requires authentication.
- Validates the notification ID.
- Only allows the notification recipient to mark it as read.
- Uses the authenticated user's organization and ID for access control.
- Sets `isRead` to `true`.
- Records the read timestamp in `readAt`.
- Rejects nonexistent notifications and notifications belonging to another user or organization.

Success: 200 OK

Response:
- success
- message
- data.notification containing the updated notification.

Error responses:
- HTTP 400: Invalid notification ID or requester identity.
- HTTP 401: Authentication required or invalid token.
- HTTP 404: Notification not found or inaccessible.

### Realtime Notification Events

Transport: Socket.IO

Authentication:
- Requires a JWT supplied through `socket.handshake.auth.token`.
- Verifies the JWT using the configured JWT secret and HS256 algorithm.
- Validates the token subject and organization ID.
- Verifies that the user exists, is active, and belongs to the token's organization.
- Requires the organization to be active.
- Rejects unauthenticated or invalid connections.

User-specific room:
- `organization:<organizationId>:user:<userId>`

Server event:
- `notification:new`

Behavior:
- Delivers new notifications to the authenticated recipient's user-specific room.
- Prevents delivery to unrelated users through organization and recipient scoping.
- Notification records are persisted before realtime emission.
- Realtime delivery is performed after the corresponding database transaction commits.

### Notification Triggers

Notifications are generated for:
- `ticket_assigned`: A ticket is assigned to an Agent.
- `ticket_reassigned`: A ticket is reassigned to another Agent.
- `ticket_status_changed`: A ticket's status changes; the requester receives the notification when they are not the actor.
- `ticket_commented`: A comment is added by someone other than the ticket requester; the requester receives the notification.

Notification records contain:
- Organization ID.
- Recipient user ID.
- Ticket ID.
- Notification type.
- Title and message.
- Read status.
- Read timestamp.
- Creation timestamp.

### Notification Verification

Verified through local service testing:
- Notification creation and unread defaults.
- User-specific notification listing.
- Organization-level isolation.
- Pagination and result metadata.
- Unread notification count.
- Mark-as-read behavior and timestamp.
- Rejection of access to another user's notification.
- Invalid requester identity rejection.
- Notification service tests: 8 passed.
- Complete backend regression suite: 175 tests across 8 files, 0 failures.
- Backend production TypeScript build completed successfully.



---

## Dashboard

### GET /api/dashboard/summary

Access: Authenticated Employee, Agent, or Admin.

Behavior:
- Requires authentication.
- Uses the authenticated user's organization ID and role for access control.
- Does not accept an organization ID from the client.
- Returns dashboard metrics based on the requester's permitted ticket visibility.
- Employees receive metrics for tickets they created.
- Agents receive metrics for tickets assigned to them.
- Admins receive metrics for all tickets in their organization.
- Prevents cross-organization data access.

Dashboard metrics include:

**Totals**
- `total`: Total number of tickets visible to the requester.
- `unassigned`: Number of visible tickets without an assigned Agent.
- `createdLast7Days`: Number of visible tickets created within the last seven days.

**Status breakdown**
- `byStatus`: Ticket counts grouped by status.

**Priority breakdown**
- `byPriority`: Ticket counts grouped by priority.

**Category breakdown**
- `byCategory`: Ticket counts grouped by category.

Success: 200 OK

Response structure:

- `success`
- `message`
- `data.totals`
  - `total`
  - `unassigned`
  - `createdLast7Days`
- `data.byStatus`: Array of status and ticket-count groups.
- `data.byPriority`: Array of priority and ticket-count groups.
- `data.byCategory`: Array of category and ticket-count groups.

When no visible tickets exist, the totals are returned as zero and the breakdown arrays are empty.

Error responses:
- HTTP 401: Authentication required or invalid token.

### Dashboard API Verification

Verified through local API integration and service testing:
- Unauthenticated dashboard requests are rejected.
- Admins receive organization-wide ticket metrics.
- Agents receive metrics only for assigned tickets.
- Employees receive metrics only for tickets they created.
- Cross-organization ticket data is excluded.
- Empty dashboard metrics are handled correctly.
- Dashboard API integration tests: 6 passed.
- Complete backend regression suite: 181 tests across 9 files, 0 failures.
- Backend production TypeScript build completed successfully.



const auth = JSON.parse(localStorage.getItem('auth'));

fetch('http://127.0.0.1:5000/api/tickets/6b214e432fc0c395f55242af/assignment', {
  method: 'PATCH',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${auth.token}`
  },
  body: JSON.stringify({ assignedTo: null })
})
.then(async response => ({
  status: response.status,
  body: await response.json()
}))
.then(console.log);