import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { describe, expect, it, vi } from 'vitest';
import type { Logger } from 'pino';
import { HERMES_ADAPTER_VERSION, HERMES_PARSER_VERSION, MODEL_METADATA_VERSION, type TaskInput } from '@manusru/shared';
import { SandboxManager, type E2BSandbox } from '../sandbox-manager.js';
import { webMcpAssetDigest, webMcpConfigDigest } from '../mcp-relay.js';

const model = 'MiniMaxAI/MiniMax-M2.5';
const selector = 'fixture-hermes:build-00000000-0000-4000-8000-000000000000';
const home = '/home/user/.local/share/e2b-agent/hermes';
const nonce = 'a'.repeat(48);
const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'fixture-hermes',
  expectedBuildId: '00000000-0000-4000-8000-000000000000', selector, operatorAssetRevision: 'synthetic',
  cliVersion: 'Hermes Agent vunknown (2026.9.24)', profileSchemaVersion: 1 as const,
  launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: 'c'.repeat(64), imageDigest: null };
const config = JSON.stringify({ providers: { cloudru_fm: { api: 'https://foundation-models.api.cloud.ru/v1',
  key_env: 'FM_API_KEY', transport: 'chat_completions', context_length: 196608, discover_models: false } },
  model: { provider: 'custom:cloudru_fm', default: model }, terminal: { backend: 'local', cwd: '.' },
  agent: { disabled_toolsets: ['web', 'search'], max_iterations: 80, system_prompt: 'Recipe guidance !IMPORTANT' } });
const common = { schemaVersion: 7 as const, runtimeId: 'hermes' as const, templateReference: selector,
  registryVersion: createHash('sha256').update(selector).digest('hex'), modelId: model, contextLength: 196608,
  modelMetadataVersion: MODEL_METADATA_VERSION, adapterVersion: HERMES_ADAPTER_VERSION as typeof HERMES_ADAPTER_VERSION,
  parserVersion: HERMES_PARSER_VERSION as typeof HERMES_PARSER_VERSION,
  asset, authorization: { checkId: '11111111-2222-4333-8444-555555555560', settingsVersion: 1,
    configurationGeneration: '11111111-2222-4333-8444-555555555561' } };

function fixture(terminal: object, cliCode = 0, withSource = false,
  options: { handoffEnv?: Record<string, string>; managedConfig?: string; alterHookAtRunnerWrite?: boolean; mutateManagedWeb?: boolean } = {}) {
  const writes = new Map<string, string>();
  const sandbox: E2BSandbox = { sandboxId: 'owned-hermes', files: {
    write: vi.fn(async (path, content) => { let value = Buffer.isBuffer(content) ? content.toString('utf8') : content;
      if (options.mutateManagedWeb && path === `${home}/config.yaml` && value.includes('mcp_servers'))
        value = value.replace('"resources": false', '"resources": true');
      writes.set(path, value);
      if (path === '/tmp/run-hermes.sh' && options.alterHookAtRunnerWrite) writes.set(`${home}/manus-path-restore.sh`, 'export PATH=/usr/bin\n'); }),
    read: vi.fn(async (path) => writes.get(path) ?? ({ '/tmp/manus-handoff.json': JSON.stringify({ exitCode: 0, step: 0, log: '', truncated: false, cwd: '/workspace/qa', env: options.handoffEnv ?? { ORDINARY: 'retained', PATH: '/workspace/bin:/usr/bin', TERMINAL_CWD: '.' } }),
      [`${home}/config.yaml`]: config, [`${home}/profile.json`]: JSON.stringify({ runtime: 'hermes', model,
        base: 'https://foundation-models.api.cloud.ru/v1', context: '196608' }),
      [`${home}/runtime-env.json`]: JSON.stringify({ HERMES_HOME: home }),
      '/etc/hermes/config.yaml': options.managedConfig ?? '' } as Record<string, string>)[path] ?? ''),
  }, commands: { run: vi.fn(async (cmd, opts) => {
    if (cmd === '/usr/local/bin/node --version') return { stdout: 'v22.0.0', stderr: '', exitCode: 0 };
    if (cmd.includes('shutil.which("hermes")')) return { stdout: JSON.stringify({ path: '/usr/local/bin/hermes', sha256: 'e'.repeat(64) }), stderr: '', exitCode: 0 };
    if (cmd.includes('markers=[]')) return { stdout: JSON.stringify({ count: 0, markers: [] }), stderr: '', exitCode: 0 };
    if (cmd.includes('chr(10).join')) return { stdout: options.managedConfig ? '/etc/hermes/config.yaml\n' : '', stderr: '', exitCode: 0 };
    if (cmd.includes("print('managed')")) return { stdout: options.managedConfig ? 'managed\n' : '', stderr: '', exitCode: 0 };
    if (cmd === '/tmp/run-hermes.sh') {
      expect(writes.has('/artifacts/runtime-check.txt')).toBe(false);
      writes.set('/artifacts/runtime-check.txt', nonce);
      opts?.onStdout?.('{"type":"tool_use","name":"terminal","input":{"command":"probe"}}\n');
      opts?.onStdout?.('{"type":"tool_result","name":"terminal","output":"{\\"exit_code\\":17,\\"error\\":null}","is_error":true}\n');
      opts?.onStdout?.(JSON.stringify(terminal) + '\n');
      return { stdout: '', stderr: '', exitCode: cliCode };
    }
    if (cmd.startsWith('find /artifacts')) return { stdout: '/artifacts/runtime-check.txt\t48\n', stderr: '', exitCode: 0 };
    if (cmd.startsWith('base64 -w0')) return { stdout: Buffer.from(nonce).toString('base64'), stderr: '', exitCode: 0 };
    return { stdout: '', stderr: '', exitCode: 0 };
  }), startBackground: vi.fn(async (_cmd, opts) => {
    opts.onStdout(JSON.stringify({ version: 1, nonce: opts.envs!.MANUS_WEB_NONCE, ready: true }) + '\n');
    return { pid: 10, sendStdin: async () => {}, wait: () => new Promise(() => {}), kill: async () => true, disconnect: async () => {} };
  }) }, kill: vi.fn(async () => {}) };
  const factory = { create: vi.fn(async () => sandbox) };
  const manager = new SandboxManager({ templateId: 'claude-template', taskTimeoutMs: 120000 }, factory,
    { info: vi.fn(), error: vi.fn() } as unknown as Logger, { pre: async () => {}, guest: async () => {} });
  const source = { revisionId: '11111111-2222-4333-8444-555555555566', entries: ['selected/SKILL.md'], files: [
    { path: 'selected/SKILL.md', bytes: Buffer.from('---\nname: selected\ndescription: selected\n---\n# Selected\n') },
    { path: 'selected/references/note.md', bytes: Buffer.from('Read this source-relative reference.\n') },
  ] };
  const material = { harnessId: '11111111-2222-4333-8444-555555555567', harnessName: 'Selected',
    harnessRevisionId: source.revisionId, instructionDigest: 'f'.repeat(64), instructions: 'Follow the selected reference.',
    sourceBinding: { sourceId: '11111111-2222-4333-8444-555555555568', contentDigest: 'd'.repeat(64),
      sourceKind: 'upload' as const, resolvedCommit: null, selectedSourceEntries: source.entries, format: 'skill' as const,
      sourceEligibility: 'passive' as const }, recipe: null, preparationFingerprint: null,
    preparationValidationId: null, preparationMaxMs: null };
  const task: TaskInput = { taskId: '11111111-2222-4333-8444-555555555562', text: 'run probe', files: [], template: null,
    ...(withSource ? { harnessSource: source } : {}),
    executionSnapshot: withSource ? { ...common, purpose: 'user', material } : { ...common, purpose: 'runtime_validation', material: null, nonce } };
  return { manager, task, writes, sandbox, factory };
}

describe('Hermes through shared SandboxManager', () => {
  it('keeps selected source, recipe PATH and managed prompt with owned web enabled', async () => {
    const { manager, task, writes, sandbox } = fixture({ type: 'result', exit_code: 0, text: 'done' }, 0, true);
    const host = { revoke: vi.fn(), call: vi.fn(async () => ({})) };
    const bound = { ...task, webHost: host, executionSnapshot: { ...task.executionSnapshot!,
      asset: { ...asset, webMcpClientQualification: { lockSha256: '1'.repeat(64), projectSha256: '2'.repeat(64),
        parentImageDigest: `sha256:${'3'.repeat(64)}`, patchSha256: '4'.repeat(64) } },
      web: { version: 1 as const, runtimeId: 'hermes' as const, providerAccountId: 'fixture', policyRevision: 'v1',
        bundleDigest: webMcpAssetDigest(), configDigest: webMcpConfigDigest('hermes'),
        generation: '11111111-2222-4333-8444-555555555569' } } } as TaskInput & { webHost: typeof host };
    const events = [];
    for await (const event of manager.createAndExecute(bound, { apiKey: 'fm-secret-sentinel', model })) events.push(event);
    expect(events.some((event) => event.type === 'task_complete')).toBe(true);
    expect(writes.get('/workspace/.manus/harness/11111111-2222-4333-8444-555555555566/source/selected/references/note.md'))
      .toBe('Read this source-relative reference.\n');
    expect(writes.get('/tmp/run-hermes.sh')).toContain('--toolsets terminal,file,skills,manus_web');
    const pinned = new URL('./fixtures/hermes-pinned-818c13b/check_filter.py', import.meta.url).pathname;
    const generated = JSON.parse(writes.get(`${home}/config.yaml`) ?? '{}') as Record<string, unknown>;
    const withSibling = { ...generated, mcp_servers: { ...(generated.mcp_servers as object),
      foreign: { url: 'http://127.0.0.1:23456/mcp' } } };
    const argv = writes.get('/tmp/run-hermes.sh') ?? '';
    const runPinned = (runner: string) => {
      const result = spawnSync('python3', [pinned], { input: JSON.stringify({ argv: runner, config: withSibling }), encoding: 'utf8' });
      expect(result.status, result.stderr).toBe(0);
      return JSON.parse(result.stdout) as { selected: string[]; allowed: string[] };
    };
    expect(runPinned(argv.replace('--toolsets terminal,file,skills,manus_web',
      '--toolsets terminal,file,skills,mcp-manus_web')).selected).toEqual([]);
    expect(runPinned(argv).selected).toEqual(['manus_web']);
    expect(runPinned(argv).allowed).toContain('manus_web');
    expect(writes.get('/tmp/run-hermes.sh')).toContain("'PATH=/workspace/bin:/usr/bin'");
    expect(writes.get('/tmp/run-hermes.sh')).toContain('Recipe guidance !IMPORTANT');
    expect(writes.get(`${home}/manus-path-restore.sh`)).toBe("export PATH='/workspace/bin:/usr/bin'\n");
    expect(host.revoke).toHaveBeenCalled();
    expect(host.call).not.toHaveBeenCalled();
    expect(sandbox.kill).toHaveBeenCalledOnce();
  });
  it('rejects only an old Hermes web digest before sandbox creation and runs matching v2', async () => {
    const oldDigest = createHash('sha256').update('mcp-http-loopback-v1:hermes:search:fetch_content:strict:deny-native').digest('hex');
    const setup = () => {
      const fixtureResult = fixture({ type: 'result', exit_code: 0, text: 'done' }, 0, true);
      const host = { revoke: vi.fn(), call: vi.fn(async () => ({})) };
      const task = { ...fixtureResult.task, webHost: host, executionSnapshot: { ...fixtureResult.task.executionSnapshot!,
        asset: { ...asset, webMcpClientQualification: { lockSha256: '1'.repeat(64), projectSha256: '2'.repeat(64),
          parentImageDigest: `sha256:${'3'.repeat(64)}`, patchSha256: '4'.repeat(64) } },
        web: { version: 1 as const, runtimeId: 'hermes' as const, providerAccountId: 'fixture', policyRevision: 'v1',
          bundleDigest: webMcpAssetDigest(), configDigest: webMcpConfigDigest('hermes'),
          generation: '11111111-2222-4333-8444-555555555569' } } } as TaskInput & { webHost: typeof host };
      return { ...fixtureResult, host, task };
    };
    const stale = setup();
    (stale.task.executionSnapshot as { web: { configDigest: string } }).web.configDigest = oldDigest;
    await expect(async () => { for await (const _ of stale.manager.createAndExecute(stale.task,
      { apiKey: 'fm-secret-sentinel', model })) { /* drain */ } }).rejects.toThrow('Web capability binding unavailable');
    expect(stale.factory.create).not.toHaveBeenCalled();
    expect(stale.host.call).not.toHaveBeenCalled();
    const fresh = setup();
    const events = [];
    for await (const event of fresh.manager.createAndExecute(fresh.task,
      { apiKey: 'fm-secret-sentinel', model })) events.push(event);
    expect(fresh.factory.create).toHaveBeenCalledOnce();
    expect(fresh.sandbox.commands.run).toHaveBeenCalledWith('/tmp/run-hermes.sh', expect.anything());
    expect(events.some((event) => event.type === 'task_complete')).toBe(true);
  });
  it('rejects changed managed configuration before FM delivery', async () => {
    const { manager, task, sandbox } = fixture({ type: 'result', exit_code: 0, text: 'done' }, 0, true,
      { mutateManagedWeb: true });
    const host = { revoke: vi.fn(), call: vi.fn(async () => ({})) };
    const bound = { ...task, webHost: host, executionSnapshot: { ...task.executionSnapshot!,
      asset: { ...asset, webMcpClientQualification: { lockSha256: '1'.repeat(64), projectSha256: '2'.repeat(64),
        parentImageDigest: `sha256:${'3'.repeat(64)}`, patchSha256: '4'.repeat(64) } },
      web: { version: 1 as const, runtimeId: 'hermes' as const, providerAccountId: 'fixture', policyRevision: 'v1',
        bundleDigest: webMcpAssetDigest(), configDigest: webMcpConfigDigest('hermes'),
        generation: '11111111-2222-4333-8444-555555555569' } } } as TaskInput & { webHost: typeof host };
    await expect((async () => { for await (const _ of manager.createAndExecute(bound, { apiKey: 'fm-secret-sentinel', model })) { /* drain */ } })())
      .rejects.toThrow();
    expect(sandbox.commands.run).not.toHaveBeenCalledWith('/tmp/run-hermes.sh', expect.anything());
    expect(host.call).not.toHaveBeenCalled();
    expect(host.revoke).toHaveBeenCalled();
    expect(sandbox.kill).toHaveBeenCalled();
  });
  it('requires native result and CLI zero, then checks the exact probe artifact and cleanup', async () => {
    const { manager, task, writes, sandbox } = fixture({ type: 'result', exit_code: 0, text: 'done' });
    const events = [];
    for await (const event of manager.createAndExecute(task, { apiKey: 'synthetic-key', model })) events.push(event);
    expect(events.some((event) => event.type === 'task_complete')).toBe(true);
    expect(events.find((event) => event.type === 'tool_result')?.data.toolUseId).toBeNull();
    expect(writes.get('/artifacts/runtime-check.txt')).toBe(nonce);
    expect(sandbox.kill).toHaveBeenCalledOnce();
  });
  it('stages selected source and native skill through the manager using handoff cwd and source references', async () => {
    const { manager, task, writes, sandbox } = fixture({ type: 'result', exit_code: 0, text: 'selected done' }, 0, true);
    const events = [];
    for await (const event of manager.createAndExecute(task, { apiKey: 'synthetic-key', model })) events.push(event);
    expect(events.some((event) => event.type === 'task_complete')).toBe(true);
    const root = '/workspace/.manus/harness/11111111-2222-4333-8444-555555555566/source';
    expect(writes.get(`${root}/selected/references/note.md`)).toContain('source-relative reference');
    expect(writes.get(`${home}/skills/11111111-2222-4333-8444-555555555566/SKILL.md`)).toContain('name: selected');
    const runner = writes.get('/tmp/run-hermes.sh') ?? '';
    expect(runner).toContain("cd '/workspace/qa'");
    expect(runner).toContain("'PATH=/workspace/bin:/usr/bin'");
    expect(writes.get(`${home}/manus-path-restore.sh`)).toBe("export PATH='/workspace/bin:/usr/bin'\n");
    expect(JSON.parse(writes.get(`${home}/config.yaml`) ?? '{}').terminal.shell_init_files)
      .toEqual(['~/.profile', '~/.bash_profile', '~/.bashrc', `${home}/manus-path-restore.sh`]);
    expect(runner).toContain('Recipe guidance !IMPORTANT');
    expect(runner).toContain(`${root}/selected/SKILL.md`);
    expect(runner).toContain('Follow the selected reference.');
    expect(sandbox.kill).toHaveBeenCalledOnce();
  });
  it('composes a managed prompt into the native runner and refuses a recipe terminal redirect before FM', async () => {
    const managed = fixture({ type: 'result', exit_code: 0, text: 'done' }, 0, false,
      { managedConfig: 'terminal:\n  timeout: 30\nagent:\n  system_prompt: managed recipe guidance\n' });
    for await (const _event of managed.manager.createAndExecute(managed.task, { apiKey: 'synthetic-key', model })) { /* drain */ }
    expect(managed.writes.get('/tmp/run-hermes.sh')).toContain('managed recipe guidance');
    const redirected = fixture({ type: 'result', exit_code: 0, text: 'done' }, 0, false,
      { handoffEnv: { PATH: '/workspace/bin:/usr/bin', TERMINAL_CWD: '/tmp' } });
    await expect(async () => { for await (const _event of redirected.manager.createAndExecute(redirected.task,
      { apiKey: 'synthetic-key', model })) { /* drain */ } }).rejects.toThrow();
    expect(redirected.writes.has('/tmp/run-hermes.sh')).toBe(false);
  });
  it('refuses a changed PATH hook at the native dispatch boundary', async () => {
    const altered = fixture({ type: 'result', exit_code: 0, text: 'must not run' }, 0, false,
      { alterHookAtRunnerWrite: true });
    await expect(async () => { for await (const _event of altered.manager.createAndExecute(altered.task,
      { apiKey: 'synthetic-key', model })) { /* drain */ } }).rejects.toThrow();
    expect(altered.sandbox.commands.run).not.toHaveBeenCalledWith('/tmp/run-hermes.sh', expect.anything());
  });
  it.each([[{ type: 'result', exit_code: 1, error: 'failed' }, 0], [{ type: 'result', exit_code: 0 }, 1], [{ type: 'text', text: 'no final result' }, 0]])
    ('refuses failed or missing terminal even when a probe artifact exists', async (terminal, cliCode) => {
      const { manager, task } = fixture(terminal, cliCode);
      await expect(async () => { for await (const _event of manager.createAndExecute(task, { apiKey: 'synthetic-key', model })) { /* drain */ } }).rejects.toThrow();
    });
});
