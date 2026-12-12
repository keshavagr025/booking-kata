import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { BookingItem } from '../types';
import { canCancel, formatDateTime, formatMoney } from '../utils/eventStatus';

export function MyBookings() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  async function load() {
    const result = await api.myBookings();
    setBookings(result.bookings);
  }

  useEffect(() => {
    load().catch((err) => setError(err instanceof Error ? err.message : 'Failed to load bookings.'));
  }, []);

  async function cancel(id: number) {
    setBusyId(id);
    setError('');
    try {
      await api.cancelBooking(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancel failed.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section>
      <h1 className="text-3xl font-bold">My bookings</h1>
      <p className="mt-2 text-slate-400">Confirmed reservations can be cancelled until the event starts.</p>
      {error && <p className="mt-4 text-rose-400">{error}</p>}
      <div className="mt-6 space-y-4">
        {bookings.length === 0 && (
          <p className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-slate-400">
            You have not booked any tickets yet.
          </p>
        )}
        {bookings.map((booking) => (
          <article
            key={booking.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-slate-900/70 p-5 sm:flex-row sm:items-center"
          >
            <div>
              <p className="font-mono text-xs text-amber-300">{booking.eventCode}</p>
              <h2 className="text-lg font-semibold">{booking.eventName}</h2>
              <p className="text-sm text-slate-400">{booking.venue}</p>
              <p className="mt-1 text-sm text-slate-300">{formatDateTime(booking.startsAt)}</p>
              <p className="mt-2 text-sm">
                {booking.tickets} ticket(s) · {formatMoney(booking.totalPrice)} ·{' '}
                <span className={booking.status === 'cancelled' ? 'text-rose-300' : 'text-emerald-300'}>
                  {booking.status}
                </span>
              </p>
            </div>
            {canCancel(booking) && (
              <button
                type="button"
                disabled={busyId === booking.id}
                onClick={() => cancel(booking.id)}
                className="rounded-xl border border-rose-400/40 px-4 py-2 text-rose-200 hover:bg-rose-500/10 disabled:opacity-60"
              >
                {busyId === booking.id ? 'Cancelling…' : 'Cancel'}
              </button>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
