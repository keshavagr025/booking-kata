import type { AuthResponse, BookingItem, EventItem, EventSearchParams, User } from '../types';

const TOKEN_KEY = 'eventhub_token';
const RAW_API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.trim() || '';
export const API_BASE = RAW_API_BASE.replace(/\/+$/, '');

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(apiUrl(path), { ...options, headers });
  if (response.status === 204) {
    return undefined as T;
  }

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body.error || 'Request failed.');
  }
  return body as T;
}

export const api = {
  register: (payload: { name: string; email: string; password: string }) =>
    request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: { email: string; password: string }) =>
    request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request<{ user: User }>('/api/auth/me'),
  events: (includePast = false) =>
    request<{ events: EventItem[] }>(includePast ? '/api/events?includePast=true' : '/api/events'),
  searchEvents: (params: EventSearchParams) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value) query.set(key, value);
    });
    return request<{ events: EventItem[] }>(`/api/events/search?${query.toString()}`);
  },
  createEvent: (payload: Partial<EventItem> & { eventCode: string }) =>
    request<{ event: EventItem }>('/api/events', { method: 'POST', body: JSON.stringify(payload) }),
  updateEvent: (id: number, payload: Partial<EventItem>) =>
    request<{ event: EventItem }>(`/api/events/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteEvent: (id: number) => request<void>(`/api/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: number, seats: number) =>
    request<{ event: EventItem }>(`/api/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats })
    }),
  book: (id: number, tickets: number) =>
    request<{ booking: BookingItem }>(`/api/events/${id}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets })
    }),
  myBookings: () => request<{ bookings: BookingItem[] }>('/api/bookings/me'),
  cancelBooking: (id: number) =>
    request<{ booking: BookingItem }>(`/api/bookings/${id}/cancel`, { method: 'POST' })
};
