import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import type { SqliteDb } from './db/database';
import { UserRepository } from './repositories/userRepository';
import { EventRepository } from './repositories/eventRepository';
import { BookingRepository } from './repositories/bookingRepository';
import { AuthService } from './services/authService';
import { EventService } from './services/eventService';
import { BookingService } from './services/bookingService';
import { createAuthRouter } from './routes/auth';
import { createEventsRouter } from './routes/events';
import { createBookingsRouter } from './routes/bookings';
import { errorHandler } from './middleware/errorHandler';
import { EventStreamService } from './realtime/eventStream';
import { docsHandler } from './docs/openapi';
import type { AppConfig } from './types';

export function createApp(db: SqliteDb, config: AppConfig) {
  const users = new UserRepository(db);
  const events = new EventRepository(db);
  const bookings = new BookingRepository(db);
  const stream = new EventStreamService();

  const authService = new AuthService(users, config);
  const eventService = new EventService(events, bookings, db, stream);
  const bookingService = new BookingService(db, events, bookings, stream);

  const app = express();
  app.use(helmet());
  app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/docs', docsHandler);

  app.use('/api/auth', createAuthRouter(authService, config, users));
  app.use('/api/events', createEventsRouter(eventService, bookingService, config, users, stream));
  app.use('/api/bookings', createBookingsRouter(bookingService, config, users));

  app.use(errorHandler);
  return app;
}
