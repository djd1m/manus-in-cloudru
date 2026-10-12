import 'dotenv/config';
import { z } from 'zod';
import { isIP } from 'node:net';
import { missingPrivateE2bConnectionFields, privateE2bConnectionSchema } from './e2b-connection-config.js';
import { DEFAULT_TASK_TIMEOUT_MS } from '@manusru/shared';

const DEV_SESSION_SECRET = 'dev-session-secret-change-me-in-production!!';
const cidr = z.string().refine((value) => {
  const [address, prefix, extra] = value.split('/');
  return !extra && isIP(address ?? '') === 4 && prefix !== undefined
    && /^\d{1,2}$/.test(prefix) && Number(prefix) <= 32;
}, 'Expected IPv4 CIDR');

const configSchema = z.object({
  PORT: z
    .string()
    .default('4000')
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1).max(65535)),

  HOST: z.string().default('0.0.0.0'),

  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required')
    .default('postgresql://manusru:manusru@localhost:5432/manusru'),

  FM_ENCRYPTION_KEY: z.string().regex(/^[0-9a-fA-F]{64}$/, 'FM_ENCRYPTION_KEY must be 64 hex characters'),
  TASK_TIMEOUT_MS: z.string().default(String(DEFAULT_TASK_TIMEOUT_MS))
    .refine((value) => /^[1-9]\d*$/.test(value), 'TASK_TIMEOUT_MS must be a positive decimal integer')
    .transform(Number)
    .pipe(z.number().int().min(60_000).max(86_400_000)),
  E2B_ALLOWED_OUT_CIDRS: z.string().default('37.44.197.215/32,8.8.8.8/32')
    .transform((value) => value.split(',').map((item) => item.trim()))
    .pipe(z.array(cidr).min(1)),
  SANDBOX_MODE: z.enum(['live', 'demo']).default('live'),

  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3000')
    .transform((val) => val.split(',').map((s) => s.trim())),

  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),

  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),

  SESSION_SECRET: z
    .string()
    .min(32, 'SESSION_SECRET must be at least 32 characters')
    .default(DEV_SESSION_SECRET),

  LOGIN_RATE_LIMIT_MAX: z
    .string()
    .default('5')
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1)),

  LOGIN_RATE_LIMIT_WINDOW_MS: z
    .string()
    .default('300000')
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(1000)),
}).merge(privateE2bConnectionSchema);

// Parse and validate environment variables at startup.
// Throws ZodError with a descriptive message if required vars are missing.
const parsed = configSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  throw new Error(`Invalid environment configuration:\n${issues}`);
}

export type Config = z.infer<typeof configSchema>;

export const config: Config = parsed.data;

if (config.NODE_ENV === 'production' && config.SESSION_SECRET === DEV_SESSION_SECRET) {
  throw new Error('SESSION_SECRET must be explicitly set in production');
}
if (config.NODE_ENV === 'production' && config.SANDBOX_MODE === 'demo') {
  throw new Error('SANDBOX_MODE=demo is unavailable in production');
}

export const liveSandboxConfigMissing = missingPrivateE2bConnectionFields;
