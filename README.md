# TaskFlow

A full-stack task management app with a premium SaaS-style dashboard.

- **Frontend:** React 18 (Vite), React Router, plain CSS (no UI framework)
- **Backend:** Node.js + Express 4 REST API
- **Database:** MongoDB with Mongoose
- **Auth:** JWT + bcrypt (via `bcryptjs`)

## Features

- Register, log in, log out; private pages are protected on both client and server
- Dashboard: total / completed / pending / overdue, progress ring, breakdowns by status and priority, upcoming deadlines, recent tasks
- Tasks: create, edit, delete, priority (Low/Medium/High), deadline, status (To Do / In Progress / Completed) with one-click status change
- Search by title, filter by status and priority, sort by creation date or deadline, pagination
- Responsive: desktop sidebar, icon-rail on tablet, slide-in drawer on phones
- Loading skeletons, empty states, error banners with retry, toast notifications

## Project structure

```
taskflow/
├── server/
│   ├── server.js            # starts the app: connect DB, then listen
│   ├── app.js               # Express setup: security middleware + routes
│   ├── config/              # env.js (validated env vars), db.js (Mongo connection)
│   ├── models/              # User.js, Task.js (Mongoose schemas)
│   ├── routes/              # URL -> controller wiring
│   ├── controllers/         # request handling / business logic
│   ├── middleware/          # auth (JWT), error handler, id validation
│   ├── utils/               # validators, AppError, asyncHandler, constants
│   ├── seed/                # demo user + sample tasks
│   └── tests/               # validator unit tests (node --test)
├── client/
│   └── src/
│       ├── api/client.js    # fetch wrapper + all API calls
│       ├── context/         # AuthContext (session), ToastContext
│       ├── components/      # reusable UI (Layout, TaskCard, TaskModal, ...)
│       ├── pages/           # Login, Register, Dashboard, Tasks, NotFound
│       ├── utils/           # date/label helpers, form validation
│       └── styles/index.css # whole design system
└── docs/API.md              # full API reference
```

## Prerequisites

- **Node.js 18+** (`node -v`)
- **MongoDB**, one of:
  - Local install (https://www.mongodb.com/docs/manual/installation/), or
  - Docker: `docker run -d --name taskflow-mongo -p 27017:27017 mongo:7`, or
  - A free MongoDB Atlas cluster (use its `mongodb+srv://...` string)

## Installation and running

### 1. Backend

```bash
cd server
npm install
cp .env.example .env     # Windows: copy .env.example .env
```

Open `server/.env` and set a real `JWT_SECRET` (32+ characters). Generate one:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Load the sample data (optional but recommended), then start the API:

```bash
npm run seed     # creates demo@taskflow.dev / Demo@1234 plus 14 sample tasks
npm run dev      # API on http://localhost:5000
```

Check it: open http://localhost:5000/api/health, which should show `{"status":"ok"}`.

### 2. Frontend (new terminal)

```bash
cd client
npm install
npm run dev      # app on http://localhost:5173
```

Open http://localhost:5173 and log in with the demo account, or register a new one.
In development Vite proxies `/api` to port 5000, so no extra configuration is needed.

### 3. Tests

```bash
cd server
npm test
```

Runs the 11 validator unit tests (Node's built-in test runner; no extra packages).

### Environment variables (`server/.env`)

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default 5000) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign tokens, at least 32 characters. Never commit it |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `CLIENT_URL` | Allowed frontend origin(s) for CORS, comma-separated |

For production, set `VITE_API_URL` (see `client/.env.example`) before `npm run build`, and add the deployed frontend URL to `CLIENT_URL`.

## Manual test checklist

Run this once after setup to confirm every feature end to end.

**Authentication**
- [ ] Register with a weak password (e.g. `abc`): inline error appears
- [ ] Register a valid account: land on the dashboard
- [ ] Register the same email again: "already registered" error
- [ ] Log out, then open `/tasks` directly: redirected to login
- [ ] Log in with a wrong password: "Invalid email or password."
- [ ] Log in correctly, refresh the page: still logged in

**Tasks**
- [ ] New account shows the dashboard empty state
- [ ] Create a task with only a title; create one with every field
- [ ] Edit a task (change title, priority, deadline, clear the deadline)
- [ ] Change status from the dropdown on a card; the dashboard numbers update
- [ ] Delete a task: confirmation dialog, then it disappears

**Search / filter / sort** (use the seeded demo account)
- [ ] Type "login" in search: only matching tasks (after a short delay)
- [ ] Filter status = In Progress, priority = High: results narrow; "Clear" resets
- [ ] Sort by "Deadline: soonest": overdue first, tasks with no deadline last
- [ ] Search for something nonexistent: "No matching tasks" empty state

**Security / isolation**
- [ ] Register a second user in a private window: sees none of the first user's tasks
- [ ] With user B's token, `GET /api/tasks/<id of user A's task>` returns 404
- [ ] `GET /api/tasks` without a token returns 401

**Responsive**
- [ ] Narrow the browser below 768px: hamburger menu and drawer sidebar
- [ ] About 900px wide: sidebar shows icons only

**Errors**
- [ ] Stop the API, then reload the Tasks page: error banner with Retry, and Retry works after restarting

## How it works (beginner-friendly walkthrough)

**1. Registering.** The form is checked in the browser first (instant feedback), then sent to `POST /api/auth/register`. The server validates again, because browser checks can be bypassed. `models/User.js` automatically hashes the password with bcrypt before saving, so the real password is never stored. The server replies with a **JWT**, a signed string proving "this is user X".

**2. Staying logged in.** The browser keeps the JWT in `localStorage`. `api/client.js` adds it as `Authorization: Bearer <token>` to every request. On page load, `AuthContext` calls `/auth/me` to check the token is still valid.

**3. Protecting routes.** On the server, `middleware/auth.js` verifies the token and loads the user into `req.user`. On the client, `ProtectedRoute` redirects visitors who aren't logged in. The server check is the real security; the client check is only for a better experience.

**4. Users only see their own tasks.** Every database query in `taskController.js` includes `{ user: req.user._id }`. Asking for another user's task ID just returns "not found". The `user` field is never read from the request body, so it can't be forged.

**5. Validation.** `utils/validators.js` whitelists the fields it accepts and checks each value's type and range. Rejecting non-string values also blocks NoSQL-injection tricks like `{"email": {"$gt": ""}}`.

**6. Search/filter/sort.** The Tasks page sends `q`, `status`, `priority`, `sort` and `page` as query parameters. The server turns them into a MongoDB query. Search text is regex-escaped so characters like `.` or `(` are treated literally.

**7. The dashboard.** `GET /tasks/stats` uses one MongoDB aggregation (`$facet`) to count by status, priority and overdue in a single trip to the database.

## Security notes

- Passwords hashed with bcrypt (cost 12); hashes are never returned by the API
- Generic login error and a dummy hash comparison, so attackers can't discover which emails exist
- Helmet security headers, CORS restricted to `CLIENT_URL`, 10 KB body limit, rate limiting (stricter on login/register)
- Secrets only from environment variables; the server refuses to start with a missing or short `JWT_SECRET`
- **Trade-off:** the token lives in `localStorage`, which JavaScript can read, so an XSS bug would expose it. React escapes output by default and the app renders no raw HTML, but if you want stronger protection, move the token into an `httpOnly` cookie (this needs CSRF protection too)
- Logout deletes the token in the browser; the server doesn't track tokens, so a stolen token stays valid until expiry. A token deny-list or short-lived access tokens with refresh tokens would address that

## Ideas for next steps

Password reset by email, refresh tokens, drag-and-drop Kanban board, task labels/projects, dark mode, API integration tests with `mongodb-memory-server` and `supertest`.

## Screenshots

Screenshots aren't bundled because they have to be captured from the running app. After setup, capture these views and save them in `docs/screenshots/`:

1. Login and Register pages
2. Dashboard (with the seeded demo data)
3. My Tasks: grid, filters applied, empty state
4. New/Edit task modal
5. Mobile view with the drawer open
