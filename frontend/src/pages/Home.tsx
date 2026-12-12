import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Search } from 'lucide-react';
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
  const [filters, setFilters] = useState<EventSearchParams>(emptyFilters);
  const [activeFilters, setActiveFilters] = useState<EventSearchParams>(emptyFilters);
  const [includePast, setIncludePast] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState<EventItem | null>(null);

  const fetchEvents = useCallback(async (searchParams: EventSearchParams, showPast: boolean) => {
    const hasFilter = Object.values(searchParams).some((value) => Boolean(value));
    if (hasFilter) {
      const result = await api.searchEvents({
        ...searchParams,
        dateFrom: searchParams.dateFrom ? new Date(searchParams.dateFrom).toISOString() : '',
        dateTo: searchParams.dateTo ? new Date(searchParams.dateTo).toISOString() : ''
      });
      return showPast
        ? result.events
        : result.events.filter((item) => new Date(item.startsAt).getTime() > Date.now());
    }
    const result = await api.events(showPast);
    return result.events;
  }, []);

  const refreshCurrent = useCallback(
    async (searchParams = activeFilters, showPast = includePast) => {
      setLoading(true);
      setError('');
      try {
        const list = await fetchEvents(searchParams, showPast);
        setEvents(list);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load events.');
      } finally {
        setLoading(false);
      }
    },
    [activeFilters, fetchEvents, includePast]
  );

  useEffect(() => {
    void refreshCurrent(emptyFilters, false);
  }, [refreshCurrent]);

  async function onSearch(event: FormEvent) {
    event.preventDefault();
    setNotice('');
    setActiveFilters(filters);
    await refreshCurrent(filters, includePast);
  }

  async function onReset() {
    setFilters(emptyFilters);
    setActiveFilters(emptyFilters);
    setIncludePast(false);
    setNotice('');
    await refreshCurrent(emptyFilters, false);
  }

  async function onTogglePast(checked: boolean) {
    setIncludePast(checked);
    await refreshCurrent(activeFilters, checked);
  }

  return (
    <section>
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-amber-300">Discover Events</p>
          <h1 className="mt-1 text-3xl font-bold text-white sm:text-4xl">Find your next night out</h1>
          <p className="mt-2 max-w-2xl text-slate-400">
            Browse upcoming concerts, conferences, sports, and theatre—filter by date or price and reserve seats instantly.
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/10 bg-slate-900/70 px-4 py-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={includePast}
            onChange={(change) => void onTogglePast(change.target.checked)}
            className="h-4 w-4 rounded accent-violet-500"
          />
          Include past events
        </label>
      </div>

      <form onSubmit={onSearch} className="mb-8 grid gap-3 rounded-2xl border border-white/10 bg-slate-900/50 p-4 md:grid-cols-4">
        <label className="block text-xs text-slate-400">
          Event name
          <input
            aria-label="Event name"
            placeholder="Search by name"
            value={filters.name}
            onChange={(change) => setFilters({ ...filters, name: change.target.value })}
            className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        </label>
        <label className="block text-xs text-slate-400">
          Venue
          <input
            aria-label="Venue"
            placeholder="Search by venue"
            value={filters.venue}
            onChange={(change) => setFilters({ ...filters, venue: change.target.value })}
            className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        </label>
        <label className="block text-xs text-slate-400">
          Category
          <select
            aria-label="Category"
            value={filters.category}
            onChange={(change) => setFilters({ ...filters, category: change.target.value })}
            className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
          >
            <option value="">All categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
            <option value="workshop">Workshop</option>
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-2 text-sm font-medium text-white hover:bg-violet-400"
          >
            <Search size={16} /> Search
          </button>
          <button
            type="button"
            onClick={() => void onReset()}
            aria-label="Clear filters"
            className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/5"
          >
            <RotateCcw size={15} /> Clear
          </button>
        </div>

        <label className="block text-xs text-slate-400">
          From date
          <input
            aria-label="From date"
            type="datetime-local"
            value={filters.dateFrom}
            onChange={(change) => setFilters({ ...filters, dateFrom: change.target.value })}
            className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        </label>
        <label className="block text-xs text-slate-400">
          To date
          <input
            aria-label="To date"
            type="datetime-local"
            value={filters.dateTo}
            onChange={(change) => setFilters({ ...filters, dateTo: change.target.value })}
            className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        </label>
        <label className="block text-xs text-slate-400">
          Min price
          <input
            aria-label="Min price"
            type="number"
            min={0}
            step="0.01"
            placeholder="0"
            value={filters.minPrice}
            onChange={(change) => setFilters({ ...filters, minPrice: change.target.value })}
            className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        </label>
        <label className="block text-xs text-slate-400">
          Max price
          <input
            aria-label="Max price"
            type="number"
            min={0}
            step="0.01"
            placeholder="Any"
            value={filters.maxPrice}
            onChange={(change) => setFilters({ ...filters, maxPrice: change.target.value })}
            className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        </label>
      </form>

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}
      {notice && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          <span>{notice}</span>
          <Link to="/bookings" className="font-semibold underline hover:text-white">
            View My Bookings
          </Link>
        </div>
      )}

      {loading ? (
        <p className="rounded-2xl border border-white/10 p-10 text-center text-slate-400">Loading events…</p>
      ) : events.length === 0 ? (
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
            setNotice(`Booked ${tickets} ticket(s) for ${selected.name}.`);
            await refreshCurrent(activeFilters, includePast);
          }}
        />
      )}
    </section>
  );
}
