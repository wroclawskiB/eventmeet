import { describe, it, expect, beforeEach } from 'vitest';
import { request, resetDb, registerUser } from './helpers';

const futureStart = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const futureEnd = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 1000).toISOString();

function baseEvent(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Test Event',
    description: 'A test event description',
    startsAt: futureStart,
    endsAt: futureEnd,
    location: 'Test Venue',
    capacity: 5,
    ...overrides,
  };
}

describe('Events', () => {
  beforeEach(async () => {
    await resetDb();
  });

  describe('POST /api/v1/events', () => {
    it('creates event and returns 201 with organizer participant', async () => {
      const { token } = await registerUser({
        email: 'org@example.com',
        password: 'password123',
        name: 'Organizer',
      });

      const res = await request
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${token}`)
        .send(baseEvent());

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
      expect(res.body.title).toBe('Test Event');
      expect(res.body.status).toBe('DRAFT');
      expect(res.body.participantCount).toBe(1);
      expect(res.body.currentUserRole).toBe('ORGANIZER');
    });

    it('returns 400 when endsAt is before startsAt', async () => {
      const { token } = await registerUser({
        email: 'org@example.com',
        password: 'password123',
        name: 'Organizer',
      });

      const res = await request
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${token}`)
        .send(baseEvent({ startsAt: futureEnd, endsAt: futureStart }));

      expect(res.status).toBe(400);
    });

    it('returns 401 without token', async () => {
      const res = await request.post('/api/v1/events').send(baseEvent());
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/v1/events', () => {
    it('list returns only PUBLISHED events', async () => {
      const { token } = await registerUser({
        email: 'org@example.com',
        password: 'password123',
        name: 'Organizer',
      });

      // Create a DRAFT event
      await request
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${token}`)
        .send(baseEvent({ title: 'Draft Event' }));

      // Create and publish an event
      const createRes = await request
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${token}`)
        .send(baseEvent({ title: 'Published Event' }));

      await request
        .patch(`/api/v1/events/${createRes.body.id as string}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'PUBLISHED' });

      const listRes = await request
        .get('/api/v1/events')
        .set('Authorization', `Bearer ${token}`);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data).toHaveLength(1);
      expect(listRes.body.data[0].title).toBe('Published Event');
    });
  });

  describe('PATCH /api/v1/events/:id', () => {
    it('returns 403 when non-organizer tries to update', async () => {
      const { token: orgToken } = await registerUser({
        email: 'org@example.com',
        password: 'password123',
        name: 'Organizer',
      });
      const { token: otherToken } = await registerUser({
        email: 'other@example.com',
        password: 'password123',
        name: 'Other',
      });

      const createRes = await request
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${orgToken}`)
        .send(baseEvent());

      const res = await request
        .patch(`/api/v1/events/${createRes.body.id as string}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({ title: 'Hacked' });

      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/v1/events/:id/join', () => {
    it('joins a published event', async () => {
      const { token: orgToken } = await registerUser({
        email: 'org@example.com',
        password: 'password123',
        name: 'Organizer',
      });
      const { token: attendeeToken } = await registerUser({
        email: 'attendee@example.com',
        password: 'password123',
        name: 'Attendee',
      });

      const createRes = await request
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${orgToken}`)
        .send(baseEvent({ capacity: 10 }));

      await request
        .patch(`/api/v1/events/${createRes.body.id as string}`)
        .set('Authorization', `Bearer ${orgToken}`)
        .send({ status: 'PUBLISHED' });

      const joinRes = await request
        .post(`/api/v1/events/${createRes.body.id as string}/join`)
        .set('Authorization', `Bearer ${attendeeToken}`);

      expect(joinRes.status).toBe(200);
      expect(joinRes.body.participantCount).toBe(2);
    });

    it('returns 409 when joining the same event twice', async () => {
      const { token: orgToken } = await registerUser({
        email: 'org@example.com',
        password: 'password123',
        name: 'Organizer',
      });
      const { token: attendeeToken } = await registerUser({
        email: 'attendee@example.com',
        password: 'password123',
        name: 'Attendee',
      });

      const createRes = await request
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${orgToken}`)
        .send(baseEvent({ capacity: 10 }));

      await request
        .patch(`/api/v1/events/${createRes.body.id as string}`)
        .set('Authorization', `Bearer ${orgToken}`)
        .send({ status: 'PUBLISHED' });

      await request
        .post(`/api/v1/events/${createRes.body.id as string}/join`)
        .set('Authorization', `Bearer ${attendeeToken}`);

      const res = await request
        .post(`/api/v1/events/${createRes.body.id as string}/join`)
        .set('Authorization', `Bearer ${attendeeToken}`);

      expect(res.status).toBe(409);
    });

    it('returns 409 when event is at full capacity', async () => {
      const { token: orgToken } = await registerUser({
        email: 'org@example.com',
        password: 'password123',
        name: 'Organizer',
      });
      const { token: attendeeToken } = await registerUser({
        email: 'attendee@example.com',
        password: 'password123',
        name: 'Attendee',
      });

      // capacity 1 — organizer already fills it
      const createRes = await request
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${orgToken}`)
        .send(baseEvent({ capacity: 1 }));

      await request
        .patch(`/api/v1/events/${createRes.body.id as string}`)
        .set('Authorization', `Bearer ${orgToken}`)
        .send({ status: 'PUBLISHED' });

      const res = await request
        .post(`/api/v1/events/${createRes.body.id as string}/join`)
        .set('Authorization', `Bearer ${attendeeToken}`);

      expect(res.status).toBe(409);
    });
  });

  describe('DELETE /api/v1/events/:id/leave', () => {
    it('returns 400 when organizer tries to leave', async () => {
      const { token } = await registerUser({
        email: 'org@example.com',
        password: 'password123',
        name: 'Organizer',
      });

      const createRes = await request
        .post('/api/v1/events')
        .set('Authorization', `Bearer ${token}`)
        .send(baseEvent());

      const res = await request
        .delete(`/api/v1/events/${createRes.body.id as string}/leave`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(400);
    });
  });
});
