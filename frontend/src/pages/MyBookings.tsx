import { useEffect, useMemo, useState } from 'react';
import { Clock, MapPin, Ticket } from 'lucide-react';
import { api } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';
import type { BookingItem } from '../types';
import { canCancel, formatCountdown, formatDateTime, formatMoney, getCategoryStyle } from '../utils/eventStatus';

export function MyBookings() {
  const { now, subscribe } = useRealtime();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  async function load() {
    setLoading(true);
    try {
      const result = await api.myBookings();
      setBookings(result.bookings);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load().catch((err) => setError(err instanceof Error ? err.message : 'Failed to load bookings.'));
  }, []);

  // Keep event metadata/start-time synced in real time if an admin updates or deletes an event
  useEffect(() => {
    return subscribe((payload) => {
      if (payload.type === 'event_updated' && payload.event) {
        const evt = payload.event;
        setBookings((prev) =>
          prev.map((b) =>
            b.eventId === evt.id
              ? { ...b, eventName: evt.name, eventCode: evt.eventCode, venue: evt.venue, startsAt: evt.startsAt }
              : b
          )
        );
      }
    });
  }, [subscribe]);

  const summary = useMemo(() => {
    const confirmed = bookings.filter((b) => b.status === 'confirmed').length;
    const cancelled = bookings.filter((b) => b.status === 'cancelled').length;
    const tickets = bookings
      .filter((b) => b.status === 'confirmed')
      .reduce((sum, b) => sum + b.tickets, 0);
    return { total: bookings.length, confirmed, cancelled, tickets };
  }, [bookings]);

  async function cancel(booking: BookingItem) {
    setBusyId(booking.id);
    setError('');
    setNotice('');
    try {
      await api.cancelBooking(booking.id);
      setNotice(`Cancelled ${booking.tickets} ticket(s) for ${booking.eventName}. Seats have been returned.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancel failed.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">Reservations</p>
          <h1 className="mt-1 text-3xl font-extrabold text-white">My bookings</h1>
          <p className="mt-1 text-sm text-slate-400">
            Confirmed reservations can be cancelled before the event starts; seats return automatically.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:min-w-[290px]">
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-3 text-center">
            <p className="text-lg font-bold text-emerald-300">{summary.confirmed}</p>
            <p className="text-[11px] text-slate-400">Confirmed</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-3 text-center">
            <p className="text-lg font-bold text-white">{summary.tickets}</p>
            <p className="text-[11px] text-slate-400">Active tickets</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-3 text-center">
            <p className="text-lg font-bold text-rose-300">{summary.cancelled}</p>
            <p className="text-[11px] text-slate-400">Cancelled</p>
          </div>
        </div>
      </div>

      {error && <p className="mt-4 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}
      {notice && (
        <p className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {notice}
        </p>
      )}

      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((slot) => (
              <div key={slot} className="h-32 animate-pulse rounded-2xl border border-white/10 bg-slate-900/50" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/10 p-12 text-center text-slate-400">
            You have not booked any tickets yet.
          </p>
        ) : (
          bookings.map((booking) => (
            <article
              key={booking.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900/75 p-5 shadow-lg backdrop-blur-sm sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-amber-300">{booking.eventCode}</span>
                  {booking.category && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ${getCategoryStyle(
                        booking.category
                      )}`}
                    >
                      {booking.category}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      booking.status === 'cancelled'
                        ? 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30'
                        : 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                    }`}
                  >
                    {booking.status}
                  </span>
                  <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-slate-300">
                    {formatCountdown(booking.startsAt, now)}
                  </span>
                </div>

                <h2 className="text-lg font-bold text-white">{booking.eventName}</h2>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={13} className="text-cyan-400" /> {booking.venue}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={13} className="text-violet-400" /> Event starts: {formatDateTime(booking.startsAt)}
                  </span>
                </div>
                <p className="text-xs text-slate-400">Booked on: {formatDateTime(booking.bookedAt)}</p>
                <p className="inline-flex items-center gap-2 pt-1 text-sm font-semibold text-white">
                  <Ticket size={14} className="text-amber-300" />
                  {booking.tickets} ticket(s) · {formatMoney(booking.totalPrice)}
                </p>
              </div>

              {canCancel(booking, now) && (
                <button
                  type="button"
                  disabled={busyId === booking.id}
                  onClick={() => void cancel(booking)}
                  className="shrink-0 rounded-xl border border-rose-400/40 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-60"
                >
                  {busyId === booking.id ? 'Cancelling…' : 'Cancel'}
                </button>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  );
}
