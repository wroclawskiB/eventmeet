# 03: Authentication

## Purpose
Implement user registration, login, and JWT-based request authentication. All protected routes use the `authenticate` middleware. Passwords are hashed with bcrypt (12 rounds). `passwordHash` is never returned in any response.

## Major Concepts
- **Register** — validate input, hash password, persist User, return JWT + safe user object
- **Login** — verify credentials, compare bcrypt hash, return JWT + safe user object
- **JWT middleware** — verifies `Authorization: Bearer <token>`, attaches `req.user` (`{ id, email, name }`)
- **Safe user** — type alias excluding `passwordHash` from Prisma User

## Interfaces

```typescript
// POST /api/v1/auth/register
// Body: { email: string; password: string; name: string }
// 201: { token: string; user: SafeUser }
// 409: email already in use

// POST /api/v1/auth/login
// Body: { email: string; password: string }
// 200: { token: string; user: SafeUser }
// 401: invalid credentials

// backend/src/types/auth.ts
export type SafeUser = {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

export type JwtPayload = {
  sub: string;   // user id
  email: string;
  name: string;
};

// backend/src/middleware/authenticate.ts
// Attaches to Express Request:
declare global {
  namespace Express {
    interface Request {
      user: JwtPayload;
    }
  }
}
```

## Tasks

| ID  | Task | Description |
|-----|------|-------------|
| 3.0 | Auth types | `backend/src/types/auth.ts` — SafeUser, JwtPayload |
| 3.1 | JWT helpers | `backend/src/lib/jwt.ts` — `signToken(payload): string` and `verifyToken(token): JwtPayload` |
| 3.2 | Auth service | `backend/src/services/auth.service.ts` — `register()` and `login()` business logic |
| 3.3 | Authenticate middleware | `backend/src/middleware/authenticate.ts` — extracts + verifies Bearer token, attaches `req.user` |
| 3.4 | Auth router | `backend/src/routes/auth.router.ts` — POST /register, POST /login with zod validation |
| 3.5 | Mount auth router | Mount auth router on `app.ts` under `/api/v1/auth` |

## Key Behaviors
- bcrypt rounds: 12
- JWT expiry: 7 days
- Register returns 409 if email already exists (catch Prisma unique constraint)
- Login returns 401 (not 404) for unknown email — do not reveal whether email exists
- `authenticate` middleware calls `next(new AppError('Unauthorized', 401))` on bad/missing token

## Test Criteria
- POST /register with valid body → 201 + token + user (no passwordHash)
- POST /register with duplicate email → 409
- POST /login with correct password → 200 + token
- POST /login with wrong password → 401
- Protected route without token → 401
- Protected route with valid token → `req.user` populated correctly
