import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Home } from '../src/pages/Home';
import { EventCard } from '../src/components/EventCard';
import { api } from '../src/api/client';
import type { EventItem, RealtimeEventPayload } from '../src/types';

const listeners = new Set<(payload: RealtimeEventPayload) => void>();

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 2, name: 'Demo Guest', email: 'guest@eventhub.com', role: 'user' },
    loading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn()
  })
}));

vi.mock('../src/context/RealtimeContext', () => ({
  useRealtime: () => ({
    status: 'live' as const,
    now: new Date(),
    lastUpdateAt: null,
    recentUpdatedIds: new Set<number>(),
    subscribe: (fn: (payload: RealtimeEventPayload) => void) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    }
  })
}));

vi.mock('../src/api/client', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client')>('../src/api/client');
  return {
    ...actual,
    api: {
      ...actual.api,
      events: vi.fn(),
      searchEvents: vi.fn(),
      book: vi.fn()
    }
  };
});

describe('Real-time UI updates', () => {
  const eventOne: EventItem = {
    id: 1,
    eventCode: 'LIVE-001',
    name: 'Midnight Synth Live',
    venue: 'Neon Arena',
    category: 'concert',
    startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 60,
    seatsAvailable: 15
  };

  beforeEach(() => {
    listeners.clear();
    vi.clearAllMocks();
  });

  it('updates seat inventory in real time on dashboard and inside open BookModal', async () => {
    const user = userEvent.setup();
    vi.mocked(api.events).mockResolvedValue({ events: [eventOne] });

    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Home />
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getAllByText('15 seats left').length).toBeGreaterThanOrEqual(1));

    await user.click(screen.getByRole('button', { name: 'Book' }));
    expect(screen.getByText(/15 seats available/i)).toBeInTheDocument();

    // Simulate another user booking all remaining seats via SSE push
    act(() => {
      listeners.forEach((fn) =>
        fn({
          type: 'seats_updated',
          eventId: 1,
          event: { ...eventOne, seatsAvailable: 0 },
          timestamp: new Date().toISOString()
        })
      );
    });

    await waitFor(() => expect(screen.getAllByText('0 seats left').length).toBeGreaterThanOrEqual(1));
    expect(screen.getByText(/This event just sold out/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm booking' })).toBeDisabled();
  });

  it('removes deleted event in real time when event_deleted arrives', async () => {
    vi.mocked(api.events).mockResolvedValue({ events: [eventOne] });

    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Home />
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getAllByText('Midnight Synth Live').length).toBeGreaterThanOrEqual(1));

    act(() => {
      listeners.forEach((fn) =>
        fn({
          type: 'event_deleted',
          eventId: 1,
          timestamp: new Date().toISOString()
        })
      );
    });

    await waitFor(() => expect(screen.queryByText('Midnight Synth Live')).not.toBeInTheDocument());
  });

  it('automatically disables Book button when live clock passes event start time', () => {
    const startsAt = '2026-12-12T20:00:00.000Z';
    const { rerender } = render(
      <EventCard
        event={{ ...eventOne, startsAt }}
        now={new Date('2026-12-12T19:55:00.000Z')}
        onBook={() => undefined}
      />
    );
    expect(screen.getByRole('button', { name: 'Book' })).toBeEnabled();

    rerender(
      <EventCard
        event={{ ...eventOne, startsAt }}
        now={new Date('2026-12-12T20:01:00.000Z')}
        onBook={() => undefined}
      />
    );
    expect(screen.getByRole('button', { name: 'Book' })).toBeDisabled();
  });
});
