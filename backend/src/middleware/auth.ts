import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { UserRepository } from '../repositories/userRepository';
import { AppError, type AppConfig, type JwtPayload, type UserRole } from '../types';

declare global {
  namespace Express {
    interface Request {
      auth?: JwtPayload;
    }
  }
}

export function requireAuth(
  config: AppConfig,
  users?: UserRepository,
  options?: { allowQueryToken?: boolean }
) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    const bearerToken = header && header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
    const queryToken =
      options?.allowQueryToken && typeof req.query.token === 'string' ? req.query.token.trim() : '';
    const token = bearerToken || queryToken;

    if (!token) {
      return next(new AppError(401, 'Authentication required.'));
    }

    try {
      const decoded = jwt.verify(token, config.jwtSecret) as JwtPayload;
      if (users) {
        const user = users.findById(decoded.userId);
        if (!user) {
          return next(new AppError(401, 'Authentication required. User account no longer exists.'));
        }
        req.auth = { userId: user.id, email: user.email, role: user.role };
      } else {
        req.auth = decoded;
      }
      next();
    } catch {
      next(new AppError(401, 'Invalid or expired token.'));
    }
  };
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      return next(new AppError(401, 'Authentication required.'));
    }
    if (!roles.includes(req.auth.role)) {
      return next(new AppError(403, 'Admin access is required for this action.'));
    }
    next();
  };
}
