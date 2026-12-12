import type { Request, Response } from 'express';

export const OPENAPI_SPEC = {
  openapi: '3.0.3',
  info: {
    title: 'EventHub — Event Ticket Booking API',
    version: '1.0.0',
    description:
      'RESTful API with JWT authentication, role-based access control, atomic SQLite transactions, and real-time Server-Sent Events (SSE).'
  },
  paths: {
    '/api/health': { get: { summary: 'Health check', responses: { '200': { description: 'Service healthy' } } } },
    '/api/auth/register': { post: { summary: 'Register a new user', responses: { '201': { description: 'User created with JWT' } } } },
    '/api/auth/login': { post: { summary: 'Authenticate user', responses: { '200': { description: 'JWT issued' } } } },
    '/api/auth/me': { get: { summary: 'Get authenticated user profile', responses: { '200': { description: 'Current user' } } } },
    '/api/events': {
      get: { summary: 'List upcoming events (?includePast=true)', responses: { '200': { description: 'Event list' } } },
      post: { summary: 'Create event (Admin only)', responses: { '201': { description: 'Event created' } } }
    },
    '/api/events/stream': {
      get: { summary: 'Real-time Server-Sent Events (SSE) feed for live inventory updates', responses: { '200': { description: 'text/event-stream' } } }
    },
    '/api/events/search': {
      get: { summary: 'Search events by name, venue, category, date range, and price range', responses: { '200': { description: 'Matching events' } } }
    },
    '/api/events/{id}': {
      get: { summary: 'Get event by ID' },
      put: { summary: 'Update event (Admin only)' },
      delete: { summary: 'Delete event (Admin only)' }
    },
    '/api/events/{id}/book': { post: { summary: 'Book tickets atomically', responses: { '201': { description: 'Booking confirmed' } } } },
    '/api/events/{id}/add-seats': { post: { summary: 'Add seats to event (Admin only)', responses: { '200': { description: 'Seats updated' } } } },
    '/api/bookings/me': { get: { summary: 'List current user bookings', responses: { '200': { description: 'User bookings' } } } },
    '/api/bookings/{id}/cancel': { post: { summary: 'Cancel own booking before event start', responses: { '200': { description: 'Booking cancelled and seats restored' } } } }
  }
};

export function docsHandler(_req: Request, res: Response): void {
  res.json(OPENAPI_SPEC);
}
