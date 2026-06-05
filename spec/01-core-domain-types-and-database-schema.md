# 01: Core Domain Types and Database Schema

## Purpose
Define the canonical data model for EventMeet. All subsequent layers (API, real-time, frontend) derive their types from this schema. The Prisma schema is the single source of truth.

## Major Concepts
- **User** — authenticated actor; owns Events and participates in Chats
- **Event** — schedulable gathering with title, description, date/time, location, capacity, and status
- **EventParticipant** — join table linking Users to Events (role: ORGANIZER | ATTENDEE)
- **Chat** — one-to-one conversation between two Users, created atomically with the first Event invite
- **Message** — a text message inside a Chat

## Interfaces

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  ORGANIZER
  ATTENDEE
}

enum EventStatus {
  DRAFT
  PUBLISHED
  CANCELLED
}

model User {
  id           String             @id @default(cuid())
  email        String             @unique
  passwordHash String
  name         String
  createdAt    DateTime           @default(now())
  updatedAt    DateTime           @updatedAt

  events       EventParticipant[]
  sentMessages Message[]          @relation("SentMessages")
  chatsAsA     Chat[]             @relation("ChatUserA")
  chatsAsB     Chat[]             @relation("ChatUserB")
}

model Event {
  id           String             @id @default(cuid())
  title        String
  description  String
  startsAt     DateTime
  endsAt       DateTime
  location     String
  capacity     Int
  status       EventStatus        @default(DRAFT)
  createdAt    DateTime           @default(now())
  updatedAt    DateTime           @updatedAt

  participants EventParticipant[]
}

model EventParticipant {
  id        String   @id @default(cuid())
  role      Role     @default(ATTENDEE)
  joinedAt  DateTime @default(now())

  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  eventId   String
  event     Event    @relation(fields: [eventId], references: [id], onDelete: Cascade)

  @@unique([userId, eventId])
}

model Chat {
  id        String    @id @default(cuid())
  createdAt DateTime  @default(now())

  userAId   String
  userA     User      @relation("ChatUserA", fields: [userAId], references: [id], onDelete: Cascade)
  userBId   String
  userB     User      @relation("ChatUserB", fields: [userBId], references: [id], onDelete: Cascade)
  messages  Message[]

  @@unique([userAId, userBId])
}

model Message {
  id        String   @id @default(cuid())
  body      String
  createdAt DateTime @default(now())

  chatId    String
  chat      Chat     @relation(fields: [chatId], references: [id], onDelete: Cascade)
  senderId  String
  sender    User     @relation("SentMessages", fields: [senderId], references: [id], onDelete: Cascade)
}
```

## Tasks

| ID  | Task | Description |
|-----|------|-------------|
| 1.0 | Initialize monorepo layout | Create `backend/` and `frontend/` directories; add root `package.json` with workspaces |
| 1.1 | Write Prisma schema | Create `backend/prisma/schema.prisma` exactly as specified above |
| 1.2 | Backend TypeScript config | `backend/tsconfig.json` with strict mode; path aliases `@/*` → `src/*` |
| 1.3 | Shared type barrel | `backend/src/types/index.ts` — export TS interfaces mirroring every Prisma model (no `any`) |

## Key Behaviors
- `passwordHash` is never surfaced in any API response
- `Chat` has a composite unique on `(userAId, userBId)` — userA is always the lower cuid lexicographically to avoid duplicate pairs
- `EventParticipant` composite unique on `(userId, eventId)`

## Test Criteria
- `npx prisma validate` exits 0
- `npx tsc --noEmit` in `backend/` exits 0
- Shared type interfaces compile without errors
