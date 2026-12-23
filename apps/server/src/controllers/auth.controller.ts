
import type { Request, Response } from 'express';
import { z } from 'zod';
import {
  registerOrganization,
  loginUser,
} from '../services/auth.service.js';
import { AppError } from '../utils/app-error.js';
import { passwordSchema } from '../utils/password-validation.js';
const registerSchema = z.object({
  organizationName: z.string().trim().min(2).max(120),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: passwordSchema,
}).strict();

const loginSchema = z.object({
  organizationSlug: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  password: passwordSchema,
}).strict();

export async function register(req: Request, res: Response): Promise<void> {
  const parsed = registerSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid registration details',
    );
  }

  const result = await registerOrganization(parsed.data);

  res.status(201).json({
    success: true,
    data: result,
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid login details',
    );
  }

  const result = await loginUser(parsed.data);

  res.status(200).json({
    success: true,
    data: result,
  });
}

export function getCurrentUser(req: Request, res: Response): void {
  if (!req.user) {
    throw new AppError(
      401,
      'AUTHENTICATION_REQUIRED',
      'Authentication is required',
    );
  }

  res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
}
