import { MapPin, Clock, Armchair, Sparkles, Pencil, PlusCircle, Trash2 } from 'lucide-react';
import type { EventItem } from '../types';
import {
  canBook,
  formatCountdown,
  formatDateParts,
  formatDateTime,
  formatMoney,
  getCategoryStyle,
  hasStarted
} from '../utils/eventStatus';
import { EventArtwork } from './EventArtwork';
import { Tilt3D } from './Tilt3D';

interface EventCardProps {
  event: EventItem;
  isAdmin?: boolean;
  isRecentlyUpdated?: boolean;
  now?: Date;
  onBook: (event: EventItem) => void;
  onEdit?: (event: EventItem) => void;
  onDelete?: (event: EventItem) => void;
  onAddSeats?: (event: EventItem) => void;
}

export function EventCard({
  event,
  isAdmin,
  isRecentlyUpdated,
  now = new Date(),
  onBook,
  onEdit,
  onDelete,
  onAddSeats
}: EventCardProps) {
  const bookable = canBook(event, now);
  const started = hasStarted(event.startsAt, now);
  const soldOut = event.seatsAvailable <= 0;
  const lowSeats = !started && !soldOut && event.seatsAvailable <= 10;
  const dateParts = formatDateParts(event.startsAt);

  let status = 'On sale';
  let statusBadgeClass = 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  if (started) {
    status = 'Started';
    statusBadgeClass = 'bg-slate-100 text-slate-600 ring-slate-200';
  } else if (soldOut) {
    status = 'Sold out';
    statusBadgeClass = 'bg-rose-50 text-rose-700 ring-rose-200';
  } else if (lowSeats) {
    status = 'Selling fast';
    statusBadgeClass = 'bg-amber-50 text-amber-800 ring-amber-200';
  }

  const meterPercent = soldOut ? 0 : Math.min(100, Math.max(8, Math.round((event.seatsAvailable / 120) * 100)));

  return (
    <Tilt3D className="h-full" maxTilt={6}>
      <article
        className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border bg-white shadow-sm transition-shadow duration-300 hover:shadow-xl hover:shadow-slate-200/80 ${
          isRecentlyUpdated
            ? 'live-pulse-ring border-emerald-400 ring-2 ring-emerald-400/40'
            : 'border-slate-200/90'
        }`}
      >
        {/* Visual Cover Banner */}
        <div className="preserve-3d relative">
          <EventArtwork category={event.category} />

          {/* 3D Popped Calendar Date Badge */}
          <div className="translate-z-20 absolute left-4 top-4 flex w-12 flex-col items-center rounded-2xl bg-white/95 py-1.5 text-center shadow-lg backdrop-blur">
            <span className="text-[10px] font-bold tracking-wider text-rose-600">{dateParts.month}</span>
            <span className="font-display text-lg font-extrabold leading-tight text-slate-900">{dateParts.day}</span>
          </div>

          {/* 3D Popped Category & Live Pill */}
          <div className="translate-z-10 absolute right-4 top-4 flex items-center gap-1.5">
            {isRecentlyUpdated && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[10px] font-bold text-white shadow">
                <Sparkles size={10} /> Live
              </span>
            )}
            <span
              className={`rounded-full bg-white/95 px-3 py-1 text-xs font-semibold capitalize shadow-sm ring-1 backdrop-blur ${getCategoryStyle(
                event.category
              )}`}
            >
              {event.category}
            </span>
          </div>

          {/* Event Code Tag */}
          <span className="translate-z-10 absolute bottom-3 left-4 rounded-lg bg-slate-950/65 px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-white backdrop-blur-sm">
            {event.eventCode}
          </span>
        </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${statusBadgeClass}`}>
              {status}
            </span>
            <span className="text-xs font-semibold text-indigo-600">{formatCountdown(event.startsAt, now)}</span>
          </div>
          <h3 className="font-display mt-2 line-clamp-1 text-lg font-bold text-slate-900">{event.name}</h3>
        </div>

        <div className="space-y-1.5 text-xs text-slate-600">
          <p className="flex items-center gap-2 font-medium text-slate-700">
            <MapPin size={14} className="shrink-0 text-rose-500" />
            <span className="truncate">{event.venue}</span>
          </p>
          <p className="flex items-center gap-2">
            <Clock size={14} className="shrink-0 text-indigo-500" />
            <span>{formatDateTime(event.startsAt)}</span>
          </p>
        </div>

        {/* Seat Inventory Meter */}
        <div className="mt-1 rounded-2xl border border-slate-100 bg-slate-50/90 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-slate-700">
              <Armchair size={14} className="text-slate-500" />
              {event.seatsAvailable} seats left
            </span>
            <span className="font-medium text-slate-500">{dateParts.time}</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                soldOut
                  ? 'bg-rose-500'
                  : lowSeats
                    ? 'bg-amber-500'
                    : 'bg-gradient-to-r from-indigo-600 to-emerald-500'
              }`}
              style={{ width: `${meterPercent}%` }}
            />
          </div>
        </div>

        {/* Footer Price + Action */}
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">From</p>
            <p className="font-display text-2xl font-extrabold text-slate-900">{formatMoney(event.ticketPrice)}</p>
          </div>
          <button
            type="button"
            disabled={!bookable}
            onClick={() => onBook(event)}
            className="btn-3d rounded-2xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            Book
          </button>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => onEdit?.(event)}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Pencil size={12} /> Edit
            </button>
            <button
              type="button"
              onClick={() => onAddSeats?.(event)}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <PlusCircle size={12} /> Seats
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(event)}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 size={12} /> Delete
            </button>
          </div>
        )}
      </div>
      </article>
    </Tilt3D>
  );
}
