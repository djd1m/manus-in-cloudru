import { describe, it, expect, vi } from 'vitest';
import { makePrivateSandboxFactory } from '../services/e2b-factory.js';

describe('private E2B factory', () => {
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
});
