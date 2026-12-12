import { MapPin, Clock, Armchair } from 'lucide-react';
import type { EventItem } from '../types';
import { canBook, formatDateTime, formatMoney, getCategoryStyle, hasStarted } from '../utils/eventStatus';

interface EventCardProps {
  event: EventItem;
  isAdmin?: boolean;
  onBook: (event: EventItem) => void;
  onEdit?: (event: EventItem) => void;
  onDelete?: (event: EventItem) => void;
  onAddSeats?: (event: EventItem) => void;
}

export function EventCard({ event, isAdmin, onBook, onEdit, onDelete, onAddSeats }: EventCardProps) {
  const bookable = canBook(event);
  const started = hasStarted(event.startsAt);
  const soldOut = event.seatsAvailable <= 0;
  let status = 'On sale';
  if (started) status = 'Started';
  else if (soldOut) status = 'Sold out';

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70 shadow-xl shadow-black/20">
      <div className="flex items-start justify-between gap-3 border-b border-dashed border-white/10 px-5 py-4">
        <div>
          <p className="font-mono text-xs tracking-widest text-amber-300">{event.eventCode}</p>
          <h3 className="mt-1 text-lg font-semibold text-white">{event.name}</h3>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ring-1 ${getCategoryStyle(event.category)}`}>
          {event.category}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 px-5 py-4 text-sm text-slate-300">
        <p className="flex items-center gap-2">
          <MapPin size={16} className="text-slate-500" /> {event.venue}
        </p>
        <p className="flex items-center gap-2">
          <Clock size={16} className="text-slate-500" /> {formatDateTime(event.startsAt)}
        </p>
        <p className="flex items-center gap-2">
          <Armchair size={16} className="text-slate-500" /> {event.seatsAvailable} seats left
        </p>
        <p className="mt-2 text-2xl font-bold text-white">{formatMoney(event.ticketPrice)}</p>
        <p className="text-xs uppercase tracking-wide text-slate-500">{status}</p>
      </div>
      <div className="flex flex-wrap gap-2 px-5 pb-5">
        <button
          type="button"
          disabled={!bookable}
          onClick={() => onBook(event)}
          className="flex-1 rounded-xl bg-violet-500 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
        >
          Book
        </button>
        {isAdmin && (
          <>
            <button
              type="button"
              onClick={() => onEdit?.(event)}
              className="rounded-xl border border-white/10 px-3 py-2 text-sm hover:bg-white/5"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => onAddSeats?.(event)}
              className="rounded-xl border border-white/10 px-3 py-2 text-sm hover:bg-white/5"
            >
              Seats
            </button>
            <button
              type="button"
              onClick={() => onDelete?.(event)}
              className="rounded-xl border border-rose-500/30 px-3 py-2 text-sm text-rose-300 hover:bg-rose-500/10"
            >
              Delete
            </button>
          </>
        )}
      </div>
    </article>
  );
}
