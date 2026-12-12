import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MyBookings } from '../src/pages/MyBookings';
import { api } from '../src/api/client';
import type { BookingItem } from '../src/types';

vi.mock('../src/api/client', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client')>('../src/api/client');
  return {
    ...actual,
    api: {
      ...actual.api,
      myBookings: vi.fn(),
      cancelBooking: vi.fn()
    }
  };
});

describe('MyBookings page', () => {
  const future = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
  const past = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

  const initialBookings: BookingItem[] = [
    {
      id: 1,
      userId: 2,
      eventId: 10,
      tickets: 2,
      totalPrice: 90,
      status: 'confirmed',
      bookedAt: '2026-12-10T10:00:00.000Z',
      eventName: 'Moonlight Jazz Night',
      eventCode: 'JAZZ-041',
      venue: 'Blue Note Hall',
      category: 'concert',
      startsAt: future
    },
    {
      id: 2,
      userId: 2,
      eventId: 11,
      tickets: 1,
      totalPrice: 50,
      status: 'cancelled',
      bookedAt: '2026-12-09T10:00:00.000Z',
      eventName: 'Cancelled Show',
      eventCode: 'SHOW-01',
      venue: 'Grand Hall',
      category: 'theatre',
      startsAt: future
    },
    {
      id: 3,
      userId: 2,
      eventId: 12,
      tickets: 1,
      totalPrice: 40,
      status: 'confirmed',
      bookedAt: '2026-12-01T10:00:00.000Z',
      eventName: 'Past Match',
      eventCode: 'GAME-09',
      venue: 'Stadium',
      category: 'sports',
      startsAt: past
    }
  ];

  it('shows Cancel only on confirmed upcoming bookings and cancels cleanly', async () => {
    const user = userEvent.setup();
    vi.mocked(api.myBookings)
      .mockResolvedValueOnce({ bookings: initialBookings })
      .mockResolvedValueOnce({
        bookings: [{ ...initialBookings[0], status: 'cancelled' }, initialBookings[1], initialBookings[2]]
      });
    vi.mocked(api.cancelBooking).mockResolvedValue({ booking: { ...initialBookings[0], status: 'cancelled' } });

    render(<MyBookings />);

    await waitFor(() => expect(screen.getByText('Moonlight Jazz Night')).toBeInTheDocument());
    expect(screen.getAllByText(/Booked on:/i)).toHaveLength(3);

    const cancelButtons = screen.getAllByRole('button', { name: 'Cancel' });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    expect(api.cancelBooking).toHaveBeenCalledWith(1);
    await waitFor(() => expect(screen.getByText(/seats have been returned/i)).toBeInTheDocument());
  });
});
