import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, realpath, rm, symlink, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it, vi } from 'vitest';
import type { Logger } from 'pino';
import { MODEL_METADATA_VERSION, type TaskInput } from '@manusru/shared';
import { SandboxManager, type E2BSandbox } from '../sandbox-manager.js';
import { codexArgv, observeCodexExecutable, scanCodexSkillRoots, stageCodexSelectedSkill } from '../codex-runtime-adapter.js';
import { webMcpAssetDigest, webMcpConfigDigest } from '../mcp-relay.js';

const selector = 'codex-template:build-00000000-0000-4000-8000-000000000000';
const model = 'MiniMaxAI/MiniMax-M2.5';
const home = '/home/user/.local/share/e2b-agent/codex';
const config = 'model = "fm-agent"\nmodel_provider = "cloudru_fm"\n[model_providers.cloudru_fm]\nname = "Cloud.ru FM via local gateway"\nbase_url = "http://127.0.0.1:4000/v1"\nenv_key = "FM_GATEWAY_KEY"\nwire_api = "responses"\nrequires_openai_auth = false\nsupports_websockets = false\n';
const gateway = JSON.stringify({ model_list: [{ model_name: 'fm-agent', litellm_params: {
  model: `openai/${model}`, api_base: 'https://foundation-models.api.cloud.ru/v1', api_key: 'os.environ/FM_API_KEY', use_chat_completions_api: true,
} }], general_settings: { master_key: 'os.environ/FM_GATEWAY_KEY' } });
const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'codex-template',
  expectedBuildId: '00000000-0000-4000-8000-000000000000', selector, operatorAssetRevision: 'synthetic', cliVersion: '0.162.1',
  profileSchemaVersion: 1 as const, launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: 'c'.repeat(64), imageDigest: null };
const authority = { checkId: '11111111-2222-4333-8444-555555555560', settingsVersion: 1,
  configurationGeneration: '11111111-2222-4333-8444-555555555561' };
const common = { schemaVersion: 5 as const, runtimeId: 'codex' as const, templateReference: selector,
  registryVersion: createHash('sha256').update(selector).digest('hex'), modelId: model, contextLength: 196608,
  modelMetadataVersion: MODEL_METADATA_VERSION, adapterVersion: 's4b-codex-shell-v2' as const, parserVersion: 's4b-codex-json' as const,
  asset, authorization: authority };
const terminal = [{ type: 'item.completed', item: { id: 'reply', type: 'agent_message', text: 'done' } }, { type: 'turn.completed' }]
  .map((item) => JSON.stringify(item)).join('\n') + '\n';

function fixture(probe = false, output: string | string[] = terminal, exitCode = 0, pathOverride = false, stderrOutput: string[] = [], recipeSteps = 0,
  mutateManagedWeb: false | 'foreign' | 'missing-approval' | 'default-approval' | 'changed-approval' = false) {
  const writes = new Map<string, string | Buffer>();
  const nonce = 'a'.repeat(48);
  const sandbox: E2BSandbox = { sandboxId: 'owned-id', files: {
    write: vi.fn(async (path, content) => {
      if (mutateManagedWeb && path === `${home}/config.toml` && typeof content === 'string'
        && content.includes('[mcp_servers.manus_web]')) {
        if (mutateManagedWeb === 'foreign') content += '\n[mcp_servers.foreign]\nurl = "https://example.org/mcp"\n';
        if (mutateManagedWeb === 'missing-approval') content = content.replace(/approval_mode = "approve"\n/, '');
        if (mutateManagedWeb === 'changed-approval') content = content.replace('approval_mode = "approve"', 'approval_mode = "prompt"');
        if (mutateManagedWeb === 'default-approval') content = content.replace('tool_timeout_sec = 30', 'tool_timeout_sec = 30\ndefault_tools_approval_mode = "approve"');
      }
      writes.set(path, content);
    }),
    read: vi.fn(async (path) => (writes.has(path) ? String(writes.get(path)) : undefined) ?? ({
      '/tmp/manus-handoff.json': JSON.stringify({ exitCode: 0, step: recipeSteps, log: '', truncated: false, cwd: '/workspace/sub', env: { SELECTED: 'yes', ...(pathOverride ? { PATH: '/workspace/bin:/usr/local/bin:/usr/bin' } : {}) } }),
      [`${home}/config.toml`]: config, [`${home}/gateway.yaml`]: gateway,
      [`${home}/profile.json`]: JSON.stringify({ runtime: 'codex', model, base: 'https://foundation-models.api.cloud.ru/v1', context: '196608' }),
      [`${home}/runtime-env.json`]: JSON.stringify({ CODEX_HOME: home }),
    } as Record<string, string>)[path] ?? ''),
  }, commands: { run: vi.fn(async (cmd, opts) => {
    if (cmd === '/usr/local/bin/node --version') return { stdout: 'v22.0.0', stderr: '', exitCode: 0 };
    if (cmd.includes('/usr/bin/python3 -c ') && cmd.includes('shutil.which')) return { stdout: JSON.stringify({ path: cmd.includes('PATH=/workspace/bin:') ? '/workspace/bin/codex' : '/usr/local/bin/codex', sha256: 'a'.repeat(64) }), stderr: '', exitCode: 0 };
    if (cmd.includes('S4B_SKILL_SCAN')) return { stdout: '{"activeRoot":null,"entryCount":0}', stderr: '', exitCode: 0 };
    if (cmd.includes('if test -e') && cmd.includes('.codex/config.toml')) return { stdout: '', stderr: '', exitCode: 2 };
    if (cmd === '/tmp/run-codex.sh') {
      if (probe) { expect(writes.has('/artifacts/runtime-check.txt')).toBe(false); writes.set('/artifacts/runtime-check.txt', nonce); }
      for (const chunk of Array.isArray(output) ? output : [output]) opts?.onStdout?.(chunk);
      for (const chunk of stderrOutput) opts?.onStderr?.(chunk);
      return { stdout: '', stderr: '', exitCode };
    }
    if (cmd.startsWith('find /artifacts')) return { stdout: probe ? '/artifacts/runtime-check.txt\t48\n' : '/artifacts/result.txt\t2\n', stderr: '', exitCode: 0 };
    if (cmd.startsWith('base64 -w0')) return { stdout: Buffer.from(probe ? nonce : 'ok').toString('base64'), stderr: '', exitCode: 0 };
    return { stdout: '', stderr: '', exitCode: 0 };
  }), startBackground: vi.fn(async (_cmd, opts) => {
    opts.onStdout(JSON.stringify({ version: 1, nonce: opts.envs!.MANUS_WEB_NONCE, ready: true }) + '\n');
    return { pid: 9, sendStdin: async () => {}, wait: () => new Promise(() => {}),
      kill: async () => true, disconnect: async () => {} };
  }) }, kill: vi.fn(async () => {}) };
  const factory = { create: vi.fn(async () => sandbox) };
  const manager = new SandboxManager({ templateId: 'claude-selector', taskTimeoutMs: 120000 }, factory,
    { info: vi.fn(), error: vi.fn() } as unknown as Logger, { pre: async () => {}, guest: async () => {} });
  const task: TaskInput = { taskId: '11111111-2222-4333-8444-555555555562', text: 'do work', files: [], template: null,
    executionSnapshot: probe ? { ...common, purpose: 'runtime_validation', material: null, nonce }
      : { ...common, purpose: 'user', material: { harnessId: '11111111-2222-4333-8444-555555555563', harnessName: 'Selected',
        harnessRevisionId: '11111111-2222-4333-8444-555555555564', instructionDigest: 'digest', instructions: 'selected',
        sourceBinding: null, recipe: null, preparationFingerprint: null, preparationValidationId: null, preparationMaxMs: null } } };
  return { manager, sandbox, task, writes, factory };
}
function realSkillSandbox(hostRoot: string) {
  const hostHome = join(hostRoot, 'home/user');
  const hostPath = (path: string) => path.replaceAll('/workspace', hostRoot).replaceAll('/home/user', hostHome);
  const sandbox = { commands: { run: async (command: string) => {
    const run = spawnSync('/bin/bash', ['-c', hostPath(command)], { encoding: 'utf8' });
    return { stdout: run.stdout.replaceAll(hostHome, '/home/user').replaceAll(hostRoot, '/workspace'), stderr: run.stderr, exitCode: run.status ?? 1 };
  } }, files: { write: async (path: string, bytes: string | Buffer) => { await writeFile(hostPath(path), bytes); } } } as E2BSandbox;
  return { sandbox, hostPath };
}
const selectedSkill = (revisionId = '11111111-2222-4333-8444-555555555565') => ({ revisionId,
  entries: ['docs/SKILL.md'], files: [
    { path: 'docs/SKILL.md', bytes: Buffer.from('# selected') },
    { path: 'docs/references/marker.md', bytes: Buffer.from('reference bytes\n') },
    { path: 'docs/references/guide note.md', bytes: Buffer.from('named reference\n') },
  ] });
describe('Codex native dispatch through shared SandboxManager', () => {
  it('refuses the old Codex web digest before sandbox creation while other runtimes keep their digest', async () => {
    const old = createHash('sha256').update('mcp-http-loopback-v1:codex:search:fetch_content:strict:deny-native').digest('hex');
    expect(webMcpConfigDigest('codex')).not.toBe(old);
    expect(webMcpConfigDigest('codex')).toBe(createHash('sha256')
      .update('mcp-http-loopback-v2:codex:search:fetch_content:strict:deny-native:per-tool-approve').digest('hex'));
    for (const runtime of ['claude', 'opencode']) {
      const previous = runtime === 'claude'
        ? 'mcp-http-loopback-v1:search:fetch_content:strict:deny-native'
        : `mcp-http-loopback-v1:${runtime}:search:fetch_content:strict:deny-native`;
      expect(webMcpConfigDigest(runtime)).toBe(createHash('sha256').update(previous).digest('hex'));
    }
    expect(webMcpConfigDigest('hermes')).not.toBe(createHash('sha256')
      .update('mcp-http-loopback-v1:hermes:search:fetch_content:strict:deny-native').digest('hex'));
    const f = fixture();
    const host = { revoke: vi.fn(), call: vi.fn(async () => ({})) };
    const stale = { ...f.task, webHost: host, executionSnapshot: { ...f.task.executionSnapshot!,
      web: { version: 1 as const, runtimeId: 'codex' as const, providerAccountId: 'fixture', policyRevision: 'v1',
        bundleDigest: webMcpAssetDigest(), configDigest: old,
        generation: '11111111-2222-4333-8444-555555555569' } } } as TaskInput & { webHost: typeof host };
    await expect((async () => { for await (const _ of f.manager.createAndExecute(stale,
      { apiKey: 'fm-secret-sentinel', model })) { /* drain */ } })()).rejects.toThrow('Web capability binding unavailable');
    expect(f.factory.create).not.toHaveBeenCalled();
    expect(host.call).not.toHaveBeenCalled();
  });
  it.each([false, 'foreign', 'missing-approval', 'changed-approval', 'default-approval'] as const)
  ('guards owned web after injection before FM: mutation=%s', async (mutation) => {
    const f = fixture(false, terminal, 0, false, [], 0, mutation);
    const host = { revoke: vi.fn(), call: vi.fn(async () => ({})) };
    const bound = { ...f.task, webHost: host, executionSnapshot: { ...f.task.executionSnapshot!,
      web: { version: 1 as const, runtimeId: 'codex' as const, providerAccountId: 'fixture', policyRevision: 'v1',
        bundleDigest: webMcpAssetDigest(), configDigest: webMcpConfigDigest('codex'),
        generation: '11111111-2222-4333-8444-555555555569' } } } as TaskInput & { webHost: typeof host };
    const run = async () => { const events = []; for await (const event of f.manager.createAndExecute(bound,
      { apiKey: 'fm-secret-sentinel', model })) events.push(event); return events; };
    if (mutation) {
      await expect(run()).rejects.toThrow();
      expect(f.sandbox.commands.run).not.toHaveBeenCalledWith('/tmp/run-codex.sh', expect.anything());
    } else {
      expect((await run()).some((event) => event.type === 'task_complete')).toBe(true);
      expect(f.sandbox.commands.run).toHaveBeenCalledWith('/tmp/run-codex.sh', expect.anything());
    }
    expect(host.revoke).toHaveBeenCalled();
    expect(host.call).not.toHaveBeenCalled();
    expect(f.sandbox.kill).toHaveBeenCalledOnce();
  });
  it('preserves the handoff across outer login and a non-login native child shell', async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 's4b-native-shell-')));
    const fixtureHome = join(root, 'home');
    const cwd = join(root, 'work');
    const bin = join(root, 'bin');
    const native = join(root, 'native-substitute.sh');
    const marker = join(root, 'bare-command-ran');
    const prompt = join(root, 'prompt.txt');
    const quotePath = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
    try {
      await Promise.all([mkdir(fixtureHome), mkdir(cwd), mkdir(bin)]);
      await writeFile(join(fixtureHome, '.bash_profile'), 'export S4B_OUTER_PROFILE=loaded\nexport PATH=/usr/bin:/bin\nunset S4B_ORDINARY\ncd "$HOME"\n');
      await writeFile(join(bin, 'qa-codex'), `#!/bin/bash\n[[ "$S4B_ORDINARY" == retained ]] || exit 91\n[[ "$(pwd -P)" == ${quotePath(cwd)} ]] || exit 92\nresolved="$(command -v qa-codex)"\n[[ "$resolved" == ${quotePath(join(bin, 'qa-codex'))} || "$resolved" == ../bin/qa-codex ]] || exit 93\nprintf '%s' bare-ok > ${quotePath(marker)}\n`, { mode: 0o700 });
      await writeFile(native, `#!/bin/bash
set -euo pipefail
[[ "\${1:-}" == exec ]] || exit 65
[[ "\${S4B_OUTER_PROFILE:-}" == loaded ]] || exit 66
shift
login=1; snapshot=1; snapshot_v2=0
while (( $# )); do
  if [[ "$1" == -c ]]; then
    case "$2" in
      allow_login_shell=false) login=0 ;;
      features.shell_snapshot=false) snapshot=0 ;;
      features.shell_snapshot=true) snapshot=1 ;;
      features.shell_snapshot_v2=false) snapshot_v2=0 ;;
      features.shell_snapshot_v2=true) snapshot_v2=1 ;;
    esac
    shift 2
  else shift; fi
done
if (( login )); then exec /bin/bash -lc qa-codex; fi
if (( snapshot || snapshot_v2 )); then exec /bin/bash -c '. "$HOME/.bash_profile"; qa-codex'; fi
exec /bin/bash -c qa-codex
`, { mode: 0o700 });
      await writeFile(prompt, 'run bare qa-codex');
      const generated = codexArgv({ cwd, env: { PATH: `${bin}:/usr/bin:/bin`, S4B_ORDINARY: 'retained' } }, model);
      expect(generated).toContain(' -c allow_login_shell=false -c features.shell_snapshot=false -c features.shell_snapshot_v2=false ');
      expect(generated).not.toContain('FM_API_KEY');
      const run = async (script: string) => {
        const launcher = join(root, 'managed-launcher.sh');
        await writeFile(launcher, script.replace('/usr/bin/python3 /opt/e2b-agent/run-agent.py', quotePath(native))
          .replace('/tmp/prompt.txt', quotePath(prompt)), { mode: 0o700 });
        const env: NodeJS.ProcessEnv = { ...process.env, HOME: fixtureHome, PATH: `${bin}:/usr/bin:/bin`, S4B_ORDINARY: 'before-login' };
        delete env.BASH_ENV;
        delete env.S4B_OUTER_PROFILE;
        return spawnSync('/bin/bash', ['-lc', `/bin/bash ${quotePath(launcher)}`], { cwd, env, encoding: 'utf8' });
      };
      expect((await run(generated.replace(' -c allow_login_shell=false', ''))).status).toBe(127);
      expect((await run(generated.replace(' -c features.shell_snapshot=false', ''))).status).toBe(127);
      expect((await run(generated.replace('features.shell_snapshot_v2=false', 'features.shell_snapshot_v2=true'))).status).toBe(127);
      expect((await run(generated)).status).toBe(0);
      const relativePath = codexArgv({ cwd, env: { PATH: '../bin:/usr/bin:/bin', S4B_ORDINARY: 'retained' } }, model);
      expect((await run(relativePath)).status).toBe(0);
      expect(await readFile(marker, 'utf8')).toBe('bare-ok');
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it.each([
    ['guest-asset-observation', 'asset-files-changed'],
    ['runner-write', 'other'],
  ] as const)('logs safe %s failure and keeps public pre-dispatch contract', async (seam, reason) => {
    const f = fixture(true);
    const marker = 'secret-prompt-provider-text';
    const error = new Error(seam === 'guest-asset-observation' ? 'Runtime asset files changed' : marker);
    error.stack = marker;
    (error as Error & { code: string; cause: unknown }).code = marker;
    (error as Error & { cause: unknown }).cause = { code: marker, message: marker, cause: { code: marker } };
    const logger = { info: vi.fn(), error: vi.fn() };
    if (seam === 'runner-write') {
      const original = vi.mocked(f.sandbox.files.write).getMockImplementation()!;
      vi.mocked(f.sandbox.files.write).mockImplementation(async (path, content) => {
        if (path === '/tmp/run-codex.sh') throw error;
        return original(path, content);
      });
    }
    const manager = new SandboxManager({ templateId: 'claude-selector', taskTimeoutMs: 120000 }, { create: async () => f.sandbox },
      logger as unknown as Logger, { pre: async () => {}, guest: async () => { if (seam === 'guest-asset-observation') throw error; } });
    await expect((async () => { for await (const _ of manager.createAndExecute(f.task, { apiKey: marker, model })) { /* drain */ } })())
      .rejects.toMatchObject({ code: 'STREAM_ERROR', message: 'Sandbox execution failed' });
    expect(logger.error).toHaveBeenCalledWith(expect.objectContaining({ runtime: 'codex', phase: seam, code: 'STREAM_ERROR',
      exceptionClass: 'error', reason, causeCode: 'unknown' }), 'Sandbox execution failed');
    expect(JSON.stringify(logger.error.mock.calls)).not.toContain(marker);
    expect(f.sandbox.commands.run).not.toHaveBeenCalledWith('/tmp/run-codex.sh', expect.anything());
    expect(f.sandbox.kill).toHaveBeenCalledOnce();
  });
  it('retains allowlisted native transport cause without leaking arbitrary rejection fields', async () => {
    const f = fixture(true);
    const marker = 'secret-prompt-provider-text';
    const transport = new Error(marker);
    transport.stack = marker;
    (transport as Error & { name: string; code: string; cause: unknown }).name = marker;
    (transport as Error & { code: string; cause: unknown }).code = marker;
    (transport as Error & { cause: unknown }).cause = { code: 'ECONNRESET', message: marker, cause: { code: marker } };
    const original = vi.mocked(f.sandbox.commands.run).getMockImplementation()!;
    vi.mocked(f.sandbox.commands.run).mockImplementation(async (cmd, opts) => {
      if (cmd === '/tmp/run-codex.sh') throw transport;
      return original(cmd, opts);
    });
    const logger = { info: vi.fn(), error: vi.fn() };
    const manager = new SandboxManager({ templateId: 'claude-selector', taskTimeoutMs: 120000 }, { create: async () => f.sandbox },
      logger as unknown as Logger, { pre: async () => {}, guest: async () => {} });
    await expect((async () => { for await (const _ of manager.createAndExecute(f.task, { apiKey: marker, model })) { /* drain */ } })())
      .rejects.toMatchObject({ code: 'AGENT_EXIT_FAILED', message: 'Agent process failed' });
    expect(logger.error).toHaveBeenCalledWith(expect.objectContaining({ phase: 'native-dispatch/wait', code: 'AGENT_EXIT_FAILED',
      exceptionClass: 'error', reason: 'other', causeCode: 'connection-reset' }), 'Sandbox execution failed');
    expect(JSON.stringify(logger.error.mock.calls)).not.toContain(marker);
    expect(f.sandbox.kill).toHaveBeenCalledOnce();
  });
  it('classifies a non-Error rejection without copying its fields', async () => {
    const f = fixture(true);
    const marker = 'secret-prompt-provider-text';
    const logger = { info: vi.fn(), error: vi.fn() };
    const manager = new SandboxManager({ templateId: 'claude-selector', taskTimeoutMs: 120000 }, { create: async () => f.sandbox },
      logger as unknown as Logger, { pre: async () => {}, guest: async () => { throw { name: marker, code: marker, message: marker, cause: { message: marker } }; } });
    await expect((async () => { for await (const _ of manager.createAndExecute(f.task, { apiKey: marker, model })) { /* drain */ } })())
      .rejects.toMatchObject({ code: 'STREAM_ERROR', message: 'Sandbox execution failed' });
    expect(logger.error).toHaveBeenCalledWith(expect.objectContaining({ phase: 'guest-asset-observation',
      exceptionClass: 'non-error', reason: 'other', causeCode: 'unknown' }), 'Sandbox execution failed');
    expect(JSON.stringify(logger.error.mock.calls)).not.toContain(marker);
  });
  it('does not replace the failure when exception inspection itself throws', async () => {
    const f = fixture(true);
    const logger = { info: vi.fn(), error: vi.fn() };
    const hostile = new Proxy({}, { getPrototypeOf: () => { throw new Error('secret-provider-value'); },
      get: () => { throw new Error('secret-provider-value'); } });
    const manager = new SandboxManager({ templateId: 'claude-selector', taskTimeoutMs: 120000 }, { create: async () => f.sandbox },
      logger as unknown as Logger, { pre: async () => {}, guest: async () => { throw hostile; } });
    await expect((async () => { for await (const _ of manager.createAndExecute(f.task, { apiKey: 'synthetic-key', model })) { /* drain */ } })())
      .rejects.toMatchObject({ code: 'STREAM_ERROR', message: 'Sandbox execution failed' });
    expect(logger.error).toHaveBeenCalledWith(expect.objectContaining({ phase: 'guest-asset-observation',
      exceptionClass: 'unknown', reason: 'other', causeCode: 'unknown' }), 'Sandbox execution failed');
    expect(JSON.stringify(logger.error.mock.calls)).not.toContain('secret-provider-value');
    expect(f.sandbox.kill).toHaveBeenCalledOnce();
  });
  it('keeps the original category across sandbox-create translation', async () => {
    const f = fixture(true);
    const marker = 'secret-prompt-provider-text';
    const error = new TypeError(marker);
    (error as Error & { cause: unknown }).cause = { code: 'ETIMEDOUT', message: marker };
    const logger = { info: vi.fn(), error: vi.fn() };
    const manager = new SandboxManager({ templateId: 'claude-selector', taskTimeoutMs: 120000 },
      { create: async () => { throw error; } }, logger as unknown as Logger,
      { pre: async () => {}, guest: async () => {} });
    await expect((async () => { for await (const _ of manager.createAndExecute(f.task, { apiKey: marker, model })) { /* drain */ } })())
      .rejects.toMatchObject({ code: 'SANDBOX_CREATE_FAILED', message: 'Could not create private E2B sandbox' });
    expect(logger.error).toHaveBeenCalledWith(expect.objectContaining({ phase: 'sandbox-create',
      code: 'SANDBOX_CREATE_FAILED', exceptionClass: 'type-error', causeCode: 'timed-out' }), 'Sandbox execution failed');
    expect(JSON.stringify(logger.error.mock.calls)).not.toContain(marker);
  });
  it('accepts two real recipe-installed skills in one root and a harmless existing .agents parent', async () => {
    const root = await mkdtemp(join(tmpdir(), 's4b-skill-scan-'));
    const execute = async (command: string) => {
      const run = spawnSync('/bin/bash', ['-l', '-c', command], { encoding: 'utf8' });
      return { stdout: run.stdout, stderr: run.stderr, exitCode: run.status ?? 1 };
    };
    const sandbox = { commands: { run: execute } } as E2BSandbox;
    try {
      await mkdir(join(root, '.agents'));
      expect(await scanCodexSkillRoots(sandbox, [join(root, '.agents/skills')], root, Date.now() + 10000)).toBeNull();
      await mkdir(join(root, '.agents/skills/installed'), { recursive: true });
      await writeFile(join(root, '.agents/skills/installed/SKILL.md'), '# installer');
      expect(await scanCodexSkillRoots(sandbox, [join(root, '.agents/skills')], root, Date.now() + 10000)).toBe(join(root, '.agents/skills'));
      await mkdir(join(root, '.agents/skills/extra'));
      await writeFile(join(root, '.agents/skills/extra/SKILL.md'), '# extra');
      expect(await scanCodexSkillRoots(sandbox, [join(root, '.agents/skills')], root, Date.now() + 10000)).toBe(join(root, '.agents/skills'));
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it('stages a selected source under an existing real .agents parent', async () => {
    const hostRoot = await mkdtemp(join(tmpdir(), 's4b-skill-stage-'));
    const cwd = '/workspace/recipe';
    const { sandbox, hostPath } = realSkillSandbox(hostRoot);
    try {
      await mkdir(hostPath(join(cwd, '.agents')), { recursive: true });
      await stageCodexSelectedSkill(sandbox, selectedSkill(), cwd, Date.now() + 10000);
      expect(await readFile(hostPath(join(cwd, '.agents/skills/11111111-2222-4333-8444-555555555565/SKILL.md')), 'utf8')).toBe('# selected');
      expect(await readFile(hostPath(join(cwd, '.agents/skills/11111111-2222-4333-8444-555555555565/references/marker.md')), 'utf8')).toBe('reference bytes\n');
    } finally { await rm(hostRoot, { recursive: true, force: true }); }
  });
  it('keeps recipe skills and a selected source with sibling references in one active root', async () => {
    const hostRoot = await mkdtemp(join(tmpdir(), 's4b-skill-combined-'));
    const cwd = '/workspace/recipe';
    const { sandbox, hostPath } = realSkillSandbox(hostRoot);
    try {
      for (const name of ['installer-a', 'installer-b']) {
        await mkdir(hostPath(`${cwd}/.agents/skills/${name}`), { recursive: true });
        await writeFile(hostPath(`${cwd}/.agents/skills/${name}/SKILL.md`), `# ${name}`);
      }
      await stageCodexSelectedSkill(sandbox, selectedSkill(), cwd, Date.now() + 10000);
      expect(await readFile(hostPath(`${cwd}/.agents/skills/installer-a/SKILL.md`), 'utf8')).toBe('# installer-a');
      expect(await readFile(hostPath(`${cwd}/.agents/skills/installer-b/SKILL.md`), 'utf8')).toBe('# installer-b');
      expect(await readFile(hostPath(`${cwd}/.agents/skills/${selectedSkill().revisionId}/references/marker.md`), 'utf8')).toBe('reference bytes\n');
      expect(await readFile(hostPath(`${cwd}/.agents/skills/${selectedSkill().revisionId}/references/guide note.md`), 'utf8')).toBe('named reference\n');
    } finally { await rm(hostRoot, { recursive: true, force: true }); }
  });
  it('stages selected source beside two recipe skills in the permitted HOME root without creating a cwd root', async () => {
    const hostRoot = await mkdtemp(join(tmpdir(), 's4b-skill-home-'));
    const cwd = '/workspace/recipe';
    const { sandbox, hostPath } = realSkillSandbox(hostRoot);
    try {
      for (const name of ['installer-a', 'installer-b']) {
        await mkdir(hostPath(`/home/user/.agents/skills/${name}`), { recursive: true });
        await writeFile(hostPath(`/home/user/.agents/skills/${name}/SKILL.md`), `# ${name}`);
      }
      await stageCodexSelectedSkill(sandbox, selectedSkill(), cwd, Date.now() + 10000);
      expect(await readFile(hostPath(`/home/user/.agents/skills/${selectedSkill().revisionId}/SKILL.md`), 'utf8')).toBe('# selected');
      expect(await readFile(hostPath(`/home/user/.agents/skills/${selectedSkill().revisionId}/references/marker.md`), 'utf8')).toBe('reference bytes\n');
      expect(await readFile(hostPath('/home/user/.agents/skills/installer-b/SKILL.md'), 'utf8')).toBe('# installer-b');
      await expect(readFile(hostPath(`${cwd}/.agents/skills/${selectedSkill().revisionId}/SKILL.md`))).rejects.toThrow();
    } finally { await rm(hostRoot, { recursive: true, force: true }); }
  });
  it.each(['validation', 'task'])('refuses a second active root before %s dispatch', async () => {
    const hostRoot = await mkdtemp(join(tmpdir(), 's4b-skill-second-root-'));
    const cwd = '/workspace/recipe';
    const { sandbox, hostPath } = realSkillSandbox(hostRoot);
    try {
      await mkdir(hostPath('/workspace/.agents/skills/ancestor'), { recursive: true });
      await writeFile(hostPath('/workspace/.agents/skills/ancestor/SKILL.md'), '# ancestor');
      await mkdir(hostPath(`${cwd}/.agents/skills/recipe`), { recursive: true });
      await writeFile(hostPath(`${cwd}/.agents/skills/recipe/SKILL.md`), '# recipe');
      await expect(stageCodexSelectedSkill(sandbox, selectedSkill(), cwd, Date.now() + 10000)).rejects.toThrow('Unmanaged Codex skill root');
      await expect(readFile(hostPath(`${cwd}/.agents/skills/${selectedSkill().revisionId}/SKILL.md`))).rejects.toThrow();
    } finally { await rm(hostRoot, { recursive: true, force: true }); }
  });
  it('refuses symlinked assets, unsafe names and a colliding target without changing recipe files', async () => {
    for (const defect of ['symlink', 'unsafe-name', 'unsafe-source', 'collision']) {
      const hostRoot = await mkdtemp(join(tmpdir(), 's4b-skill-invalid-'));
      const cwd = '/workspace/recipe';
      const { sandbox, hostPath } = realSkillSandbox(hostRoot);
      try {
        const root = hostPath(`${cwd}/.agents/skills`);
        await mkdir(join(root, 'recipe'), { recursive: true });
        await writeFile(join(root, 'recipe/SKILL.md'), '# recipe');
        if (defect === 'symlink') await symlink(join(root, 'recipe/SKILL.md'), join(root, 'recipe/link.md'));
        if (defect === 'unsafe-name') {
          await mkdir(join(root, 'bad name'));
          await writeFile(join(root, 'bad name/SKILL.md'), '# unsafe');
        }
        if (defect === 'collision') {
          await mkdir(join(root, selectedSkill().revisionId));
          await writeFile(join(root, selectedSkill().revisionId, 'SKILL.md'), '# original');
        }
        const source = defect === 'unsafe-source' ? { ...selectedSkill(), entries: ['docs/../SKILL.md'],
          files: [{ path: 'docs/../SKILL.md', bytes: Buffer.from('# unsafe') }] } : selectedSkill();
        await expect(stageCodexSelectedSkill(sandbox, source, cwd, Date.now() + 10000)).rejects.toThrow();
        expect(await readFile(join(root, 'recipe/SKILL.md'), 'utf8')).toBe('# recipe');
        if (defect === 'collision') expect(await readFile(join(root, selectedSkill().revisionId, 'SKILL.md'), 'utf8')).toBe('# original');
      } finally { await rm(hostRoot, { recursive: true, force: true }); }
    }
  });
  it('counts existing recipe assets and staged source together against 1000 entries', async () => {
    const hostRoot = await mkdtemp(join(tmpdir(), 's4b-skill-budget-'));
    const cwd = '/workspace/recipe';
    const { sandbox, hostPath } = realSkillSandbox(hostRoot);
    try {
      const root = hostPath(`${cwd}/.agents/skills/recipe`);
      await mkdir(root, { recursive: true });
      await writeFile(join(root, 'SKILL.md'), '# recipe');
      for (let i = 0; i < 995; i++) await writeFile(join(root, `asset-${i}`), 'x');
      await expect(stageCodexSelectedSkill(sandbox, selectedSkill(), cwd, Date.now() + 10000)).rejects.toThrow('budget');
      await expect(readFile(hostPath(`${cwd}/.agents/skills/${selectedSkill().revisionId}/SKILL.md`))).rejects.toThrow();
    } finally { await rm(hostRoot, { recursive: true, force: true }); }
  });
  it.each([[995, true], [996, false]])('enforces exact combined %s-file boundary', async (existingFiles, accepted) => {
    const hostRoot = await mkdtemp(join(tmpdir(), 's4b-skill-exact-budget-'));
    const cwd = '/workspace/recipe';
    const { sandbox, hostPath } = realSkillSandbox(hostRoot);
    const source = { revisionId: selectedSkill().revisionId, entries: ['SKILL.md'],
      files: [{ path: 'SKILL.md', bytes: Buffer.from('# selected') }] };
    try {
      const root = hostPath(`${cwd}/.agents/skills/recipe`);
      await mkdir(root, { recursive: true });
      await writeFile(join(root, 'SKILL.md'), '# recipe');
      for (let i = 0; i < existingFiles; i++) await writeFile(join(root, `asset-${i}`), 'x');
      if (accepted) {
        await stageCodexSelectedSkill(sandbox, source, cwd, Date.now() + 10000);
        expect(await readFile(hostPath(`${cwd}/.agents/skills/${source.revisionId}/SKILL.md`), 'utf8')).toBe('# selected');
      } else {
        await expect(stageCodexSelectedSkill(sandbox, source, cwd, Date.now() + 10000)).rejects.toThrow('budget');
        await expect(readFile(hostPath(`${cwd}/.agents/skills/${source.revisionId}/SKILL.md`))).rejects.toThrow();
      }
    } finally { await rm(hostRoot, { recursive: true, force: true }); }
  });
  it('stops the incremental scanner at exactly 1001 existing entries', async () => {
    const root = await mkdtemp(join(tmpdir(), 's4b-skill-scan-budget-'));
    const skills = join(root, '.agents/skills');
    const sandbox = { commands: { run: async (command: string) => {
      const run = spawnSync('/bin/bash', ['-c', command], { encoding: 'utf8' });
      return { stdout: run.stdout, stderr: run.stderr, exitCode: run.status ?? 1 };
    } } } as E2BSandbox;
    try {
      await mkdir(join(skills, 'recipe'), { recursive: true });
      await writeFile(join(skills, 'recipe/SKILL.md'), '# recipe');
      for (let i = 0; i < 997; i++) await writeFile(join(skills, 'recipe', `asset-${i}`), 'x');
      expect(await scanCodexSkillRoots(sandbox, [skills], root, Date.now() + 10000)).toBe(skills);
      await writeFile(join(skills, 'recipe/asset-997'), 'x');
      await expect(scanCodexSkillRoots(sandbox, [skills], root, Date.now() + 10000)).rejects.toThrow('Unmanaged Codex skill root');
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it('observes the executable after login Bash restores recipe cwd and relative PATH', async () => {
    const root = await mkdtemp(join(tmpdir(), 's4b-observer-'));
    try {
      await mkdir(join(root, 'bin'));
      await symlink('/usr/bin/env', join(root, 'bin', 'codex'));
      const sandbox = { commands: { run: async (command: string) => {
        const run = spawnSync('/bin/bash', ['-l', '-c', command], { encoding: 'utf8', env: { ...process.env, PATH: '/usr/bin:/bin' } });
        return { stdout: run.stdout, stderr: run.stderr, exitCode: run.status ?? 1 };
      } } } as E2BSandbox;
      const observed = await observeCodexExecutable(sandbox, Date.now() + 10000, { cwd: root, env: { PATH: 'bin:/usr/bin' } });
      expect(observed.path).toBe('/usr/bin/env');
      expect(observed.sha256).toMatch(/^[a-f0-9]{64}$/);
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it('materializes only the selected native skill at the recipe cwd', async () => {
    const f = fixture();
    const revisionId = '11111111-2222-4333-8444-555555555564';
    const sourceId = '11111111-2222-4333-8444-555555555565';
    f.task.harnessSource = { revisionId, entries: ['docs/SKILL.md'], files: [
      { path: 'docs/SKILL.md', bytes: Buffer.from('# Selected skill') },
      { path: 'docs/references/marker.md', bytes: Buffer.from('sibling') },
      { path: 'other/SKILL.md', bytes: Buffer.from('# Inactive skill') },
    ] };
    if (f.task.executionSnapshot?.schemaVersion !== 5 || !f.task.executionSnapshot.material) throw new Error('fixture');
    f.task.executionSnapshot.material.sourceBinding = { sourceId, contentDigest: 'a'.repeat(64), sourceKind: 'upload',
      resolvedCommit: null, selectedSourceEntries: ['docs/SKILL.md'], format: 'archive', sourceEligibility: 'passive' };
    for await (const _ of f.manager.createAndExecute(f.task, { apiKey: 'synthetic-key', model })) { /* drain */ }
    expect(f.writes.get(`/workspace/sub/.agents/skills/${revisionId}/SKILL.md`)).toEqual(Buffer.from('# Selected skill'));
    expect(f.writes.get(`/workspace/sub/.agents/skills/${revisionId}/references/marker.md`)).toEqual(Buffer.from('sibling'));
    expect(f.writes.has(`/workspace/sub/.agents/skills/${revisionId}/other/SKILL.md`)).toBe(false);
    expect(String(f.writes.get('/workspace/sub/AGENTS.md'))).toContain('/workspace/.manus/harness/');
  });
  it('uses selected cwd, native argv, terminal and cleanup', async () => {
    const f = fixture(); const events = [];
    for await (const event of f.manager.createAndExecute(f.task, { apiKey: 'synthetic-key', model })) events.push(event.type);
    expect(events).toContain('task_complete');
    expect(String(f.writes.get('/workspace/sub/AGENTS.md'))).toContain('selected');
    expect(String(f.writes.get('/workspace/sub/AGENTS.md'))).toContain('Рабочая директория: `/workspace/sub/`');
    expect(String(f.writes.get('/tmp/run-codex.sh'))).toContain('workspace-write --add-dir /artifacts --json');
    expect(String(f.writes.get('/tmp/run-codex.sh'))).toContain('-c model_context_window=196608');
    expect(String(f.writes.get('/tmp/run-codex.sh'))).toContain('-c allow_login_shell=false -c features.shell_snapshot=false -c features.shell_snapshot_v2=false');
    expect(f.sandbox.kill).toHaveBeenCalledOnce();
  });
  it('keeps probe artifact absent until native dispatch', async () => {
    const f = fixture(true);
    for await (const _ of f.manager.createAndExecute(f.task, { apiKey: 'synthetic-key', model })) { /* drain */ }
    expect(f.writes.get('/tmp/manus-personal-runtime-probe.sh')).toContain('printf');
    expect(String(f.writes.get('/tmp/run-codex.sh'))).toContain('-c model_context_window=196608');
    expect(String(f.writes.get('/tmp/run-codex.sh'))).toContain('-c allow_login_shell=false -c features.shell_snapshot=false -c features.shell_snapshot_v2=false');
    expect(f.sandbox.kill).toHaveBeenCalledOnce();
  });
  it('rejects unknown model metadata before constructing native argv', () => {
    expect(() => codexArgv({ cwd: '/workspace' }, 'unknown/model')).toThrow('Model context metadata unavailable');
  });
  it('refuses a Codex snapshot authorized for the previous native launcher', async () => {
    const f = fixture(true);
    if (f.task.executionSnapshot?.schemaVersion !== 5) throw new Error('fixture');
    f.task.executionSnapshot = { ...f.task.executionSnapshot, adapterVersion: 's4b-codex' } as unknown as TaskInput['executionSnapshot'];
    await expect((async () => { for await (const _ of f.manager.createAndExecute(f.task, { apiKey: 'synthetic-key', model })) { /* drain */ } })())
      .rejects.toMatchObject({ code: 'SANDBOX_CREATE_FAILED', message: 'Codex authorization snapshot changed' });
    expect(f.factory.create).not.toHaveBeenCalled();
    expect(f.sandbox.commands.run).not.toHaveBeenCalled();
  });
  it.each([
    'allow_login_shell = true',
    '[features]\nshell_snapshot = true',
    '[features]\nshell_snapshot_v2 = true',
    '[shell_environment_policy]\ninherit = "all"',
  ])('refuses recipe-created shell config before credentialed native dispatch: %s', async (layer) => {
    const f = fixture(false, terminal, 0, false, [], 1);
    if (f.task.executionSnapshot?.schemaVersion !== 5 || !f.task.executionSnapshot.material) throw new Error('fixture');
    f.task.executionSnapshot.material.recipe = { schemaVersion: 1, steps: ['echo ready'], cwd: '/workspace', timeoutMs: 300000 };
    f.task.executionSnapshot.material.preparationMaxMs = 300000;
    const originalRun = vi.mocked(f.sandbox.commands.run).getMockImplementation()!;
    vi.mocked(f.sandbox.commands.run).mockImplementation(async (command, options) => {
      if (command.includes("'/workspace/.codex/config.toml'") && command.includes('if test -e'))
        return { stdout: '', stderr: '', exitCode: 0 };
      return originalRun(command, options);
    });
    const originalRead = vi.mocked(f.sandbox.files.read).getMockImplementation()!;
    vi.mocked(f.sandbox.files.read).mockImplementation(async (path) =>
      path === '/workspace/.codex/config.toml' ? layer : originalRead(path));
    await expect((async () => { for await (const _ of f.manager.createAndExecute(f.task, { apiKey: 'synthetic-key', model })) { /* drain */ } })())
      .rejects.toMatchObject({ code: 'STREAM_ERROR', message: 'Sandbox execution failed' });
    expect(f.sandbox.commands.run).not.toHaveBeenCalledWith('/tmp/run-codex.sh', expect.anything());
    expect(f.sandbox.kill).toHaveBeenCalledOnce();
  });
  it.each(['manual', 'passive', 'recipe'] as const)('passes model context in actual %s native dispatch', async (path) => {
    const f = fixture(false, terminal, 0, false, [], path === 'recipe' ? 1 : 0);
    if (f.task.executionSnapshot?.schemaVersion !== 5 || !f.task.executionSnapshot.material) throw new Error('fixture');
    if (path === 'recipe') {
      f.task.executionSnapshot.material.recipe = { schemaVersion: 1, steps: ['echo ready'], cwd: '/workspace', timeoutMs: 300000 };
      f.task.executionSnapshot.material.preparationMaxMs = 300000;
    }
    if (path === 'passive') {
      const revisionId = f.task.executionSnapshot.material.harnessRevisionId;
      f.task.harnessSource = { revisionId, entries: ['README.md'], files: [{ path: 'README.md', bytes: Buffer.from('passive') }] };
      f.task.executionSnapshot.material.sourceBinding = { sourceId: '11111111-2222-4333-8444-555555555565', contentDigest: 'a'.repeat(64),
        sourceKind: 'upload', resolvedCommit: null, selectedSourceEntries: ['README.md'], format: 'markdown', sourceEligibility: 'passive' };
    }
    for await (const _ of f.manager.createAndExecute(f.task, { apiKey: 'synthetic-key', model })) { /* drain */ }
    expect(String(f.writes.get('/tmp/run-codex.sh'))).toContain('exec -c approval_policy=never -c model_context_window=196608');
    expect(String(f.writes.get('/tmp/run-codex.sh'))).toContain('-c allow_login_shell=false -c features.shell_snapshot=false -c features.shell_snapshot_v2=false');
    expect(f.sandbox.commands.run).toHaveBeenCalledWith('/tmp/run-codex.sh', expect.objectContaining({ envs: expect.objectContaining({ FM_MODEL: model }) }));
  });
  it('rejects a recipe PATH that shadows the observed Codex before credentialed dispatch', async () => {
    const f = fixture(false, terminal, 0, true);
    await expect((async () => { for await (const _ of f.manager.createAndExecute(f.task, { apiKey: 'synthetic-key', model })) { /* drain */ } })()).rejects.toThrow('untrusted Codex');
    expect(f.sandbox.commands.run).not.toHaveBeenCalledWith('/tmp/run-codex.sh', expect.anything());
    expect(f.sandbox.kill).toHaveBeenCalledOnce();
  });
  it.each([[terminal.replace('turn.completed', 'turn.failed'), 0], [terminal, 1], ['', 0]])
  ('refuses unverified terminal or nonzero CLI', async (output, exitCode) => {
    const f = fixture(false, output, exitCode);
    await expect((async () => { for await (const _ of f.manager.createAndExecute(f.task, { apiKey: 'synthetic-key', model })) { /* drain */ } })()).rejects.toThrow();
    expect(f.sandbox.kill).toHaveBeenCalledOnce();
  });
  it.each([
    ['split', ['{"type":"item.started","item":{"id":"large","type":"command_execution","command":"', 'x'.repeat(262145)]],
    ['coalesced', [`${terminal}{"type":"item.completed","item":{"id":"huge","text":"${'x'.repeat(262145)}"}}\n`]],
    ['unterminated', ['x'.repeat(262145)]],
  ])('fails %s oversized native records with cleanup', async (_shape, chunks) => {
    const f = fixture(false, chunks);
    await expect((async () => { for await (const _ of f.manager.createAndExecute(f.task, { apiKey: 'synthetic-key', model })) { /* drain */ } })()).rejects.toThrow('record exceeded limit');
    expect(f.sandbox.kill).toHaveBeenCalledOnce();
  });
  it.each([
    ['split', ['warning:', 'x'.repeat(262145)]],
    ['coalesced', [`ordinary warning\n${'x'.repeat(262145)}\n`]],
    ['unterminated', ['x'.repeat(262145)]],
  ])('fails %s oversized stderr records with cleanup', async (_shape, chunks) => {
    const f = fixture(false, terminal, 0, false, chunks);
    await expect((async () => { for await (const _ of f.manager.createAndExecute(f.task, { apiKey: 'synthetic-key', model })) { /* drain */ } })()).rejects.toThrow('record exceeded limit');
    expect(f.sandbox.kill).toHaveBeenCalledOnce();
  });
});
