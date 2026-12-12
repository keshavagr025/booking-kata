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

export function formatDateParts(iso: string): { month: string; day: string; time: string } {
  const date = new Date(iso);
  return {
    month: date.toLocaleString('en-US', { month: 'short' }).toUpperCase(),
    day: String(date.getDate()).padStart(2, '0'),
    time: date.toLocaleString('en-US', { hour: 'numeric', minute: '2-digit' })
  };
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
  concert: 'bg-violet-50 text-violet-700 ring-violet-200',
  conference: 'bg-sky-50 text-sky-700 ring-sky-200',
  sports: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  theatre: 'bg-amber-50 text-amber-800 ring-amber-200',
  workshop: 'bg-rose-50 text-rose-700 ring-rose-200'
};

export const DEFAULT_CATEGORY_STYLE = 'bg-indigo-50 text-indigo-700 ring-indigo-200';

export function getCategoryStyle(category: string): string {
  return CATEGORY_STYLES[category.toLowerCase()] ?? DEFAULT_CATEGORY_STYLE;
}

export const CATEGORY_COVERS: Record<string, string> = {
  concert: 'from-indigo-600 via-violet-600 to-fuchsia-600',
  conference: 'from-sky-600 via-blue-600 to-indigo-700',
  sports: 'from-emerald-600 via-teal-600 to-cyan-700',
  theatre: 'from-rose-600 via-orange-500 to-amber-500',
  workshop: 'from-pink-600 via-rose-500 to-indigo-600'
};

export function getCategoryCover(category: string): string {
  return CATEGORY_COVERS[category.toLowerCase()] ?? 'from-slate-700 via-indigo-700 to-violet-700';
}
