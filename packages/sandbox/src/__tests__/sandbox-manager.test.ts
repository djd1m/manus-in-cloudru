import { describe, it, expect, vi } from 'vitest';
import type { Logger } from 'pino';
import type { SandboxEvent, Artifact, TaskInput } from '@manusru/shared';
import { SandboxManager, type E2BSandbox, type E2BSandboxFactory } from '../sandbox-manager.js';
import { createHash } from 'node:crypto';
import { MODEL_METADATA_VERSION, OPENCODE_ADAPTER_VERSION, OPENCODE_PARSER_VERSION,
  OPENCODE_OUTPUT_TOKEN_BUDGET } from '@manusru/shared';
import { webMcpAssetDigest, webMcpConfigDigest } from '../mcp-relay.js';

const task: TaskInput = { taskId: '11111111-2222-4333-8444-555555555555', text: 'Сделай отчёт', files: [], template: null };
const credential = { apiKey: 'sensitive-fm-key', model: 'MiniMaxAI/MiniMax-M2.5' };
const logger = { info: vi.fn(), error: vi.fn() } as unknown as Logger;

function fixture(exitCode = 0, result = { type: 'result', subtype: 'success', is_error: false, result: 'готово' }): {
  sandbox: E2BSandbox; factory: E2BSandboxFactory; killed: ReturnType<typeof vi.fn>;
  calls: string[];
} {
  const calls: string[] = [];
  const killed = vi.fn(async () => { calls.push('kill'); });
  const sandbox: E2BSandbox = {
    files: { write: vi.fn(async () => {}), read: vi.fn(async () => 'summary') },
    commands: { run: vi.fn(async (cmd, opts) => {
      calls.push(cmd);
      if (cmd === '/tmp/run-claude.sh') {
        const json = JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: 'работаю' }] } }) + '\n' + JSON.stringify(result) + '\n';
        opts?.onStdout?.(json.slice(0, 17));
        opts?.onStdout?.(json.slice(17));
        opts?.onStderr?.('diagnostic ' + credential.apiKey.slice(0, 8));
        return { stdout: '', stderr: '', exitCode };
      }
      if (cmd.startsWith('find /artifacts')) return { stdout: '/artifacts/report.bin\t3\n', stderr: '', exitCode: 0 };
      if (cmd.startsWith('base64 -w0')) return { stdout: Buffer.from([0, 255, 1]).toString('base64'), stderr: '', exitCode: 0 };
      return { stdout: '', stderr: '', exitCode: 0 };
    }) },
    kill: killed,
  };
  return { sandbox, factory: { create: vi.fn(async () => sandbox) }, killed, calls };
}

async function drain(manager: SandboxManager, onArtifacts = async (_: Artifact[]) => {}) {
  const events: SandboxEvent[] = [];
  for await (const event of manager.createAndExecute(task, credential, onArtifacts)) events.push(event);
  return events;
}

describe('SandboxManager', () => {
  it('uses pinned instructions in the Claude context and refuses a changed registry before creation', async () => {
    const sample = fixture();
    const snapshot = {
      schemaVersion: 1 as const, runtimeId: 'claude' as const, adapterVersion: 's1-claude' as const,
      runtimeVersion: null, templateReference: 'private-template',
      registryVersion: createHash('sha256').update('private-template').digest('hex'),
      templateIdentityKind: 'alias' as const, imageDigest: null,
      harnessId: '11111111-2222-4333-8444-555555555556', harnessName: 'Мой',
      harnessRevisionId: '11111111-2222-4333-8444-555555555557',
      instructionDigest: 'digest', instructions: 'Пиши кратко и создай CSV.',
      preparationFingerprint: 'fingerprint', modelId: credential.model,
    };
    const selected = { ...task, executionSnapshot: snapshot };
    const manager = new SandboxManager({ templateId: 'private-template', taskTimeoutMs: 5_400_000 }, sample.factory, logger);
    for await (const _ of manager.createAndExecute(selected, credential)) { /* drain */ }
    const context = vi.mocked(sample.sandbox.files.write).mock.calls.find(([path]) => path === '/workspace/CLAUDE.md')?.[1];
    expect(context).toContain(snapshot.instructions);
    const changed = new SandboxManager({ templateId: 'changed-template', taskTimeoutMs: 5_400_000 }, sample.factory, logger);
    await expect((async () => { for await (const _ of changed.createAndExecute(selected, credential)) { /* drain */ } })())
      .rejects.toMatchObject({ code: 'SANDBOX_CREATE_FAILED' });
    expect(sample.factory.create).toHaveBeenCalledTimes(1);
  });
  it('passes only FM runtime credentials and waits for durable artifacts before success and kill', async () => {
    const { sandbox, factory, killed, calls } = fixture();
    const manager = new SandboxManager({ templateId: 'private-template', taskTimeoutMs: 5_400_000 }, factory, logger);
    let persisted: Artifact[] = [];
    const events = await drain(manager, async (artifacts) => { persisted = artifacts; calls.push('persist'); });
    expect(factory.create).toHaveBeenCalledWith('private-template', expect.objectContaining({
      envs: { FM_API_KEY: credential.apiKey, FM_MODEL: credential.model, FM_CONTEXT_LENGTH: '196608' },
      timeoutMs: 5_400_000,
    }));
    expect(sandbox.commands.run).toHaveBeenCalledWith('/tmp/run-claude.sh', expect.objectContaining({ timeoutMs: expect.any(Number) }));
    const context = vi.mocked(sandbox.files.write).mock.calls.find(([path]) => path === '/workspace/CLAUDE.md')?.[1];
    expect(context).toContain('90 мин');
    expect(context).not.toContain('10 мин');
    expect(persisted[0]?.content).toEqual(Buffer.from([0, 255, 1]));
    expect(calls.indexOf('persist')).toBeLessThan(calls.indexOf('kill'));
    expect(events.map((event) => event.type)).toEqual(['agent_message', 'console_output', 'artifacts_ready', 'task_complete']);
    expect(calls.filter((cmd) => cmd.startsWith('sudo '))).toEqual([]);
    expect(calls.indexOf('test ! -L /workspace && test ! -L /artifacts'))
      .toBeLessThan(calls.indexOf('/tmp/run-claude.sh'));
    expect(killed).toHaveBeenCalledTimes(1);
  });

  it('repairs root-owned fixed directories with noninteractive sudo before writing or running the agent', async () => {
    const { sandbox, factory, killed, calls } = fixture();
    const baseRun = sandbox.commands.run;
    let writable = false;
    sandbox.commands.run = vi.fn(async (cmd, opts) => {
      calls.push(cmd);
      if (cmd === 'test ! -L /workspace && test ! -L /artifacts') return { stdout: '', stderr: '', exitCode: 0 };
      if (cmd === 'test -d /workspace && test -w /workspace && test -d /artifacts && test -w /artifacts') {
        return { stdout: '', stderr: '', exitCode: writable ? 0 : 1 };
      }
      if (cmd.startsWith('sudo -n install -d ')) {
        writable = true;
        return { stdout: '', stderr: '', exitCode: 0 };
      }
      return baseRun(cmd, opts);
    });
    const events = await drain(new SandboxManager({ templateId: 'private-template', taskTimeoutMs: 5_400_000 }, factory, logger));
    const repairIndex = calls.findIndex((cmd) => cmd.startsWith('sudo -n install -d '));
    expect(repairIndex).toBeGreaterThan(1);
    expect(calls[repairIndex]).toBe('sudo -n install -d -o "$(id -u)" -g "$(id -g)" -m 700 -- /workspace /artifacts');
    expect(calls[repairIndex]).not.toContain(credential.apiKey);
    expect(calls.filter((cmd) => cmd === 'test -d /workspace && test -w /workspace && test -d /artifacts && test -w /artifacts')).toHaveLength(2);
    expect(repairIndex).toBeLessThan(calls.indexOf('/tmp/run-claude.sh'));
    expect(sandbox.files.write).toHaveBeenCalled();
    expect(events.at(-1)?.type).toBe('task_complete');
    expect(killed).toHaveBeenCalledTimes(1);
  });

  it.each([
    { name: 'sudo denied', fail: 'sudo' },
    { name: 'post-repair directory check still fails', fail: 'recheck' },
    { name: 'symlink path', fail: 'symlink' },
  ])('stops before file writes and CLI on $name', async ({ fail }) => {
    const { sandbox, factory, killed, calls } = fixture();
    let repairAttempted = false;
    sandbox.commands.run = vi.fn(async (cmd) => {
      calls.push(cmd);
      if (cmd === 'test ! -L /workspace && test ! -L /artifacts') {
        return { stdout: '', stderr: '', exitCode: fail === 'symlink' ? 1 : 0 };
      }
      if (cmd === 'test -d /workspace && test -w /workspace && test -d /artifacts && test -w /artifacts') {
        return { stdout: '', stderr: '', exitCode: repairAttempted && fail !== 'recheck' ? 0 : 1 };
      }
      if (cmd.startsWith('sudo -n install -d ')) {
        repairAttempted = true;
        return { stdout: '', stderr: '', exitCode: fail === 'sudo' ? 1 : 0 };
      }
      throw new Error(`Unexpected command after failed preparation: ${cmd}`);
    });
    await expect(drain(new SandboxManager({ templateId: 'private-template', taskTimeoutMs: 5_400_000 }, factory, logger)))
      .rejects.toMatchObject({ code: 'STREAM_ERROR' });
    expect(sandbox.files.write).not.toHaveBeenCalled();
    expect(calls).not.toContain('/tmp/run-claude.sh');
    expect(calls.some((cmd) => cmd.startsWith('sudo '))).toBe(fail !== 'symlink');
    expect(killed).toHaveBeenCalledTimes(1);
  });

  it('never reports completion when CLI exits nonzero even after a result event', async () => {
    const { factory, killed } = fixture(1);
    const manager = new SandboxManager({ templateId: 'private-template', taskTimeoutMs: 5_400_000 }, factory, logger);
    const emitted: string[] = [];
    await expect((async () => {
      for await (const event of manager.createAndExecute(task, credential)) emitted.push(event.type);
    })()).rejects.toMatchObject({ code: 'AGENT_EXIT_FAILED' });
    expect(emitted).not.toContain('task_complete');
    expect(killed).toHaveBeenCalledTimes(1);
  });

  it('fails on a CLI-reported error despite zero exit code', async () => {
    const { factory } = fixture(0, { type: 'result', result: 'failed', is_error: true } as never);
    const manager = new SandboxManager({ templateId: 'private-template', taskTimeoutMs: 5_400_000 }, factory, logger);
    await expect(drain(manager)).rejects.toMatchObject({ code: 'AGENT_REPORTED_ERROR' });
  });

  it('kills only the active sandbox on interrupt', async () => {
    const { factory, killed } = fixture();
    const manager = new SandboxManager({ templateId: 'private-template', taskTimeoutMs: 5_400_000 }, factory, logger);
    await manager.interrupt(task.taskId);
    await expect(drain(manager)).rejects.toMatchObject({ code: 'STREAM_ERROR' });
    expect(factory.create).not.toHaveBeenCalled();
    expect(killed).not.toHaveBeenCalled();
  });

  it('interrupts an active sandbox and leaves a second task running', async () => {
    let started!: () => void;
    let rejectCli!: (error: Error) => void;
    const cliStarted = new Promise<void>((resolve) => { started = resolve; });
    const first = fixture();
    first.sandbox.commands.run = vi.fn(async (cmd: string) => {
      if (cmd === '/tmp/run-claude.sh') {
        started();
        return new Promise<{ stdout: string; stderr: string; exitCode: number }>((_, reject) => { rejectCli = reject; });
      }
      return { stdout: '', stderr: '', exitCode: 0 };
    });
    first.sandbox.kill = vi.fn(async () => { rejectCli(new Error('killed')); });
    const second = fixture();
    const factory: E2BSandboxFactory = { create: vi.fn()
      .mockResolvedValueOnce(first.sandbox).mockResolvedValueOnce(second.sandbox) };
    const manager = new SandboxManager({ templateId: 'private-template', taskTimeoutMs: 5_400_000 }, factory, logger);
    const firstEvents: string[] = [];
    const running = (async () => {
      for await (const event of manager.createAndExecute(task, credential)) firstEvents.push(event.type);
    })();
    await cliStarted;
    await manager.interrupt(task.taskId);
    await expect(running).rejects.toMatchObject({ code: 'AGENT_EXIT_FAILED' });
    expect(firstEvents).not.toContain('task_complete');
    expect(first.sandbox.kill).toHaveBeenCalled();
    const nextTask = { ...task, taskId: '22222222-2222-4333-8444-555555555555' };
    const nextEvents: SandboxEvent[] = [];
    for await (const event of manager.createAndExecute(nextTask, credential)) nextEvents.push(event);
    expect(nextEvents.at(-1)?.type).toBe('task_complete');
    expect(second.killed).toHaveBeenCalledTimes(1);
  });

  it('fails and kills sandbox when command rejects or artifact persistence fails', async () => {
    const rejected = fixture();
    rejected.sandbox.commands.run = vi.fn(async (cmd: string) => {
      if (cmd === '/tmp/run-claude.sh') throw new Error('agent crash');
      return { stdout: '', stderr: '', exitCode: 0 };
    });
    await expect(drain(new SandboxManager({ templateId: 'private', taskTimeoutMs: 5_400_000 }, rejected.factory, logger)))
      .rejects.toMatchObject({ code: 'AGENT_EXIT_FAILED' });
    expect(rejected.killed).toHaveBeenCalledTimes(1);
    const persist = fixture();
    await expect(drain(new SandboxManager({ templateId: 'private', taskTimeoutMs: 5_400_000 }, persist.factory, logger), async () => {
      throw new Error('database unavailable');
    })).rejects.toMatchObject({ code: 'STREAM_ERROR' });
    expect(persist.killed).toHaveBeenCalledTimes(1);
  });

  it('redacts FM key in split stdout/stderr and refuses artifacts containing the key', async () => {
    const sample = fixture();
    sample.sandbox.commands.run = vi.fn(async (cmd: string, opts?: { onStdout?: (v: string) => void; onStderr?: (v: string) => void }) => {
      if (cmd === '/tmp/run-claude.sh') {
        const line = JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: credential.apiKey }] } }) + '\n';
        opts?.onStdout?.(line.slice(0, 24));
        opts?.onStdout?.(line.slice(24));
        opts?.onStderr?.('problem ' + credential.apiKey.slice(0, 5));
        opts?.onStderr?.(credential.apiKey.slice(5) + '\n');
        opts?.onStdout?.(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, result: 'ok' }) + '\n');
      }
      if (cmd.startsWith('find /artifacts')) return { stdout: `/artifacts/leak.txt\t${credential.apiKey.length}\n`, stderr: '', exitCode: 0 };
      if (cmd.startsWith('base64 -w0')) return { stdout: Buffer.from(credential.apiKey).toString('base64'), stderr: '', exitCode: 0 };
      return { stdout: '', stderr: '', exitCode: 0 };
    });
    const events: SandboxEvent[] = [];
    await expect((async () => {
      for await (const event of new SandboxManager({ templateId: 'private', taskTimeoutMs: 5_400_000 }, sample.factory, logger)
        .createAndExecute(task, credential)) events.push(event);
    })()).rejects.toMatchObject({ code: 'ARTIFACT_COLLECT_FAILED' });
    expect(JSON.stringify(events)).not.toContain(credential.apiKey);
    expect(events.some((event) => event.type === 'task_complete')).toBe(false);
    expect(sample.killed).toHaveBeenCalledTimes(1);
  });

  it('redacts a key after JSON unicode escapes decode it', async () => {
    const sample = fixture();
    sample.sandbox.commands.run = vi.fn(async (cmd: string, opts?: { onStdout?: (v: string) => void }) => {
      if (cmd === '/tmp/run-claude.sh') {
        const escaped = [...credential.apiKey].map((char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`).join('');
        opts?.onStdout?.(`{"type":"assistant","message":{"content":[{"type":"text","text":"${escaped}"}]}}\n`);
        opts?.onStdout?.('{"type":"result","subtype":"success","is_error":false,"result":"done"}\n');
      }
      if (cmd.startsWith('find /artifacts')) return { stdout: '', stderr: '', exitCode: 0 };
      return { stdout: '', stderr: '', exitCode: 0 };
    });
    const events = await drain(new SandboxManager({ templateId: 'private', taskTimeoutMs: 5_400_000 }, sample.factory, logger));
    expect(JSON.stringify(events)).not.toContain(credential.apiKey);
    expect(events.find((event) => event.type === 'agent_message')?.data['text']).toBe('[REDACTED]');
  });

  it('rejects a credential-bearing artifact filename before persistence or event emission', async () => {
    const sample = fixture();
    sample.sandbox.commands.run = vi.fn(async (cmd: string, opts?: { onStdout?: (v: string) => void }) => {
      if (cmd === '/tmp/run-claude.sh') opts?.onStdout?.('{"type":"result","subtype":"success","is_error":false,"result":"done"}\n');
      if (cmd.startsWith('find /artifacts')) return { stdout: `/artifacts/${credential.apiKey}.txt\t3\n`, stderr: '', exitCode: 0 };
      if (cmd.startsWith('base64 -w0')) return { stdout: Buffer.from('abc').toString('base64'), stderr: '', exitCode: 0 };
      return { stdout: '', stderr: '', exitCode: 0 };
    });
    const persisted = vi.fn(async () => {});
    await expect(drain(new SandboxManager({ templateId: 'private', taskTimeoutMs: 5_400_000 }, sample.factory, logger), persisted))
      .rejects.toMatchObject({ code: 'ARTIFACT_COLLECT_FAILED' });
    expect(persisted).not.toHaveBeenCalled();
  });
});

describe('OpenCode managed web through the real SandboxManager', () => {
  const model = 'MiniMaxAI/MiniMax-M2.5';
  const home = '/home/user/.local/share/e2b-agent/opencode';
  const selector = 'opencode-template:build-00000000-0000-4000-8000-000000000000';
  const config = JSON.stringify({ $schema: 'https://opencode.ai/config.json', model: `cloudru_fm/${model}`,
    provider: { cloudru_fm: { npm: '@ai-sdk/openai-compatible', name: 'Cloud.ru FM',
      options: { baseURL: 'https://foundation-models.api.cloud.ru/v1', apiKey: '{env:FM_API_KEY}' },
      models: { [model]: { name: model, limit: { context: 196608, output: 32000 } } } } }, shell: '/bin/bash',
    permission: { bash: 'allow', read: 'allow', edit: 'allow',
      external_directory: { '/workspace/**': 'allow', '/artifacts/**': 'allow' }, webfetch: 'deny', websearch: 'deny' } });
  function owned(mutate: boolean, purpose: 'user' | 'runtime_validation' = 'user') {
    const writes = new Map<string, string>();
    const revoke = vi.fn(); const dispatch = vi.fn(async () => ({}));
    const backgroundKill = vi.fn(async () => true); const disconnect = vi.fn(async () => {});
    const identity = (runtime: string) => JSON.stringify({ runtime, model,
      base: 'https://foundation-models.api.cloud.ru/v1', context: '196608' });
    const values: Record<string, string> = {
      [`${home}/opencode.json`]: config, [`${home}/profile.json`]: identity('opencode'),
      [`${home}/runtime-env.json`]: JSON.stringify({ OPENCODE_CONFIG: `${home}/opencode.json`,
        OPENCODE_DISABLE_EXTERNAL_SKILLS: '1', OPENCODE_DISABLE_DEFAULT_PLUGINS: '1', OPENCODE_DISABLE_MODELS_FETCH: '1' }),
      '/tmp/manus-handoff.json': JSON.stringify({ exitCode: 0, step: 0, log: '', truncated: false,
        cwd: '/workspace', env: { ORDINARY: 'retained' } }),
    };
    const sandbox: E2BSandbox = { sandboxId: 'owned-opencode', files: {
      write: vi.fn(async (path, content) => { let value = Buffer.isBuffer(content) ? content.toString('utf8') : content;
        if (mutate && path === `${home}/opencode.json` && value.includes('manus_web')) value = value.replace('"oauth": false', '"oauth": true');
        writes.set(path, value); }),
      read: vi.fn(async (path) => writes.get(path) ?? values[path] ?? ''),
    }, commands: { run: vi.fn(async (cmd, opts) => {
      if (cmd === '/usr/local/bin/node --version') return { stdout: 'v22.0.0', stderr: '', exitCode: 0 };
      if (cmd.includes('shutil.which("opencode")')) return { stdout: JSON.stringify({ path: '/usr/local/bin/opencode', sha256: 'a'.repeat(64) }), stderr: '', exitCode: 0 };
      if (cmd.includes('S4C_SKILL_SCAN')) return { stdout: JSON.stringify({ activeRoot: null, entryCount: 0, markers: [] }), stderr: '', exitCode: 0 };
      if (cmd.includes('base64,json,os,stat,sys')) return { stdout: '[]', stderr: '', exitCode: 0 };
      if (cmd.includes('AGENTS.md') && cmd.startsWith('if test -e')) return { stdout: '', stderr: '', exitCode: 2 };
      if (cmd === '/tmp/run-opencode.sh') opts?.onStdout?.('{"type":"step_finish","part":{"type":"step-finish","reason":"stop"}}\n');
      if (cmd.startsWith('find /artifacts')) return { stdout: '', stderr: '', exitCode: 0 };
      return { stdout: '', stderr: '', exitCode: 0 };
    }), startBackground: vi.fn(async (_cmd, opts) => {
      opts.onStdout(JSON.stringify({ version: 1, nonce: opts.envs!.MANUS_WEB_NONCE, ready: true }) + '\n');
      return { pid: 8, sendStdin: async () => {}, wait: () => new Promise(() => {}), kill: backgroundKill, disconnect };
    }) }, kill: vi.fn(async () => {}) };
    const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'opencode-template',
      expectedBuildId: '00000000-0000-4000-8000-000000000000', selector, operatorAssetRevision: 'fixture',
      cliVersion: '1.18.35', profileSchemaVersion: 1 as const, launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64),
      helperSha256: 'c'.repeat(64), imageDigest: null };
    const common = { schemaVersion: 6 as const, runtimeId: 'opencode' as const, purpose, templateReference: selector,
      registryVersion: createHash('sha256').update(selector).digest('hex'), modelId: model, contextLength: 196608,
      modelMetadataVersion: MODEL_METADATA_VERSION, outputTokenBudget: OPENCODE_OUTPUT_TOKEN_BUDGET as typeof OPENCODE_OUTPUT_TOKEN_BUDGET,
      adapterVersion: OPENCODE_ADAPTER_VERSION as typeof OPENCODE_ADAPTER_VERSION,
      parserVersion: OPENCODE_PARSER_VERSION as typeof OPENCODE_PARSER_VERSION, asset,
      authorization: { checkId: '11111111-2222-4333-8444-555555555560', settingsVersion: 1,
        configurationGeneration: '11111111-2222-4333-8444-555555555561' } };
    const material = { harnessId: '11111111-2222-4333-8444-555555555563', harnessName: 'Selected',
      harnessRevisionId: '11111111-2222-4333-8444-555555555564', instructionDigest: 'a'.repeat(64), instructions: 'Selected',
      sourceBinding: null, recipe: null, preparationFingerprint: null, preparationValidationId: null, preparationMaxMs: null };
    const web = { version: 1 as const, runtimeId: 'opencode' as const, providerAccountId: 'fixture', policyRevision: 'v1',
      bundleDigest: webMcpAssetDigest(), configDigest: webMcpConfigDigest('opencode'),
      generation: '11111111-2222-4333-8444-555555555569' };
    const task: TaskInput & { webHost?: { revoke: typeof revoke; call: typeof dispatch } } = {
      taskId: '11111111-2222-4333-8444-555555555562', text: 'Selected', files: [], template: null,
      executionSnapshot: purpose === 'user' ? { ...common, material, web } : { ...common, material: null, nonce: 'a'.repeat(48) },
      webHost: purpose === 'user' ? { revoke, call: dispatch } : undefined,
    };
    const manager = new SandboxManager({ templateId: 'claude', taskTimeoutMs: 120000 }, { create: async () => sandbox }, logger,
      { pre: async () => {}, guest: async () => {} });
    return { manager, sandbox, task, writes, revoke, dispatch, backgroundKill, disconnect };
  }
  it.each([false, true])('rejects changed managed configuration before FM delivery: mutation=%s', async (mutation) => {
    const f = owned(mutation);
    const run = async () => { const events: SandboxEvent[] = [];
      for await (const event of f.manager.createAndExecute(f.task, { apiKey: 'fm-secret-sentinel', model })) events.push(event);
      return events; };
    if (mutation) {
      await expect(run()).rejects.toThrow();
      expect(f.sandbox.commands.run).not.toHaveBeenCalledWith('/tmp/run-opencode.sh', expect.anything());
    } else {
      expect((await run()).some((event) => event.type === 'task_complete')).toBe(true);
      expect(f.sandbox.commands.run).toHaveBeenCalledWith('/tmp/run-opencode.sh', expect.anything());
    }
    expect(f.revoke).toHaveBeenCalled(); expect(f.dispatch).not.toHaveBeenCalled();
    expect(f.backgroundKill).toHaveBeenCalled(); expect(f.disconnect).toHaveBeenCalled();
    expect(f.sandbox.kill).toHaveBeenCalled();
  });
  it('rejects validation web authority before creating an OpenCode sandbox', async () => {
    const f = owned(false, 'runtime_validation');
    const create = vi.fn(async () => f.sandbox);
    const web = { version: 1 as const, runtimeId: 'opencode' as const, providerAccountId: 'fixture', policyRevision: 'v1',
      bundleDigest: webMcpAssetDigest(), configDigest: webMcpConfigDigest('opencode'),
      generation: '11111111-2222-4333-8444-555555555569' };
    const forged = { ...f.task, webHost: { revoke: f.revoke, call: f.dispatch },
      executionSnapshot: { ...f.task.executionSnapshot!, web } } as TaskInput & { webHost: { revoke: typeof f.revoke; call: typeof f.dispatch } };
    const manager = new SandboxManager({ templateId: 'claude', taskTimeoutMs: 120000 }, { create }, logger,
      { pre: async () => {}, guest: async () => {} });
    await expect((async () => { for await (const _ of manager.createAndExecute(forged,
      { apiKey: 'fm-secret-sentinel', model })) { /* drain */ } })()).rejects.toThrow('Web capability binding unavailable');
    expect(create).not.toHaveBeenCalled(); expect(f.dispatch).not.toHaveBeenCalled();
  });
});
