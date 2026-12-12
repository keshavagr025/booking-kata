import request from 'supertest';
import { createTestContext, futureIso, loginAdmin, pastIso, registerUser } from './helpers';

describe('Bookings API', () => {
  let ctx: ReturnType<typeof createTestContext>;

  beforeEach(() => {
    ctx = createTestContext({ seed: true });
  });

  afterEach(() => {
    ctx.cleanup();
  });

  async function createBookableEvent(seats = 10, startsAt = futureIso(9), price = 25) {
    const admin = await loginAdmin(ctx.app);
    const created = await request(ctx.app)
      .post('/api/events')
      .set({ Authorization: `Bearer ${admin.token}` })
      .send({
        eventCode: `BK-${Math.random().toString(16).slice(2, 8)}`,
        name: 'Bookable Event',
        venue: 'Main Stage',
        category: 'sports',
        startsAt,
        ticketPrice: price,
        seatsAvailable: seats
      });
    return { event: created.body.event, adminToken: admin.token };
  }

  it('books tickets, stores a record, and decreases seats', async () => {
    const { event } = await createBookableEvent(10, futureIso(9), 25);
    const user = await registerUser(ctx.app);

    const response = await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set({ Authorization: `Bearer ${user.token}` })
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body.booking).toMatchObject({
      tickets: 2,
      totalPrice: 50,
      status: 'confirmed',
      eventId: event.id
    });
    expect(response.body.booking.bookedAt).toEqual(expect.any(String));

    const listed = await request(ctx.app)
      .get(`/api/events/${event.id}`)
      .set({ Authorization: `Bearer ${user.token}` });
    expect(listed.body.event.seatsAvailable).toBe(8);
  });

  it('rejects a non-integer or sub-1 ticket count without changing seats', async () => {
    const { event } = await createBookableEvent(5);
    const user = await registerUser(ctx.app);

    const fractional = await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set({ Authorization: `Bearer ${user.token}` })
      .send({ tickets: 1.5 });
    expect(fractional.status).toBe(400);

    const zero = await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set({ Authorization: `Bearer ${user.token}` })
      .send({ tickets: 0 });
    expect(zero.status).toBe(400);

    const listed = await request(ctx.app)
      .get(`/api/events/${event.id}`)
      .set({ Authorization: `Bearer ${user.token}` });
    expect(listed.body.event.seatsAvailable).toBe(5);
  });

  it('rejects booking more tickets than seats available', async () => {
    const { event } = await createBookableEvent(2);
    const user = await registerUser(ctx.app);

    const response = await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set({ Authorization: `Bearer ${user.token}` })
      .send({ tickets: 3 });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/available/i);
  });

  it('rejects booking a past event', async () => {
    const { event } = await createBookableEvent(10, pastIso());
    const user = await registerUser(ctx.app);

    const response = await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set({ Authorization: `Bearer ${user.token}` })
      .send({ tickets: 1 });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/already started/i);
  });

  it('lists only the logged-in user bookings', async () => {
    const { event } = await createBookableEvent();
    const ada = await registerUser(ctx.app, { name: 'Ada', email: 'ada@example.com', password: 'secret123' });
    const alan = await registerUser(ctx.app, { name: 'Alan', email: 'alan@example.com', password: 'secret123' });

    await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set({ Authorization: `Bearer ${ada.token}` })
      .send({ tickets: 1 });
    await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set({ Authorization: `Bearer ${alan.token}` })
      .send({ tickets: 1 });

    const mine = await request(ctx.app).get('/api/bookings/me').set({ Authorization: `Bearer ${ada.token}` });
    expect(mine.status).toBe(200);
    expect(mine.body.bookings).toHaveLength(1);
    expect(mine.body.bookings[0].tickets).toBe(1);
  });

  it('cancels a booking, restores seats, and blocks a second cancel', async () => {
    const { event } = await createBookableEvent(6);
    const user = await registerUser(ctx.app);

    const booked = await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set({ Authorization: `Bearer ${user.token}` })
      .send({ tickets: 3 });

    const cancelled = await request(ctx.app)
      .post(`/api/bookings/${booked.body.booking.id}/cancel`)
      .set({ Authorization: `Bearer ${user.token}` });

    expect(cancelled.status).toBe(200);
    expect(cancelled.body.booking.status).toBe('cancelled');

    const listed = await request(ctx.app)
      .get(`/api/events/${event.id}`)
      .set({ Authorization: `Bearer ${user.token}` });
    expect(listed.body.event.seatsAvailable).toBe(6);

    const again = await request(ctx.app)
      .post(`/api/bookings/${booked.body.booking.id}/cancel`)
      .set({ Authorization: `Bearer ${user.token}` });
    expect(again.status).toBe(400);
  });

  it('prevents another user from cancelling a booking', async () => {
    const { event } = await createBookableEvent();
    const ada = await registerUser(ctx.app, { name: 'Ada', email: 'ada2@example.com', password: 'secret123' });
    const alan = await registerUser(ctx.app, { name: 'Alan', email: 'alan2@example.com', password: 'secret123' });

    const booked = await request(ctx.app)
      .post(`/api/events/${event.id}/book`)
      .set({ Authorization: `Bearer ${ada.token}` })
      .send({ tickets: 1 });

    const response = await request(ctx.app)
      .post(`/api/bookings/${booked.body.booking.id}/cancel`)
      .set({ Authorization: `Bearer ${alan.token}` });

    expect(response.status).toBe(403);
  });
});
