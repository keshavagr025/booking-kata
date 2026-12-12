import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Radio, RotateCcw, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { EventCard } from '../components/EventCard';
import { BookModal } from '../components/BookModal';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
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

const QUICK_CATEGORIES = [
  { label: 'All events', value: '' },
  { label: 'Concert', value: 'concert' },
  { label: 'Conference', value: 'conference' },
  { label: 'Sports', value: 'sports' },
  { label: 'Theatre', value: 'theatre' },
  { label: 'Workshop', value: 'workshop' }
];

export function Home() {
  const { user } = useAuth();
  const { status, now, recentUpdatedIds, subscribe } = useRealtime();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(emptyFilters);
  const [activeFilters, setActiveFilters] = useState<EventSearchParams>(emptyFilters);
  const [includePast, setIncludePast] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const activeFiltersRef = useRef(activeFilters);
  activeFiltersRef.current = activeFilters;
  const includePastRef = useRef(includePast);
  includePastRef.current = includePast;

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

  // Real-time SSE updates without page refresh
  useEffect(() => {
    return subscribe((payload) => {
      if (payload.type === 'event_deleted') {
        setEvents((prev) => prev.filter((item) => item.id !== payload.eventId));
        return;
      }

      if ((payload.type === 'event_updated' || payload.type === 'seats_updated') && payload.event) {
        const updatedEvent = payload.event;
        setEvents((prev) => {
          const exists = prev.some((item) => item.id === updatedEvent.id);
          if (!exists) return prev;
          return prev.map((item) => (item.id === updatedEvent.id ? updatedEvent : item));
        });
        return;
      }

      if (payload.type === 'event_created') {
        void fetchEvents(activeFiltersRef.current, includePastRef.current)
          .then(setEvents)
          .catch(() => undefined);
      }
    });
  }, [fetchEvents, subscribe]);

  const selectedEvent = useMemo(
    () => (selectedId === null ? null : events.find((item) => item.id === selectedId) ?? null),
    [events, selectedId]
  );

  const stats = useMemo(() => {
    const totalSeats = events.reduce((sum, item) => sum + item.seatsAvailable, 0);
    const availableCount = events.filter((item) => item.seatsAvailable > 0 && new Date(item.startsAt) > now).length;
    return { total: events.length, totalSeats, availableCount };
  }, [events, now]);

  async function onSearch(event: FormEvent) {
    event.preventDefault();
    setNotice('');
    setActiveFilters(filters);
    await refreshCurrent(filters, includePast);
  }

  async function onQuickCategory(category: string) {
    const nextFilters = { ...filters, category };
    setFilters(nextFilters);
    setActiveFilters(nextFilters);
    setNotice('');
    await refreshCurrent(nextFilters, includePast);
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
      <div className="relative mb-8 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900/90 via-slate-900/75 to-indigo-950/60 p-6 shadow-2xl sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <Radio size={12} className={status === 'live' ? 'animate-pulse' : ''} />
              {status === 'live' ? 'Real-time live seat inventory' : 'EventHub Live Box Office'}
            </div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Discover &amp; book live experiences
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
              Browse upcoming concerts, conferences, sports, and theatre. Seat counts and event status update automatically in real time.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:min-w-[320px]">
            <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-3.5 text-center">
              <p className="text-xl font-bold text-white">{stats.total}</p>
              <p className="text-[11px] text-slate-400">Events shown</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-3.5 text-center">
              <p className="text-xl font-bold text-cyan-300">{stats.availableCount}</p>
              <p className="text-[11px] text-slate-400">Open for booking</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-3.5 text-center">
              <p className="text-xl font-bold text-emerald-300">{stats.totalSeats}</p>
              <p className="text-[11px] text-slate-400">Seats live</p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
          <div className="flex flex-wrap gap-2">
            {QUICK_CATEGORIES.map((cat) => {
              const active = filters.category === cat.value;
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => void onQuickCategory(cat.value)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-gradient-to-r from-violet-500 to-indigo-500 text-white shadow-md shadow-violet-500/25'
                      : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/10 bg-slate-950/70 px-3.5 py-1.5 text-xs font-medium text-slate-300">
            <input
              type="checkbox"
              checked={includePast}
              onChange={(change) => void onTogglePast(change.target.checked)}
              className="h-3.5 w-3.5 rounded accent-violet-500"
            />
            Include past events
          </label>
        </div>
      </div>

      <form
        onSubmit={onSearch}
        className="mb-8 rounded-2xl border border-white/10 bg-slate-900/60 p-4 shadow-lg backdrop-blur-sm"
      >
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          <SlidersHorizontal size={13} className="text-violet-400" />
          Search &amp; Filters
        </div>
        <div className="grid gap-3 md:grid-cols-4">
          <label className="block text-xs text-slate-400">
            Event name
            <input
              aria-label="Event name"
              placeholder="Search by name"
              value={filters.name}
              onChange={(change) => setFilters({ ...filters, name: change.target.value })}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500"
            />
          </label>
          <label className="block text-xs text-slate-400">
            Venue
            <input
              aria-label="Venue"
              placeholder="Search by venue"
              value={filters.venue}
              onChange={(change) => setFilters({ ...filters, venue: change.target.value })}
              className="mt-1 w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-500"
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
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:from-violet-400 hover:to-indigo-400"
            >
              <Search size={15} /> Search
            </button>
            <button
              type="button"
              onClick={() => void onReset()}
              aria-label="Clear filters"
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-slate-300 hover:bg-white/10"
            >
              <RotateCcw size={14} /> Clear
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
        </div>
      </form>

      {error && <p className="mb-4 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</p>}
      {notice && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          <span className="inline-flex items-center gap-2">
            <Sparkles size={15} /> {notice}
          </span>
          <Link to="/bookings" className="font-semibold underline hover:text-white">
            View My Bookings
          </Link>
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((slot) => (
            <div key={slot} className="h-72 animate-pulse rounded-2xl border border-white/10 bg-slate-900/50" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/10 p-12 text-center text-slate-400">
          No events match those filters.
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((eventItem) => (
            <EventCard
              key={eventItem.id}
              event={eventItem}
              isAdmin={user?.role === 'admin'}
              isRecentlyUpdated={recentUpdatedIds.has(eventItem.id)}
              now={now}
              onBook={(item) => setSelectedId(item.id)}
            />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookModal
          event={selectedEvent}
          onClose={() => setSelectedId(null)}
          onConfirm={async (tickets) => {
            await api.book(selectedEvent.id, tickets);
            setNotice(`Booked ${tickets} ticket(s) for ${selectedEvent.name}.`);
            await refreshCurrent(activeFilters, includePast);
          }}
        />
      )}
    </section>
  );
}
