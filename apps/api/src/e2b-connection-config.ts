import { isIP } from 'node:net';
import { z } from 'zod';

function normalizedHost(host: string): string {
  return host.toLowerCase().replace(/\.+$/, '').replace(/^\[|\]$/g, '');
}

function isHostedE2b(host: string): boolean {
  const normalized = normalizedHost(host);
  return ['e2b.app', 'e2b.dev'].some((domain) => normalized === domain || normalized.endsWith(`.${domain}`));
}

function isLoopback(host: string): boolean {
  const normalized = normalizedHost(host);
  if (normalized === 'localhost' || normalized === '::1') return true;
  return isIP(normalized) === 4 && normalized.startsWith('127.');
}

const privateEndpoint = z.string().url().refine((value) => {
  const url = new URL(value);
  const authority = value.match(/^[a-z][a-z\d+.-]*:\/\/([^/?#]*)/i)?.[1] ?? '';
  return ['http:', 'https:'].includes(url.protocol)
    && value === value.trim()
    && !authority.includes('@')
    && !url.username && !url.password
    && !value.includes('?')
    && !value.includes('#')
    && url.pathname === '/'
    && !isHostedE2b(url.hostname)
    && (url.protocol === 'https:' || isLoopback(url.hostname));
}, 'Expected a private HTTPS origin or loopback HTTP origin without credentials, query or fragment');

const privateDomain = z.string().refine((value) => {
  const normalized = normalizedHost(value);
  return normalized.length > 0
    && normalized.length <= 253
    && normalized.split('.').every((label) => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label))
    && !isHostedE2b(value);
}, 'Expected a private E2B domain');

export const privateE2bConnectionSchema = z.object({
  E2B_API_KEY: z.string().min(1).refine((value) => value === value.trim()).optional(),
  E2B_API_URL: privateEndpoint.optional(),
  E2B_SANDBOX_URL: privateEndpoint.optional(),
  E2B_DOMAIN: privateDomain.optional(),
  E2B_TEMPLATE_ID: z.string().min(1).refine((value) => value === value.trim()).optional(),
});

type PrivateE2bConnection = z.infer<typeof privateE2bConnectionSchema>;

export function missingPrivateE2bConnectionFields(value: PrivateE2bConnection): string[] {
  const missing: string[] = (['E2B_API_KEY', 'E2B_API_URL', 'E2B_TEMPLATE_ID'] as const)
    .filter((key) => !value[key]);
  if (!value.E2B_SANDBOX_URL && !value.E2B_DOMAIN) missing.push('E2B_SANDBOX_URL or E2B_DOMAIN');
  return missing;
}
