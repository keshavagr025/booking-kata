import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Admin } from '../src/pages/Admin';
import { api } from '../src/api/client';
import type { EventItem } from '../src/types';

vi.mock('../src/api/client', async () => {
  const actual = await vi.importActual<typeof import('../src/api/client')>('../src/api/client');
  return {
    ...actual,
    api: {
      ...actual.api,
      events: vi.fn(),
      createEvent: vi.fn(),
      addSeats: vi.fn(),
      deleteEvent: vi.fn()
    }
  };
});

describe('Admin console', () => {
  const sampleEvent: EventItem = {
    id: 5,
    eventCode: 'TECH-202',
    name: 'Frontend Frontiers',
    venue: 'Innovation Center',
    category: 'conference',
    startsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 129,
    seatsAvailable: 80
  };

  it('creates an event, adds seats via modal, and deletes via confirmation modal', async () => {
    const user = userEvent.setup();
    vi.mocked(api.events).mockResolvedValue({ events: [sampleEvent] });
    vi.mocked(api.createEvent).mockResolvedValue({ event: sampleEvent });
    vi.mocked(api.addSeats).mockResolvedValue({ event: { ...sampleEvent, seatsAvailable: 130 } });
    vi.mocked(api.deleteEvent).mockResolvedValue(undefined);

    render(<Admin />);
    await waitFor(() => expect(screen.getByText('Frontend Frontiers')).toBeInTheDocument());

    await user.type(screen.getByLabelText('Event code'), 'WORK-101');
    await user.type(screen.getByLabelText('Event name'), 'AI Workshop');
    await user.type(screen.getByLabelText('Venue'), 'Lab 1');
    await user.selectOptions(screen.getByLabelText('Category'), 'workshop');
    await user.type(screen.getByLabelText('Date and time'), '2027-06-15T18:00');
    await user.click(screen.getByRole('button', { name: 'Add event' }));

    await waitFor(() =>
      expect(api.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: 'WORK-101',
          name: 'AI Workshop',
          venue: 'Lab 1',
          category: 'workshop'
        })
      )
    );

    await user.click(screen.getByRole('button', { name: 'Seats' }));
    await user.click(screen.getByRole('button', { name: '+25' }));
    await user.click(screen.getByRole('button', { name: 'Add seats' }));
    await waitFor(() => expect(api.addSeats).toHaveBeenCalledWith(5, 25));

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }));
    await waitFor(() => expect(api.deleteEvent).toHaveBeenCalledWith(5));

    await user.click(screen.getByRole('button', { name: /table/i }));
    expect(screen.getByRole('table')).toBeInTheDocument();
  });
});
