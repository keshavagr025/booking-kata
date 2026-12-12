import { Router } from 'express';
import { EventService } from '../services/eventService';
import { BookingService } from '../services/bookingService';
import { requireAuth, requireRole } from '../middleware/auth';
import type { UserRepository } from '../repositories/userRepository';
import type { EventStreamService } from '../realtime/eventStream';
import type { AppConfig } from '../types';
import { parseNonNegativeNumber, parsePositiveIntId } from '../utils/validation';

export function createEventsRouter(
  eventService: EventService,
  bookingService: BookingService,
  config: AppConfig,
  users?: UserRepository,
  stream?: EventStreamService
): Router {
  const router = Router();
  const auth = requireAuth(config, users);
  const streamAuth = requireAuth(config, users, { allowQueryToken: true });
  const admin = requireRole('admin');

  router.get('/stream', streamAuth, (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    res.write(': connected\n\n');

    const unsubscribe = stream
      ? stream.subscribe((payload) => {
          res.write(`data: ${JSON.stringify(payload)}\n\n`);
        })
      : () => undefined;

    const heartbeat = setInterval(() => {
      res.write(': ping\n\n');
    }, 25_000);
    heartbeat.unref?.();

    req.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
    });
  });

  router.use(auth);

  router.get('/search', (req, res, next) => {
    try {
      const { name, venue, category, dateFrom, startDate, dateTo, endDate, minPrice, maxPrice } = req.query;
      const parsedMinPrice =
        typeof minPrice === 'string' && minPrice.trim() !== ''
          ? parseNonNegativeNumber(minPrice, 'minPrice')
          : undefined;
      const parsedMaxPrice =
        typeof maxPrice === 'string' && maxPrice.trim() !== ''
          ? parseNonNegativeNumber(maxPrice, 'maxPrice')
          : undefined;

      const events = eventService.search({
        name: typeof name === 'string' ? name : undefined,
        venue: typeof venue === 'string' ? venue : undefined,
        category: typeof category === 'string' ? category : undefined,
        dateFrom: typeof dateFrom === 'string' ? dateFrom : typeof startDate === 'string' ? startDate : undefined,
        dateTo: typeof dateTo === 'string' ? dateTo : typeof endDate === 'string' ? endDate : undefined,
        minPrice: parsedMinPrice,
        maxPrice: parsedMaxPrice
      });
      res.json({ events });
    } catch (error) {
      next(error);
    }
  });

  router.get('/', (req, res, next) => {
    try {
      const includePast = req.query.includePast === 'true';
      res.json({ events: eventService.listUpcoming(includePast) });
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', (req, res, next) => {
    try {
      const event = eventService.getById(parsePositiveIntId(req.params.id, 'event ID'));
      res.json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', admin, (req, res, next) => {
    try {
      const event = eventService.create(req.body ?? {});
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.put('/:id', admin, (req, res, next) => {
    try {
      const event = eventService.update(parsePositiveIntId(req.params.id, 'event ID'), req.body ?? {});
      res.json({ event });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', admin, (req, res, next) => {
    try {
      eventService.delete(parsePositiveIntId(req.params.id, 'event ID'));
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/book', (req, res, next) => {
    try {
      const booking = bookingService.book(
        req.auth!.userId,
        parsePositiveIntId(req.params.id, 'event ID'),
        req.body?.tickets
      );
      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/add-seats', admin, (req, res, next) => {
    try {
      const event = eventService.addSeats(parsePositiveIntId(req.params.id, 'event ID'), req.body?.seats);
      res.json({ event });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
