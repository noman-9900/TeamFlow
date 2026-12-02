# TeamFlow

**TeamFlow** is a workspace-based team task management application built with React, Express, PostgreSQL and Prisma. The implementation follows the approved `TeamFlow Design.docs` specification and a layered modular-monolith architecture.

## Technology stack

- **Frontend:** React, Vite, React Router, Context API, Axios, CSS
- **Backend:** Node.js, Express.js, Zod, JWT, bcryptjs
- **Database:** PostgreSQL with Prisma ORM
- **Testing:** Jest and Supertest
- **Deployment target:** Railway (backend) and Vercel (frontend)

## Repository structure

```text
TeamFlow/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── jobs/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── validations/
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   └── pages/
│   ├── .env.example
│   └── package.json
├── postman/
│   └── TeamFlow-Day1-3.postman_collection.json
└── README.md
```

## Prerequisites

- Node.js 20.19+ or 22.12+ (use the current supported Node.js LTS release)
- npm
- PostgreSQL
- Git

## Windows setup (PowerShell)

### 1. Backend configuration

```powershell
cd .\backend
Copy-Item .env.example .env
```

Open `backend/.env` and configure:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/teamflow_db?schema=public"
JWT_SECRET="replace_with_a_long_random_secret"
JWT_EXPIRES_IN="7d"
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
EMAIL_WEBHOOK_URL=
EMAIL_WEBHOOK_SECRET=
```

Create the PostgreSQL database `teamflow_db`, then run:

```powershell
npm ci
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Backend health check: `http://localhost:5000/health`

API base URL: `http://localhost:5000/api/v1`

### 2. Frontend configuration

Open a second PowerShell terminal:

```powershell
cd .\frontend
Copy-Item .env.example .env
npm ci
npm run dev
```

The frontend runs at `http://localhost:5173` by default.

### 3. Test database configuration

**Never run automated tests against your development or production database.** Create a separate PostgreSQL database, for example `teamflow_test`.

```powershell
cd .\backend
Copy-Item .env.test.example .env.test
```

Update `DATABASE_URL` inside `.env.test` to point only to the dedicated test database. Apply the existing migrations to that database using a temporary PowerShell environment variable:

```powershell
$env:DATABASE_URL = "postgresql://postgres:YOUR_PASSWORD@localhost:5432/teamflow_test?schema=public"
npx prisma migrate deploy
Remove-Item Env:DATABASE_URL
```

Run tests:

```powershell
npm test
```

The test setup loads `.env.test`. Keep this file local; it is ignored by Git.

## Implemented scope (Day 1–3)

### Foundation and authentication

- Layered modular-monolith backend structure.
- Prisma/PostgreSQL schema and existing migration history.
- User registration, login, logout and current-user lookup.
- JWT authentication backed by revocable database sessions.
- Email verification request and confirmation endpoints.
- User profile retrieval and update.
- Account deletion with password confirmation, workspace ownership transfer where an eligible member exists, and anonymization of historical references.

### Workspaces and projects

- Workspace create/list/detail/update/delete.
- Workspace owner/member roles.
- Project create/list/detail/update.
- Explicit project complete/archive/restore operations.
- Project manager assignment, listing and removal.
- Project-specific member permissions (`canCreateTasks`, `canAssignTasks`).
- Archived projects are read-only.

### Membership and invitations

- Workspace member listing and member details.
- Workspace ownership transfer.
- Member removal with immediate membership revocation.
- Incomplete tasks assigned to a removed member are unassigned; completed-task assignment history is retained.
- Invitation create/list/detail/resend/revoke/accept.
- Seven-day invitation expiry, hashed invitation tokens and verified matching-email acceptance.
- Accepted invitation role is always `MEMBER`.

### Tasks

- Task create/list/detail/update.
- Task status update and assignment/unassignment.
- Task archive and restore.
- Search, pagination, status/priority/assignee/due-date filters and sorting.
- Task assignees must belong to the same workspace.
- Project permission checks are enforced by backend services, not only by frontend visibility.

## API overview (Day 1–3 implementation)

All endpoints are prefixed with `/api/v1`. Except registration, login, health and email-verification confirmation, endpoints require a valid Bearer token.

| Module | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `POST /auth/email-verification/request`, `POST /auth/email-verification/verify` |
| Users | `GET /users/me`, `PATCH /users/me`, `DELETE /users/me` |
| Workspaces | `POST /workspaces`, `GET /workspaces`, `GET /workspaces/:workspaceId`, `PATCH /workspaces/:workspaceId`, `DELETE /workspaces/:workspaceId` |
| Members | `GET /workspaces/:workspaceId/members`, `GET /workspaces/:workspaceId/members/:userId`, `PATCH /workspaces/:workspaceId/members/:userId/role`, `DELETE /workspaces/:workspaceId/members/:userId` |
| Invitations | `POST/GET /workspaces/:workspaceId/invitations`, `GET /workspaces/:workspaceId/invitations/:invitationId`, `POST /workspaces/:workspaceId/invitations/:invitationId/resend`, `DELETE /workspaces/:workspaceId/invitations/:invitationId`, `POST /invitations/accept` |
| Projects | `POST/GET /workspaces/:workspaceId/projects`, `GET/PATCH/DELETE /workspaces/:workspaceId/projects/:projectId`, `PATCH .../:projectId/complete`, `PATCH .../:projectId/archive`, `PATCH .../:projectId/restore` |
| Project managers | `POST/GET /workspaces/:workspaceId/projects/:projectId/managers`, `DELETE /workspaces/:workspaceId/projects/:projectId/managers/:userId` |
| Project permissions | `POST/GET /workspaces/:workspaceId/projects/:projectId/permissions`, `PATCH/DELETE /workspaces/:workspaceId/projects/:projectId/permissions/:userId` |
| Tasks | `POST/GET /workspaces/:workspaceId/projects/:projectId/tasks`, `GET/PATCH/DELETE .../tasks/:taskId`, `PATCH .../tasks/:taskId/status`, `PATCH .../tasks/:taskId/assign`, `PATCH .../tasks/:taskId/archive`, `PATCH .../tasks/:taskId/restore` |
| Health | `GET /health` |

The complete Day 1–3 request collection is in `postman/TeamFlow-Day1-3.postman_collection.json`.

## Email delivery configuration

Email verification and invitation delivery use a configurable HTTP email webhook. Configure `EMAIL_WEBHOOK_URL` and, if required by your provider, `EMAIL_WEBHOOK_SECRET` in the backend environment. The webhook receives JSON with `to`, `subject`, `text` and `actionUrl` and must return a 2xx response. In local development, if no webhook is configured, one-time verification/invitation tokens are returned by the API for manual testing. Do not expose these development tokens publicly.

## Permission and security principles

- Every protected API verifies the JWT and its active database session.
- Backend services verify workspace membership and project-level permissions.
- Workspace owners manage membership, invitations, managers and project permissions.
- Project managers can manage their assigned projects and project tasks.
- Members receive only explicitly granted project capabilities.
- Frontend protected routes and role-aware controls improve UX; backend authorization remains the security boundary.
- Invitation tokens are stored as SHA-256 hashes and expire after seven days.
- Passwords are hashed with bcryptjs.
- `.env`, `.env.test`, production secrets, `node_modules`, build output and uploads are excluded from Git.

## Testing and quality commands

Backend:

```powershell
cd .\backend
npm test
```

Frontend:

```powershell
cd .\frontend
npm run lint
npm run build
```

Run the backend tests only after confirming `.env.test` points to a dedicated disposable test database. Tests create unique test users and remove test data after completion.

For a combined Windows verification run (after both environment files and the test database are configured and migrated):

```powershell
.\scripts\verify-day1-3.ps1
```

See `docs/IMPLEMENTATION_AUDIT_DAY1-3.md` for the exact verification status and environment-specific limitations.

## Remaining planned modules (Day 4–5)

- Comments, mentions and task attachments.
- Activity feed.
- In-app/email notification delivery and preferences.
- Due-date reminder scheduling.
- Personal and workspace dashboards.
- 30-day archived-task cleanup job and deletion audit activity.
- Full end-to-end regression suite, final deployment verification and release documentation.

These modules are intentionally listed as planned work and are not represented as completed in this Day 1–3 build.
