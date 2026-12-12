import request from 'supertest';
import { createTestContext, futureIso, loginAdmin, pastIso, registerUser } from './helpers';

describe('Events API', () => {
  let ctx: ReturnType<typeof createTestContext>;

  beforeEach(() => {
    ctx = createTestContext({ seed: true });
  });

  afterEach(() => {
    ctx.cleanup();
  });

  async function authHeaders() {
    const admin = await loginAdmin(ctx.app);
    return { Authorization: `Bearer ${admin.token}` };
  }

  it('lists only upcoming events', async () => {
    const headers = await authHeaders();
    await request(ctx.app).post('/api/events').set(headers).send({
      eventCode: 'PAST-1',
      name: 'Yesterday Show',
      venue: 'Old Hall',
      category: 'concert',
      startsAt: pastIso(),
      ticketPrice: 10,
      seatsAvailable: 50
    });

    const response = await request(ctx.app).get('/api/events').set(headers);
    expect(response.status).toBe(200);
    expect(response.body.events.every((event: { startsAt: string }) => new Date(event.startsAt) > new Date())).toBe(
      true
    );
    expect(response.body.events.some((event: { eventCode: string }) => event.eventCode === 'PAST-1')).toBe(false);
  });

  it('allows an admin to create an event', async () => {
    const headers = await authHeaders();
    const response = await request(ctx.app).post('/api/events').set(headers).send({
      eventCode: 'NEW-100',
      name: 'New Year Gala',
      venue: 'City Hall',
      category: 'concert',
      startsAt: futureIso(30),
      ticketPrice: 99.5,
      seatsAvailable: 200
    });

    expect(response.status).toBe(201);
    expect(response.body.event.eventCode).toBe('NEW-100');
    expect(response.body.event.seatsAvailable).toBe(200);
  });

  it('rejects a duplicate event code', async () => {
    const headers = await authHeaders();
    const payload = {
      eventCode: 'DUP-1',
      name: 'First',
      venue: 'Hall',
      category: 'theatre',
      startsAt: futureIso(5),
      ticketPrice: 20,
      seatsAvailable: 10
    };
    await request(ctx.app).post('/api/events').set(headers).send(payload);
    const response = await request(ctx.app)
      .post('/api/events')
      .set(headers)
      .send({ ...payload, name: 'Second' });

    expect(response.status).toBe(409);
    expect(response.body.error).toMatch(/already in use/i);
  });

  it('forbids a regular user from creating an event', async () => {
    const user = await registerUser(ctx.app);
    const response = await request(ctx.app)
      .post('/api/events')
      .set({ Authorization: `Bearer ${user.token}` })
      .send({
        eventCode: 'USER-1',
        name: 'Nope',
        venue: 'Hall',
        category: 'sports',
        startsAt: futureIso(),
        ticketPrice: 10,
        seatsAvailable: 10
      });

    expect(response.status).toBe(403);
  });

  it('searches events by name, venue, category, date and price', async () => {
    const headers = await authHeaders();
    const startsAt = futureIso(8);
    await request(ctx.app).post('/api/events').set(headers).send({
      eventCode: 'SRCH-1',
      name: 'Alpine Folk Concert',
      venue: 'Mountain Pavilion',
      category: 'concert',
      startsAt,
      ticketPrice: 40,
      seatsAvailable: 30
    });

    const response = await request(ctx.app).get('/api/events/search').query({
      name: 'folk',
      venue: 'mountain',
      category: 'concert',
      dateFrom: futureIso(1),
      dateTo: futureIso(20),
      minPrice: 20,
      maxPrice: 50
    }).set(headers);

    expect(response.status).toBe(200);
    expect(response.body.events.some((event: { eventCode: string }) => event.eventCode === 'SRCH-1')).toBe(true);
  });

  it('updates and deletes an event as admin', async () => {
    const headers = await authHeaders();
    const created = await request(ctx.app).post('/api/events').set(headers).send({
      eventCode: 'UPD-1',
      name: 'Original',
      venue: 'Hall',
      category: 'conference',
      startsAt: futureIso(12),
      ticketPrice: 15,
      seatsAvailable: 25
    });

    const updated = await request(ctx.app)
      .put(`/api/events/${created.body.event.id}`)
      .set(headers)
      .send({ name: 'Updated Name', ticketPrice: 18 });

    expect(updated.status).toBe(200);
    expect(updated.body.event.name).toBe('Updated Name');
    expect(updated.body.event.ticketPrice).toBe(18);

    const deleted = await request(ctx.app).delete(`/api/events/${created.body.event.id}`).set(headers);
    expect(deleted.status).toBe(204);
  });

  it('adds seats as admin', async () => {
    const headers = await authHeaders();
    const created = await request(ctx.app).post('/api/events').set(headers).send({
      eventCode: 'SEAT-1',
      name: 'Tight Room',
      venue: 'Club',
      category: 'concert',
      startsAt: futureIso(4),
      ticketPrice: 30,
      seatsAvailable: 10
    });

    const response = await request(ctx.app)
      .post(`/api/events/${created.body.event.id}/add-seats`)
      .set(headers)
      .send({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(60);
  });
});
