import 'dotenv/config';
import { z } from 'zod';
import { isIP } from 'node:net';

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
  E2B_API_KEY: z.string().optional(),
  E2B_API_URL: z.string().url().refine((value) => {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !/(^|\.)e2b\.(app|dev)$/.test(url.hostname);
  }, 'A private E2B API URL is required').optional(),
  E2B_DOMAIN: z.string().regex(/^[a-zA-Z0-9.-]+$/).refine((value) => !/(^|\.)e2b\.(app|dev)$/.test(value), 'A private E2B domain is required').optional(),
  E2B_TEMPLATE_ID: z.string().optional(),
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
});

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

export function liveSandboxConfigMissing(value: Pick<Config, 'E2B_API_KEY' | 'E2B_API_URL' | 'E2B_DOMAIN' | 'E2B_TEMPLATE_ID'>): string[] {
  return (['E2B_API_KEY', 'E2B_API_URL', 'E2B_DOMAIN', 'E2B_TEMPLATE_ID'] as const)
    .filter((key) => !value[key]);
}
