
import { z } from 'zod';

export const passwordSchema = z
  .string()
  .min(8, 'Password must contain at least 8 characters.')
  .refine(
    (password) => Buffer.byteLength(password, 'utf8') <= 72,
    'Password must not exceed 72 UTF-8 bytes.',
  );
