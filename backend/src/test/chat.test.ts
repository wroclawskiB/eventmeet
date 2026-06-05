import { describe, it, expect, beforeEach } from 'vitest';
import { request, resetDb, registerUser } from './helpers';

describe('Chat', () => {
  beforeEach(async () => {
    await resetDb();
  });

  describe('POST /api/v1/chats/:recipientId/messages', () => {
    it('creates Chat and Message atomically, returns 201', async () => {
      const { token: tokenA, user: userA } = await registerUser({
        email: 'alice@example.com',
        password: 'password123',
        name: 'Alice',
      });
      const { user: userB } = await registerUser({
        email: 'bob@example.com',
        password: 'password123',
        name: 'Bob',
      });

      const res = await request
        .post(`/api/v1/chats/${userB.id}/messages`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ body: 'Hello Bob!' });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.body).toBe('Hello Bob!');
      expect(res.body.sender.id).toBe(userA.id);
      expect(res.body).toHaveProperty('chatId');
    });

    it('reuses the existing Chat on second message', async () => {
      const { token: tokenA } = await registerUser({
        email: 'alice@example.com',
        password: 'password123',
        name: 'Alice',
      });
      const { user: userB } = await registerUser({
        email: 'bob@example.com',
        password: 'password123',
        name: 'Bob',
      });

      const res1 = await request
        .post(`/api/v1/chats/${userB.id}/messages`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ body: 'First message' });

      const res2 = await request
        .post(`/api/v1/chats/${userB.id}/messages`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ body: 'Second message' });

      expect(res1.status).toBe(201);
      expect(res2.status).toBe(201);
      expect(res1.body.chatId).toBe(res2.body.chatId);
    });

    it('returns 400 when sending to self', async () => {
      const { token, user } = await registerUser({
        email: 'alice@example.com',
        password: 'password123',
        name: 'Alice',
      });

      const res = await request
        .post(`/api/v1/chats/${user.id}/messages`)
        .set('Authorization', `Bearer ${token}`)
        .send({ body: 'Talking to myself' });

      expect(res.status).toBe(400);
    });

    it('returns 401 without auth', async () => {
      const res = await request
        .post('/api/v1/chats/some-user-id/messages')
        .send({ body: 'Hello' });
      expect(res.status).toBe(401);
    });

    it('returns 400 with empty body', async () => {
      const { token: tokenA } = await registerUser({
        email: 'alice@example.com',
        password: 'password123',
        name: 'Alice',
      });
      const { user: userB } = await registerUser({
        email: 'bob@example.com',
        password: 'password123',
        name: 'Bob',
      });

      const res = await request
        .post(`/api/v1/chats/${userB.id}/messages`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ body: '' });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/v1/chats', () => {
    it('lists chats with lastMessage', async () => {
      const { token: tokenA } = await registerUser({
        email: 'alice@example.com',
        password: 'password123',
        name: 'Alice',
      });
      const { user: userB, token: tokenB } = await registerUser({
        email: 'bob@example.com',
        password: 'password123',
        name: 'Bob',
      });

      await request
        .post(`/api/v1/chats/${userB.id}/messages`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ body: 'Hey Bob' });

      const res = await request
        .get('/api/v1/chats')
        .set('Authorization', `Bearer ${tokenA}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].lastMessage.body).toBe('Hey Bob');
      expect(res.body[0].otherUser.name).toBe('Bob');

      // Bob also sees the chat
      const bobRes = await request
        .get('/api/v1/chats')
        .set('Authorization', `Bearer ${tokenB}`);
      expect(bobRes.body).toHaveLength(1);
    });
  });

  describe('GET /api/v1/chats/:chatId/messages', () => {
    it('returns paginated message history', async () => {
      const { token: tokenA } = await registerUser({
        email: 'alice@example.com',
        password: 'password123',
        name: 'Alice',
      });
      const { user: userB } = await registerUser({
        email: 'bob@example.com',
        password: 'password123',
        name: 'Bob',
      });

      const msgRes = await request
        .post(`/api/v1/chats/${userB.id}/messages`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ body: 'Message one' });

      const chatId = msgRes.body.chatId as string;

      const res = await request
        .get(`/api/v1/chats/${chatId}/messages`)
        .set('Authorization', `Bearer ${tokenA}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].body).toBe('Message one');
      expect(res.body).toHaveProperty('total', 1);
    });

    it('returns 404 for a chat the user is not part of', async () => {
      const { token: tokenA } = await registerUser({
        email: 'alice@example.com',
        password: 'password123',
        name: 'Alice',
      });
      const { token: tokenB } = await registerUser({
        email: 'bob@example.com',
        password: 'password123',
        name: 'Bob',
      });
      const { user: userC } = await registerUser({
        email: 'charlie@example.com',
        password: 'password123',
        name: 'Charlie',
      });

      // Bob sends to Charlie
      const msgRes = await request
        .post(`/api/v1/chats/${userC.id}/messages`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ body: 'Hi Charlie' });

      const chatId = msgRes.body.chatId as string;

      // Alice should not be able to access Bob-Charlie chat
      const res = await request
        .get(`/api/v1/chats/${chatId}/messages`)
        .set('Authorization', `Bearer ${tokenA}`);

      expect(res.status).toBe(404);
    });
  });
});
