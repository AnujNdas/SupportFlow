# Test Plan

## Priority areas
1. Authentication and authorization.
2. Organization/tenant isolation.
3. Ticket lifecycle and valid status transitions.
4. Assignment, comments, and activity history.
5. Notification persistence and Socket.IO delivery.
6. Analytics correctness.
7. Responsive and accessible workflows.

## Planned tests
- Unit: permission rules, status transitions, ticket number generation, metric calculations.
- Integration: login, protected routes, ticket creation, assignment, status changes, comments, activity writes, cross-tenant access rejection.
- Frontend: form validation, role navigation, filters, pagination, loading/empty/error states.
- Manual: full employee-to-agent workflow, two-organization isolation, realtime reconnect behavior, mobile/tablet/desktop layouts.

Record test output or reproducible steps before marking a requirement complete.
