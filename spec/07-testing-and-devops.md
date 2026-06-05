# 07: Testing and DevOps

## Purpose
Integration tests for all backend routes (Vitest + Supertest), Docker-ized production build, and CI configuration. Ensures the full stack is shippable and regressions are caught automatically.

## Major Concepts
- **Integration tests** — spin up an in-process Express server against a test Postgres DB (separate `DATABASE_URL_TEST`); reset between test files using `prisma migrate reset --force`
- **Vitest** — fast Jest-compatible runner; used in `backend/`
- **Supertest** — HTTP assertion layer for Express
- **Docker multi-stage build** — backend Dockerfile with `builder` → `runner` stages; frontend Dockerfile with Next.js standalone output
- **docker-compose.prod.yml** — wires backend + frontend + postgres + nginx reverse proxy

## Interfaces

```typescript
// backend/src/test/helpers.ts
export async function createTestUser(overrides?: Partial<...>): Promise<{ user: SafeUser; token: string }>
export async function resetDb(): Promise<void>  // prisma.$executeRaw TRUNCATE CASCADE

// Test file structure
backend/src/test/
├── helpers.ts
├── auth.test.ts
├── events.test.ts
└── chat.test.ts
```

## Tasks

| ID  | Task | Description |
|-----|------|-------------|
| 7.0 | Test infrastructure | Install vitest, supertest, @types/supertest; `backend/vitest.config.ts`; `backend/src/test/helpers.ts` |
| 7.1 | Auth tests | `auth.test.ts` — covers all auth test criteria from spec 03 |
| 7.2 | Events tests | `events.test.ts` — covers all events test criteria from spec 04 |
| 7.3 | Chat tests | `chat.test.ts` — covers all chat test criteria from spec 05 |
| 7.4 | Backend Dockerfile | Multi-stage Dockerfile in `backend/`; non-root user; health check on `/api/v1/health` |
| 7.5 | Frontend Dockerfile | Multi-stage Dockerfile in `frontend/`; Next.js standalone output |
| 7.6 | Production Compose | `docker-compose.prod.yml` — backend, frontend, postgres, nginx services |
| 7.7 | README | Root `README.md` — setup, env vars, dev commands, test commands |

## Key Behaviors
- Tests run with `NODE_ENV=test`; test DB URL from `DATABASE_URL_TEST`
- Each test file calls `resetDb()` in `beforeEach` to ensure isolation
- Backend Docker image must NOT include `devDependencies`
- Nginx config proxies `/api/*` and `/socket.io/*` to backend; all other paths to frontend
- `npm test` in root runs both `backend` tests

## Test Criteria
- `npm test` runs all suites and exits 0 (given a running test DB)
- `docker compose build` exits 0
- Backend image size < 300 MB
- All 03/04/05 acceptance criteria covered by at least one test case each
