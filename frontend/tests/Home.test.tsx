import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Home } from '../src/pages/Home';
import { api } from '../src/api/client';
import type { EventItem } from '../src/types';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 2, name: 'Demo Guest', email: 'guest@eventhub.com', role: 'user' },
    loading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn()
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

describe('Home dashboard', () => {
  const upcomingEvent: EventItem = {
    id: 1,
    eventCode: 'JAZZ-041',
    name: 'Moonlight Jazz Night',
    venue: 'Blue Note Hall',
    category: 'concert',
    startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 45,
    seatsAvailable: 12
  };

  it('loads upcoming events, filters via search, clears filters, and books tickets', async () => {
    const user = userEvent.setup();
    vi.mocked(api.events).mockResolvedValue({ events: [upcomingEvent] });
    vi.mocked(api.searchEvents).mockResolvedValue({ events: [upcomingEvent] });
    vi.mocked(api.book).mockResolvedValue({
      booking: {
        id: 99,
        userId: 2,
        eventId: 1,
        tickets: 2,
        totalPrice: 90,
        status: 'confirmed',
        bookedAt: new Date().toISOString(),
        eventName: upcomingEvent.name,
        eventCode: upcomingEvent.eventCode,
        venue: upcomingEvent.venue,
        startsAt: upcomingEvent.startsAt
      }
    });

    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Home />
      </MemoryRouter>
    );

    await waitFor(() =>
      expect(screen.getAllByText('Moonlight Jazz Night').length).toBeGreaterThanOrEqual(1)
    );

    await user.type(screen.getByLabelText('Event name'), 'Jazz');
    await user.click(screen.getByRole('button', { name: /search/i }));
    await waitFor(() =>
      expect(api.searchEvents).toHaveBeenCalledWith(expect.objectContaining({ name: 'Jazz' }))
    );

    await user.click(screen.getByRole('button', { name: 'Book' }));
    await user.click(screen.getByRole('button', { name: 'Increase tickets' }));
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }));

    await waitFor(() => expect(api.book).toHaveBeenCalledWith(1, 2));
    await waitFor(() => expect(screen.getByText(/Booked 2 ticket\(s\)/i)).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByLabelText('Event name')).toHaveValue('');
  });
});
