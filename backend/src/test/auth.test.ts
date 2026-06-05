import { describe, it, expect, beforeEach } from 'vitest';
import { request, resetDb, registerUser } from './helpers';

const baseUser = {
  email: 'alice@example.com',
  password: 'password123',
  name: 'Alice',
};

describe('Auth', () => {
  beforeEach(async () => {
    await resetDb();
  });

  describe('POST /api/v1/auth/register', () => {
    it('returns 201 with token and user (no passwordHash)', async () => {
      const res = await request.post('/api/v1/auth/register').send(baseUser);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body).toHaveProperty('user');
      expect(res.body.user).toHaveProperty('id');
      expect(res.body.user.email).toBe(baseUser.email);
      expect(res.body.user.name).toBe(baseUser.name);
      expect(res.body.user).not.toHaveProperty('passwordHash');
    });

    it('returns 409 on duplicate email', async () => {
      await registerUser(baseUser);
      const res = await request.post('/api/v1/auth/register').send(baseUser);
      expect(res.status).toBe(409);
    });

    it('returns 400 on invalid email', async () => {
      const res = await request
        .post('/api/v1/auth/register')
        .send({ email: 'not-an-email', password: 'password123', name: 'Alice' });
      expect(res.status).toBe(400);
    });

    it('returns 400 when password is too short', async () => {
      const res = await request
        .post('/api/v1/auth/register')
        .send({ email: 'alice@example.com', password: 'short', name: 'Alice' });
      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('returns 200 with token on correct credentials', async () => {
      await registerUser(baseUser);
      const res = await request
        .post('/api/v1/auth/login')
        .send({ email: baseUser.email, password: baseUser.password });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).not.toHaveProperty('passwordHash');
    });

    it('returns 401 on wrong password', async () => {
      await registerUser(baseUser);
      const res = await request
        .post('/api/v1/auth/login')
        .send({ email: baseUser.email, password: 'wrongpassword' });
      expect(res.status).toBe(401);
    });

    it('returns 401 on unknown email', async () => {
      const res = await request
        .post('/api/v1/auth/login')
        .send({ email: 'nobody@example.com', password: 'password123' });
      expect(res.status).toBe(401);
    });
  });

  describe('Protected routes', () => {
    it('returns 401 without token', async () => {
      const res = await request.get('/api/v1/events');
      expect(res.status).toBe(401);
    });

    it('returns 200 on protected route with valid token', async () => {
      const { token } = await registerUser(baseUser);
      const res = await request
        .get('/api/v1/events')
        .set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
    });

    it('returns 401 with malformed token', async () => {
      const res = await request
        .get('/api/v1/events')
        .set('Authorization', 'Bearer bad.token.here');
      expect(res.status).toBe(401);
    });
  });
});
