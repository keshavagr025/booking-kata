import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, MapPin, Radio, RotateCcw, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { EventCard } from '../components/EventCard';
import { BookModal } from '../components/BookModal';
import { HeroTicket3D } from '../components/HeroTicket3D';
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
  const [showAdvanced, setShowAdvanced] = useState(false);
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

  const advancedCount = [filters.dateFrom, filters.dateTo, filters.minPrice, filters.maxPrice].filter(Boolean).length;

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
      {/* Editorial Hero Banner */}
      <div className="relative mb-6 overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 left-1/3 h-48 w-48 rounded-full bg-rose-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <Radio size={12} className={status === 'live' ? 'animate-pulse' : ''} />
              {status === 'live' ? 'Live seat inventory synced' : 'EventHub Box Office'}
            </span>
            <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Discover live events near you
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-600 sm:text-base">
              Book concerts, conferences, sports, and theatre in seconds with real-time seat updates and instant confirmation.
            </p>
          </div>

          <div className="flex flex-col items-center gap-4 lg:flex-row">
            <div className="hidden xl:block">
              <HeroTicket3D
                title="LIVE PASS"
                subtitle="3D Verified Entry"
                seatsCount={stats.totalSeats}
                live={status === 'live'}
              />
            </div>

            <div className="grid w-full grid-cols-3 gap-3 sm:min-w-[310px] lg:w-auto">
              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3.5 text-center">
                <p className="font-display text-2xl font-extrabold text-slate-900">{stats.total}</p>
                <p className="text-[11px] font-medium text-slate-500">Events</p>
              </div>
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-center">
                <p className="font-display text-2xl font-extrabold text-indigo-600">{stats.availableCount}</p>
                <p className="text-[11px] font-medium text-indigo-700/80">On sale</p>
              </div>
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3.5 text-center">
                <p className="font-display text-2xl font-extrabold text-emerald-600">{stats.totalSeats}</p>
                <p className="text-[11px] font-medium text-emerald-700/80">Open seats</p>
              </div>
            </div>
          </div>
        </div>

        {/* Unified Pill Search Bar */}
        <form onSubmit={onSearch} className="relative mt-6">
          <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-2 shadow-inner sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200/70">
              <Search size={16} className="shrink-0 text-slate-400" />
              <input
                aria-label="Event name"
                placeholder="Search events by name..."
                value={filters.name}
                onChange={(change) => setFilters({ ...filters, name: change.target.value })}
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-1 items-center gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200/70">
              <MapPin size={16} className="shrink-0 text-rose-400" />
              <input
                aria-label="Venue"
                placeholder="Any venue"
                value={filters.venue}
                onChange={(change) => setFilters({ ...filters, venue: change.target.value })}
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <select
              aria-label="Category"
              value={filters.category}
              onChange={(change) => setFilters({ ...filters, category: change.target.value })}
              className="rounded-xl bg-white px-3 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-200/70 focus:outline-none"
            >
              <option value="">All categories</option>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
              <option value="workshop">Workshop</option>
            </select>

            <div className="flex items-center gap-1.5">
              <button
                type="submit"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 sm:flex-initial"
              >
                <Search size={15} /> Search
              </button>
              <button
                type="button"
                onClick={() => setShowAdvanced((open) => !open)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  showAdvanced || advancedCount > 0
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal size={14} />
                Filters{advancedCount > 0 ? ` (${advancedCount})` : ''}
                {showAdvanced ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
              <button
                type="button"
                onClick={() => void onReset()}
                aria-label="Clear filters"
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw size={13} /> Clear
              </button>
            </div>
          </div>

          {showAdvanced && (
            <div className="mt-3 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 md:grid-cols-4">
              <label className="block text-xs font-medium text-slate-600">
                From date
                <input
                  aria-label="From date"
                  type="datetime-local"
                  value={filters.dateFrom}
                  onChange={(change) => setFilters({ ...filters, dateFrom: change.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                />
              </label>
              <label className="block text-xs font-medium text-slate-600">
                To date
                <input
                  aria-label="To date"
                  type="datetime-local"
                  value={filters.dateTo}
                  onChange={(change) => setFilters({ ...filters, dateTo: change.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                />
              </label>
              <label className="block text-xs font-medium text-slate-600">
                Min price
                <input
                  aria-label="Min price"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="0"
                  value={filters.minPrice}
                  onChange={(change) => setFilters({ ...filters, minPrice: change.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                />
              </label>
              <label className="block text-xs font-medium text-slate-600">
                Max price
                <input
                  aria-label="Max price"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="Any"
                  value={filters.maxPrice}
                  onChange={(change) => setFilters({ ...filters, maxPrice: change.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900"
                />
              </label>
            </div>
          )}
        </form>

        {/* Category Pills + Past Toggle */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {QUICK_CATEGORIES.map((cat) => {
              const active = filters.category === cat.value;
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => void onQuickCategory(cat.value)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={includePast}
              onChange={(change) => void onTogglePast(change.target.checked)}
              className="h-3.5 w-3.5 rounded accent-indigo-600"
            />
            Include past events
          </label>
        </div>
      </div>

      {error && (
        <p className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </p>
      )}
      {notice && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <span className="inline-flex items-center gap-2">
            <Sparkles size={16} className="text-emerald-600" /> {notice}
          </span>
          <Link to="/bookings" className="font-bold underline hover:text-emerald-950">
            View My Bookings
          </Link>
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((slot) => (
            <div key={slot} className="h-96 animate-pulse rounded-3xl border border-slate-200 bg-white/70" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-14 text-center">
          <p className="font-display text-lg font-bold text-slate-800">No events found</p>
          <p className="mt-1 text-sm text-slate-500">No events match those filters. Try clearing or broadening your search.</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
