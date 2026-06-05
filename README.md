# EventMeet

Full-stack event management platform with real-time chat.

**Stack:** Node.js · Express · TypeScript · Prisma · PostgreSQL · Socket.io · Next.js 14 · TailwindCSS · JWT · Docker

---

## Prerequisites

- [Node.js 20+](https://nodejs.org/)
- [Docker + Docker Compose](https://docs.docker.com/get-docker/)

---

## Quick Start (Docker)

```bash
cp .env.example .env
# Edit .env — set JWT_SECRET and POSTGRES_PASSWORD at minimum

docker compose -f docker-compose.prod.yml up --build
```

App available at **http://localhost** (via Nginx reverse proxy).

---

## Local Development

### 1. Start Postgres

```bash
docker compose up -d
```

### 2. Install dependencies

```bash
# From repo root (npm workspaces)
npm install
```

### 3. Configure environment

```bash
cp .env.example backend/.env
# Fill in DATABASE_URL, JWT_SECRET
```

### 4. Run Prisma migrations

```bash
cd backend
npx prisma migrate dev --name init
npx prisma generate
```

### 5. Start backend

```bash
cd backend
npm run dev
# Listening on http://localhost:4000
```

### 6. Start frontend

```bash
cd frontend
# Create frontend/.env.local
echo "NEXT_PUBLIC_API_URL=http://localhost:4000" > .env.local
npm run dev
# Listening on http://localhost:3000
```

---

## Running Tests

Tests require a running Postgres instance. Set `DATABASE_URL` in your environment.

```bash
cd backend
npm test
```

---

## API Reference

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/v1/auth/register` | — | Register new user |
| POST | `/api/v1/auth/login` | — | Login, receive JWT |
| GET | `/api/v1/health` | — | Health check |
| POST | `/api/v1/events` | JWT | Create event |
| GET | `/api/v1/events` | JWT | List published events (paginated) |
| GET | `/api/v1/events/:id` | JWT | Get event by ID |
| PATCH | `/api/v1/events/:id` | JWT (organizer) | Update event |
| DELETE | `/api/v1/events/:id` | JWT (organizer) | Delete event |
| POST | `/api/v1/events/:id/join` | JWT | Join event |
| DELETE | `/api/v1/events/:id/leave` | JWT | Leave event |
| GET | `/api/v1/chats` | JWT | List chats |
| GET | `/api/v1/chats/:chatId/messages` | JWT | Get message history |
| POST | `/api/v1/chats/:recipientId/messages` | JWT | Send message (creates chat if needed) |

### Socket.io Events

Connect with `{ auth: { token: '<JWT>' } }`.

| Direction | Event | Payload |
|-----------|-------|---------|
| Client → Server | `chat:message` | `{ recipientId: string; body: string }` |
| Server → Client | `chat:message` | `MessageResponse & { chatId: string }` |

---

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | Yes | — | Postgres connection string |
| `JWT_SECRET` | Yes | — | Secret for signing JWTs (min 32 chars) |
| `PORT` | No | `4000` | Backend port |
| `NODE_ENV` | No | `development` | `development` \| `production` \| `test` |
| `CORS_ORIGIN` | No | `http://localhost:3000` | Allowed CORS origin |
| `NEXT_PUBLIC_API_URL` | Yes (frontend) | `http://localhost:4000` | Backend URL for frontend |
| `POSTGRES_USER` | No | `eventmeet` | Postgres username (docker-compose) |
| `POSTGRES_PASSWORD` | Yes | — | Postgres password (docker-compose) |
| `POSTGRES_DB` | No | `eventmeet` | Postgres database name (docker-compose) |
