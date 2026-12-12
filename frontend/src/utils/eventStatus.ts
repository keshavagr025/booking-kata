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

export function formatCountdown(startsAt: string, now = new Date()): string {
  const diffMs = new Date(startsAt).getTime() - now.getTime();
  if (diffMs <= 0) return 'Started';
  const totalMinutes = Math.floor(diffMs / 60_000);
  if (totalMinutes < 1) return 'Starting soon';
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `In ${days}d ${hours}h`;
  if (hours > 0) return `In ${hours}h ${minutes}m`;
  return `In ${minutes}m`;
}

export const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-violet-500/15 text-violet-300 ring-violet-500/30',
  conference: 'bg-sky-500/15 text-sky-300 ring-sky-500/30',
  sports: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  theatre: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  workshop: 'bg-rose-500/15 text-rose-300 ring-rose-500/30'
};

export const DEFAULT_CATEGORY_STYLE = 'bg-indigo-500/15 text-indigo-300 ring-indigo-500/30';

export function getCategoryStyle(category: string): string {
  return CATEGORY_STYLES[category.toLowerCase()] ?? DEFAULT_CATEGORY_STYLE;
}

export const CATEGORY_GRADIENTS: Record<string, string> = {
  concert: 'from-violet-500 via-fuchsia-500 to-indigo-500',
  conference: 'from-sky-400 via-cyan-500 to-blue-600',
  sports: 'from-emerald-400 via-teal-500 to-green-600',
  theatre: 'from-amber-400 via-orange-500 to-rose-500',
  workshop: 'from-rose-400 via-pink-500 to-fuchsia-600'
};

export function getCategoryGradient(category: string): string {
  return CATEGORY_GRADIENTS[category.toLowerCase()] ?? 'from-indigo-500 via-violet-500 to-purple-600';
}
