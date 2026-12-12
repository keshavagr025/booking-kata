import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HeroTicket3D } from '../src/components/HeroTicket3D';
import { TicketPass3D } from '../src/components/TicketPass3D';
import { Tilt3D } from '../src/components/Tilt3D';
import type { BookingItem } from '../src/types';

describe('3D UI components', () => {
  const sampleBooking: BookingItem = {
    id: 7,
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
    startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  };

  it('flips TicketPass3D between front summary and back 3D QR pass', async () => {
    const user = userEvent.setup();
    render(
      <TicketPass3D booking={sampleBooking} now={new Date()} busy={false} onCancel={() => undefined} />
    );

    const flipBtn = screen.getByRole('button', { name: /show 3d qr pass/i });
    await user.click(flipBtn);

    expect(screen.getByText(/PASS #0007 · JAZZ-041/i)).toBeVisible();
    await user.click(screen.getByRole('button', { name: /flip back/i }));
    expect(screen.getByRole('button', { name: /show 3d qr pass/i })).toBeInTheDocument();
  });

  it('renders HeroTicket3D and Tilt3D and handles pointer interactions', () => {
    render(
      <div>
        <HeroTicket3D title="LIVE PASS" subtitle="3D Verified Entry" seatsCount={42} live />
        <Tilt3D>
          <div>Tilted Content</div>
        </Tilt3D>
      </div>
    );

    const pass = screen.getByTestId('hero-ticket-3d');
    fireEvent.mouseMove(pass, { clientX: 120, clientY: 60 });
    fireEvent.mouseLeave(pass);
    expect(screen.getByText('42 live')).toBeInTheDocument();
    expect(screen.getByText('Tilted Content')).toBeInTheDocument();
  });
});
