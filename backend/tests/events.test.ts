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

  it('supports flexible and case-insensitive event categories', async () => {
    const headers = await authHeaders();
    const created = await request(ctx.app).post('/api/events').set(headers).send({
      eventCode: 'FLEX-1',
      name: 'TypeScript Workshop',
      venue: 'Lab 2',
      category: 'Workshop',
      startsAt: futureIso(6),
      ticketPrice: 35,
      seatsAvailable: 20
    });

    expect(created.status).toBe(201);
    expect(created.body.event.category).toBe('workshop');

    const searched = await request(ctx.app)
      .get('/api/events/search')
      .query({ category: 'WORKSHOP' })
      .set(headers);
    expect(searched.status).toBe(200);
    expect(searched.body.events.some((e: { eventCode: string }) => e.eventCode === 'FLEX-1')).toBe(true);
  });

  it('rejects duplicate event code on update while allowing unchanged own code', async () => {
    const headers = await authHeaders();
    const first = await request(ctx.app).post('/api/events').set(headers).send({
      eventCode: 'CODE-A',
      name: 'Event A',
      venue: 'Venue A',
      category: 'concert',
      startsAt: futureIso(5),
      ticketPrice: 20,
      seatsAvailable: 10
    });
    const second = await request(ctx.app).post('/api/events').set(headers).send({
      eventCode: 'CODE-B',
      name: 'Event B',
      venue: 'Venue B',
      category: 'concert',
      startsAt: futureIso(6),
      ticketPrice: 20,
      seatsAvailable: 10
    });

    const dupUpdate = await request(ctx.app)
      .put(`/api/events/${second.body.event.id}`)
      .set(headers)
      .send({ eventCode: 'CODE-A' });
    expect(dupUpdate.status).toBe(409);

    const sameCodeUpdate = await request(ctx.app)
      .put(`/api/events/${first.body.event.id}`)
      .set(headers)
      .send({ eventCode: 'CODE-A', name: 'Event A Updated' });
    expect(sameCodeUpdate.status).toBe(200);
    expect(sameCodeUpdate.body.event.name).toBe('Event A Updated');
  });

  it('rejects invalid numeric inputs, booleans, and invalid route IDs cleanly', async () => {
    const headers = await authHeaders();

    const emptyPrice = await request(ctx.app).post('/api/events').set(headers).send({
      eventCode: 'BAD-1',
      name: 'Bad Price',
      venue: 'Hall',
      category: 'concert',
      startsAt: futureIso(5),
      ticketPrice: '',
      seatsAvailable: 10
    });
    expect(emptyPrice.status).toBe(400);

    const boolSeats = await request(ctx.app).post('/api/events').set(headers).send({
      eventCode: 'BAD-2',
      name: 'Bad Seats',
      venue: 'Hall',
      category: 'concert',
      startsAt: futureIso(5),
      ticketPrice: 10,
      seatsAvailable: true
    });
    expect(boolSeats.status).toBe(400);

    const invalidId = await request(ctx.app).get('/api/events/not-a-number').set(headers);
    expect(invalidId.status).toBe(400);

    const badAddSeats = await request(ctx.app)
      .post('/api/events/1/add-seats')
      .set(headers)
      .send({ seats: 0 });
    expect(badAddSeats.status).toBe(400);
  });

  it('deletes an event that only has cancelled bookings without FK error', async () => {
    const headers = await authHeaders();
    const user = await registerUser(ctx.app);
    const created = await request(ctx.app).post('/api/events').set(headers).send({
      eventCode: 'DEL-CANC',
      name: 'Cancelable Event',
      venue: 'Hall',
      category: 'theatre',
      startsAt: futureIso(10),
      ticketPrice: 40,
      seatsAvailable: 15
    });

    const booked = await request(ctx.app)
      .post(`/api/events/${created.body.event.id}/book`)
      .set({ Authorization: `Bearer ${user.token}` })
      .send({ tickets: 2 });

    // Confirmed booking blocks delete
    const blockedDelete = await request(ctx.app)
      .delete(`/api/events/${created.body.event.id}`)
      .set(headers);
    expect(blockedDelete.status).toBe(409);

    // Cancel the booking, then delete should succeed cleanly
    await request(ctx.app)
      .post(`/api/bookings/${booked.body.booking.id}/cancel`)
      .set({ Authorization: `Bearer ${user.token}` });

    const allowedDelete = await request(ctx.app)
      .delete(`/api/events/${created.body.event.id}`)
      .set(headers);
    expect(allowedDelete.status).toBe(204);
  });

  it('handles date-only inclusive dateTo, startDate/endDate aliases, and invalid search ranges', async () => {
    const headers = await authHeaders();
    const targetDay = futureIso(12).slice(0, 10);
    await request(ctx.app).post('/api/events').set(headers).send({
      eventCode: 'DAY-1',
      name: 'Same Day Evening Event',
      venue: 'Sky Hall',
      category: 'concert',
      startsAt: `${targetDay}T20:30:00.000Z`,
      ticketPrice: 60,
      seatsAvailable: 25
    });

    const inclusiveSearch = await request(ctx.app)
      .get('/api/events/search')
      .query({ startDate: targetDay, endDate: targetDay, category: 'Concert' })
      .set(headers);
    expect(inclusiveSearch.status).toBe(200);
    expect(inclusiveSearch.body.events.some((e: { eventCode: string }) => e.eventCode === 'DAY-1')).toBe(true);

    const invalidPriceRange = await request(ctx.app)
      .get('/api/events/search')
      .query({ minPrice: 100, maxPrice: 20 })
      .set(headers);
    expect(invalidPriceRange.status).toBe(400);

    const invalidDateRange = await request(ctx.app)
      .get('/api/events/search')
      .query({ dateFrom: '2028-05-10', dateTo: '2028-05-01' })
      .set(headers);
    expect(invalidDateRange.status).toBe(400);
  });

  it('allows admins to include past events when listing via includePast=true', async () => {
    const headers = await authHeaders();
    await request(ctx.app).post('/api/events').set(headers).send({
      eventCode: 'PAST-INC',
      name: 'Old Event',
      venue: 'Old Hall',
      category: 'concert',
      startsAt: pastIso(),
      ticketPrice: 15,
      seatsAvailable: 10
    });

    const allEvents = await request(ctx.app)
      .get('/api/events')
      .query({ includePast: 'true' })
      .set(headers);
    expect(allEvents.status).toBe(200);
    expect(allEvents.body.events.some((e: { eventCode: string }) => e.eventCode === 'PAST-INC')).toBe(true);
  });
});
