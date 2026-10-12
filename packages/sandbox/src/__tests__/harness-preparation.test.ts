import { describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { chmodSync, mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import type { Logger } from 'pino';
import type { TaskInput } from '@manusru/shared';
import { SandboxManager, type E2BSandbox } from '../sandbox-manager.js';
import { AuthenticationError, SandboxError as E2BSandboxError } from 'e2b';
import { isDefinitiveCreateRejection } from '../create-outcome.js';
const credential = { apiKey: 'fm-private', model: 'MiniMaxAI/MiniMax-M2.5' };
const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'template',
  expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'template:build-00000000-0000-4000-8000-000000000000',
  operatorAssetRevision: 'r1', cliVersion: '2.1.296', profileSchemaVersion: 1 as const,
  launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: 'c'.repeat(64), imageDigest: null };
const task: TaskInput = { taskId: '11111111-2222-4333-8444-555555555555', text: 'answer', files: [], template: null,
  executionSnapshot: { schemaVersion: 3, adapterVersion: 's3-claude-preparation', runtimeId: 'claude', runtimeVersion: null,
    templateReference: asset.selector, registryVersion: createHash('sha256').update(asset.selector).digest('hex'),
    templateIdentityKind: 'alias', imageDigest: null, harnessId: '11111111-2222-4333-8444-555555555556',
    harnessName: 'name', harnessRevisionId: '11111111-2222-4333-8444-555555555557', instructionDigest: 'digest',
    instructions: '', preparationFingerprint: 'fingerprint', modelId: credential.model, recipe: { schemaVersion: 1,
      steps: ['export TEST_VALUE=ok'], cwd: '/workspace', timeoutMs: 300000 }, asset, sourceBinding: null,
    preparationValidationId: '11111111-2222-4333-8444-555555555558', preparationMaxMs: 900000, networkProfile: 'npm-bootstrap-v1' } };
const logger = { info: vi.fn(), error: vi.fn() } as unknown as Logger;
function sandbox(): E2BSandbox {
  return { sandboxId: 'owned-id', files: { write: vi.fn(async () => {}), read: vi.fn(async (path) => path === '/tmp/manus-handoff.json'
    ? JSON.stringify({ exitCode: 0, step: 1, log: '', truncated: false, cwd: '/workspace/sub',
      env: { TEST_VALUE: 'ok', NODE_ENV: 'production', PYTHONUNBUFFERED: '1' } }) : 'summary') },
  commands: { run: vi.fn(async (cmd, opts) => {
    if (cmd === '/tmp/run-claude.sh') opts?.onStdout?.('{"type":"result","subtype":"success","is_error":false,"result":"ok"}\n');
    if (cmd.startsWith('find /artifacts')) return { stdout: '', stderr: '', exitCode: 0 };
    return { stdout: '', stderr: '', exitCode: 0 };
  }) }, kill: vi.fn(async () => {}) };
}
describe('keyless task preparation boundary', () => {
  it('distinguishes an HTTP create rejection from an uncertain transport failure', () => {
    expect(isDefinitiveCreateRejection(new AuthenticationError('Unauthorized'))).toBe(true);
    expect(isDefinitiveCreateRejection(new E2BSandboxError('403: Forbidden'))).toBe(true);
    expect(isDefinitiveCreateRejection(new Error('socket closed'))).toBe(false);
  });
  it('creates without FM and injects it only into the agent command', async () => {
    const guest = sandbox();
    const factory = { create: vi.fn(async () => guest) };
    const order: string[] = [];
    const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 3600000 }, factory, logger,
      { pre: async () => { order.push('pre'); }, guest: async () => { order.push('guest'); } });
    for await (const _ of manager.createAndExecute(task, credential)) { /* drain */ }
    expect(factory.create).toHaveBeenCalledWith(asset.selector, expect.objectContaining({ envs: {}, networkProfile: 'npm-bootstrap-v1' }));
    const runs = vi.mocked(guest.commands.run).mock.calls;
    const prep = runs.find(([cmd]) => cmd.startsWith('python3 /tmp/manus-harness-prepare.py'))!;
    const cli = runs.find(([cmd]) => cmd === '/tmp/run-claude.sh')!;
    expect(prep[1]?.envs).toEqual({ FM_MODEL: credential.model, FM_CONTEXT_LENGTH: '196608' });
    expect(cli[1]?.envs).toEqual({ FM_API_KEY: credential.apiKey, FM_MODEL: credential.model, FM_CONTEXT_LENGTH: '196608' });
    expect(order).toEqual(['pre', 'guest']);
    expect(vi.mocked(guest.files.write).mock.calls.find(([path]) => path === '/tmp/run-claude.sh')?.[1]).toContain("cd '/workspace/sub'");
    expect(vi.mocked(guest.files.write).mock.calls.find(([path]) => path === '/tmp/run-claude.sh')?.[1]).toContain('/usr/bin/python3 /opt/e2b-agent/run-agent.py');
  });
  it('restores only validated handoff values after login Bash resets PATH', async () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'manus-login-handoff-')));
    try {
      const workspace = join(root, 'workspace'); const ownBin = join(root, 'own-bin');
      mkdirSync(workspace); mkdirSync(ownBin);
      const dollarMarker = join(root, 'dollar-marker'); const backtickMarker = join(root, 'backtick-marker');
      const special = `space = apostrophe ' $(touch ${dollarMarker}) \`touch ${backtickMarker}\`\nnext line`;
      const env = { PATH: `${ownBin}:/usr/bin:/bin`, TERM: '', CI: '', NODE_ENV: 'production', SPECIAL: special };
      const guest = sandbox();
      guest.files.read = vi.fn(async (path) => path === '/tmp/manus-handoff.json'
        ? JSON.stringify({ exitCode: 0, step: 1, log: '', truncated: false, cwd: '/workspace/sub', env }) : 'summary');
      const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 3600000 },
        { create: async () => guest }, logger, { pre: async () => {}, guest: async () => {} });
      for await (const _ of manager.createAndExecute(task, credential)) { /* drain */ }
      const script = vi.mocked(guest.files.write).mock.calls.find(([path]) => path === '/tmp/run-claude.sh')?.[1];
      expect(typeof script).toBe('string');
      expect(script).not.toContain(credential.apiKey);
      expect(script).not.toContain('synthetic-fm-nonce');
      const cli = vi.mocked(guest.commands.run).mock.calls.find(([command]) => command === '/tmp/run-claude.sh');
      expect(cli?.[1]?.envs).toEqual({ FM_API_KEY: credential.apiKey, FM_MODEL: credential.model, FM_CONTEXT_LENGTH: '196608' });
      writeFileSync(join(root, '.bash_profile'), 'export PATH=/usr/bin:/bin\n');
      writeFileSync(join(ownBin, 'own-command'), '#!/bin/sh\nprintf own-bin-ok');
      chmodSync(join(ownBin, 'own-command'), 0o700);
      const stub = join(root, 'run-agent.py');
      writeFileSync(stub, 'import json,os,subprocess,sys\nprint(json.dumps({"path":os.environ["PATH"],"cwd":os.getcwd(),"term":os.environ.get("TERM"),"ci":os.environ.get("CI"),"special":os.environ["SPECIAL"],"node":os.environ["NODE_ENV"],"fm":os.environ["FM_API_KEY"],"argv":sys.argv,"wrapper":subprocess.check_output(["own-command"]).decode()}))\n');
      const prompt = join(root, 'prompt.txt'); writeFileSync(prompt, 'synthetic prompt');
      const launcher = join(root, 'run-claude.sh');
      writeFileSync(launcher, String(script).replaceAll("cd '/workspace/sub'", `cd '${workspace}'`)
        .replaceAll('/opt/e2b-agent/run-agent.py', stub).replaceAll('/tmp/prompt.txt', prompt));
      chmodSync(launcher, 0o700);
      const loginPath = spawnSync('/bin/bash', ['-l', '-c', 'printf %s "$PATH"'], { encoding: 'utf8',
        env: { HOME: root, PATH: env.PATH } });
      expect(loginPath.status).toBe(0);
      expect(loginPath.stdout).not.toBe(env.PATH);
      const invocation = spawnSync('/bin/bash', ['-l', '-c', launcher], { encoding: 'utf8',
        env: { HOME: root, PATH: `${ownBin}:/usr/bin:/bin`, FM_API_KEY: 'synthetic-fm-nonce',
          FM_MODEL: credential.model, FM_CONTEXT_LENGTH: '196608' } });
      expect(invocation.status, invocation.stderr).toBe(0);
      const observed = JSON.parse(invocation.stdout) as Record<string, unknown>;
      expect(JSON.stringify(observed.argv)).not.toContain('synthetic-fm-nonce');
      expect(observed).toMatchObject({ path: env.PATH, cwd: workspace, term: '', ci: '',
        special, node: 'production', fm: 'synthetic-fm-nonce', wrapper: 'own-bin-ok' });
      expect(existsSync(dollarMarker)).toBe(false);
      expect(existsSync(backtickMarker)).toBe(false);
      expect(readFileSync(prompt, 'utf8')).toBe('synthetic prompt');
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
  it('repairs workspace before staging or recipe execution in a task', async () => {
    const guest = sandbox();
    let writableChecks = 0;
    const commands: string[] = [];
    const original = guest.commands.run;
    guest.commands.run = vi.fn(async (command, options) => {
      commands.push(command);
      if (command.startsWith('test -d /workspace')) return { exitCode: writableChecks++ === 0 ? 1 : 0, stdout: '', stderr: '' };
      return original(command, options);
    });
    const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 3600000 },
      { create: async () => guest }, logger, { pre: async () => {}, guest: async () => {} });
    for await (const _ of manager.createAndExecute(task, credential)) { /* drain */ }
    const repair = commands.findIndex((command) => command.startsWith('sudo -n install'));
    const preparation = commands.findIndex((command) => command.startsWith('python3 /tmp/manus-harness-prepare.py'));
    expect(repair).toBeGreaterThan(0);
    expect(preparation).toBeGreaterThan(repair);
    expect(guest.kill).toHaveBeenCalledOnce();
  });
  it('kills a task sandbox when workspace repair fails before user code', async () => {
    const guest = sandbox();
    const original = guest.commands.run;
    guest.commands.run = vi.fn(async (command, options) => {
      if (command.startsWith('test -d /workspace') || command.startsWith('sudo -n install')) {
        return { exitCode: 1, stdout: '', stderr: '' };
      }
      return original(command, options);
    });
    const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 3600000 },
      { create: async () => guest }, logger, { pre: async () => {}, guest: async () => {} });
    await expect((async () => { for await (const _ of manager.createAndExecute(task, credential)) { /* drain */ } })()).rejects.toThrow();
    expect(guest.kill).toHaveBeenCalledOnce();
    expect(vi.mocked(guest.commands.run).mock.calls.some(([command]) => command.startsWith('python3 /tmp/manus-harness-prepare.py'))).toBe(false);
  });
  it.each(['preflight', 'upload'] as const)('refuses recipe and CLI dispatch after cancellation during %s', async (held) => {
    const guest = sandbox();
    guest.kill = vi.fn(async () => { throw new Error('kill failed'); });
    let release!: () => void;
    let entered!: () => void;
    const waiting = new Promise<void>((resolve) => { entered = resolve; });
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const originalRun = guest.commands.run;
    const originalWrite = guest.files.write;
    guest.commands.run = vi.fn(async (command, options) => {
      if (held === 'preflight' && command.startsWith('test -d /workspace')) { entered(); await gate; }
      return originalRun(command, options);
    });
    guest.files.write = vi.fn(async (path, content) => {
      if (held === 'upload' && path === '/tmp/manus-recipe.json') { entered(); await gate; }
      return originalWrite(path, content);
    });
    const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 3600000 },
      { create: async () => guest }, logger, { pre: async () => {}, guest: async () => {} });
    const running = (async () => { for await (const _ of manager.createAndExecute(task, credential)) { /* drain */ } })();
    await waiting;
    await expect(manager.interrupt(task.taskId)).rejects.toThrow('kill failed');
    release();
    await expect(running).rejects.toThrow('Task interrupted');
    expect(vi.mocked(guest.commands.run).mock.calls.some(([command]) =>
      command.startsWith('python3 /tmp/manus-harness-prepare.py') || command === '/tmp/run-claude.sh')).toBe(false);
    expect(guest.kill).toHaveBeenCalled();
  });
  it('preserves TERM and CI exported by the selected recipe', async () => {
    const guest = sandbox();
    guest.files.read = vi.fn(async (path) => path === '/tmp/manus-handoff.json'
      ? JSON.stringify({ exitCode: 0, step: 1, log: '', truncated: false, cwd: '/workspace',
        env: { TERM: 'xterm-256color', CI: 'custom-ci' } }) : 'summary');
    const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 3600000 },
      { create: async () => guest }, logger, { pre: async () => {}, guest: async () => {} });
    for await (const _ of manager.createAndExecute(task, credential)) { /* drain */ }
    const script = vi.mocked(guest.files.write).mock.calls.find(([path]) => path === '/tmp/run-claude.sh')?.[1];
    expect(script).not.toContain('export TERM=dumb');
    expect(script).not.toContain('export CI=1');
    expect(script).toContain("'TERM=xterm-256color'");
    expect(script).toContain("'CI=custom-ci'");
  });
  it('does not inject FM after cancellation during preparation', async () => {
    const guest = sandbox();
    const original = guest.commands.run;
    const factory = { create: vi.fn(async () => guest) };
    const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 3600000 }, factory, logger,
      { pre: async () => {}, guest: async () => {} });
    guest.commands.run = vi.fn(async (cmd, opts) => {
      if (cmd.startsWith('python3 /tmp/manus-harness-prepare.py')) await manager.interrupt(task.taskId);
      return original(cmd, opts);
    });
    await expect((async () => { for await (const _ of manager.createAndExecute(task, credential)) { /* drain */ } })())
      .rejects.toThrow('Task interrupted');
    expect(vi.mocked(guest.commands.run).mock.calls.some(([cmd]) => cmd === '/tmp/run-claude.sh')).toBe(false);
  });
  it('kills a late create after cancellation without running user commands', async () => {
    const guest = sandbox();
    let release!: (value: E2BSandbox) => void;
    const factory = { create: vi.fn(() => new Promise<E2BSandbox>((resolve) => { release = resolve; })) };
    const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 3600000 }, factory, logger,
      { pre: async () => {}, guest: async () => {} });
    const running = (async () => { for await (const _ of manager.createAndExecute(task, credential)) { /* drain */ } })();
    await vi.waitFor(() => expect(factory.create).toHaveBeenCalled());
    await manager.interrupt(task.taskId);
    release(guest);
    await expect(running).rejects.toThrow('Task interrupted');
    expect(guest.kill).toHaveBeenCalled();
    expect(guest.commands.run).not.toHaveBeenCalled();
  });
  it('records and kills a create that resolves after the task deadline', async () => {
    const guest = sandbox();
    let release!: (value: E2BSandbox) => void;
    const factory = { create: vi.fn(() => new Promise<E2BSandbox>((resolve) => { release = resolve; })) };
    const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 3600000 }, factory, logger,
      { pre: async () => {}, guest: async () => {} });
    const known = vi.fn(async (_id: string) => {});
    const cleanup = vi.fn(async (_state: 'confirmed' | 'failed') => {});
    const running = (async () => { for await (const _ of manager.createAndExecute(
      { ...task, deadlineAt: Date.now() + 30 }, credential, undefined,
      { pending: async () => {}, known, unknown: async () => {}, cleanup },
    )) { /* drain */ } })();
    const outcome = running.then(() => null, (error: unknown) => error);
    await vi.waitFor(() => expect(factory.create).toHaveBeenCalled());
    expect((await outcome as Error).message).toBe('Could not create private E2B sandbox');
    release(guest);
    await vi.waitFor(() => expect(cleanup).toHaveBeenCalledWith('confirmed'));
    expect(known).toHaveBeenCalledWith('owned-id');
    expect(guest.kill).toHaveBeenCalledOnce();
    expect(guest.commands.run).not.toHaveBeenCalled();
  });
  it('does not block admission after a definitive create rejection', async () => {
    const factory = { create: vi.fn(async () => { throw new AuthenticationError('Unauthorized'); }) };
    const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 3600000 }, factory, logger,
      { pre: async () => {}, guest: async () => {} });
    const notCreated = vi.fn(async () => {});
    const unknown = vi.fn(async () => {});
    await expect((async () => { for await (const _ of manager.createAndExecute(task, credential, undefined,
      { pending: async () => {}, notCreated, known: async () => {}, unknown, cleanup: async () => {} })) { /* drain */ } })())
      .rejects.toThrow('Could not create private E2B sandbox');
    expect(notCreated).toHaveBeenCalledOnce();
    expect(unknown).not.toHaveBeenCalled();
  });
  it('kills a late sandbox even when saving its ID fails', async () => {
    const guest = sandbox();
    let release!: (value: E2BSandbox) => void;
    const factory = { create: vi.fn(() => new Promise<E2BSandbox>((resolve) => { release = resolve; })) };
    const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 3600000 }, factory, logger,
      { pre: async () => {}, guest: async () => {} });
    const known = vi.fn(async () => { throw new Error('DB unavailable'); });
    const running = (async () => { for await (const _ of manager.createAndExecute({ ...task, deadlineAt: Date.now() + 30 },
      credential, undefined, { pending: async () => {}, known, unknown: async () => {}, cleanup: async () => {} })) { /* drain */ } })();
    const outcome = running.then(() => null, (error: unknown) => error);
    await vi.waitFor(() => expect(factory.create).toHaveBeenCalled());
    await outcome;
    release(guest);
    await vi.waitFor(() => expect(guest.kill).toHaveBeenCalledOnce());
    expect(known).toHaveBeenCalled();
  });
  it('retries a normal create ID write after bounded kill fails', async () => {
    const guest = sandbox();
    guest.kill = vi.fn(async () => { throw new Error('kill failed'); });
    const known = vi.fn().mockRejectedValueOnce(new Error('temporary DB failure')).mockResolvedValue(undefined);
    const cleanup = vi.fn(async () => {});
    const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 3600000 },
      { create: async () => guest }, logger, { pre: async () => {}, guest: async () => {} });
    await expect((async () => { for await (const _ of manager.createAndExecute(task, credential, undefined,
      { pending: async () => {}, known, unknown: async () => {}, cleanup })) { /* drain */ } })()).rejects.toThrow();
    expect(known).toHaveBeenCalledTimes(2);
    expect(known).toHaveBeenNthCalledWith(1, 'owned-id');
    expect(guest.kill).toHaveBeenCalledOnce();
    expect(cleanup).toHaveBeenCalledWith('failed');
    expect(guest.commands.run).not.toHaveBeenCalled();
  });
  it('keeps the ID-less demo task cleanup callback', async () => {
    const guest = sandbox();
    delete guest.sandboxId;
    const cleanup = vi.fn(async () => {});
    const manager = new SandboxManager({ templateId: 'demo', taskTimeoutMs: 3600000 },
      { create: async () => guest }, logger);
    for await (const _ of manager.createAndExecute({ taskId: task.taskId, text: 'demo', files: [], template: null },
      credential, undefined, { pending: async () => {}, known: async () => {}, unknown: async () => {}, cleanup })) { /* drain */ }
    expect(cleanup).toHaveBeenCalledWith('confirmed');
  });
  it('bounds a stalled asset identity check by the original task deadline', async () => {
    const factory = { create: vi.fn(async () => sandbox()) };
    const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 3600000 }, factory, logger,
      { pre: async () => new Promise<void>(() => {}), guest: async () => {} });
    const started = Date.now();
    await expect((async () => { for await (const _ of manager.createAndExecute({ ...task, deadlineAt: started + 30 }, credential)) { /* drain */ } })())
      .rejects.toThrow();
    expect(Date.now() - started).toBeLessThan(1000);
    expect(factory.create).not.toHaveBeenCalled();
  });
  it('bounds interrupt cleanup even if the SDK kill promise never settles', async () => {
    vi.useFakeTimers();
    try {
      const guest = sandbox();
      guest.kill = vi.fn(() => new Promise<void>(() => {}));
      const manager = new SandboxManager({ templateId: asset.selector, taskTimeoutMs: 3600000 },
        { create: async () => guest }, logger);
      (manager as unknown as { active: Map<string, E2BSandbox> }).active.set(task.taskId, guest);
      const outcome = manager.interrupt(task.taskId).then(() => null, (error: unknown) => error);
      await vi.advanceTimersByTimeAsync(10001);
      expect((await outcome as Error).message).toBe('Execution deadline elapsed');
    } finally { vi.useRealTimers(); }
  });
});
