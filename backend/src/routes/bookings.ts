import { Router } from 'express';
import { BookingService } from '../services/bookingService';
import { requireAuth } from '../middleware/auth';
import type { UserRepository } from '../repositories/userRepository';
import type { AppConfig } from '../types';

export function createBookingsRouter(
  bookingService: BookingService,
  config: AppConfig,
  users?: UserRepository
): Router {
  const router = Router();
  router.use(requireAuth(config, users));

  router.get('/me', (req, res, next) => {
    try {
      const bookings = bookingService.listMine(req.auth!.userId);
      res.json({ bookings });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/cancel', (req, res, next) => {
    try {
      const booking = bookingService.cancel(req.auth!.userId, Number(req.params.id));
      res.json({ booking });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
