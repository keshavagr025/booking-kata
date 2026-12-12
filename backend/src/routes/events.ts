import { Router } from 'express';
import { EventService } from '../services/eventService';
import { BookingService } from '../services/bookingService';
import { requireAuth, requireRole } from '../middleware/auth';
import type { UserRepository } from '../repositories/userRepository';
import type { AppConfig } from '../types';

export function createEventsRouter(
  eventService: EventService,
  bookingService: BookingService,
  config: AppConfig,
  users?: UserRepository
): Router {
  const router = Router();
  const auth = requireAuth(config, users);
  const admin = requireRole('admin');

  router.use(auth);

  router.get('/search', (req, res, next) => {
    try {
      const { name, venue, category, dateFrom, dateTo, minPrice, maxPrice } = req.query;
      const events = eventService.search({
        name: typeof name === 'string' ? name : undefined,
        venue: typeof venue === 'string' ? venue : undefined,
        category: typeof category === 'string' ? category : undefined,
        dateFrom: typeof dateFrom === 'string' ? dateFrom : undefined,
        dateTo: typeof dateTo === 'string' ? dateTo : undefined,
        minPrice: typeof minPrice === 'string' && minPrice !== '' ? Number(minPrice) : undefined,
        maxPrice: typeof maxPrice === 'string' && maxPrice !== '' ? Number(maxPrice) : undefined
      });
      res.json({ events });
    } catch (error) {
      next(error);
    }
  });

  router.get('/', (_req, res, next) => {
    try {
      res.json({ events: eventService.listUpcoming() });
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', (req, res, next) => {
    try {
      const event = eventService.getById(Number(req.params.id));
      res.json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', admin, (req, res, next) => {
    try {
      const event = eventService.create(req.body);
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.put('/:id', admin, (req, res, next) => {
    try {
      const event = eventService.update(Number(req.params.id), req.body);
      res.json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', admin, (req, res, next) => {
    try {
      eventService.delete(Number(req.params.id));
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/book', (req, res, next) => {
    try {
      const booking = bookingService.book(req.auth!.userId, Number(req.params.id), req.body?.tickets);
      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/add-seats', admin, (req, res, next) => {
    try {
      const event = eventService.addSeats(Number(req.params.id), req.body?.seats);
      res.json({ event });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
