import { useEffect, useMemo, useState } from 'react';
import { Clock, MapPin, Ticket } from 'lucide-react';
import { api } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';
import type { BookingItem } from '../types';
import {
  canCancel,
  formatCountdown,
  formatDateTime,
  formatMoney,
  getCategoryCover,
  getCategoryStyle
} from '../utils/eventStatus';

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
      <div className="mb-6 flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Digital Passes</p>
          <h1 className="font-display mt-1 text-3xl font-extrabold text-slate-900">My bookings</h1>
          <p className="mt-1 text-sm text-slate-500">
            Confirmed reservations can be cancelled before the event starts; seats return automatically.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:min-w-[300px]">
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3 text-center">
            <p className="font-display text-xl font-extrabold text-emerald-700">{summary.confirmed}</p>
            <p className="text-[11px] font-medium text-emerald-800/80">Confirmed</p>
          </div>
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3 text-center">
            <p className="font-display text-xl font-extrabold text-indigo-700">{summary.tickets}</p>
            <p className="text-[11px] font-medium text-indigo-800/80">Active tickets</p>
          </div>
          <div className="rounded-2xl border border-rose-100 bg-rose-50/70 p-3 text-center">
            <p className="font-display text-xl font-extrabold text-rose-700">{summary.cancelled}</p>
            <p className="text-[11px] font-medium text-rose-800/80">Cancelled</p>
          </div>
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </p>
      )}
      {notice && (
        <p className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </p>
      )}

      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((slot) => (
              <div key={slot} className="h-36 animate-pulse rounded-3xl border border-slate-200 bg-white/70" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-14 text-center">
            <p className="font-display text-lg font-bold text-slate-800">No bookings yet</p>
            <p className="mt-1 text-sm text-slate-500">You have not booked any tickets yet.</p>
          </div>
        ) : (
          bookings.map((booking) => (
            <article
              key={booking.id}
              className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md sm:flex-row"
            >
              {/* Left Category Stub Accent */}
              <div
                className={`flex w-full shrink-0 flex-row items-center justify-between bg-gradient-to-br ${getCategoryCover(
                  booking.category || 'concert'
                )} px-5 py-3 text-white sm:w-32 sm:flex-col sm:justify-center sm:py-5 sm:text-center`}
              >
                <span className="font-mono text-xs font-bold tracking-widest opacity-90">{booking.eventCode}</span>
                <div className="my-1 hidden h-8 w-8 items-center justify-center rounded-full bg-white/20 sm:flex">
                  <Ticket size={16} />
                </div>
                <span className="text-xs font-semibold opacity-90">#{String(booking.id).padStart(4, '0')}</span>
              </div>

              {/* Main Ticket Info */}
              <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {booking.category && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${getCategoryStyle(
                          booking.category
                        )}`}
                      >
                        {booking.category}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ${
                        booking.status === 'cancelled'
                          ? 'bg-rose-50 text-rose-700 ring-rose-200'
                          : 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                      {formatCountdown(booking.startsAt, now)}
                    </span>
                  </div>

                  <h2 className="font-display text-lg font-bold text-slate-900">{booking.eventName}</h2>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <MapPin size={13} className="text-rose-500" /> {booking.venue}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={13} className="text-indigo-500" /> Event starts: {formatDateTime(booking.startsAt)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">Booked on: {formatDateTime(booking.bookedAt)}</p>
                </div>

                {/* Right Tear-off Stub */}
                <div className="flex items-center justify-between gap-4 border-t border-dashed border-slate-200 pt-4 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                  <div className="sm:text-right">
                    <p className="text-xs font-medium text-slate-500">{booking.tickets} ticket(s)</p>
                    <p className="font-display text-xl font-extrabold text-slate-900">
                      {formatMoney(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel(booking, now) && (
                    <button
                      type="button"
                      disabled={busyId === booking.id}
                      onClick={() => void cancel(booking)}
                      className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                    >
                      {busyId === booking.id ? 'Cancelling…' : 'Cancel'}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
