# 06: Frontend - Next.js Application

## Purpose
Build the EventMeet web UI using Next.js 14 (App Router), TailwindCSS, and socket.io-client. Covers auth pages, event listing/detail, event creation, and real-time chat. Uses server components for data fetching where possible; client components for interactive/real-time features.

## Major Concepts
- **App Router** — layouts, server components, route groups `(auth)` and `(app)`
- **Auth context** — JWT stored in httpOnly cookie (set by backend); React context exposes `user`
- **API client** — typed fetch wrapper `lib/api.ts`; reads token from cookie header server-side
- **Chat context** — socket.io-client connection; delivers real-time messages
- **TailwindCSS** — utility-first styling; no CSS modules

## Interfaces

```
frontend/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (app)/
│   │   ├── layout.tsx           ← navbar + auth guard
│   │   ├── events/
│   │   │   ├── page.tsx         ← list
│   │   │   ├── new/page.tsx     ← create form
│   │   │   └── [id]/page.tsx    ← detail + join/leave
│   │   └── chat/
│   │       └── [userId]/page.tsx ← conversation
│   └── layout.tsx               ← root layout (providers)
├── components/
│   ├── EventCard.tsx
│   ├── EventForm.tsx
│   ├── MessageBubble.tsx
│   ├── ChatInput.tsx
│   └── Navbar.tsx
├── lib/
│   ├── api.ts                   ← typed fetch wrapper
│   └── socket.ts                ← socket.io-client singleton
└── context/
    ├── AuthContext.tsx
    └── ChatContext.tsx
```

## Tasks

| ID  | Task | Description |
|-----|------|-------------|
| 6.0 | Frontend setup | Init Next.js 14 app in `frontend/`; configure TailwindCSS; add socket.io-client |
| 6.1 | API client | `frontend/lib/api.ts` — typed fetch wrapper with base URL + auth header injection |
| 6.2 | Auth context & pages | AuthContext, login page, register page — store JWT in localStorage; redirect on success |
| 6.3 | Navbar & layout | Root layout with providers; `(app)` layout with Navbar + auth guard (redirect to /login if no token) |
| 6.4 | Events list page | Server component fetching published events; renders EventCard grid with pagination |
| 6.5 | Event detail page | Shows event details, participant count, Join/Leave button (client component) |
| 6.6 | Event creation page | EventForm with controlled inputs + validation; POST to /api/v1/events |
| 6.7 | Chat page | ChatContext with socket.io-client; message history + real-time ChatInput |
| 6.8 | Frontend TypeScript config | `frontend/tsconfig.json` strict mode; path alias `@/*` → `./src/*` or root |

## Key Behaviors
- Auth guard in `(app)/layout.tsx` redirects unauthenticated users to `/login`
- All API errors display a toast/inline error message — never silently fail
- Socket connects only when user is authenticated; disconnects on logout
- Event list auto-refreshes on join/leave without full page reload
- Chat messages append in real-time without polling

## Test Criteria
- `npx tsc --noEmit` in `frontend/` exits 0
- Login with valid credentials → redirect to `/events`
- Register with duplicate email → shows error message
- Unauthenticated visit to `/events` → redirect to `/login`
- Joining an event updates participant count immediately
- Sending a chat message appears in the conversation without page reload
