# TaskFlow REST API

Base URL (development): `http://localhost:5000/api`
All request and response bodies are JSON.

## Conventions

**Authentication.** Protected routes need a header:

```
Authorization: Bearer <token>
```

The token is returned by `/auth/register` and `/auth/login`.

**Errors** always look like this:

```json
{
  "success": false,
  "message": "Validation failed. Please check your input.",
  "errors": { "title": "Title is required." }
}
```

`errors` is only present for validation problems (HTTP 400 / 409).

| Status | Meaning |
| --- | --- |
| 400 | Invalid input or query parameters |
| 401 | Missing, invalid or expired token; wrong email/password |
| 404 | Task not found (also returned for tasks owned by other users) |
| 409 | Email already registered |
| 413 | Request body larger than 10 KB |
| 429 | Rate limit exceeded |
| 500 | Unexpected server error |

**Data shapes**

```jsonc
// User
{ "id": "66f1...", "name": "Demo User", "email": "demo@taskflow.dev", "createdAt": "...", "updatedAt": "..." }

// Task
{
  "id": "66f2...",
  "title": "Finalize Q4 product roadmap",
  "description": "Align with design and engineering leads.",
  "status": "todo | in-progress | completed",
  "priority": "low | medium | high",
  "deadline": "2026-12-05T00:00:00.000Z",   // or null
  "completedAt": null,                        // set automatically when status becomes "completed"
  "createdAt": "...",
  "updatedAt": "..."
}
```

Deadlines are calendar dates. Send `"YYYY-MM-DD"`; the server stores midnight UTC of that day.

---

## Auth

### POST `/auth/register`
Create an account. Rate limited (20 requests / 15 min / IP, shared with login).

Body:
```json
{ "name": "Asha Patel", "email": "asha@example.com", "password": "Passw0rdX" }
```
Rules: name 2-60 chars; valid email; password 8-72 bytes with at least one letter and one number.

`201 Created`
```json
{ "token": "eyJhbGciOi...", "user": { "id": "...", "name": "Asha Patel", "email": "asha@example.com" } }
```
Errors: `400` validation, `409` email taken.

### POST `/auth/login`
Body: `{ "email": "asha@example.com", "password": "Passw0rdX" }`

`200 OK` -> same shape as register. Wrong credentials -> `401 { "message": "Invalid email or password." }` (the same message whether the email exists or not).

### GET `/auth/me` (protected)
Returns the current user: `{ "user": { ... } }`. The frontend calls this on page load to restore the session.

> **Logout** is client-side: the browser deletes its stored token. JWTs are stateless, so the server keeps no session to destroy; a token stays technically valid until it expires (default 7 days).

---

## Tasks (all protected, all scoped to the logged-in user)

### GET `/tasks`
List tasks. All query parameters are optional.

| Param | Values | Default |
| --- | --- | --- |
| `q` | text, searches the title (case-insensitive, max 100 chars) | none |
| `status` | `todo`, `in-progress`, `completed` | all |
| `priority` | `low`, `medium`, `high` | all |
| `sort` | `newest`, `oldest`, `deadline-asc`, `deadline-desc` | `newest` |
| `page` | integer >= 1 | `1` |
| `limit` | integer 1-50 | `12` |

Deadline sorts always place tasks **without** a deadline last.

`200 OK`
```json
{
  "tasks": [ { "id": "...", "title": "...", "...": "..." } ],
  "pagination": { "page": 1, "limit": 12, "total": 14, "pages": 2 }
}
```

Example: `GET /tasks?status=todo&priority=high&sort=deadline-asc&q=login`

### GET `/tasks/stats`
Dashboard numbers. Optional `?today=YYYY-MM-DD` (the browser's local date) so "overdue" matches what the user sees; defaults to the server's UTC date.

`200 OK`
```json
{
  "stats": {
    "total": 14, "completed": 4, "pending": 10, "overdue": 1, "dueSoon": 4, "completionRate": 29,
    "byStatus":   { "todo": 6, "inProgress": 4, "completed": 4 },
    "byPriority": { "low": 4, "medium": 5, "high": 5 }
  },
  "upcoming": [ /* up to 5 unfinished tasks with deadlines, soonest first (includes overdue) */ ],
  "recent":   [ /* 5 most recently created tasks */ ]
}
```
"Overdue" = not completed and deadline before today. "dueSoon" = not completed, due within the next 7 days (today included).

### POST `/tasks`
Body (only `title` is required):
```json
{
  "title": "Write release notes",
  "description": "Cover the new dashboard.",
  "status": "todo",
  "priority": "high",
  "deadline": "2026-12-10"
}
```
`201 Created` -> `{ "task": { ... } }`

Limits: title <= 120 chars, description <= 1000 chars. Unknown fields (for example `user`) are ignored.

### GET `/tasks/:id`
`200 OK` -> `{ "task": { ... } }`, or `404`.

### PATCH `/tasks/:id`
Send only the fields to change. Send `"deadline": null` to clear a deadline.
`200 OK` -> `{ "task": { ... } }`. `400` if the body has no valid fields, `404` if not found.

### DELETE `/tasks/:id`
`200 OK` -> `{ "message": "Task deleted." }`, or `404`.

---

## Health

### GET `/health`
`{ "status": "ok" }`: handy for uptime checks. Not authenticated.

---

## Try it with curl

```bash
# Log in as the seeded demo user and capture the token
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@taskflow.dev","password":"Demo@1234"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')

# Create a task
curl -s -X POST http://localhost:5000/api/tasks \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"Try the API","priority":"high","deadline":"2026-12-31"}'

# List high-priority tasks, soonest deadline first
curl -s "http://localhost:5000/api/tasks?priority=high&sort=deadline-asc" -H "Authorization: Bearer $TOKEN"

# Dashboard stats
curl -s "http://localhost:5000/api/tasks/stats?today=$(date +%F)" -H "Authorization: Bearer $TOKEN"
```
