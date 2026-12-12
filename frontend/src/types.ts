export type UserRole = 'user' | 'admin';
export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre' | (string & {});
export type BookingStatus = 'confirmed' | 'cancelled';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface EventItem {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface BookingItem {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt?: string | null;
  eventName: string;
  eventCode: string;
  venue: string;
  category?: EventCategory;
  ticketPrice?: number;
  startsAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: string;
  maxPrice?: string;
}

export type RealtimeEventType =
  | 'event_created'
  | 'event_updated'
  | 'event_deleted'
  | 'seats_updated';

export interface RealtimeEventPayload {
  type: RealtimeEventType;
  eventId: number;
  event?: EventItem;
  timestamp: string;
}

export type StreamStatus = 'live' | 'connecting' | 'offline';
