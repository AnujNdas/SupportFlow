# Initial Data Model

All tenant-owned documents include `organizationId`.

## Organization
`_id, name, slug, createdAt, updatedAt`

## User
`_id, organizationId, name, email, passwordHash, role (admin|agent|employee), isActive, createdAt, updatedAt`

## Ticket
`_id, organizationId, ticketNumber, subject, description, category, priority, status, requesterId, assigneeId, createdAt, updatedAt, resolvedAt, closedAt`

## TicketComment
`_id, organizationId, ticketId, authorId, body, visibility, createdAt, updatedAt`

## TicketActivity
`_id, organizationId, ticketId, actorId, action, fromValue, toValue, createdAt`

## Notification
`_id, organizationId, recipientId, type, ticketId, message, readAt, createdAt`

## Integrity rules
Requester, assignee, comment author, and notification recipient must belong to the ticket's organization. Status transitions are validated in services. Ticket numbers need a concurrency-safe generation strategy.
