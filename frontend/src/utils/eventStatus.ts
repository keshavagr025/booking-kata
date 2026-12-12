import type { BookingItem, EventItem } from '../types';

export function hasStarted(startsAt: string, now = new Date()): boolean {
  return new Date(startsAt).getTime() <= now.getTime();
}

export function canBook(event: EventItem, now = new Date()): boolean {
  return event.seatsAvailable > 0 && !hasStarted(event.startsAt, now);
}

export function canCancel(booking: BookingItem, now = new Date()): boolean {
  return booking.status === 'confirmed' && !hasStarted(booking.startsAt, now);
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

export const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-violet-500/15 text-violet-300 ring-violet-500/30',
  conference: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  sports: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  theatre: 'bg-amber-500/15 text-amber-300 ring-amber-500/30'
};

export const DEFAULT_CATEGORY_STYLE = 'bg-rose-500/15 text-rose-300 ring-rose-500/30';

export function getCategoryStyle(category: string): string {
  return CATEGORY_STYLES[category.toLowerCase()] ?? DEFAULT_CATEGORY_STYLE;
}
