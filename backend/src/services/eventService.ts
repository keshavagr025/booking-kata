import { EventRepository } from '../repositories/eventRepository';
import { BookingRepository } from '../repositories/bookingRepository';
import { AppError, type Event, type EventCategory, type EventSearchFilters } from '../types';
import { nowIso } from '../utils/dates';

const CATEGORIES: EventCategory[] = ['concert', 'conference', 'sports', 'theatre'];

interface EventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  startsAt?: string;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository
  ) {}

  listUpcoming(): Event[] {
    return this.events.listUpcoming(nowIso());
  }

  search(filters: EventSearchFilters): Event[] {
    if (filters.category && !CATEGORIES.includes(filters.category as EventCategory)) {
      throw new AppError(400, 'Category must be one of: concert, conference, sports, theatre.');
    }
    if (filters.minPrice !== undefined && Number.isNaN(filters.minPrice)) {
      throw new AppError(400, 'minPrice must be a number.');
    }
    if (filters.maxPrice !== undefined && Number.isNaN(filters.maxPrice)) {
      throw new AppError(400, 'maxPrice must be a number.');
    }
    return this.events.search(filters);
  }

  getById(id: number): Event {
    const event = this.events.findById(id);
    if (!event) {
      throw new AppError(404, 'Event not found.');
    }
    return event;
  }

  create(input: EventInput): Event {
    const parsed = this.parseInput(input, { requireSeats: true });
    this.assertUniqueCode(parsed.eventCode);
    const timestamp = nowIso();
    return this.events.create({ ...parsed, createdAt: timestamp, updatedAt: timestamp });
  }

  update(id: number, input: EventInput): Event {
    const existing = this.getById(id);
    const parsed = this.parseInput({ ...existing, ...this.normalizePartial(input, existing) }, { requireSeats: true });
    this.assertUniqueCode(parsed.eventCode, id);
    return this.events.update(id, { ...parsed, updatedAt: nowIso() });
  }

  delete(id: number): void {
    this.getById(id);
    const confirmed = this.bookings.countConfirmedForEvent(id);
    if (confirmed > 0) {
      throw new AppError(409, 'Cannot delete an event that has confirmed bookings.');
    }
    this.events.delete(id);
  }

  addSeats(id: number, seats: number): Event {
    this.getById(id);
    if (!Number.isInteger(seats) || seats < 1) {
      throw new AppError(400, 'Seats must be a whole number of at least 1.');
    }
    return this.events.adjustSeats(id, seats, nowIso());
  }

  private assertUniqueCode(eventCode: string, excludeId?: number): void {
    const existing = this.events.findByCode(eventCode);
    if (existing && existing.id !== excludeId) {
      throw new AppError(409, `Event code '${eventCode}' is already in use.`);
    }
  }

  private normalizePartial(input: EventInput, existing: Event): EventInput {
    return {
      eventCode: input.eventCode ?? existing.eventCode,
      name: input.name ?? existing.name,
      venue: input.venue ?? existing.venue,
      category: input.category ?? existing.category,
      startsAt: input.startsAt ?? existing.startsAt,
      ticketPrice: input.ticketPrice ?? existing.ticketPrice,
      seatsAvailable: input.seatsAvailable ?? existing.seatsAvailable
    };
  }

  private parseInput(input: EventInput, options: { requireSeats: boolean }) {
    const eventCode = input.eventCode?.trim();
    const name = input.name?.trim();
    const venue = input.venue?.trim();
    const category = input.category?.trim() as EventCategory | undefined;
    const startsAt = input.startsAt?.trim();
    const ticketPrice = Number(input.ticketPrice);
    const seatsAvailable = Number(input.seatsAvailable);

    if (!eventCode) {
      throw new AppError(400, 'Event code is required.');
    }
    if (!name) {
      throw new AppError(400, 'Event name is required.');
    }
    if (!venue) {
      throw new AppError(400, 'Venue is required.');
    }
    if (!category || !CATEGORIES.includes(category)) {
      throw new AppError(400, 'Category must be one of: concert, conference, sports, theatre.');
    }
    if (!startsAt || Number.isNaN(new Date(startsAt).getTime())) {
      throw new AppError(400, 'A valid date and time is required.');
    }
    if (!Number.isFinite(ticketPrice) || ticketPrice < 0) {
      throw new AppError(400, 'Ticket price must be a number of 0 or more.');
    }
    if (options.requireSeats && (!Number.isInteger(seatsAvailable) || seatsAvailable < 0)) {
      throw new AppError(400, 'Seats available must be a whole number of 0 or more.');
    }

    return {
      eventCode,
      name,
      venue,
      category,
      startsAt: new Date(startsAt).toISOString(),
      ticketPrice,
      seatsAvailable
    };
  }
}
