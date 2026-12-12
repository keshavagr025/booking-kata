import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { BookingItem } from '../types';
import { canCancel, formatDateTime, formatMoney, getCategoryStyle } from '../utils/eventStatus';

export function MyBookings() {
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
      <h1 className="text-3xl font-bold text-white">My bookings</h1>
      <p className="mt-2 text-slate-400">Confirmed reservations can be cancelled until the event starts.</p>
      {error && <p className="mt-4 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}
      {notice && (
        <p className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {notice}
        </p>
      )}
      <div className="mt-6 space-y-4">
        {loading ? (
          <p className="rounded-2xl border border-white/10 p-10 text-center text-slate-400">Loading bookings…</p>
        ) : bookings.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-slate-400">
            You have not booked any tickets yet.
          </p>
        ) : (
          bookings.map((booking) => (
            <article
              key={booking.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900/70 p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-amber-300">{booking.eventCode}</span>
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
                        ? 'bg-rose-500/15 text-rose-300'
                        : 'bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {booking.status}
                  </span>
                </div>
                <h2 className="mt-1.5 text-lg font-semibold text-white">{booking.eventName}</h2>
                <p className="text-sm text-slate-400">{booking.venue}</p>
                <p className="mt-1 text-sm text-slate-300">Event starts: {formatDateTime(booking.startsAt)}</p>
                <p className="mt-1 text-xs text-slate-400">Booked on: {formatDateTime(booking.bookedAt)}</p>
                <p className="mt-2 text-sm font-medium text-white">
                  {booking.tickets} ticket(s) · {formatMoney(booking.totalPrice)}
                </p>
              </div>
              {canCancel(booking) && (
                <button
                  type="button"
                  disabled={busyId === booking.id}
                  onClick={() => void cancel(booking)}
                  className="rounded-xl border border-rose-400/40 px-4 py-2 text-sm font-medium text-rose-200 hover:bg-rose-500/10 disabled:opacity-60"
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
