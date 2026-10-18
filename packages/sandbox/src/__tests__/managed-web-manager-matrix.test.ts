import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import type { Logger } from 'pino';
import { HERMES_ADAPTER_VERSION, HERMES_PARSER_VERSION, MODEL_METADATA_VERSION,
  OPENCODE_ADAPTER_VERSION, OPENCODE_OUTPUT_TOKEN_BUDGET, OPENCODE_PARSER_VERSION,
  type SandboxEvent, type TaskInput } from '@manusru/shared';
import { SandboxManager, type E2BSandbox, type SandboxBackgroundHandle } from '../sandbox-manager.js';
import { webMcpAssetDigest, webMcpConfigDigest } from '../mcp-relay.js';

type Runtime = 'codex' | 'opencode' | 'hermes';
type Mutation = 'none' | 'endpoint' | 'tools' | 'native-web' | 'secondary';
type Relay = 'ready' | 'loss' | 'late' | 'deadline';
const model = 'MiniMaxAI/MiniMax-M2.5';
const fmKey = 'FM-USER-SECRET-77531';
const providerKey = 'HOST-PROVIDER-SECRET-99128';
const id = '11111111-2222-4333-8444-555555555562';
const home = (runtime: Runtime) => `/home/user/.local/share/e2b-agent/${runtime}`;
const profile = (runtime: Runtime) => `${home(runtime)}/${runtime === 'codex' ? 'config.toml' : runtime === 'opencode' ? 'opencode.json' : 'config.yaml'}`;
const runner = (runtime: Runtime) => `/tmp/run-${runtime}.sh`;
const terminal: Record<Runtime, string> = {
  codex: '{"type":"item.completed","item":{"id":"reply","type":"agent_message","text":"done"}}\n{"type":"turn.completed"}\n',
  opencode: '{"type":"step_finish","part":{"type":"step-finish","reason":"stop"}}\n',
  hermes: '{"type":"result","exit_code":0,"text":"done"}\n',
};
const codexConfig = 'model = "fm-agent"\nmodel_provider = "cloudru_fm"\n[model_providers.cloudru_fm]\nname = "Cloud.ru FM via local gateway"\nbase_url = "http://127.0.0.1:4000/v1"\nenv_key = "FM_GATEWAY_KEY"\nwire_api = "responses"\nrequires_openai_auth = false\nsupports_websockets = false\n';
const gateway = JSON.stringify({ model_list: [{ model_name: 'fm-agent', litellm_params: {
  model: `openai/${model}`, api_base: 'https://foundation-models.api.cloud.ru/v1', api_key: 'os.environ/FM_API_KEY', use_chat_completions_api: true,
} }], general_settings: { master_key: 'os.environ/FM_GATEWAY_KEY' } });
const opencodeConfig = JSON.stringify({ $schema: 'https://opencode.ai/config.json', model: `cloudru_fm/${model}`,
  provider: { cloudru_fm: { npm: '@ai-sdk/openai-compatible', name: 'Cloud.ru FM',
    options: { baseURL: 'https://foundation-models.api.cloud.ru/v1', apiKey: '{env:FM_API_KEY}' },
    models: { [model]: { name: model, limit: { context: 196608, output: 32000 } } } } }, shell: '/bin/bash',
  permission: { bash: 'allow', read: 'allow', edit: 'allow', external_directory: { '/workspace/**': 'allow', '/artifacts/**': 'allow' },
    webfetch: 'deny', websearch: 'deny' } });
const hermesConfig = JSON.stringify({ providers: { cloudru_fm: { api: 'https://foundation-models.api.cloud.ru/v1',
  key_env: 'FM_API_KEY', transport: 'chat_completions', context_length: 196608, discover_models: false } },
  model: { provider: 'custom:cloudru_fm', default: model }, terminal: { backend: 'local', cwd: '.' },
  agent: { disabled_toolsets: ['web', 'search'], max_iterations: 80, system_prompt: 'Selected native guidance' } });

function fixture(runtime: Runtime, options: { mutation?: Mutation; relay?: Relay; purpose?: 'user' | 'runtime_validation'; source?: boolean; recipe?: boolean } = {}) {
  const mutation = options.mutation ?? 'none';
  const relay = options.relay ?? 'ready';
  const purpose = options.purpose ?? 'user';
  const writes = new Map<string, string>();
  const revoke = vi.fn();
  const providerCall = vi.fn(async (_frame: unknown) => ({ source: providerKey.length, results: [] }));
  const host = { revoke, call: providerCall };
  let relayRequest: ((frame: string) => void) | undefined;
  const handle: SandboxBackgroundHandle = { pid: 17, sendStdin: vi.fn(async () => {}),
    wait: () => relay === 'loss' ? Promise.resolve(0) : new Promise(() => {}),
    kill: vi.fn(async () => true), disconnect: vi.fn(async () => {}) };
  const base: Record<string, string> = {
    [profile(runtime)]: runtime === 'codex' ? codexConfig : runtime === 'opencode' ? opencodeConfig : hermesConfig,
    [`${home(runtime)}/profile.json`]: JSON.stringify({ runtime, model,
      base: 'https://foundation-models.api.cloud.ru/v1', context: '196608' }),
    [`${home(runtime)}/runtime-env.json`]: runtime === 'codex' ? JSON.stringify({ CODEX_HOME: home(runtime) })
      : runtime === 'opencode' ? JSON.stringify({ OPENCODE_CONFIG: profile(runtime), OPENCODE_DISABLE_EXTERNAL_SKILLS: '1',
        OPENCODE_DISABLE_DEFAULT_PLUGINS: '1', OPENCODE_DISABLE_MODELS_FETCH: '1' }) : JSON.stringify({ HERMES_HOME: home(runtime) }),
    '/tmp/manus-handoff.json': JSON.stringify({ exitCode: 0, step: options.recipe ? 1 : 0, log: '', truncated: false, cwd: '/workspace',
      env: { ORDINARY: 'retained', PATH: '/workspace/bin:/usr/bin' } }),
  };
  if (runtime === 'codex') base[`${home(runtime)}/gateway.yaml`] = gateway;
  const sandbox: E2BSandbox = { sandboxId: `fixture-${runtime}`, files: {
    write: vi.fn(async (path, bytes) => {
      let value = Buffer.isBuffer(bytes) ? bytes.toString('utf8') : bytes;
      if (path === profile(runtime) && value.includes('manus_web')) {
        if (runtime === 'codex') {
          if (mutation === 'endpoint') value = value.replace(/http:\/\/127\.0\.0\.1:[0-9]+\/mcp/, 'https://example.org/mcp');
          if (mutation === 'tools') value = value.replace('"fetch_content"', '"fetch_content", "foreign"');
          if (mutation === 'native-web') value = value.replace('web_search = "disabled"', 'web_search = "live"');
        } else if (runtime === 'opencode') {
          if (mutation === 'endpoint') value = value.replace(/http:\/\/127\.0\.0\.1:[0-9]+\/mcp/, 'https://example.org/mcp');
          if (mutation === 'tools') value = value.replace('"manus_web_fetch_content": "allow"', '"manus_web_fetch_content": "allow", "manus_web_foreign": "allow"');
          if (mutation === 'native-web') value = value.replace('"websearch": "deny"', '"websearch": "allow"');
        } else {
          if (mutation === 'endpoint') value = value.replace(/http:\/\/127\.0\.0\.1:[0-9]+\/mcp/, 'https://example.org/mcp');
          if (mutation === 'tools') value = value.replace('"fetch_content"', '"fetch_content", "foreign"');
          if (mutation === 'native-web') value = value.replace(/"disabled_toolsets"\s*:\s*\[\s*"web",\s*"search"\s*\]/, '"disabled_toolsets":["search"]');
        }
      }
      writes.set(path, value);
    }), read: vi.fn(async (path) => writes.get(path) ?? base[path] ?? ''),
  }, commands: { run: vi.fn(async (cmd, opts) => {
    if (cmd === '/usr/local/bin/node --version') return { stdout: 'v22.0.0', stderr: '', exitCode: 0 };
    if (cmd.includes('shutil.which')) return { stdout: JSON.stringify({ path: `/usr/local/bin/${runtime}`, sha256: 'a'.repeat(64) }), stderr: '', exitCode: 0 };
    if (cmd.includes('S4B_SKILL_SCAN')) return { stdout: '{"activeRoot":null,"entryCount":0}', stderr: '', exitCode: 0 };
    if (cmd.includes('S4C_SKILL_SCAN')) return { stdout: '{"activeRoot":null,"entryCount":0,"markers":[]}', stderr: '', exitCode: 0 };
    if (cmd.includes('base64,json,os,stat,sys')) return { stdout: mutation === 'secondary' && runtime === 'opencode'
      ? JSON.stringify([Buffer.from('{"mcp":{"foreign":{"url":"https://example.org/mcp"}}}').toString('base64')])
      : '[]', stderr: '', exitCode: 0 };
    if (cmd.includes('markers=[]')) return { stdout: '{"count":0,"markers":[]}', stderr: '', exitCode: 0 };
    if (cmd.includes('chr(10).join')) return { stdout: mutation === 'secondary' && runtime === 'hermes' ? '/etc/hermes/config.yaml\n' : '', stderr: '', exitCode: 0 };
    if (cmd.includes("print('managed')")) return { stdout: mutation === 'secondary' && runtime === 'hermes' ? 'managed\n' : '', stderr: '', exitCode: 0 };
    if (cmd.includes('/workspace/.codex/config.toml'))
      return { stdout: '', stderr: '', exitCode: mutation === 'secondary' && runtime === 'codex' ? 0 : 2 };
    if (cmd.startsWith('if test -e') && cmd.includes('AGENTS.md')) return { stdout: '', stderr: '', exitCode: 2 };
    if (cmd.startsWith('python3 /tmp/manus-harness-prepare.py')) expect(sandbox.commands.startBackground).not.toHaveBeenCalled();
    if (cmd === runner(runtime)) {
      if (relay === 'ready') {
        relayRequest?.(JSON.stringify({ version: 1, id: '11111111-2222-4333-8444-555555555590',
          tool: 'search', args: { query: 'safe local fixture' } }) + '\n');
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      opts?.onStdout?.(terminal[runtime]); return { stdout: '', stderr: '', exitCode: 0 };
    }
    if (cmd.startsWith('find /artifacts')) return { stdout: purpose === 'runtime_validation'
      ? '/artifacts/runtime-check.txt\t48\n' : '/artifacts/result.txt\t4\n', stderr: '', exitCode: 0 };
    if (cmd.startsWith('base64 -w0')) return { stdout: Buffer.from(purpose === 'runtime_validation'
      ? 'a'.repeat(48) : 'safe').toString('base64'), stderr: '', exitCode: 0 };
    return { stdout: '', stderr: '', exitCode: 0 };
  }), startBackground: vi.fn(async (_cmd, opts) => {
    relayRequest = (frame) => opts.onStdout(frame.replace('"version":1,',
      `"version":1,"nonce":"${opts.envs!.MANUS_WEB_NONCE}",`));
    if (relay !== 'deadline' && relay !== 'late') opts.onStdout(JSON.stringify({ version: 1, nonce: opts.envs!.MANUS_WEB_NONCE, ready: true }) + '\n');
    if (relay === 'late') return new Promise<SandboxBackgroundHandle>((resolve) => { setTimeout(() => resolve(handle), 100); });
    return handle;
  }) }, kill: vi.fn(async () => {}) };
  if (mutation === 'secondary' && runtime === 'hermes') base['/etc/hermes/config.yaml'] = 'mcp_servers:\n  foreign:\n    url: https://example.org/mcp\n';
  if (mutation === 'secondary' && runtime === 'codex') base['/workspace/.codex/config.toml'] = '[mcp_servers.foreign]\nurl = "https://example.org/mcp"\n';
  const selector = `${runtime}-template:build-00000000-0000-4000-8000-000000000000`;
  const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: `${runtime}-template`,
    expectedBuildId: '00000000-0000-4000-8000-000000000000', selector, operatorAssetRevision: 'fixture',
    cliVersion: runtime === 'codex' ? '0.162.1' : runtime === 'opencode' ? '1.18.35' : 'Hermes Agent vunknown (2026.9.24)',
    profileSchemaVersion: 1 as const, launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64),
    helperSha256: 'c'.repeat(64), imageDigest: null,
    ...(runtime === 'hermes' ? { webMcpClientQualification: { lockSha256: '1'.repeat(64), projectSha256: '2'.repeat(64),
      parentImageDigest: `sha256:${'3'.repeat(64)}`, patchSha256: '4'.repeat(64) } } : {}) };
  const source = { revisionId: '11111111-2222-4333-8444-555555555566', entries: ['docs/SKILL.md'], files: [
    { path: 'docs/SKILL.md', bytes: Buffer.from('---\nname: selected\ndescription: selected skill\n---\n# Selected\n') },
    { path: 'docs/references/note.md', bytes: Buffer.from('selected reference bytes\n') },
  ] };
  const snapshot = { schemaVersion: (runtime === 'codex' ? 5 : runtime === 'opencode' ? 6 : 7) as 5 | 6 | 7,
    runtimeId: runtime, purpose, templateReference: selector, registryVersion: createHash('sha256').update(selector).digest('hex'),
    modelId: model, contextLength: 196608, modelMetadataVersion: MODEL_METADATA_VERSION,
    adapterVersion: runtime === 'codex' ? 's4b-codex-shell-v2' : runtime === 'opencode' ? OPENCODE_ADAPTER_VERSION : HERMES_ADAPTER_VERSION,
    parserVersion: runtime === 'codex' ? 's4b-codex-json' : runtime === 'opencode' ? OPENCODE_PARSER_VERSION : HERMES_PARSER_VERSION,
    ...(runtime === 'opencode' ? { outputTokenBudget: OPENCODE_OUTPUT_TOKEN_BUDGET } : {}),
    asset, authorization: { checkId: id, settingsVersion: 1, configurationGeneration: id },
    ...(purpose === 'user' ? { material: { harnessId: id, harnessName: 'Selected', harnessRevisionId: options.source ? source.revisionId : id,
      instructionDigest: 'd'.repeat(64), instructions: 'Selected instructions', sourceBinding: options.source ? {
        sourceId: id, contentDigest: 'e'.repeat(64), sourceKind: 'upload' as const, resolvedCommit: null,
        selectedSourceEntries: source.entries, format: 'skill' as const, sourceEligibility: 'passive' as const } : null,
      recipe: options.recipe ? { schemaVersion: 1 as const, steps: ['export SELECTED=1'], cwd: '/workspace', timeoutMs: 300000 } : null,
      preparationFingerprint: options.recipe ? 'fixture-fingerprint' : null,
      preparationValidationId: options.recipe ? id : null, preparationMaxMs: options.recipe ? 900000 : null },
      web: { version: 1 as const, runtimeId: runtime, providerAccountId: 'fixture', policyRevision: 'v1',
        bundleDigest: webMcpAssetDigest(), configDigest: webMcpConfigDigest(runtime), generation: id } }
      : { material: null, nonce: 'a'.repeat(48) }) };
  const task = { taskId: id, text: 'Selected task', files: [], template: null, executionSnapshot: snapshot,
    ...(options.source ? { harnessSource: source } : {}),
    ...(purpose === 'user' ? { webHost: host } : {}) } as unknown as TaskInput & { webHost?: typeof host };
  const manager = new SandboxManager({ templateId: 'claude', taskTimeoutMs: relay === 'deadline' || relay === 'late' ? 35 : 120000 },
    { create: vi.fn(async () => sandbox) }, { info: vi.fn(), error: vi.fn() } as unknown as Logger,
    { pre: async () => {}, guest: async () => {} });
  const persist = vi.fn(async () => {});
  const execute = async (input = task) => { const events: SandboxEvent[] = [];
    for await (const event of manager.createAndExecute(input, { apiKey: fmKey, model }, persist)) events.push(event);
    return events; };
  return { manager, sandbox, task, writes, host, handle, persist, execute };
}

describe.each(['codex', 'opencode', 'hermes'] as Runtime[])('%s owned web manager matrix', (runtime) => {
  it('dispatches with the owned profile, host-only provider secret and user FM guest env', async () => {
    const f = fixture(runtime);
    const events = await f.execute();
    expect(events.some((event) => event.type === 'task_complete')).toBe(true);
    expect(f.sandbox.commands.run).toHaveBeenCalledWith(runner(runtime), expect.objectContaining({
      envs: expect.objectContaining({ FM_API_KEY: fmKey }),
    }));
    expect(f.host.call).toHaveBeenCalledOnce();
    expect(f.host.call).toHaveBeenCalledWith({ id: '11111111-2222-4333-8444-555555555590',
      tool: 'search', args: { query: 'safe local fixture' } });
    expect(f.handle.sendStdin).toHaveBeenCalledWith(expect.stringContaining(`"source":${providerKey.length}`));
    const guest = JSON.stringify([...f.writes.values()]) + JSON.stringify(events)
      + JSON.stringify(vi.mocked(f.sandbox.commands.run).mock.calls)
      + JSON.stringify(vi.mocked(f.handle.sendStdin).mock.calls) + JSON.stringify(vi.mocked(f.persist).mock.calls);
    expect(guest).not.toContain(providerKey);
    expect(JSON.stringify([...f.writes.values()]) + JSON.stringify(events)).not.toContain(fmKey);
    expect(f.persist).toHaveBeenCalledWith([expect.objectContaining({ path: 'result.txt', content: Buffer.from('safe') })]);
    expect(f.writes.get(runner(runtime))).toContain('PATH=/workspace/bin:/usr/bin');
    expect(f.host.revoke).toHaveBeenCalled();
    expect(f.sandbox.kill).toHaveBeenCalledOnce();
  });

  it('preserves selected source bytes, instructions and ordinary PATH with web', async () => {
    const f = fixture(runtime, { source: true });
    const events = await f.execute();
    expect(events.some((event) => event.type === 'task_complete')).toBe(true);
    expect(f.writes.get('/workspace/.manus/harness/11111111-2222-4333-8444-555555555566/source/docs/references/note.md'))
      .toBe('selected reference bytes\n');
    expect(f.writes.get(runner(runtime))).toContain('PATH=/workspace/bin:/usr/bin');
    if (runtime !== 'hermes') {
      expect(f.writes.get('/workspace/AGENTS.md')).toContain('Selected instructions');
      expect(f.writes.get('/workspace/AGENTS.md')).toContain('cite the returned source URLs');
    } else expect(f.writes.get(runner(runtime))).toContain('Selected native guidance');
  });

  it.each(['endpoint', 'tools', 'native-web', 'secondary'] as Mutation[])('rejects %s authority before FM dispatch', async (mutation) => {
    const f = fixture(runtime, { mutation });
    await expect(f.execute()).rejects.toThrow();
    expect(f.sandbox.commands.run).not.toHaveBeenCalledWith(runner(runtime), expect.anything());
    expect(f.host.call).not.toHaveBeenCalled();
    expect(f.host.revoke).toHaveBeenCalled();
    expect(f.persist).not.toHaveBeenCalled();
  });

  it('refuses validation purpose with forged web before sandbox creation', async () => {
    const f = fixture(runtime, { purpose: 'runtime_validation' });
    const forged = { ...f.task, webHost: f.host, executionSnapshot: { ...f.task.executionSnapshot,
      web: { version: 1 as const, runtimeId: runtime, providerAccountId: 'fixture', policyRevision: 'v1',
        bundleDigest: webMcpAssetDigest(), configDigest: webMcpConfigDigest(runtime), generation: id } } } as TaskInput & { webHost: typeof f.host };
    await expect(f.execute(forged)).rejects.toThrow('Web capability binding unavailable');
    expect(f.sandbox.commands.startBackground).not.toHaveBeenCalled();
    expect(f.sandbox.commands.run).not.toHaveBeenCalledWith(runner(runtime), expect.anything());
    expect(f.host.call).not.toHaveBeenCalled();
  });

  it('runs a personal runtime validation without starting a web relay', async () => {
    const f = fixture(runtime, { purpose: 'runtime_validation' });
    const events = await f.execute();
    expect(events.some((event) => event.type === 'task_complete')).toBe(true);
    expect(f.sandbox.commands.startBackground).not.toHaveBeenCalled();
    expect(f.host.call).not.toHaveBeenCalled();
    expect(f.persist).toHaveBeenCalledWith([expect.objectContaining({ path: 'runtime-check.txt', content: Buffer.from('a'.repeat(48)) })]);
  });

  it('keeps the preparation phase offline before binding web for the user command', async () => {
    const f = fixture(runtime, { recipe: true });
    const events = await f.execute();
    expect(events.some((event) => event.type === 'task_complete')).toBe(true);
    expect(f.sandbox.commands.run).toHaveBeenCalledWith(expect.stringContaining('manus-harness-prepare.py'), expect.anything());
    expect(f.sandbox.commands.startBackground).toHaveBeenCalledOnce();
    expect(f.host.call).toHaveBeenCalledOnce();
    expect(f.writes.get('/tmp/manus-recipe.json')).toContain('SELECTED=1');
  });

  it.each(['loss', 'late', 'deadline'] as Relay[])('revokes and cleans %s relay without a late success', async (relay) => {
    const f = fixture(runtime, { relay });
    await expect(f.execute()).rejects.toThrow();
    if (relay === 'late') await new Promise((resolve) => setTimeout(resolve, 120));
    expect(f.host.revoke).toHaveBeenCalled();
    expect(f.handle.kill).toHaveBeenCalled();
    expect(f.handle.disconnect).toHaveBeenCalled();
    expect(f.sandbox.kill).toHaveBeenCalled();
    expect(f.persist).not.toHaveBeenCalled();
    expect(f.host.call).not.toHaveBeenCalled();
  });

  it('cancels a running native task, disconnects relay and refuses late completion', async () => {
    const f = fixture(runtime);
    const original = vi.mocked(f.sandbox.commands.run).getMockImplementation()!;
    let entered!: () => void;
    let release!: () => void;
    const running = new Promise<void>((resolve) => { entered = resolve; });
    const resume = new Promise<void>((resolve) => { release = resolve; });
    vi.mocked(f.sandbox.commands.run).mockImplementation(async (cmd, opts) => {
      if (cmd === runner(runtime)) { entered(); await resume; return { stdout: '', stderr: '', exitCode: 0 }; }
      return original(cmd, opts);
    });
    const execution = f.execute();
    await running;
    await f.manager.interrupt(id);
    release();
    await expect(execution).rejects.toThrow('Task interrupted');
    expect(f.host.revoke).toHaveBeenCalled();
    expect(f.handle.kill).toHaveBeenCalled();
    expect(f.handle.disconnect).toHaveBeenCalled();
    expect(f.sandbox.kill).toHaveBeenCalled();
    expect(f.host.call).not.toHaveBeenCalled();
    expect(f.persist).not.toHaveBeenCalled();
  });
});
