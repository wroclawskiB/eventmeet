# 05: Chat and Real-Time Messaging

## Purpose
One-to-one chat between any two Users. A Chat is created (or retrieved) atomically alongside the first message. Real-time delivery is via Socket.io rooms. The REST layer handles history; Socket.io handles live updates.

## Major Concepts
- **Chat** — unique pair of users; created in `prisma.$transaction` with first Message
- **Message** — persisted; emitted to both users' socket rooms on send
- **Socket.io room** — each user joins room `user:<userId>` on connect; messages are emitted to recipient's room
- **REST history** — GET /chats/:chatId/messages returns paginated history

## Interfaces

```typescript
// REST
// GET  /api/v1/chats              → 200 ChatSummary[]  (auth required)
// GET  /api/v1/chats/:chatId/messages → 200 PaginatedResponse<MessageResponse>
// POST /api/v1/chats/:recipientId/messages → 201 MessageResponse (creates chat if needed)

// backend/src/types/chat.ts
export type ChatSummary = {
  id: string;
  otherUser: { id: string; name: string; email: string };
  lastMessage: MessageResponse | null;
  createdAt: string;
};

export type MessageResponse = {
  id: string;
  body: string;
  createdAt: string;
  sender: { id: string; name: string };
};

// Socket.io events (server → client)
// 'message:new'  payload: MessageResponse & { chatId: string }

// Socket.io events (client → server)
// 'message:send' payload: { recipientId: string; body: string }
//   server responds with 'message:new' to both users' rooms

// backend/src/lib/socket.ts
export function initSocket(httpServer: HttpServer): SocketIOServer
```

## Mermaid Diagram

```mermaid
sequenceDiagram
    participant C as Client A
    participant S as Socket.io Server
    participant DB as Postgres
    participant R as Client B

    C->>S: message:send { recipientId, body }
    S->>DB: prisma.$transaction([upsert Chat, create Message])
    DB-->>S: { chat, message }
    S-->>C: message:new (to room user:A)
    S-->>R: message:new (to room user:B)
```

## Tasks

| ID  | Task | Description |
|-----|------|-------------|
| 5.0 | Chat types | `backend/src/types/chat.ts` — ChatSummary, MessageResponse |
| 5.1 | Chat service | `backend/src/services/chat.service.ts` — getOrCreateChat (transaction), listChats, listMessages, sendMessage |
| 5.2 | Chat router | `backend/src/routes/chat.router.ts` — GET /chats, GET /chats/:chatId/messages, POST /chats/:recipientId/messages |
| 5.3 | Mount chat router | Mount under `/api/v1/chats` in `app.ts` |
| 5.4 | Socket.io init | `backend/src/lib/socket.ts` — auth handshake (JWT cookie or query param), join `user:<id>` room |
| 5.5 | Socket message handler | In socket.ts handle `message:send` event — call chat service, emit `message:new` to both rooms |

## Key Behaviors
- Chat creation and first message MUST be in a single `prisma.$transaction`
- `userAId` is always `min(userA.id, userB.id)` lexicographically to satisfy the unique constraint
- Sending a message to yourself is rejected with 400
- Socket handshake verifies JWT; unauthenticated connections are disconnected immediately
- Messages paginated newest-first (`orderBy: { createdAt: 'desc' }`)

## Test Criteria
- POST /chats/:recipientId/messages creates Chat + Message in one tx
- GET /chats lists chats with lastMessage populated
- Socket: sending `message:send` emits `message:new` to both users' rooms
- Sending message to self → 400
- Unauthenticated socket connection → disconnected
