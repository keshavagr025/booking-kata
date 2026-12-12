import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  MapPin,
  Radio,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Ticket
} from 'lucide-react';
import { api } from '../api/client';
import { EventCard } from '../components/EventCard';
import { BookModal } from '../components/BookModal';
import { Tilt3D } from '../components/Tilt3D';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import type { EventItem, EventSearchParams } from '../types';
import { formatCountdown, formatDateTime, formatMoney, getCategoryCover } from '../utils/eventStatus';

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

  const featuredEvent = useMemo(
    () =>
      events.find((item) => item.seatsAvailable > 0 && new Date(item.startsAt) > now) ??
      events[0] ??
      null,
    [events, now]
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
      {/* Cinematic Dark Stage Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-slate-950 px-6 pb-14 pt-8 text-white shadow-2xl sm:px-10 sm:pt-10">
        {/* Stage Spotlight Accents */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-indigo-600/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 top-0 h-80 w-80 rounded-full bg-rose-500/20 blur-3xl"
        />

        <div className="relative grid gap-8 lg:grid-cols-[1.25fr_0.95fr] lg:items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Radio size={12} className={status === 'live' ? 'animate-pulse' : ''} />
              {status === 'live' ? 'Live sync active · Real-time seats' : 'EventHub Live Box Office'}
            </span>

            <h1 className="font-display mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
              Live events. Zero wait.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Reserve seats for concerts, conferences, sports, and theatre with atomic checkout, 3D venue seat previews, and instant digital passes.
            </p>

            {/* Compact Live Metrics */}
            <div className="mt-6 flex flex-wrap gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-2.5 backdrop-blur">
                <p className="font-display text-xl font-extrabold text-white">{stats.total}</p>
                <p className="text-[11px] text-slate-400">Events listed</p>
              </div>
              <div className="rounded-2xl border border-indigo-400/20 bg-indigo-500/10 px-4 py-2.5 backdrop-blur">
                <p className="font-display text-xl font-extrabold text-indigo-300">{stats.availableCount}</p>
                <p className="text-[11px] text-indigo-200/80">On sale now</p>
              </div>
              <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-2.5 backdrop-blur">
                <p className="font-display text-xl font-extrabold text-emerald-300">{stats.totalSeats}</p>
                <p className="text-[11px] text-emerald-200/80">Open seats</p>
              </div>
            </div>
          </div>

          {/* Right: Properly Proportioned Horizontal 3D Featured Spotlight Card */}
          {featuredEvent && (
            <Tilt3D maxTilt={7} className="w-full">
              <div
                className={`preserve-3d relative overflow-hidden rounded-3xl border border-white/20 bg-gradient-to-br ${getCategoryCover(
                  featuredEvent.category
                )} p-6 shadow-2xl`}
              >
                <div className="translate-z-10 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/30 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-200 backdrop-blur">
                    <Sparkles size={11} /> Featured Spotlight
                  </span>
                  <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-mono text-[11px] font-bold">
                    {featuredEvent.eventCode}
                  </span>
                </div>

                <div className="translate-z-20 mt-4">
                  <h2 className="font-display text-xl font-extrabold text-white sm:text-2xl">
                    {featuredEvent.name}
                  </h2>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-white/90">
                    <MapPin size={13} /> {featuredEvent.venue}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-white/80">
                    <Calendar size={13} /> {formatDateTime(featuredEvent.startsAt)} ·{' '}
                    <span className="font-semibold text-amber-200">{formatCountdown(featuredEvent.startsAt, now)}</span>
                  </p>
                </div>

                <div className="translate-z-10 mt-5 flex items-center justify-between border-t border-dashed border-white/25 pt-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-white/75">
                      {featuredEvent.seatsAvailable} seats left
                    </p>
                    <p className="font-display text-2xl font-extrabold">{formatMoney(featuredEvent.ticketPrice)}</p>
                  </div>
                  <button
                    type="button"
                    disabled={featuredEvent.seatsAvailable <= 0 || new Date(featuredEvent.startsAt) <= now}
                    onClick={() => setSelectedId(featuredEvent.id)}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-white px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Ticket size={14} /> Quick Book
                  </button>
                </div>
              </div>
            </Tilt3D>
          )}
        </div>
      </div>

      {/* Floating Search & Filter Dock */}
      <div className="relative z-10 mx-2 -mt-7 mb-7 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xl shadow-slate-900/5 sm:mx-6 sm:p-5">
        <form onSubmit={onSearch}>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 focus-within:border-indigo-500 focus-within:bg-white">
              <Search size={16} className="shrink-0 text-slate-400" />
              <input
                aria-label="Event name"
                placeholder="Search events by name..."
                value={filters.name}
                onChange={(change) => setFilters({ ...filters, name: change.target.value })}
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-1 items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 focus-within:border-indigo-500 focus-within:bg-white">
              <MapPin size={16} className="shrink-0 text-rose-500" />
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
              className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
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
                className="btn-3d inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 sm:flex-initial"
              >
                <Search size={15} /> Search
              </button>
              <button
                type="button"
                onClick={() => setShowAdvanced((open) => !open)}
                className={`inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold transition ${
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
                className="inline-flex items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw size={13} /> Clear
              </button>
            </div>
          </div>

          {showAdvanced && (
            <div className="mt-3 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 md:grid-cols-4">
              <label className="block text-xs font-semibold text-slate-600">
                From date
                <input
                  aria-label="From date"
                  type="datetime-local"
                  value={filters.dateFrom}
                  onChange={(change) => setFilters({ ...filters, dateFrom: change.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-600">
                To date
                <input
                  aria-label="To date"
                  type="datetime-local"
                  value={filters.dateTo}
                  onChange={(change) => setFilters({ ...filters, dateTo: change.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-600">
                Min price
                <input
                  aria-label="Min price"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="0"
                  value={filters.minPrice}
                  onChange={(change) => setFilters({ ...filters, minPrice: change.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-600">
                Max price
                <input
                  aria-label="Max price"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="Any"
                  value={filters.maxPrice}
                  onChange={(change) => setFilters({ ...filters, maxPrice: change.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                />
              </label>
            </div>
          )}
        </form>

        {/* Category Pills + Past Toggle */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_CATEGORIES.map((cat) => {
              const active = filters.category === cat.value;
              return (
                <button
                  key={cat.label}
                  type="button"
                  onClick={() => void onQuickCategory(cat.value)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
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
