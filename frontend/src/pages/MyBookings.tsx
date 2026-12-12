import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { TicketPass3D } from '../components/TicketPass3D';
import { useRealtime } from '../context/RealtimeContext';
import type { BookingItem } from '../types';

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
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">3D Digital Passes</p>
          <h1 className="font-display mt-1 text-3xl font-extrabold text-slate-900">My bookings</h1>
          <p className="mt-1 text-sm text-slate-500">
            Click 3D Pass to inspect your holographic QR ticket, or cancel before the event starts.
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
            <TicketPass3D
              key={booking.id}
              booking={booking}
              now={now}
              busy={busyId === booking.id}
              onCancel={(item) => void cancel(item)}
            />
          ))
        )}
      </div>
    </section>
  );
}
