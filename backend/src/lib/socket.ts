import { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import { env } from '@/lib/env';
import { verifyToken } from '@/lib/jwt';
import * as chatService from '@/services/chat.service';

let io: Server | null = null;

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token =
      (socket.handshake.auth as Record<string, string>)['token'] ??
      (socket.handshake.query['token'] as string | undefined);

    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const payload = verifyToken(token);
      (socket.data as Record<string, unknown>)['user'] = payload;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const user = (socket.data as Record<string, { sub: string; email: string; name: string }>)['user']!;

    // Client joins their own user room for targeted delivery
    void socket.join(`user:${user.sub}`);

    socket.on(
      'chat:message',
      async (
        payload: { recipientId: string; body: string },
        callback?: (response: { ok: boolean; error?: string }) => void,
      ) => {
        try {
          if (!payload.recipientId || !payload.body) {
            callback?.({ ok: false, error: 'Missing recipientId or body' });
            return;
          }

          const message = await chatService.sendMessage(
            user.sub,
            payload.recipientId,
            payload.body,
          );

          // Deliver to sender and recipient
          io!.to(`user:${user.sub}`).to(`user:${payload.recipientId}`).emit('chat:message', message);
          callback?.({ ok: true });
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Unknown error';
          callback?.({ ok: false, error: message });
        }
      },
    );
  });

  return io;
}

export function getIo(): Server {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
}
