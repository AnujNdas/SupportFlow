# SupportFlow

IT Service Desk & Support Ticket Management Platform.

## Purpose
SupportFlow centralizes internal IT support requests. Employees create tickets, agents investigate and resolve them, and administrators manage users and monitor service performance.

## Stack
- Frontend: React + TypeScript + Vite
- Backend: Node.js + Express + TypeScript
- Database: MongoDB Community Server + Mongoose
- Authentication: JWT + bcrypt
- Real-time: Socket.IO
- Charts: Recharts
- HTTP client: Axios

## Repository layout
```text
SupportFlow/
├── apps/
│   ├── client/
│   └── server/
├── docs/
├── package.json
└── README.md
```

## Current status
See [docs/PROGRESS.md](docs/PROGRESS.md).

## Development
Run `npm install` at the repository root, then `npm run dev` to start both applications after dependencies are installed.
