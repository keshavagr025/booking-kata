import { FormEvent, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '../api/client';
import { EventCard } from '../components/EventCard';
import { BookModal } from '../components/BookModal';
import { useAuth } from '../context/AuthContext';
import type { EventItem, EventSearchParams } from '../types';

const emptyFilters: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: ''
};

export function Home() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState(emptyFilters);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<EventItem | null>(null);

  async function loadUpcoming() {
    const result = await api.events();
    setEvents(result.events);
  }

  useEffect(() => {
    loadUpcoming().catch((err) => setError(err instanceof Error ? err.message : 'Failed to load events.'));
  }, []);

  async function onSearch(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
        const hasFilter = Object.values(filters).some((value) => value);
      const result = hasFilter
        ? await api.searchEvents({
            ...filters,
            dateFrom: filters.dateFrom ? new Date(filters.dateFrom).toISOString() : '',
            dateTo: filters.dateTo ? new Date(filters.dateTo).toISOString() : ''
          })
        : await api.events();
      setEvents(result.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed.');
    }
  }

  return (
    <section>
      <div className="mb-8">
        <p className="text-sm uppercase tracking-[0.2em] text-amber-300">Upcoming</p>
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Find your next night out</h1>
        <p className="mt-2 max-w-2xl text-slate-400">
          Search by name, venue, category, date or price, then book seats in a few clicks.
        </p>
      </div>

      <form onSubmit={onSearch} className="mb-8 grid gap-3 rounded-2xl border border-white/10 bg-slate-900/50 p-4 md:grid-cols-4">
        <input
          placeholder="Name"
          value={filters.name}
          onChange={(change) => setFilters({ ...filters, name: change.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
        />
        <input
          placeholder="Venue"
          value={filters.venue}
          onChange={(change) => setFilters({ ...filters, venue: change.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
        />
        <select
          value={filters.category}
          onChange={(change) => setFilters({ ...filters, category: change.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
        >
          <option value="">All categories</option>
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
        </select>
        <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 font-medium hover:bg-white/15">
          <Search size={16} /> Search
        </button>
        <input
          type="datetime-local"
          value={filters.dateFrom}
          onChange={(change) => setFilters({ ...filters, dateFrom: change.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
        />
        <input
          type="datetime-local"
          value={filters.dateTo}
          onChange={(change) => setFilters({ ...filters, dateTo: change.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
        />
        <input
          type="number"
          min={0}
          placeholder="Min price"
          value={filters.minPrice}
          onChange={(change) => setFilters({ ...filters, minPrice: change.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
        />
        <input
          type="number"
          min={0}
          placeholder="Max price"
          value={filters.maxPrice}
          onChange={(change) => setFilters({ ...filters, maxPrice: change.target.value })}
          className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2"
        />
      </form>

      {error && <p className="mb-4 text-rose-400">{error}</p>}

      {events.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-slate-400">
          No events match those filters.
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((eventItem) => (
            <EventCard
              key={eventItem.id}
              event={eventItem}
              isAdmin={user?.role === 'admin'}
              onBook={setSelected}
            />
          ))}
        </div>
      )}

      {selected && (
        <BookModal
          event={selected}
          onClose={() => setSelected(null)}
          onConfirm={async (tickets) => {
            await api.book(selected.id, tickets);
            await loadUpcoming();
          }}
        />
      )}
    </section>
  );
}
