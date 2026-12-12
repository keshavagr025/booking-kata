import type { SqliteDb } from '../db/database';
import type { Event, EventCategory, EventSearchFilters } from '../types';

interface EventRow {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: EventCategory;
  starts_at: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

export function mapEvent(row: EventRow): Event {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    startsAt: row.starts_at,
    ticketPrice: row.ticket_price,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export class EventRepository {
  constructor(private readonly db: SqliteDb) {}

  findById(id: number): Event | undefined {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    return row ? mapEvent(row) : undefined;
  }

  findByCode(eventCode: string): Event | undefined {
    const row = this.db
      .prepare('SELECT * FROM events WHERE event_code = ? COLLATE NOCASE')
      .get(eventCode) as EventRow | undefined;
    return row ? mapEvent(row) : undefined;
  }

  listUpcoming(nowIso: string): Event[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at ASC')
      .all(nowIso) as EventRow[];
    return rows.map(mapEvent);
  }

  listAll(): Event[] {
    const rows = this.db.prepare('SELECT * FROM events ORDER BY starts_at ASC').all() as EventRow[];
    return rows.map(mapEvent);
  }

  search(filters: EventSearchFilters): Event[] {
    const clauses: string[] = [];
    const params: Record<string, unknown> = {};

    if (filters.name) {
      clauses.push('LOWER(name) LIKE LOWER(@name)');
      params.name = `%${filters.name}%`;
    }
    if (filters.venue) {
      clauses.push('LOWER(venue) LIKE LOWER(@venue)');
      params.venue = `%${filters.venue}%`;
    }
    if (filters.category) {
      clauses.push('LOWER(category) = LOWER(@category)');
      params.category = filters.category;
    }
    if (filters.dateFrom) {
      clauses.push('starts_at >= @dateFrom');
      params.dateFrom = filters.dateFrom;
    }
    if (filters.dateTo) {
      clauses.push('starts_at <= @dateTo');
      params.dateTo = filters.dateTo;
    }
    if (filters.minPrice !== undefined) {
      clauses.push('ticket_price >= @minPrice');
      params.minPrice = filters.minPrice;
    }
    if (filters.maxPrice !== undefined) {
      clauses.push('ticket_price <= @maxPrice');
      params.maxPrice = filters.maxPrice;
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${where} ORDER BY starts_at ASC`)
      .all(params) as EventRow[];
    return rows.map(mapEvent);
  }

  create(data: {
    eventCode: string;
    name: string;
    venue: string;
    category: EventCategory;
    startsAt: string;
    ticketPrice: number;
    seatsAvailable: number;
    createdAt: string;
    updatedAt: string;
  }): Event {
    const result = this.db
      .prepare(
        `INSERT INTO events (
           event_code, name, venue, category, starts_at, ticket_price, seats_available, created_at, updated_at
         ) VALUES (
           @eventCode, @name, @venue, @category, @startsAt, @ticketPrice, @seatsAvailable, @createdAt, @updatedAt
         )`
      )
      .run(data);

    return this.findById(Number(result.lastInsertRowid))!;
  }

  update(
    id: number,
    data: {
      eventCode: string;
      name: string;
      venue: string;
      category: EventCategory;
      startsAt: string;
      ticketPrice: number;
      seatsAvailable: number;
      updatedAt: string;
    }
  ): Event {
    this.db
      .prepare(
        `UPDATE events SET
           event_code = @eventCode,
           name = @name,
           venue = @venue,
           category = @category,
           starts_at = @startsAt,
           ticket_price = @ticketPrice,
           seats_available = @seatsAvailable,
           updated_at = @updatedAt
         WHERE id = @id`
      )
      .run({ ...data, id });

    return this.findById(id)!;
  }

  delete(id: number): void {
    this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
  }

  adjustSeats(id: number, delta: number, updatedAt: string): Event {
    this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available + @delta, updated_at = @updatedAt
         WHERE id = @id`
      )
      .run({ id, delta, updatedAt });
    return this.findById(id)!;
  }

  decrementSeatsIfAvailable(id: number, tickets: number, updatedAt: string): boolean {
    const result = this.db
      .prepare(
        `UPDATE events
         SET seats_available = seats_available - @tickets, updated_at = @updatedAt
         WHERE id = @id AND seats_available >= @tickets`
      )
      .run({ id, tickets, updatedAt });
    return result.changes > 0;
  }
}
