import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AppError, type AppConfig, type JwtPayload, type UserRole } from '../types';

declare global {
  namespace Express {
    interface Request {
      auth?: JwtPayload;
    }
  }
}

export function requireAuth(config: AppConfig) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return next(new AppError(401, 'Authentication required.'));
    }

    const token = header.slice('Bearer '.length);
    try {
      req.auth = jwt.verify(token, config.jwtSecret) as JwtPayload;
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
