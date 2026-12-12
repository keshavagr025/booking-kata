import type { SqliteDb } from '../db/database';
import { EventRepository } from '../repositories/eventRepository';
import { BookingRepository } from '../repositories/bookingRepository';
import type { EventStreamService } from '../realtime/eventStream';
import { AppError, type Event, type EventCategory, type EventSearchFilters } from '../types';
import { nowIso } from '../utils/dates';
import {
  parseNonNegativeNumber,
  parseSearchDateBoundary,
  parseStrictPositiveInteger,
  parseWholeInteger
} from '../utils/validation';

interface EventInput {
  eventCode?: unknown;
  name?: unknown;
  venue?: unknown;
  category?: unknown;
  startsAt?: unknown;
  dateTime?: unknown;
  ticketPrice?: unknown;
  seatsAvailable?: unknown;
}

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly db?: SqliteDb,
    private readonly stream?: EventStreamService
  ) {}

  listUpcoming(includePast = false): Event[] {
    return includePast ? this.events.listAll() : this.events.listUpcoming(nowIso());
  }

  search(filters: EventSearchFilters): Event[] {
    const category = filters.category?.trim().toLowerCase() || undefined;
    const dateFrom = parseSearchDateBoundary(filters.dateFrom, 'start', 'dateFrom');
    const dateTo = parseSearchDateBoundary(filters.dateTo, 'end', 'dateTo');

    if (dateFrom && dateTo && new Date(dateFrom) > new Date(dateTo)) {
      throw new AppError(400, 'Start date cannot be after end date.');
    }

    if (filters.minPrice !== undefined) {
      parseNonNegativeNumber(filters.minPrice, 'minPrice');
    }
    if (filters.maxPrice !== undefined) {
      parseNonNegativeNumber(filters.maxPrice, 'maxPrice');
    }
    if (
      filters.minPrice !== undefined &&
      filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new AppError(400, 'minPrice cannot exceed maxPrice.');
    }

    return this.events.search({
      name: filters.name?.trim() || undefined,
      venue: filters.venue?.trim() || undefined,
      category,
      dateFrom,
      dateTo,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice
    });
  }

  getById(id: number): Event {
    const event = this.events.findById(id);
    if (!event) {
      throw new AppError(404, 'Event not found.');
    }
    return event;
  }

  create(input: EventInput): Event {
    const parsed = this.parseInput(input);
    this.assertUniqueCode(parsed.eventCode);
    const timestamp = nowIso();
    const created = this.events.create({ ...parsed, createdAt: timestamp, updatedAt: timestamp });
    this.stream?.publish('event_created', created.id, created);
    return created;
  }

  update(id: number, input: EventInput): Event {
    const existing = this.getById(id);
    const parsed = this.parseInput(this.mergePartial(input, existing));
    this.assertUniqueCode(parsed.eventCode, id);
    const updated = this.events.update(id, { ...parsed, updatedAt: nowIso() });
    this.stream?.publish('event_updated', updated.id, updated);
    return updated;
  }

  delete(id: number): void {
    const runDelete = () => {
      this.getById(id);
      const confirmed = this.bookings.countConfirmedForEvent(id);
      if (confirmed > 0) {
        throw new AppError(409, 'Cannot delete an event that has confirmed bookings.');
      }
      this.bookings.deleteCancelledForEvent(id);
      this.events.delete(id);
    };

    if (this.db) {
      this.db.transaction(runDelete).immediate();
    } else {
      runDelete();
    }
    this.stream?.publish('event_deleted', id);
  }

  addSeats(id: number, seats: unknown): Event {
    this.getById(id);
    const validSeats = parseStrictPositiveInteger(seats, 'Seats must be a whole number of at least 1.');
    const updated = this.events.adjustSeats(id, validSeats, nowIso());
    this.stream?.publish('seats_updated', updated.id, updated);
    return updated;
  }

  private assertUniqueCode(eventCode: string, excludeId?: number): void {
    const existing = this.events.findByCode(eventCode);
    if (existing && existing.id !== excludeId) {
      throw new AppError(409, `Event code '${eventCode}' is already in use.`);
    }
  }

  private mergePartial(input: EventInput, existing: Event): EventInput {
    return {
      eventCode: input.eventCode !== undefined ? input.eventCode : existing.eventCode,
      name: input.name !== undefined ? input.name : existing.name,
      venue: input.venue !== undefined ? input.venue : existing.venue,
      category: input.category !== undefined ? input.category : existing.category,
      startsAt:
        input.startsAt !== undefined
          ? input.startsAt
          : input.dateTime !== undefined
            ? input.dateTime
            : existing.startsAt,
      ticketPrice: input.ticketPrice !== undefined ? input.ticketPrice : existing.ticketPrice,
      seatsAvailable: input.seatsAvailable !== undefined ? input.seatsAvailable : existing.seatsAvailable
    };
  }

  private parseInput(input: EventInput) {
    const eventCode = typeof input.eventCode === 'string' ? input.eventCode.trim() : '';
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const venue = typeof input.venue === 'string' ? input.venue.trim() : '';
    const category = (typeof input.category === 'string' ? input.category.trim().toLowerCase() : '') as EventCategory;
    const rawStartsAt = input.startsAt ?? input.dateTime;
    const startsAt = typeof rawStartsAt === 'string' ? rawStartsAt.trim() : '';

    if (!eventCode) {
      throw new AppError(400, 'Event code is required.');
    }
    if (!name) {
      throw new AppError(400, 'Event name is required.');
    }
    if (!venue) {
      throw new AppError(400, 'Venue is required.');
    }
    if (!category) {
      throw new AppError(400, 'Category is required.');
    }
    if (!startsAt || Number.isNaN(new Date(startsAt).getTime())) {
      throw new AppError(400, 'A valid date and time is required.');
    }

    const ticketPrice = parseNonNegativeNumber(input.ticketPrice, 'Ticket price');
    const seatsAvailable = parseWholeInteger(input.seatsAvailable, 'Seats available', 0);

    return {
      eventCode,
      name,
      venue,
      category,
      startsAt: new Date(startsAt).toISOString(),
      ticketPrice: Number(ticketPrice.toFixed(2)),
      seatsAvailable
    };
  }
}
