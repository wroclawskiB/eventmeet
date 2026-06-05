# 04: Events API

## Purpose
Full CRUD for Events plus participant management (join / leave). The creating user is automatically added as ORGANIZER. Only published events are visible to non-organizers. Capacity is enforced on join.

## Major Concepts
- **Event CRUD** — create, read (list + single), update, delete; only ORGANIZER may mutate
- **Participant join/leave** — authenticated user joins/leaves; capacity checked on join
- **Status transitions** — ORGANIZER can publish or cancel; once CANCELLED no joins allowed
- **Pagination** — list endpoint supports `?page=1&limit=20`

## Interfaces

```typescript
// POST   /api/v1/events              → 201 EventResponse (auth required)
// GET    /api/v1/events              → 200 PaginatedResponse<EventResponse>
// GET    /api/v1/events/:id          → 200 EventResponse
// PATCH  /api/v1/events/:id          → 200 EventResponse (ORGANIZER only)
// DELETE /api/v1/events/:id          → 204 (ORGANIZER only)
// POST   /api/v1/events/:id/join     → 200 { message: string } (auth required)
// DELETE /api/v1/events/:id/leave    → 200 { message: string } (auth required)

// backend/src/types/event.ts
export type EventResponse = {
  id: string;
  title: string;
  description: string;
  startsAt: string;      // ISO 8601
  endsAt: string;
  location: string;
  capacity: number;
  status: 'DRAFT' | 'PUBLISHED' | 'CANCELLED';
  participantCount: number;
  createdAt: string;
  updatedAt: string;
};

export type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

// Create body schema (zod)
const createEventSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(10),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  location: z.string().min(2),
  capacity: z.number().int().positive(),
});

// Update body schema — all fields optional (partial of create)
```

## Tasks

| ID  | Task | Description |
|-----|------|-------------|
| 4.0 | Event types | `backend/src/types/event.ts` — EventResponse, PaginatedResponse |
| 4.1 | Event service | `backend/src/services/event.service.ts` — create, findAll (paginated), findById, update, remove, join, leave |
| 4.2 | Event router | `backend/src/routes/event.router.ts` — all 7 endpoints with zod validation + authenticate middleware |
| 4.3 | Mount event router | Mount under `/api/v1/events` in `app.ts` |

## Key Behaviors
- Creating an event adds creator as `ORGANIZER` inside a `prisma.$transaction`
- `findAll` only returns `PUBLISHED` events for non-organizers; returns all for organizer of their own events
- Join: check status=PUBLISHED, check capacity, check not already joined; throw 409 if already joined
- Leave: ORGANIZER cannot leave their own event (throw 403)
- Delete: hard-delete cascades to EventParticipant records via FK cascade
- `endsAt` must be after `startsAt` — validate in zod schema (`.refine`)

## Test Criteria
- POST /events → 201 + organizer participant created
- GET /events → paginated list of published events
- PATCH /events/:id by non-organizer → 403
- POST /events/:id/join beyond capacity → 409
- DELETE /events/:id/leave by organizer → 403
- endsAt before startsAt → 400
