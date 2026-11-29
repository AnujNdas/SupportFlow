# Architecture

```text
React + TypeScript client
  | REST / JSON             | Socket.IO
  v                         v
Express API + Socket.IO server
  |
Authentication -> organization context -> authorization -> validation
  |
Services -> Mongoose -> MongoDB
```

## Applications
- `apps/client`: React/Vite frontend.
- `apps/server`: Express API and Socket.IO server.
- `docs`: product and engineering records.

## Backend modules (planned)
auth, organizations, users, tickets, comments, notifications, analytics, common.

## Security principles
- Derive organization identity from authenticated membership, not client-provided organization IDs.
- Scope every organization-owned query by organizationId.
- Validate all inputs and enforce permissions in backend services/middleware.
- Keep secrets out of source control.
- Rate-limit authentication endpoints before public deployment.

## Realtime principle
Persist changes first, then emit Socket.IO events. The database/API remains the source of truth; clients refetch state after reconnect.
