# 02: Backend Foundation

## Purpose
Bootstrap the Express + TypeScript server with Prisma client, environment config, error handling middleware, and Docker Compose for local Postgres. This is the runtime skeleton every feature layer plugs into.

## Major Concepts
- **Express app** — mounted at `/api/v1`, CORS-enabled, JSON body parsing
- **Prisma singleton** — one shared `PrismaClient` instance exported from `db.ts`
- **Error middleware** — catches `AppError` (custom) and unknown errors; never leaks stack traces in production
- **Environment** — validated with `zod` at startup; fails fast on missing vars
- **Docker Compose** — runs `postgres:16-alpine`; exposes port 5432

## Interfaces

```typescript
// backend/src/lib/db.ts
import { PrismaClient } from '@prisma/client';
export const prisma: PrismaClient = new PrismaClient();

// backend/src/lib/AppError.ts
export class AppError extends Error {
  constructor(
    public readonly message: string,
    public readonly statusCode: number,
    public readonly code?: string,
  ) { super(message); }
}

// backend/src/lib/env.ts  (zod-validated)
export const env: {
  DATABASE_URL: string;
  JWT_SECRET: string;
  PORT: number;
  NODE_ENV: 'development' | 'production' | 'test';
  CORS_ORIGIN: string;
}

// backend/src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from 'express';
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
): void
```

## Tasks

| ID  | Task | Description |
|-----|------|-------------|
| 2.0 | Backend package.json & dependencies | Init `backend/package.json`; install express, prisma, @prisma/client, zod, bcryptjs, jsonwebtoken, cors, helmet, socket.io and their @types |
| 2.1 | Environment validation | `backend/src/lib/env.ts` using zod; throw on startup if required vars missing |
| 2.2 | Prisma singleton | `backend/src/lib/db.ts` — single shared client |
| 2.3 | AppError class | `backend/src/lib/AppError.ts` |
| 2.4 | Error handler middleware | `backend/src/middleware/errorHandler.ts` — maps AppError → JSON, unknown → 500 |
| 2.5 | Express app bootstrap | `backend/src/app.ts` — helmet, cors, json body parser, mounts `/api/v1` router placeholder |
| 2.6 | Server entry point | `backend/src/server.ts` — binds HTTP + Socket.io server, calls `prisma.$connect()` |
| 2.7 | Docker Compose | Root `docker-compose.yml` — postgres service + `.env.example` |

## Key Behaviors
- `NODE_ENV=production` → error middleware returns `{ error: "Internal Server Error" }` with no stack
- `NODE_ENV=development` → includes `stack` in error response
- `prisma.$connect()` failure causes process to exit with code 1
- All routes respond with `Content-Type: application/json`

## Test Criteria
- `npx tsc --noEmit` in `backend/` exits 0
- Server starts and `GET /api/v1/health` returns `200 { status: "ok" }`
- Sending an invalid request body returns `400` with JSON error
