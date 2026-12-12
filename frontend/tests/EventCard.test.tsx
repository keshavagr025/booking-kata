import { render, screen } from '@testing-library/react';
import { EventCard } from '../src/components/EventCard';
import type { EventItem } from '../src/types';

const base: EventItem = {
  id: 1,
  eventCode: 'JAZZ-041',
  name: 'Moonlight Jazz Night',
  venue: 'Blue Note Hall',
  category: 'concert',
  startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPrice: 45,
  seatsAvailable: 12
};

describe('EventCard', () => {
  it('enables Book for an upcoming event with seats', () => {
    render(<EventCard event={base} onBook={() => undefined} />);
    expect(screen.getByRole('button', { name: 'Book' })).toBeEnabled();
  });

  it('disables Book when sold out', () => {
    render(<EventCard event={{ ...base, seatsAvailable: 0 }} onBook={() => undefined} />);
    expect(screen.getByRole('button', { name: 'Book' })).toBeDisabled();
    expect(screen.getByText(/sold out/i)).toBeInTheDocument();
  });

  it('disables Book when the event has already started', () => {
    render(
      <EventCard
        event={{ ...base, startsAt: new Date(Date.now() - 60_000).toISOString() }}
        onBook={() => undefined}
      />
    );
    expect(screen.getByRole('button', { name: 'Book' })).toBeDisabled();
  });
});
