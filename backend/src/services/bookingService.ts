import type { SqliteDb } from '../db/database';
import { EventRepository } from '../repositories/eventRepository';
import { BookingRepository } from '../repositories/bookingRepository';
import { AppError, type BookingWithEvent } from '../types';
import { isPast, nowIso } from '../utils/dates';

export class BookingService {
  constructor(
    private readonly db: SqliteDb,
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository
  ) {}

  book(userId: number, eventId: number, tickets: unknown): BookingWithEvent {
    if (!Number.isInteger(tickets) || (tickets as number) < 1) {
      throw new AppError(400, 'The number of tickets must be a whole number of at least 1.');
    }
    const ticketCount = tickets as number;

    const booking = this.db.transaction(() => {
      const event = this.events.findById(eventId);
      if (!event) {
        throw new AppError(404, 'Event not found.');
      }
      if (isPast(event.startsAt)) {
        throw new AppError(400, 'Cannot book tickets for an event that has already started.');
      }
      if (ticketCount > event.seatsAvailable) {
        throw new AppError(400, `Only ${event.seatsAvailable} seat(s) are available.`);
      }

      this.events.adjustSeats(eventId, -ticketCount, nowIso());
      const created = this.bookings.create({
        userId,
        eventId,
        tickets: ticketCount,
        totalPrice: Number((event.ticketPrice * ticketCount).toFixed(2)),
        status: 'confirmed',
        bookedAt: nowIso()
      });

      return this.bookings.findByIdWithEvent(created.id)!;
    })();

    return booking;
  }

  listMine(userId: number): BookingWithEvent[] {
    return this.bookings.listByUser(userId);
  }

  cancel(userId: number, bookingId: number): BookingWithEvent {
    const cancelled = this.db.transaction(() => {
      const booking = this.bookings.findByIdWithEvent(bookingId);
      if (!booking) {
        throw new AppError(404, 'Booking not found.');
      }
      if (booking.userId !== userId) {
        throw new AppError(403, 'You can only cancel your own bookings.');
      }
      if (booking.status === 'cancelled') {
        throw new AppError(400, 'This booking has already been cancelled.');
      }
      if (isPast(booking.startsAt)) {
        throw new AppError(400, 'Cannot cancel a booking after the event has started.');
      }

      this.bookings.updateStatus(bookingId, 'cancelled');
      this.events.adjustSeats(booking.eventId, booking.tickets, nowIso());
      return this.bookings.findByIdWithEvent(bookingId)!;
    })();

    return cancelled;
  }
}
