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


## Application Screenshots

### Landing Page
![SupportFlow Landing Page](docs/screenshots/landing-page.png)

### Admin Dashboard
![SupportFlow Admin Dashboard](docs/screenshots/admin-dashboard.png)

### Ticket Management
![SupportFlow Ticket Listing](docs/screenshots/ticket-list.png)

### Ticket Details
![SupportFlow Ticket Details](docs/screenshots/ticket-details.png)

### Notifications
![SupportFlow Notifications](docs/screenshots/notifications.png)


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

```powershell
git clone https://github.com/AnujNdas/SupportFlow.git
cd SupportFlow
```

### 2. Install dependencies

Run from the repository root:

```powershell
npm install
```

### 3. Configure environment variables

Create the backend environment file:

```powershell
Copy-Item .\apps\server\.env.example .\apps\server\.env
```

Configure the required values in `apps/server/.env`, including:

- `MONGO_URI` — MongoDB connection string.
- `JWT_SECRET` — unique random secret of at least 32 characters.
- `CLIENT_ORIGIN` — frontend origin.
- `APP_URL` — application URL.
- `PORT` — backend port.

For local development, the default MongoDB connection is:

```env
MONGO_URI=mongodb://127.0.0.1:27017/supportflow
```

Create the frontend environment file at `apps/client/.env` with:

```env
VITE_API_URL=http://127.0.0.1:5000/api
```

Adjust the API URL if your backend uses a different host or port.

Do not commit actual environment files, credentials or API keys.

### 4. Start the application

From the repository root:

```powershell
npm run dev
```

This starts the frontend and backend development servers concurrently.

Individual workspaces can also be started using:

```powershell
npm run dev:client
npm run dev:server
```

Open the frontend using the URL printed by the Vite development server. The backend runs on the configured port.

## Testing

Run the backend test suite from the repository root:

```powershell
npm test -w @supportflow/server
```

The current verified backend test suite contains 181 passing tests.

## Production Build

Build both frontend and backend:

```powershell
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

This project is licensed under the [MIT License](LICENSE).

You are free to use, modify, distribute, and sublicense this software, subject to the terms of the license.