
import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_ORIGIN: z.string().url().default('http://127.0.0.1:5173'),
  APP_URL: z.string().url().default('http://127.0.0.1:5173'),

  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),
  JWT_SECRET: z
  .string()
  .min(32, 'JWT_SECRET must be at least 32 characters')
  .refine(
    (value) =>
      value !== 'replace_with_a_long_random_secret' &&
      !value.startsWith('replace_with_'),
    'Replace the example JWT secret with a unique random secret',
  ),
  JWT_EXPIRES_IN: z.string().default('1d'),

  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().email().optional(),
  ),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('Invalid environment configuration:');
  console.error(z.treeifyError(parsedEnv.error));
  process.exit(1);
}

export const env = parsedEnv.data;
