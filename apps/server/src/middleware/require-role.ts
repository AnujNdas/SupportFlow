
import type { RequestHandler } from 'express';
import type { UserRole } from '../models/User.js';
import { AppError } from '../utils/app-error.js';

export function requireRole(...allowedRoles: UserRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError(
          401,
          'AUTHENTICATION_REQUIRED',
          'Authentication is required',
        ),
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          403,
          'FORBIDDEN',
          'You do not have permission to perform this action',
        ),
      );
    }

    next();
  };
}
