import { Router } from 'express';
import { AuthService } from '../services/authService';
import { requireAuth } from '../middleware/auth';
import type { UserRepository } from '../repositories/userRepository';
import type { AppConfig } from '../types';

export function createAuthRouter(authService: AuthService, config: AppConfig, users?: UserRepository): Router {
  const router = Router();

  router.post('/register', (req, res, next) => {
    try {
      const result = authService.register(req.body ?? {});
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post('/login', (req, res, next) => {
    try {
      const result = authService.login(req.body ?? {});
      res.json(result);
    } catch (error) {
      next(error);
    }
  });

  router.get('/me', requireAuth(config, users), (req, res, next) => {
    try {
      const user = authService.getMe(req.auth!.userId);
      res.json({ user });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
