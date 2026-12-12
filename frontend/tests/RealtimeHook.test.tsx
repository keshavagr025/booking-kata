import { act, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Layout } from '../src/components/Layout';
import { RealtimeProvider } from '../src/context/RealtimeContext';
import { setToken } from '../src/api/client';

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 2, name: 'Demo Guest', email: 'guest@eventhub.com', role: 'user' },
    loading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn()
  })
}));

describe('Layout and SSE stream hook', () => {
  afterEach(() => {
    setToken(null);
    vi.unstubAllGlobals();
  });

  it('connects to /api/events/stream and renders Live sync indicator', async () => {
    setToken('test-jwt-token');
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(': connected\n\n'));
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: 'seats_updated', eventId: 1, timestamp: new Date().toISOString() })}\n\n`
          )
        );
      }
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } }))
    );

    await act(async () => {
      render(
        <RealtimeProvider>
          <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <Layout />
          </MemoryRouter>
        </RealtimeProvider>
      );
    });

    await waitFor(() => expect(screen.getByText('Live sync')).toBeInTheDocument());
  });
});
