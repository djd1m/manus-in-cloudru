import { describe, expect, it } from 'vitest';
import { claudeArgv, claudeCommandEnv } from '../claude-runtime-adapter.js';
import { SandboxManager, type E2BSandbox } from '../sandbox-manager.js';
import { createHash } from 'node:crypto';
import { vi } from 'vitest';
import type { Logger } from 'pino';
import { CLAUDE_ADAPTER_VERSION, CLAUDE_PARSER_VERSION } from '@manusru/shared';

describe('Claude runtime adapter', () => {
  it('keeps FM out of create and derives the selected context at command dispatch', () => {
    expect(claudeCommandEnv({ apiKey: 'private', model: 'MiniMaxAI/MiniMax-M2.5' })).toEqual({
      FM_API_KEY: 'private', FM_MODEL: 'MiniMaxAI/MiniMax-M2.5', FM_CONTEXT_LENGTH: '196608',
    });
    expect(claudeArgv()).toContain('exec run-agent');
    expect(claudeArgv()).not.toContain('private');
  });
  it('refuses unknown model metadata without guessing a context', () => {
    expect(() => claudeCommandEnv({ apiKey: 'private', model: 'unknown/model' })).toThrow('metadata unavailable');
  });
  it('runs a managed keyless probe and requires its exact artifact', async () => {
    const nonce = 'abcdef012345';
    const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'template',
      expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'template:build-00000000-0000-4000-8000-000000000000',
      operatorAssetRevision: 'r1', cliVersion: '2.1.296', profileSchemaVersion: 1 as const,
      launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: 'c'.repeat(64), imageDigest: null };
    const commands = vi.fn(async (command: string, opts?: { onStdout?: (chunk: string) => void; envs?: Record<string, string> }) => {
      if (command === '/tmp/run-claude.sh') opts?.onStdout?.('{"type":"result","subtype":"success","is_error":false,"result":"ok"}\n');
      if (command.startsWith('find /artifacts')) return { stdout: `/artifacts/runtime-check.txt\t${nonce.length}\n`, stderr: '', exitCode: 0 };
      if (command.startsWith('base64 -w0')) return { stdout: Buffer.from(nonce).toString('base64'), stderr: '', exitCode: 0 };
      return { stdout: '', stderr: '', exitCode: 0 };
    });
    const sandbox: E2BSandbox = { sandboxId: 'sandbox-1', files: {
      write: vi.fn(async () => {}), read: vi.fn(async () => JSON.stringify({ exitCode: 0, step: 0, log: '', truncated: false, cwd: '/workspace', env: {} })),
    }, commands: { run: commands }, kill: vi.fn(async () => {}) };
    const factory = { create: vi.fn(async () => sandbox) };
    const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 120_000 }, factory,
      { info: vi.fn(), error: vi.fn() } as unknown as Logger,
      { pre: vi.fn(async () => {}), guest: vi.fn(async () => {}) });
    const task = { taskId: '11111111-2222-4333-8444-555555555555', text: 'probe', files: [], template: null,
      executionSnapshot: { schemaVersion: 4 as const, runtimeId: 'claude' as const, purpose: 'runtime_validation' as const,
        templateReference: asset.selector, registryVersion: createHash('sha256').update(asset.selector).digest('hex'),
        modelId: 'MiniMaxAI/MiniMax-M2.5', contextLength: 196608, modelMetadataVersion: 'fm-context-1', asset, nonce,
        adapterVersion: CLAUDE_ADAPTER_VERSION, parserVersion: CLAUDE_PARSER_VERSION,
        authorization: { checkId: '11111111-2222-4333-8444-555555555556', settingsVersion: 1,
          configurationGeneration: '11111111-2222-4333-8444-555555555557' }, executionPlan: null } };
    const events = [];
    for await (const event of manager.createAndExecute(task, { apiKey: 'private', model: 'MiniMaxAI/MiniMax-M2.5' })) events.push(event.type);
    expect(events).toContain('task_complete');
    expect(factory.create).toHaveBeenCalledWith(asset.selector, expect.objectContaining({ envs: {}, networkProfile: undefined }));
    expect(commands).toHaveBeenCalledWith('/tmp/run-claude.sh', expect.objectContaining({
      envs: { FM_API_KEY: 'private', FM_MODEL: 'MiniMaxAI/MiniMax-M2.5', FM_CONTEXT_LENGTH: '196608' },
    }));
    expect(sandbox.kill).toHaveBeenCalledOnce();
  });
});
