import http from 'node:http';
import request from 'supertest';
import { createTestContext, futureIso, loginAdmin, registerUser } from './helpers';

function openSseStream(
  serverUrl: string,
  token: string,
  onEvent: (payload: { type: string; eventId: number; event?: { seatsAvailable: number; name?: string } }) => void
): Promise<{ close: () => void }> {
  return new Promise((resolve, reject) => {
    const req = http.get(
      `${serverUrl}/api/events/stream`,
      { headers: { Authorization: `Bearer ${token}` } },
      (res) => {
        if (res.statusCode !== 200) {
          reject(new Error(`Unexpected SSE status: ${res.statusCode}`));
          return;
        }
        let buffer = '';
        res.setEncoding('utf8');
        res.on('data', (chunk: string) => {
          buffer += chunk;
          const parts = buffer.split('\n\n');
          buffer = parts.pop() || '';
          for (const frame of parts) {
            const dataLine = frame
              .split('\n')
              .find((line) => line.startsWith('data:'));
            if (dataLine) {
              onEvent(JSON.parse(dataLine.slice(5).trim()));
            }
          }
        });
        resolve({
          close: () => {
            res.destroy();
            req.destroy();
          }
        });
      }
    );
    req.on('error', reject);
  });
}

describe('Real-time Events SSE API', () => {
  let ctx: ReturnType<typeof createTestContext>;

  beforeEach(() => {
    ctx = createTestContext({ seed: true });
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('rejects unauthenticated SSE stream connections with 401', async () => {
    const response = await request(ctx.app).get('/api/events/stream');
    expect(response.status).toBe(401);
  });

  it('streams real-time events on create, book, cancel, add-seats, and delete', async () => {
    const server = ctx.app.listen(0);
    const address = server.address();
    if (!address || typeof address === 'string') {
      server.close();
      throw new Error('Expected numeric server port');
    }
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const admin = await loginAdmin(ctx.app);
    const user = await registerUser(ctx.app);
    const received: Array<{ type: string; eventId: number; event?: { seatsAvailable: number } }> = [];

    const stream = await openSseStream(baseUrl, user.token, (evt) => {
      received.push(evt);
    });

    try {
      const created = await request(ctx.app)
        .post('/api/events')
        .set({ Authorization: `Bearer ${admin.token}` })
        .send({
          eventCode: 'LIVE-1',
          name: 'Live Stream Concert',
          venue: 'Arena',
          category: 'concert',
          startsAt: futureIso(5),
          ticketPrice: 50,
          seatsAvailable: 20
        });
      expect(created.status).toBe(201);
      const eventId = created.body.event.id as number;

      const booked = await request(ctx.app)
        .post(`/api/events/${eventId}/book`)
        .set({ Authorization: `Bearer ${user.token}` })
        .send({ tickets: 3 });
      expect(booked.status).toBe(201);

      await request(ctx.app)
        .post(`/api/bookings/${booked.body.booking.id}/cancel`)
        .set({ Authorization: `Bearer ${user.token}` });

      await request(ctx.app)
        .post(`/api/events/${eventId}/add-seats`)
        .set({ Authorization: `Bearer ${admin.token}` })
        .send({ seats: 10 });

      await request(ctx.app)
        .delete(`/api/events/${eventId}`)
        .set({ Authorization: `Bearer ${admin.token}` });

      await new Promise((r) => setTimeout(r, 100));

      expect(received.map((e) => e.type)).toEqual([
        'event_created',
        'seats_updated',
        'seats_updated',
        'seats_updated',
        'event_deleted'
      ]);
      expect(received[1].event?.seatsAvailable).toBe(17);
      expect(received[2].event?.seatsAvailable).toBe(20);
      expect(received[3].event?.seatsAvailable).toBe(30);
    } finally {
      stream.close();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
