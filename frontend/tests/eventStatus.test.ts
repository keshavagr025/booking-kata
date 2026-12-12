import { describe, expect, it } from 'vitest';
import { canBook, canCancel, hasStarted } from '../src/utils/eventStatus';
import type { BookingItem, EventItem } from '../src/types';

const now = new Date('2026-06-01T12:00:00.000Z');

function event(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 1,
    eventCode: 'TEST-1',
    name: 'Test',
    venue: 'Hall',
    category: 'concert',
    startsAt: '2026-07-01T19:00:00.000Z',
    ticketPrice: 20,
    seatsAvailable: 10,
    ...overrides
  };
}

describe('event booking rules in the UI', () => {
  it('disables booking when the event has started', () => {
    expect(canBook(event({ startsAt: '2026-05-01T19:00:00.000Z' }), now)).toBe(false);
    expect(hasStarted('2026-05-01T19:00:00.000Z', now)).toBe(true);
  });

  it('disables booking when the event is sold out', () => {
    expect(canBook(event({ seatsAvailable: 0 }), now)).toBe(false);
  });

  it('allows booking upcoming events with seats', () => {
    expect(canBook(event(), now)).toBe(true);
  });

  it('allows cancel only for confirmed future bookings', () => {
    const booking: BookingItem = {
      id: 1,
      userId: 1,
      eventId: 1,
      tickets: 2,
      totalPrice: 40,
      status: 'confirmed',
      bookedAt: '2026-05-01T12:00:00.000Z',
      eventName: 'Test',
      eventCode: 'TEST-1',
      venue: 'Hall',
      startsAt: '2026-07-01T19:00:00.000Z'
    };
    expect(canCancel(booking, now)).toBe(true);
    expect(canCancel({ ...booking, status: 'cancelled' }, now)).toBe(false);
    expect(canCancel({ ...booking, startsAt: '2026-05-01T19:00:00.000Z' }, now)).toBe(false);
  });
});
