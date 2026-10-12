import { describe, expect, it, vi } from 'vitest';
import { missingPrivateE2bConnectionFields, privateE2bConnectionSchema } from '../e2b-connection-config.js';

const proxy = {
  E2B_API_KEY: 'control-key',
  E2B_API_URL: 'http://127.0.0.1:4300',
  E2B_SANDBOX_URL: 'http://127.0.0.1:4302',
  E2B_TEMPLATE_ID: 'vl6tbwio7zfyeksnlm7o:verified-build-tag',
};

describe('private E2B transport configuration', () => {
  it('accepts separate protected loopback forwards without a domain', () => {
    const value = privateE2bConnectionSchema.parse(proxy);
    expect(value.E2B_DOMAIN).toBeUndefined();
    expect(missingPrivateE2bConnectionFields(value)).toEqual([]);
    expect(value.E2B_TEMPLATE_ID).toBe(proxy.E2B_TEMPLATE_ID);
  });

  it('keeps private domain routing when no sandbox proxy URL is supplied', () => {
    const value = privateE2bConnectionSchema.parse({
      E2B_API_KEY: 'control-key', E2B_API_URL: 'https://api.private.example',
      E2B_DOMAIN: 'private.example', E2B_TEMPLATE_ID: 'operator-template',
    });
    expect(missingPrivateE2bConnectionFields(value)).toEqual([]);
  });

  it('reports missing transport, key and selector without selecting hosted defaults', () => {
    expect(missingPrivateE2bConnectionFields(privateE2bConnectionSchema.parse({})))
      .toEqual(['E2B_API_KEY', 'E2B_API_URL', 'E2B_TEMPLATE_ID', 'E2B_SANDBOX_URL or E2B_DOMAIN']);
    expect(missingPrivateE2bConnectionFields(privateE2bConnectionSchema.parse({
      E2B_API_KEY: 'key', E2B_API_URL: 'http://localhost:4300', E2B_SANDBOX_URL: 'http://localhost:4302',
    }))).toContain('E2B_TEMPLATE_ID');
  });

  it.each([
    'https://api.e2b.app',
    'https://API.E2B.APP.',
    'https://sandbox.e2b.dev.',
    'https://user:pass@private.example',
    'https://@private.example',
    ' https://user:pass@private.example',
    'https://private.example?token=x',
    'https://private.example#fragment',
    'ftp://private.example',
    'http://private.example',
    'https://private.example/path',
  ])('rejects unsafe endpoint %s', (url) => {
    expect(privateE2bConnectionSchema.safeParse({ ...proxy, E2B_SANDBOX_URL: url }).success).toBe(false);
    expect(privateE2bConnectionSchema.safeParse({ ...proxy, E2B_API_URL: url }).success).toBe(false);
  });

  it.each(['e2b.app', 'API.E2B.APP.', 'sandbox.e2b.dev.', 'api.example.com:443', 'https://private.example'])
  ('rejects hosted or malformed domain %s', (domain) => {
    expect(privateE2bConnectionSchema.safeParse({ ...proxy, E2B_DOMAIN: domain }).success).toBe(false);
  });

  it('accepts private trailing-dot domain and IPv6 loopback URLs', () => {
    expect(privateE2bConnectionSchema.safeParse({ ...proxy, E2B_DOMAIN: 'Private.Example.' }).success).toBe(true);
    expect(privateE2bConnectionSchema.safeParse({ ...proxy, E2B_API_URL: 'http://[::1]:4300' }).success).toBe(true);
  });

  it('rejects surrounding whitespace instead of silently changing a key or selector', () => {
    expect(privateE2bConnectionSchema.safeParse({ ...proxy, E2B_API_KEY: ' control-key' }).success).toBe(false);
    expect(privateE2bConnectionSchema.safeParse({ ...proxy, E2B_TEMPLATE_ID: 'operator-tag ' }).success).toBe(false);
  });

  it('reports completeness through actual health route without claiming reachability', async () => {
    vi.stubEnv('FM_ENCRYPTION_KEY', '11'.repeat(32));
    vi.stubEnv('E2B_API_KEY', 'control-key');
    vi.stubEnv('E2B_API_URL', 'http://127.0.0.1:4300');
    vi.stubEnv('E2B_TEMPLATE_ID', 'operator-template');
    vi.stubEnv('E2B_DOMAIN', undefined);
    vi.stubEnv('E2B_SANDBOX_URL', undefined);
    vi.stubEnv('SANDBOX_MODE', 'live');
    vi.stubEnv('LOG_LEVEL', 'silent');
    try {
      vi.resetModules();
      const { createApp } = await import('../app.js');
      const incomplete = await createApp();
      expect((await incomplete.inject('/api/health')).json()).toMatchObject({ sandboxMode: 'live', sandboxConfigured: false });
      await incomplete.close();

      vi.stubEnv('E2B_SANDBOX_URL', 'http://127.0.0.1:4302');
      vi.resetModules();
      const { createApp: createConfiguredApp } = await import('../app.js');
      const complete = await createConfiguredApp();
      expect((await complete.inject('/api/health')).json()).toMatchObject({ sandboxMode: 'live', sandboxConfigured: true });
      await complete.close();
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
