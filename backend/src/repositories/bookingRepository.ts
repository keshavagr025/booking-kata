import type { SqliteDb } from '../db/database';
import type { Booking, BookingStatus, BookingWithEvent } from '../types';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  status: BookingStatus;
  booked_at: string;
}

interface BookingWithEventRow extends BookingRow {
  event_name: string;
  event_code: string;
  venue: string;
  starts_at: string;
}

function mapBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    status: row.status,
    bookedAt: row.booked_at
  };
}

function mapBookingWithEvent(row: BookingWithEventRow): BookingWithEvent {
  return {
    ...mapBooking(row),
    eventName: row.event_name,
    eventCode: row.event_code,
    venue: row.venue,
    startsAt: row.starts_at
  };
}

export class BookingRepository {
  constructor(private readonly db: SqliteDb) {}

  findById(id: number): Booking | undefined {
    const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as BookingRow | undefined;
    return row ? mapBooking(row) : undefined;
  }

  findByIdWithEvent(id: number): BookingWithEvent | undefined {
    const row = this.db
      .prepare(
        `SELECT b.*, e.name AS event_name, e.event_code, e.venue, e.starts_at
         FROM bookings b
         JOIN events e ON e.id = b.event_id
         WHERE b.id = ?`
      )
      .get(id) as BookingWithEventRow | undefined;
    return row ? mapBookingWithEvent(row) : undefined;
  }

  listByUser(userId: number): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT b.*, e.name AS event_name, e.event_code, e.venue, e.starts_at
         FROM bookings b
         JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC`
      )
      .all(userId) as BookingWithEventRow[];
    return rows.map(mapBookingWithEvent);
  }

  countConfirmedForEvent(eventId: number): number {
    const row = this.db
      .prepare(`SELECT COUNT(*) AS count FROM bookings WHERE event_id = ? AND status = 'confirmed'`)
      .get(eventId) as { count: number };
    return row.count;
  }

  create(data: {
    userId: number;
    eventId: number;
    tickets: number;
    totalPrice: number;
    status: BookingStatus;
    bookedAt: string;
  }): Booking {
    const result = this.db
      .prepare(
        `INSERT INTO bookings (user_id, event_id, tickets, total_price, status, booked_at)
         VALUES (@userId, @eventId, @tickets, @totalPrice, @status, @bookedAt)`
      )
      .run(data);

    return this.findById(Number(result.lastInsertRowid))!;
  }

  updateStatus(id: number, status: BookingStatus): void {
    this.db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(status, id);
  }
}
