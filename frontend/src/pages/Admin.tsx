import { FormEvent, useEffect, useState } from 'react';
import { api } from '../api/client';
import { EventCard } from '../components/EventCard';
import { BookModal } from '../components/BookModal';
import type { EventItem } from '../types';

const emptyForm = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  startsAt: '',
  ticketPrice: 25,
  seatsAvailable: 50
};

export function Admin() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [selected, setSelected] = useState<EventItem | null>(null);

  async function load() {
    const result = await api.events();
    setEvents(result.events);
  }

  useEffect(() => {
    load().catch((err) => setError(err instanceof Error ? err.message : 'Failed to load events.'));
  }, []);

  function toLocalInput(iso: string): string {
    const date = new Date(iso);
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const payload = {
        ...form,
        startsAt: new Date(form.startsAt).toISOString(),
        ticketPrice: Number(form.ticketPrice),
        seatsAvailable: Number(form.seatsAvailable)
      };
      if (editingId) {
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
    }
  }

  async function onDelete(eventItem: EventItem) {
    if (!window.confirm(`Delete ${eventItem.name}?`)) return;
    setError('');
    try {
      await api.deleteEvent(eventItem.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  async function onAddSeats(eventItem: EventItem) {
    const raw = window.prompt('How many seats should we add?', '50');
    if (!raw) return;
    setError('');
    try {
      await api.addSeats(eventItem.id, Number(raw));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add seats.');
    }
  }

  return (
    <section>
      <h1 className="text-3xl font-bold">Admin console</h1>
      <p className="mt-2 text-slate-400">Create, update and delete events, or add extra seats.</p>

      <form onSubmit={onSubmit} className="mt-6 grid gap-3 rounded-2xl border border-white/10 bg-slate-900/50 p-5 md:grid-cols-2">
        <input
          required
          placeholder="Event code"
          value={form.eventCode}
          onChange={(change) => setForm({ ...form, eventCode: change.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
        />
        <input
          required
          placeholder="Name"
          value={form.name}
          onChange={(change) => setForm({ ...form, name: change.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
        />
        <input
          required
          placeholder="Venue"
          value={form.venue}
          onChange={(change) => setForm({ ...form, venue: change.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
        />
        <select
          value={form.category}
          onChange={(change) => setForm({ ...form, category: change.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
        >
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
        </select>
        <input
          required
          type="datetime-local"
          value={form.startsAt}
          onChange={(change) => setForm({ ...form, startsAt: change.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
        />
        <input
          required
          type="number"
          min={0}
          step="0.01"
          placeholder="Ticket price"
          value={form.ticketPrice}
          onChange={(change) => setForm({ ...form, ticketPrice: Number(change.target.value) })}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
        />
        <input
          required
          type="number"
          min={0}
          placeholder="Seats available"
          value={form.seatsAvailable}
          onChange={(change) => setForm({ ...form, seatsAvailable: Number(change.target.value) })}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
        />
        <div className="flex gap-3 md:col-span-2">
          <button type="submit" className="rounded-xl bg-violet-500 px-5 py-2 font-semibold hover:bg-violet-400">
            {editingId ? 'Update event' : 'Add event'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
              }}
              className="rounded-xl border border-white/10 px-5 py-2"
            >
              Cancel edit
            </button>
          )}
        </div>
      </form>

      {error && <p className="mt-4 text-rose-400">{error}</p>}
      {message && <p className="mt-4 text-emerald-300">{message}</p>}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((eventItem) => (
          <EventCard
            key={eventItem.id}
            event={eventItem}
            isAdmin
            onBook={setSelected}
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
            onDelete={onDelete}
            onAddSeats={onAddSeats}
          />
        ))}
      </div>

      {selected && (
        <BookModal
          event={selected}
          onClose={() => setSelected(null)}
          onConfirm={async (tickets) => {
            await api.book(selected.id, tickets);
            await load();
          }}
        />
      )}
    </section>
  );
}
