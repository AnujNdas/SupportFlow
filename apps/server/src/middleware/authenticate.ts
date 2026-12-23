
import type { RequestHandler } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Organization } from '../models/Organization.js';
import { AppError } from '../utils/app-error.js';

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

export const authenticate: RequestHandler = async (req, _res, next) => {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith('Bearer ')) {
    return next(
      new AppError(
        401,
        'AUTHENTICATION_REQUIRED',
        'Authentication token is required',
      ),
    );
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    return next(
      new AppError(
        401,
        'AUTHENTICATION_REQUIRED',
        'Authentication token is required',
      ),
    );
  }

  let decoded: string | JwtPayload;

  try {
    decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
  } catch {
    return next(
      new AppError(
        401,
        'INVALID_TOKEN',
        'Invalid or expired authentication token',
      ),
    );
  }

  if (
    typeof decoded === 'string' ||
    typeof decoded.sub !== 'string' ||
    typeof decoded.organizationId !== 'string' ||
    !OBJECT_ID_REGEX.test(decoded.sub) ||
    !OBJECT_ID_REGEX.test(decoded.organizationId)
  ) {
    return next(
      new AppError(
        401,
        'INVALID_TOKEN',
        'Invalid authentication token',
      ),
    );
  }

  const user = await User.findById(decoded.sub);

  if (!user || !user.isActive) {
    return next(
      new AppError(
        401,
        'INVALID_TOKEN',
        'User account is unavailable or token is invalid',
      ),
    );
  }

  const userOrganizationId = user.organizationId.toString();

  if (decoded.organizationId !== userOrganizationId) {
    return next(
      new AppError(
        401,
        'INVALID_TOKEN',
        'Authentication token organization does not match the user',
      ),
    );
  }

  const organization = await Organization.findOne({
    _id: user.organizationId,
    status: 'active',
  }).select('_id');

  if (!organization) {
    return next(
      new AppError(
        403,
        'ORGANIZATION_UNAVAILABLE',
        'Your organization is unavailable',
      ),
    );
  }

  req.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    organizationId: organization._id.toString(),
    role: user.role,
    isActive: user.isActive,
  };

  next();
};
