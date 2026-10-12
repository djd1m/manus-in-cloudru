import { describe, it, expect, vi } from 'vitest';
import { makePrivateSandboxFactory } from '../services/e2b-factory.js';
import { CommandExitError, ConnectionConfig, Sandbox } from 'e2b';
import { createServer } from 'node:http';

async function listen(server: ReturnType<typeof createServer>): Promise<string> {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Expected TCP address');
  return `http://127.0.0.1:${address.port}`;
}

describe('private E2B factory', () => {
  it('normalizes only SDK nonzero command exits and propagates transport errors', async () => {
    const underlying = {
      files: { write: vi.fn(async () => {}), read: vi.fn(async () => 'text') },
      commands: { run: vi.fn()
        .mockRejectedValueOnce(new CommandExitError({ exitCode: 1, stdout: '', stderr: 'permission denied', error: 'permission denied' }))
        .mockRejectedValueOnce(new Error('transport unavailable')) },
      kill: vi.fn(async () => true),
    };
    const factory = makePrivateSandboxFactory({
      apiKey: 'control-key', apiUrl: 'http://127.0.0.1:4300', sandboxUrl: 'http://127.0.0.1:4302',
      allowedOutCidrs: ['37.44.197.215/32'],
    }, async () => underlying as never);
    const sandbox = await factory.create('private-template', { envs: { FM_API_KEY: 'fm-key' }, timeoutMs: 1000 });
    expect(await sandbox.commands.run('test -w /workspace')).toEqual({ stdout: '', stderr: 'permission denied', exitCode: 1 });
    await expect(sandbox.commands.run('test -w /workspace')).rejects.toThrow('transport unavailable');
  });

  it('passes explicit private endpoints and management key outside sandbox env', async () => {
    const underlying = {
      files: { write: vi.fn(async () => {}), read: vi.fn(async () => 'text') },
      commands: { run: vi.fn(async () => ({ stdout: '', stderr: '', exitCode: 0 })) },
      kill: vi.fn(async () => true),
    };
    const create = vi.fn(async (_id: string, _opts: { envs: Record<string, string> }) => underlying as never);
    const factory = makePrivateSandboxFactory({
      apiKey: 'e2b-management-secret',
      apiUrl: 'https://api.private.example',
      domain: 'private.example',
      allowedOutCidrs: ['37.44.197.215/32', '8.8.8.8/32'],
    }, create);
    const sandbox = await factory.create('built-private-template', {
      envs: { FM_API_KEY: 'user-fm-secret', FM_MODEL: 'MiniMaxAI/MiniMax-M3' },
      timeoutMs: 600000,
    });
    expect(create).toHaveBeenCalledWith('built-private-template', expect.objectContaining({
      apiKey: 'e2b-management-secret',
      apiUrl: 'https://api.private.example',
      domain: 'private.example',
      secure: true,
      network: {
        allowOut: ['37.44.197.215/32', '8.8.8.8/32'],
        denyOut: ['0.0.0.0/0'],
        allowPublicTraffic: false,
      },
    }));
    expect(create.mock.calls[0]?.[1]?.envs).toEqual({ FM_API_KEY: 'user-fm-secret', FM_MODEL: 'MiniMaxAI/MiniMax-M3' });
    expect(JSON.stringify(create.mock.calls[0]?.[1]?.envs)).not.toContain('e2b-management-secret');
    await sandbox.kill();
    expect(underlying.kill).toHaveBeenCalledTimes(1);
  });

  it('uses the narrow npm profile only when explicitly selected', async () => {
    const underlying = { sandboxId: 'sandbox', getInfo: vi.fn(async () => ({ templateId: 'template' })),
      files: { write: vi.fn(async () => {}), read: vi.fn(async () => '') },
      commands: { run: vi.fn(async () => ({ stdout: '', stderr: '', exitCode: 0 })) }, kill: vi.fn(async () => true) };
    const create = vi.fn(async (_id: string, _opts: { envs: Record<string, string>; network: { allowOut: string[] } }) => underlying as never);
    const factory = makePrivateSandboxFactory({ apiKey: 'control', apiUrl: 'http://127.0.0.1:4300',
      allowedOutCidrs: ['37.44.197.215/32', '8.8.8.8/32'] }, create);
    await factory.create('template', { envs: {}, timeoutMs: 60000, networkProfile: 'npm-bootstrap-v1' });
    expect(create.mock.calls[0]?.[1]).toMatchObject({ envs: {}, network: { allowOut: ['registry.npmjs.org', '37.44.197.215/32', '8.8.8.8/32'],
      denyOut: ['0.0.0.0/0'], allowPublicTraffic: false } });
    await factory.create('template', { envs: {}, timeoutMs: 60000 });
    expect(create.mock.calls[1]?.[1]).toMatchObject({ network: { allowOut: ['37.44.197.215/32', '8.8.8.8/32'] } });
  });

  it('preserves an operator-verified selector and both Embed proxy URLs without a domain', async () => {
    const underlying = {
      files: { write: vi.fn(async () => {}), read: vi.fn(async () => 'text') },
      commands: { run: vi.fn(async () => ({ stdout: '', stderr: '', exitCode: 0 })) },
      kill: vi.fn(async () => true),
    };
    const create = vi.fn(async (_id: string, _opts: { envs: Record<string, string> }) => underlying as never);
    const factory = makePrivateSandboxFactory({
      apiKey: 'private-control-secret',
      apiUrl: 'http://127.0.0.1:4300',
      sandboxUrl: 'http://127.0.0.1:4302',
      allowedOutCidrs: ['37.44.197.215/32'],
    }, create);
    const selector = 'vl6tbwio7zfyeksnlm7o:operator-verified-tag';
    await factory.create(selector, { envs: { FM_API_KEY: 'owner-fm-key', FM_MODEL: 'MiniMaxAI/MiniMax-M3' }, timeoutMs: 300000 });
    expect(create).toHaveBeenCalledWith(selector, expect.objectContaining({
      apiUrl: 'http://127.0.0.1:4300',
      sandboxUrl: 'http://127.0.0.1:4302',
      apiKey: 'private-control-secret',
    }));
    expect(create.mock.calls[0]?.[1]?.envs).toEqual({ FM_API_KEY: 'owner-fm-key', FM_MODEL: 'MiniMaxAI/MiniMax-M3' });
    expect(create.mock.calls[0]?.[1]).not.toHaveProperty('domain');
    const sdk = new ConnectionConfig({ apiUrl: 'http://127.0.0.1:4300', sandboxUrl: 'http://127.0.0.1:4302' });
    expect(sdk.apiUrl).toBe('http://127.0.0.1:4300');
    expect(sdk.getSandboxUrl('sandbox-id', { sandboxDomain: '', envdPort: 49983 })).toBe('http://127.0.0.1:4302');
    expect(sdk.getSandboxDirectUrl('sandbox-id', { sandboxDomain: '', envdPort: 49983 })).toBe('http://127.0.0.1:4302');
  });

  it('routes actual SDK control and file/command requests to separate local endpoints', async () => {
    const controlRequests: Array<{ path: string; body: Record<string, unknown>; key: string | undefined }> = [];
    const proxyRequests: string[] = [];
    const control = createServer(async (request, response) => {
      const chunks: Buffer[] = [];
      for await (const chunk of request) chunks.push(Buffer.from(chunk));
      controlRequests.push({
        path: request.url ?? '',
        body: Buffer.concat(chunks).length ? JSON.parse(Buffer.concat(chunks).toString()) as Record<string, unknown> : {},
        key: request.headers['x-api-key'] as string | undefined,
      });
      response.writeHead(request.method === 'POST' ? 201 : 200, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ sandboxID: 'local-fixture', envdVersion: '0.1.0', envdAccessToken: 'local-token' }));
    });
    const proxy = createServer((request, response) => {
      proxyRequests.push(request.url ?? '');
      response.writeHead(404, { 'content-type': 'application/json' });
      response.end('{}');
    });
    const apiUrl = await listen(control);
    const sandboxUrl = await listen(proxy);
    try {
      const factory = makePrivateSandboxFactory({
        apiKey: 'local-control-key', apiUrl, sandboxUrl, allowedOutCidrs: ['37.44.197.215/32'],
      }, (template, options) => Sandbox.create(template, options));
      const sandbox = await factory.create('operator:verified-tag', {
        envs: { FM_API_KEY: 'owner-fm-key', FM_MODEL: 'MiniMaxAI/MiniMax-M3' }, timeoutMs: 300000,
      });
      await sandbox.files.read('/missing').catch(() => undefined);
      await sandbox.commands.run('true', { timeoutMs: 1000 }).catch(() => undefined);
      expect(controlRequests[0]?.path).toBe('/sandboxes');
      expect(controlRequests[0]?.key).toBe('local-control-key');
      expect(controlRequests[0]?.body['templateID']).toBe('operator:verified-tag');
      expect(controlRequests[0]?.body['envVars']).toEqual({ FM_API_KEY: 'owner-fm-key', FM_MODEL: 'MiniMaxAI/MiniMax-M3' });
      expect(JSON.stringify(controlRequests[0]?.body)).not.toContain('local-control-key');
      expect(proxyRequests.length).toBeGreaterThanOrEqual(2);
      expect(controlRequests).toHaveLength(1);
    } finally {
      control.closeAllConnections();
      proxy.closeAllConnections();
      await Promise.all([new Promise<void>((resolve) => control.close(() => resolve())), new Promise<void>((resolve) => proxy.close(() => resolve()))]);
    }
  });
});
