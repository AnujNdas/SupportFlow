# SupportFlow

**IT Service Desk & Support Ticket Management Platform**

SupportFlow is a web-based IT service desk application that helps organizations manage internal IT support requests through a centralized ticketing system. Employees can raise issues, agents can investigate and resolve them, and administrators can manage assignments and monitor service activity.

## Features

### Authentication and Organization Management
- Organization registration and administrator account creation.
- Secure authentication using JWT.
- Password hashing with bcrypt.
- Invitation-based employee and agent onboarding.
- Role-based access control.
- Organization-level data isolation.

### Ticket Management
- Create and track IT support tickets.
- Sequential organization-specific ticket numbers (`SF-000001`).
- Ticket categories: Hardware, Software, Network, Access, Email and Other.
- Four priority levels: Low, Medium, High and Urgent.
- Ticket assignment and reassignment by administrators.
- Controlled ticket status transitions.

### Collaboration and Notifications
- Ticket comments and discussion.
- Ticket activity history and audit events.
- Persistent in-app notifications.
- Real-time notification delivery using Socket.IO.

### Dashboard and Reporting
- Role-specific dashboard metrics.
- Ticket statistics by status, priority and category.
- Ticket search, filtering and pagination.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| Authorization | Role-Based Access Control |
| Real-time communication | Socket.IO |
| Charts | Recharts |
| HTTP client | Axios |
| Testing | Vitest, Supertest |

## User Roles

| Role | Permissions |
|---|---|
| Employee | Create tickets, view own tickets and comment |
| Agent | View assigned tickets, update their status and comment |
| Admin | Manage organization tickets, assign agents and view organization-wide metrics |

## Repository Structure

```text
SupportFlow/
├── apps/
│   ├── client/             # React frontend
│   └── server/             # Express backend
├── docs/
│   ├── API_CONTRACT.md
│   ├── CHANGELOG.md
│   ├── DATA_MODEL.md
│   ├── DECISIONS.md
│   ├── PROGRESS.md
│   └── TEST_PLAN.md
├── package.json
├── package-lock.json
└── README.md
```

## Prerequisites

Install the following before running the project:

- Node.js and npm
- MongoDB Community Server
- Git

The application uses MongoDB transactions, so the local MongoDB deployment must support transactions. A single-node replica set is suitable for local development.

## Installation and Setup

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd SupportFlow
```

### 2. Install dependencies

Run from the repository root:

```bash
npm install
```

### 3. Configure environment variables

Create the backend environment file using the provided example:

```bash
# From the repository root
Copy-Item apps/server/.env.example apps/server/.env
```

Configure the required values in `apps/server/.env`, including the MongoDB connection string, JWT secret, client origin and other required application settings.

The frontend requires `VITE_API_URL` to point to the backend API, for example:

```env
VITE_API_URL=http://127.0.0.1:5000/api
```

Do not commit actual environment files, credentials or API keys.

### 4. Start the application

From the repository root:

```bash
npm run dev
```

This starts the frontend and backend development servers concurrently.

Individual workspaces can also be started using:

```bash
npm run dev:client
npm run dev:server
```

Use the configured client and server ports when opening the application and API.

## Testing

Run the backend test suite from the repository root:

```bash
npm test -w @supportflow/server
```

The current verified backend test suite contains 181 passing tests.

## Production Build

Build both frontend and backend:

```bash
npm run build
```

## API Documentation

See [API Contract](docs/API_CONTRACT.md) for endpoint definitions, request formats and response structures.

Additional technical documentation:

- [Data Model](docs/DATA_MODEL.md)
- [Architecture Decisions](docs/DECISIONS.md)
- [Testing Plan](docs/TEST_PLAN.md)
- [Development Progress](docs/PROGRESS.md)
- [Changelog](docs/CHANGELOG.md)

## Security

SupportFlow implements:

- JWT-based authentication.
- Password hashing.
- Role-based authorization.
- Organization-scoped database queries.
- Ticket access restrictions based on user role and assignment.
- Invitation token hashing and expiration.
- Validation of ticket status transitions.
- Persistent activity records for ticket operations.

## Project Status

The core MVP workflows have been implemented and manually verified.

- Backend automated tests: 181 passing.
- Frontend production build: passed.
- Backend production build: passed.
- Core authentication, ticketing, collaboration and notification workflows: implemented.

See [Development Progress](docs/PROGRESS.md) for the detailed milestone status.

## License

Add an appropriate license before distributing this project publicly.