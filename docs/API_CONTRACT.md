# Planned API Contract

Base path: `/api/v1`. Protected routes require authentication. Schemas will be finalized alongside implementation.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Initial organization/admin or invited membership |
| POST | `/auth/login` | Authenticate |
| GET | `/auth/me` | Current identity and organization |
| POST | `/tickets` | Create ticket |
| GET | `/tickets` | List permitted tickets with filters/pagination |
| GET | `/tickets/:ticketId` | Ticket details |
| PATCH | `/tickets/:ticketId` | Update permitted fields |
| PATCH | `/tickets/:ticketId/assignment` | Assign/reassign |
| PATCH | `/tickets/:ticketId/status` | Change status |
| GET | `/tickets/:ticketId/comments` | List comments |
| POST | `/tickets/:ticketId/comments` | Add comment |
| GET | `/tickets/:ticketId/activity` | Activity history |
| GET | `/analytics/overview` | Dashboard metrics |
| GET | `/notifications` | Current user's notifications |

Errors use a consistent JSON structure with `success: false` and an `error` object containing a stable code and safe message. Never use a client-supplied organization ID as authorization.
