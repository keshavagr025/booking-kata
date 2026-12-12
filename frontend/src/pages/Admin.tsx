import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { EventCard } from '../components/EventCard';
import { BookModal } from '../components/BookModal';
import { useRealtime } from '../context/RealtimeContext';
import type { EventCategory, EventItem } from '../types';

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

const emptyForm: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  startsAt: '',
  ticketPrice: 25,
  seatsAvailable: 50
};

export function Admin() {
  const { now, recentUpdatedIds, subscribe } = useRealtime();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState<EventFormState>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [seatTarget, setSeatTarget] = useState<EventItem | null>(null);
  const [seatInput, setSeatInput] = useState('50');
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const result = await api.events(true);
    setEvents(result.events);
  }, []);

  useEffect(() => {
    load().catch((err) => setError(err instanceof Error ? err.message : 'Failed to load events.'));
  }, [load]);

  useEffect(() => {
    return subscribe((payload) => {
      if (payload.type === 'event_deleted') {
        setEvents((prev) => prev.filter((item) => item.id !== payload.eventId));
        return;
      }
      if ((payload.type === 'event_updated' || payload.type === 'seats_updated') && payload.event) {
        const updated = payload.event;
        setEvents((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        return;
      }
      if (payload.type === 'event_created' && payload.event) {
        const created = payload.event;
        setEvents((prev) => {
          if (prev.some((item) => item.id === created.id)) return prev;
          return [...prev, created].sort(
            (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
          );
        });
      }
    });
  }, [subscribe]);

  const selectedEvent = useMemo(
    () => (selectedId === null ? null : events.find((item) => item.id === selectedId) ?? null),
    [events, selectedId]
  );

  const summary = useMemo(() => {
    const upcoming = events.filter((e) => new Date(e.startsAt) > now).length;
    const soldOut = events.filter((e) => e.seatsAvailable === 0).length;
    const totalSeats = events.reduce((sum, e) => sum + e.seatsAvailable, 0);
    return { total: events.length, upcoming, soldOut, totalSeats };
  }, [events, now]);

  function toLocalInput(iso: string): string {
    const date = new Date(iso);
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('');

    const parsedDate = new Date(form.startsAt);
    if (!form.startsAt || Number.isNaN(parsedDate.getTime())) {
      setError('Please enter a valid event date and time.');
      return;
    }

    setBusy(true);
    try {
      const payload = {
        eventCode: form.eventCode.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        startsAt: parsedDate.toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable)
      };

      if (editingId !== null) {
        await api.updateEvent(editingId, payload);
        setMessage('Event updated.');
      } else {
        await api.createEvent(payload);
        setMessage('Event created.');
      }
      setForm(emptyForm);
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await api.deleteEvent(deleteTarget.id);
      setMessage(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  }

  async function confirmAddSeats(eventSubmit: FormEvent) {
    eventSubmit.preventDefault();
    if (!seatTarget) return;
    const seats = /^\d+$/.test(seatInput.trim()) ? Number(seatInput.trim()) : NaN;
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Additional seats must be a whole number of at least 1.');
      return;
    }

    setError('');
    setMessage('');
    setBusy(true);
    try {
      await api.addSeats(seatTarget.id, seats);
      setMessage(`Added ${seats} seat(s) to "${seatTarget.name}".`);
      setSeatTarget(null);
      setSeatInput('50');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add seats.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">Operations</p>
          <h1 className="mt-1 text-3xl font-extrabold text-white">Admin console</h1>
          <p className="mt-1 text-sm text-slate-400">
            Create, update, and delete events, or release additional seats in real time.
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2.5">
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 px-3 py-2.5 text-center">
            <p className="text-lg font-bold text-white">{summary.total}</p>
            <p className="text-[11px] text-slate-400">Total</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 px-3 py-2.5 text-center">
            <p className="text-lg font-bold text-cyan-300">{summary.upcoming}</p>
            <p className="text-[11px] text-slate-400">Upcoming</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 px-3 py-2.5 text-center">
            <p className="text-lg font-bold text-rose-300">{summary.soldOut}</p>
            <p className="text-[11px] text-slate-400">Sold out</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 px-3 py-2.5 text-center">
            <p className="text-lg font-bold text-emerald-300">{summary.totalSeats}</p>
            <p className="text-[11px] text-slate-400">Open seats</p>
          </div>
        </div>
      </div>

      <form
        onSubmit={onSubmit}
        className="mt-4 grid gap-4 rounded-2xl border border-white/10 bg-slate-900/65 p-5 shadow-xl backdrop-blur-sm md:grid-cols-2"
      >
        <label className="block text-xs text-slate-400">
          Event code
          <input
            required
            aria-label="Event code"
            placeholder="e.g. JAZZ-2026"
            value={form.eventCode}
            onChange={(change) => setForm({ ...form, eventCode: change.target.value })}
            className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        </label>
        <label className="block text-xs text-slate-400">
          Event name
          <input
            required
            aria-label="Event name"
            placeholder="Event title"
            value={form.name}
            onChange={(change) => setForm({ ...form, name: change.target.value })}
            className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        </label>
        <label className="block text-xs text-slate-400">
          Venue
          <input
            required
            aria-label="Venue"
            placeholder="Venue name"
            value={form.venue}
            onChange={(change) => setForm({ ...form, venue: change.target.value })}
            className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        </label>
        <label className="block text-xs text-slate-400">
          Category
          <select
            aria-label="Category"
            value={form.category}
            onChange={(change) => setForm({ ...form, category: change.target.value as EventCategory })}
            className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
            <option value="workshop">Workshop</option>
          </select>
        </label>
        <label className="block text-xs text-slate-400">
          Date &amp; time
          <input
            required
            aria-label="Date and time"
            type="datetime-local"
            value={form.startsAt}
            onChange={(change) => setForm({ ...form, startsAt: change.target.value })}
            className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs text-slate-400">
            Ticket price ($)
            <input
              required
              aria-label="Ticket price"
              type="number"
              min={0}
              step="0.01"
              value={form.ticketPrice}
              onChange={(change) => setForm({ ...form, ticketPrice: Number(change.target.value) })}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </label>
          <label className="block text-xs text-slate-400">
            Seats available
            <input
              required
              aria-label="Seats available"
              type="number"
              min={0}
              step={1}
              value={form.seatsAvailable}
              onChange={(change) => setForm({ ...form, seatsAvailable: Number(change.target.value) })}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </label>
        </div>

        <div className="flex gap-3 md:col-span-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-500/20 hover:from-violet-400 hover:to-indigo-400 disabled:opacity-60"
          >
            {editingId !== null ? 'Update event' : 'Add event'}
          </button>
          {editingId !== null && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
              }}
              className="rounded-xl border border-white/10 px-5 py-2 text-sm text-slate-200 hover:bg-white/5"
            >
              Cancel edit
            </button>
          )}
        </div>
      </form>

      {error && <p className="mt-4 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}
      {message && (
        <p className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {message}
        </p>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((eventItem) => (
          <EventCard
            key={eventItem.id}
            event={eventItem}
            isAdmin
            isRecentlyUpdated={recentUpdatedIds.has(eventItem.id)}
            now={now}
            onBook={(item) => setSelectedId(item.id)}
            onEdit={(item) => {
              setEditingId(item.id);
              setForm({
                eventCode: item.eventCode,
                name: item.name,
                venue: item.venue,
                category: item.category,
                startsAt: toLocalInput(item.startsAt),
                ticketPrice: item.ticketPrice,
                seatsAvailable: item.seatsAvailable
              });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onDelete={setDeleteTarget}
            onAddSeats={(item) => {
              setSeatTarget(item);
              setSeatInput('50');
            }}
          />
        ))}
      </div>

      {selectedEvent && (
        <BookModal
          event={selectedEvent}
          onClose={() => setSelectedId(null)}
          onConfirm={async (tickets) => {
            await api.book(selectedEvent.id, tickets);
            setMessage(`Booked ${tickets} ticket(s) for "${selectedEvent.name}".`);
            await load();
          }}
        />
      )}

      {seatTarget && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-seats-title"
        >
          <form
            onSubmit={confirmAddSeats}
            className="w-full max-w-sm rounded-3xl border border-white/15 bg-slate-900 p-6 shadow-2xl"
          >
            <h2 id="add-seats-title" className="text-lg font-bold text-white">
              Add seats
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {seatTarget.name} (currently {seatTarget.seatsAvailable} left)
            </p>
            <label className="mt-4 block text-xs text-slate-300">
              Seats to add
              <input
                type="number"
                min={1}
                step={1}
                required
                value={seatInput}
                onChange={(change) => setSeatInput(change.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </label>
            <div className="mt-3 flex gap-2">
              {['10', '25', '50', '100'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSeatInput(preset)}
                  className="flex-1 rounded-lg border border-white/10 bg-white/5 py-1 text-xs text-slate-200 hover:bg-white/10"
                >
                  +{preset}
                </button>
              ))}
            </div>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setSeatTarget(null)}
                className="flex-1 rounded-xl border border-white/10 py-2 text-sm hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="flex-1 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 py-2 text-sm font-semibold text-white hover:from-violet-400 hover:to-indigo-400 disabled:opacity-60"
              >
                Add seats
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-event-title"
        >
          <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-slate-900 p-6 shadow-2xl">
            <h2 id="delete-event-title" className="text-lg font-bold text-white">
              Delete event?
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Are you sure you want to delete <span className="font-semibold text-white">{deleteTarget.name}</span> (
              {deleteTarget.eventCode})?
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 rounded-xl border border-white/10 py-2 text-sm hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void confirmDelete()}
                className="flex-1 rounded-xl bg-rose-600 py-2 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
              >
                Confirm delete
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
