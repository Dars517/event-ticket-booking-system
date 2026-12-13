
import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';

type UserRole = 'USER' | 'ADMIN';

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(
        new AppError(401, 'UNAUTHORIZED', 'Authentication is required'),
      );
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(403, 'FORBIDDEN', 'You do not have permission to access this resource'),
      );
    }

    next();
  };
}
