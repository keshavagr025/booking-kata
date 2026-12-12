import { MapPin, Clock, Armchair, Sparkles, Pencil, PlusCircle, Trash2 } from 'lucide-react';
import type { EventItem } from '../types';
import {
  canBook,
  formatCountdown,
  formatDateTime,
  formatMoney,
  getCategoryGradient,
  getCategoryStyle,
  hasStarted
} from '../utils/eventStatus';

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

  let status = 'On sale';
  let statusBadgeClass = 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30';
  if (started) {
    status = 'Started';
    statusBadgeClass = 'bg-slate-700/60 text-slate-300 ring-slate-600/40';
  } else if (soldOut) {
    status = 'Sold out';
    statusBadgeClass = 'bg-rose-500/15 text-rose-300 ring-rose-500/30';
  } else if (lowSeats) {
    status = 'Selling fast';
    statusBadgeClass = 'bg-amber-500/15 text-amber-300 ring-amber-500/30';
  }

  const meterPercent = soldOut ? 0 : Math.min(100, Math.max(8, Math.round((event.seatsAvailable / 120) * 100)));

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-slate-900/75 shadow-xl shadow-black/30 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-white/20 ${
        isRecentlyUpdated
          ? 'live-pulse-ring border-emerald-400/60 ring-2 ring-emerald-400/30'
          : 'border-white/10'
      }`}
    >
      <div className={`h-1.5 w-full bg-gradient-to-r ${getCategoryGradient(event.category)}`} />

      <div className="flex items-start justify-between gap-3 border-b border-dashed border-white/10 px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-[11px] font-semibold tracking-widest text-amber-300">{event.eventCode}</p>
            {isRecentlyUpdated && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                <Sparkles size={10} /> Live
              </span>
            )}
          </div>
          <h3 className="mt-1 truncate text-lg font-bold text-white">{event.name}</h3>
        </div>
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium capitalize ring-1 ${getCategoryStyle(
            event.category
          )}`}
        >
          {event.category}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 px-5 py-4 text-sm text-slate-300">
        <p className="flex items-center gap-2 text-slate-200">
          <MapPin size={15} className="shrink-0 text-cyan-400" />
          <span className="truncate">{event.venue}</span>
        </p>
        <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
          <span className="flex items-center gap-2">
            <Clock size={14} className="shrink-0 text-violet-400" />
            {formatDateTime(event.startsAt)}
          </span>
          <span className="shrink-0 rounded-md bg-white/5 px-2 py-0.5 font-medium text-slate-300">
            {formatCountdown(event.startsAt, now)}
          </span>
        </div>

        <div className="mt-1 rounded-xl border border-white/5 bg-slate-950/60 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-medium text-slate-200">
              <Armchair size={14} className="text-slate-400" />
              {event.seatsAvailable} seats left
            </span>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${statusBadgeClass}`}>
              {status}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                soldOut ? 'bg-rose-500' : lowSeats ? 'bg-amber-400' : 'bg-gradient-to-r from-violet-500 to-cyan-400'
              }`}
              style={{ width: `${meterPercent}%` }}
            />
          </div>
        </div>

        <div className="mt-auto flex items-baseline justify-between pt-2">
          <span className="text-xs uppercase tracking-wider text-slate-400">Ticket price</span>
          <p className="text-2xl font-extrabold tracking-tight text-white">{formatMoney(event.ticketPrice)}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 px-5 pb-5">
        <button
          type="button"
          disabled={!bookable}
          onClick={() => onBook(event)}
          className="flex-1 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 transition hover:from-violet-400 hover:to-indigo-400 disabled:cursor-not-allowed disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:shadow-none"
        >
          Book
        </button>
        {isAdmin && (
          <>
            <button
              type="button"
              onClick={() => onEdit?.(event)}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
            >
              <Pencil size={13} /> Edit
            </button>
            <button
              type="button"
              onClick={() => onAddSeats?.(event)}
              className="inline-flex items-center gap-1 rounded-xl border border-cyan-500/25 bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20"
            >
              <PlusCircle size={13} /> Seats
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(event)}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
            >
              <Trash2 size={13} /> Delete
            </button>
          </>
        )}
      </div>
    </article>
  );
}
