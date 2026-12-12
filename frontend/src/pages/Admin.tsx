import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Download, LayoutGrid, Pencil, PlusCircle, Table2, Trash2 } from 'lucide-react';
import { api } from '../api/client';
import { EventCard } from '../components/EventCard';
import { BookModal } from '../components/BookModal';
import { useRealtime } from '../context/RealtimeContext';
import type { EventCategory, EventItem } from '../types';
import { formatDateTime, formatMoney } from '../utils/eventStatus';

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
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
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
    const potentialRevenue = events.reduce((sum, e) => sum + e.seatsAvailable * e.ticketPrice, 0);
    return { total: events.length, upcoming, soldOut, totalSeats, potentialRevenue };
  }, [events, now]);

  function toLocalInput(iso: string): string {
    const date = new Date(iso);
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function startEdit(item: EventItem) {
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
  }

  function exportCsv() {
    const rows = [
      ['ID', 'Event Code', 'Name', 'Venue', 'Category', 'Starts At', 'Ticket Price', 'Seats Available'],
      ...events.map((e) => [
        e.id,
        e.eventCode,
        `"${e.name.replace(/"/g, '""')}"`,
        `"${e.venue.replace(/"/g, '""')}"`,
        e.category,
        e.startsAt,
        e.ticketPrice,
        e.seatsAvailable
      ])
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eventhub-inventory.csv';
    a.click();
    URL.revokeObjectURL(url);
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
      <div className="mb-6 flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Operations</p>
          <h1 className="font-display mt-1 text-3xl font-extrabold text-slate-900">Admin console</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, update, and delete events, inspect live inventory analytics, and export CSV reports.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          <div className="rounded-2xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-center">
            <p className="font-display text-lg font-extrabold text-slate-900">{summary.total}</p>
            <p className="text-[11px] font-medium text-slate-500">Total</p>
          </div>
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 px-3 py-2.5 text-center">
            <p className="font-display text-lg font-extrabold text-indigo-600">{summary.upcoming}</p>
            <p className="text-[11px] font-medium text-indigo-700/80">Upcoming</p>
          </div>
          <div className="rounded-2xl border border-rose-100 bg-rose-50/70 px-3 py-2.5 text-center">
            <p className="font-display text-lg font-extrabold text-rose-600">{summary.soldOut}</p>
            <p className="text-[11px] font-medium text-rose-700/80">Sold out</p>
          </div>
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 px-3 py-2.5 text-center">
            <p className="font-display text-lg font-extrabold text-emerald-600">{summary.totalSeats}</p>
            <p className="text-[11px] font-medium text-emerald-700/80">Open seats</p>
          </div>
          <div className="col-span-2 rounded-2xl border border-amber-100 bg-amber-50/70 px-3 py-2.5 text-center sm:col-span-1">
            <p className="font-display text-lg font-extrabold text-amber-700">
              {formatMoney(summary.potentialRevenue)}
            </p>
            <p className="text-[11px] font-medium text-amber-800/80">Remaining cap</p>
          </div>
        </div>
      </div>

      {error && (
        <p className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </p>
      )}
      {message && (
        <p className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {message}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[360px_1fr] lg:items-start">
        {/* Sticky Left Event Editor */}
        <form
          onSubmit={onSubmit}
          className="space-y-3.5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-24"
        >
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {editingId !== null ? 'Edit event' : 'Create new event'}
            </h2>
            <p className="text-xs text-slate-500">All fields sync instantaneously to guests.</p>
          </div>

          <label className="block text-xs font-semibold text-slate-700">
            Event code
            <input
              required
              aria-label="Event code"
              placeholder="e.g. JAZZ-2026"
              value={form.eventCode}
              onChange={(change) => setForm({ ...form, eventCode: change.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Event name
            <input
              required
              aria-label="Event name"
              placeholder="Event title"
              value={form.name}
              onChange={(change) => setForm({ ...form, name: change.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Venue
            <input
              required
              aria-label="Venue"
              placeholder="Venue name"
              value={form.venue}
              onChange={(change) => setForm({ ...form, venue: change.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Category
            <select
              aria-label="Category"
              value={form.category}
              onChange={(change) => setForm({ ...form, category: change.target.value as EventCategory })}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
              <option value="workshop">Workshop</option>
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Date &amp; time
            <input
              required
              aria-label="Date and time"
              type="datetime-local"
              value={form.startsAt}
              onChange={(change) => setForm({ ...form, startsAt: change.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-slate-700">
              Ticket price ($)
              <input
                required
                aria-label="Ticket price"
                type="number"
                min={0}
                step="0.01"
                value={form.ticketPrice}
                onChange={(change) => setForm({ ...form, ticketPrice: Number(change.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-700">
              Seats available
              <input
                required
                aria-label="Seats available"
                type="number"
                min={0}
                step={1}
                value={form.seatsAvailable}
                onChange={(change) => setForm({ ...form, seatsAvailable: Number(change.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </label>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="submit"
              disabled={busy}
              className="btn-3d flex-1 rounded-2xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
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
                className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>

        {/* Right Live Event Grid or Table */}
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'grid' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid size={13} /> Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Table2 size={13} /> Table
              </button>
            </div>

            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <Download size={13} /> Export CSV
            </button>
          </div>

          {viewMode === 'grid' ? (
            <div className="grid gap-5 sm:grid-cols-2">
              {events.map((eventItem) => (
                <EventCard
                  key={eventItem.id}
                  event={eventItem}
                  isAdmin
                  isRecentlyUpdated={recentUpdatedIds.has(eventItem.id)}
                  now={now}
                  onBook={(item) => setSelectedId(item.id)}
                  onEdit={startEdit}
                  onDelete={setDeleteTarget}
                  onAddSeats={(item) => {
                    setSeatTarget(item);
                    setSeatInput('50');
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Schedule</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Seats</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-bold text-indigo-700">{item.eventCode}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{item.name}</p>
                        <p className="text-slate-500">{item.venue}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{formatDateTime(item.startsAt)}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{formatMoney(item.ticketPrice)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold ${
                            item.seatsAvailable === 0
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {item.seatsAvailable}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="rounded-lg border border-slate-200 px-2 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSeatTarget(item);
                              setSeatInput('50');
                            }}
                            className="rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            <PlusCircle size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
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
          className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-seats-title"
        >
          <form
            onSubmit={confirmAddSeats}
            className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <h2 id="add-seats-title" className="font-display text-lg font-bold text-slate-900">
              Add seats
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {seatTarget.name} (currently {seatTarget.seatsAvailable} left)
            </p>
            <label className="mt-4 block text-xs font-semibold text-slate-700">
              Seats to add
              <input
                type="number"
                min={1}
                step={1}
                required
                value={seatInput}
                onChange={(change) => setSeatInput(change.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </label>
            <div className="mt-3 flex gap-2">
              {['10', '25', '50', '100'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSeatInput(preset)}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  +{preset}
                </button>
              ))}
            </div>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setSeatTarget(null)}
                className="flex-1 rounded-2xl border border-slate-200 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="flex-1 rounded-2xl bg-indigo-600 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
              >
                Add seats
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-event-title"
        >
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 id="delete-event-title" className="font-display text-lg font-bold text-slate-900">
              Delete event?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete <span className="font-semibold text-slate-900">{deleteTarget.name}</span> (
              {deleteTarget.eventCode})?
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 rounded-2xl border border-slate-200 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void confirmDelete()}
                className="flex-1 rounded-2xl bg-rose-600 py-2 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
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
