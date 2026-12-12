import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookModal } from '../src/components/BookModal';
import type { EventItem } from '../src/types';

const sampleEvent: EventItem = {
  id: 10,
  eventCode: 'JAZZ-041',
  name: 'Moonlight Jazz Night',
  venue: 'Blue Note Hall',
  category: 'concert',
  startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 45,
  seatsAvailable: 4
};

describe('BookModal', () => {
  it('updates ticket count with stepper buttons and calculates total cleanly', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(<BookModal event={sampleEvent} onClose={onClose} onConfirm={onConfirm} />);

    expect(screen.getByTestId('booking-total')).toHaveTextContent('$45.00');
    await user.click(screen.getByRole('button', { name: 'Increase tickets' }));
    expect(screen.getByTestId('booking-total')).toHaveTextContent('$90.00');

    await user.click(screen.getByRole('button', { name: 'Confirm booking' }));
    expect(onConfirm).toHaveBeenCalledWith(2);
    expect(onClose).toHaveBeenCalled();
  });

  it('prevents NaN and disables confirmation for invalid or out-of-bounds quantities', async () => {
    const user = userEvent.setup();
    render(<BookModal event={sampleEvent} onClose={() => undefined} onConfirm={async () => undefined} />);

    const input = screen.getByLabelText(/number of tickets/i);
    await user.clear(input);
    expect(screen.getByTestId('booking-total')).toHaveTextContent('—');
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm booking' })).toBeDisabled();

    await user.type(input, '9');
    expect(screen.getByRole('button', { name: 'Confirm booking' })).toBeDisabled();
    expect(screen.getByText(/whole number from 1 to 4/i)).toBeInTheDocument();
  });

  it('syncs ticket count when clicking seats on the 3D venue seat map preview', async () => {
    const user = userEvent.setup();
    render(<BookModal event={sampleEvent} onClose={() => undefined} onConfirm={async () => undefined} />);

    await user.click(screen.getByRole('button', { name: 'Select 3 ticket(s)' }));
    expect(screen.getByLabelText(/number of tickets/i)).toHaveValue(3);
    expect(screen.getByTestId('booking-total')).toHaveTextContent('$135.00');
  });
});
