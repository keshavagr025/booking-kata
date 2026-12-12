export type UserRole = 'user' | 'admin';
export type EventCategory = 'concert' | 'conference' | 'sports' | 'theatre' | (string & {});
export type BookingStatus = 'confirmed' | 'cancelled';

export interface User {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface Event {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

export interface BookingWithEvent extends Booking {
  eventName: string;
  eventCode: string;
  venue: string;
  category: EventCategory;
  ticketPrice: number;
  startsAt: string;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  dateFrom?: string;
  dateTo?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface JwtPayload {
  userId: number;
  email: string;
  role: UserRole;
}

export interface AppConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
}

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}
