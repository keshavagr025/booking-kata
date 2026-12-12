import type { SqliteDb } from '../db/database';
import { EventRepository } from '../repositories/eventRepository';
import { BookingRepository } from '../repositories/bookingRepository';
import type { EventStreamService } from '../realtime/eventStream';
import { AppError, type BookingWithEvent } from '../types';
import { isPast, nowIso } from '../utils/dates';
import { parseStrictPositiveInteger } from '../utils/validation';

export class BookingService {
  constructor(
    private readonly db: SqliteDb,
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly stream?: EventStreamService
  ) {}

  book(userId: number, eventId: number, tickets: unknown): BookingWithEvent {
    const ticketCount = parseStrictPositiveInteger(
      tickets,
      'The number of tickets must be a whole number of at least 1.'
    );

    const runBooking = this.db.transaction(() => {
      const event = this.events.findById(eventId);
      if (!event) {
        throw new AppError(404, 'Event not found.');
      }
      if (isPast(event.startsAt)) {
        throw new AppError(400, 'Cannot book tickets for an event that has already started.');
      }
      if (!this.events.decrementSeatsIfAvailable(eventId, ticketCount, nowIso())) {
        throw new AppError(400, `Only ${event.seatsAvailable} seat(s) are available.`);
      }

      const created = this.bookings.create({
        userId,
        eventId,
        tickets: ticketCount,
        totalPrice: Number((event.ticketPrice * ticketCount).toFixed(2)),
        status: 'confirmed',
        bookedAt: nowIso()
      });

      return {
        booking: this.bookings.findByIdWithEvent(created.id)!,
        updatedEvent: this.events.findById(eventId)!
      };
    });

    const { booking, updatedEvent } = runBooking.immediate();
    this.stream?.publish('seats_updated', updatedEvent.id, updatedEvent);
    return booking;
  }

  listMine(userId: number): BookingWithEvent[] {
    return this.bookings.listByUser(userId);
  }

  cancel(userId: number, bookingId: number): BookingWithEvent {
    const runCancel = this.db.transaction(() => {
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

      const timestamp = nowIso();
      this.bookings.markCancelled(bookingId, timestamp);
      const updatedEvent = this.events.adjustSeats(booking.eventId, booking.tickets, timestamp);
      return {
        booking: this.bookings.findByIdWithEvent(bookingId)!,
        updatedEvent
      };
    });

    const { booking, updatedEvent } = runCancel.immediate();
    this.stream?.publish('seats_updated', updatedEvent.id, updatedEvent);
    return booking;
  }
}
