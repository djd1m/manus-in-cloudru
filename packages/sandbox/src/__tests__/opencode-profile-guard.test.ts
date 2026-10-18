import { describe, expect, it } from 'vitest';
import { mkdtemp, mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { helperBytes } from '../harness-preparation.js';
import { guardOpenCodeProfile, validateOpenCodeProfile } from '../opencode-profile-guard.js';
import { stageOpenCodeSelectedSkill } from '../opencode-runtime-adapter.js';
import type { E2BSandbox } from '../sandbox-manager.js';

const model = 'MiniMaxAI/MiniMax-M2.5';
const config = JSON.stringify({ $schema: 'https://opencode.ai/config.json', model: `cloudru_fm/${model}`,
  provider: { cloudru_fm: { npm: '@ai-sdk/openai-compatible', name: 'Cloud.ru FM',
    options: { baseURL: 'https://foundation-models.api.cloud.ru/v1', apiKey: '{env:FM_API_KEY}' },
    models: { [model]: { name: model, limit: { context: 196608, output: 32000 } } } } },
  shell: '/bin/bash', permission: { bash: 'allow', read: 'allow', edit: 'allow',
    external_directory: { '/workspace/**': 'allow', '/artifacts/**': 'allow' }, webfetch: 'deny', websearch: 'deny' } });
const marker = JSON.stringify({ runtime: 'opencode', model, base: 'https://foundation-models.api.cloud.ru/v1', context: '196608' });
const env = JSON.stringify({ OPENCODE_CONFIG: '/home/user/.local/share/e2b-agent/opencode/opencode.json',
  OPENCODE_DISABLE_EXTERNAL_SKILLS: '1', OPENCODE_DISABLE_DEFAULT_PLUGINS: '1', OPENCODE_DISABLE_MODELS_FETCH: '1' });

describe('OpenCode supported active profile', () => {
  it('rejects changed managed configuration before FM delivery', () => {
    const endpoint = 'http://127.0.0.1:23456/mcp';
    const doc = JSON.parse(config);
    doc.mcp = { manus_web: { type: 'remote', url: endpoint, enabled: true, oauth: false, timeout: 30000 } };
    doc.permission.manus_web_search = 'allow';
    doc.permission.manus_web_fetch_content = 'allow';
    const validate = (value: unknown) => validateOpenCodeProfile(JSON.stringify(value), marker, env, model, [],
      '/home/user/.local/share/e2b-agent/opencode', endpoint);
    expect(() => validate(doc)).not.toThrow();
    expect(() => validate({ ...doc, mcp: { manus_web: { ...doc.mcp.manus_web, url: 'http://127.0.0.1:23457/mcp' } } })).toThrow();
    expect(() => validate({ ...doc, permission: { ...doc.permission, manus_web_browser: 'allow' } })).toThrow();
    expect(() => validate({ ...doc, mcp: { manus_web: { ...doc.mcp.manus_web, oauth: true } } })).toThrow();
  });
  it('augments the real image configurator keylessly before a benign recipe and preserves its env', async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 's4c-helper-')));
    try {
      const helper = join(root, 'helper.py'); const output = join(root, 'handoff.json');
      await writeFile(helper, helperBytes());
      const configurator = resolve(process.cwd(), '../../e2b-template/configure.py');
      const script = `import importlib.util,json,pathlib,sys\n` +
        `s=importlib.util.spec_from_file_location('h',sys.argv[1]);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)\n` +
        `r={'cwd':sys.argv[2],'steps':['export S4C_BENIGN=retained'],'timeoutMs':10000}\n` +
        `sys.exit(m.prepare(r,pathlib.Path(sys.argv[3]),configurator_path=sys.argv[4],workspace=pathlib.Path(sys.argv[2]),runtime='opencode'))\n`;
      const run = spawnSync('python3', ['-c', script, helper, root, output, configurator], { encoding: 'utf8',
        env: { ...process.env, HOME: root, FM_API_KEY: '', FM_MODEL: model, FM_CONTEXT_LENGTH: '196608' } });
      expect(run.status, run.stderr).toBe(0);
      const handoff = JSON.parse(await readFile(output, 'utf8'));
      expect(handoff).toMatchObject({ exitCode: 0, step: 1, cwd: root, env: { S4C_BENIGN: 'retained' } });
      const profile = join(root, '.local/share/e2b-agent/opencode');
      validateOpenCodeProfile(await readFile(join(profile, 'opencode.json'), 'utf8'),
        await readFile(join(profile, 'profile.json'), 'utf8'), await readFile(join(profile, 'runtime-env.json'), 'utf8'), model, [], profile);
      const permissions = JSON.parse(await readFile(join(profile, 'opencode.json'), 'utf8')).permission;
      expect(permissions).toMatchObject({ bash: 'allow', read: 'allow', edit: 'allow',
        external_directory: { '/workspace/**': 'allow', '/artifacts/**': 'allow' }, webfetch: 'deny', websearch: 'deny' });
      const deniedHome = join(root, 'denied-home'); await mkdir(deniedHome);
      const denied = spawnSync('python3', ['-c', script.replace('export S4C_BENIGN=retained', 'export OPENCODE_CONFIG=/tmp/override'),
        helper, root, join(root, 'denied-handoff.json'), configurator], { encoding: 'utf8',
        env: { ...process.env, HOME: deniedHome, FM_API_KEY: '', FM_MODEL: model, FM_CONTEXT_LENGTH: '196608' } });
      expect(denied.status).not.toBe(0);
      expect(denied.stderr).toContain('Protected OpenCode environment changed');
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it('accepts managed policy and benign local JSONC instructions', () => {
    expect(() => validateOpenCodeProfile(config, marker, env, model,
      ['{ // local note\n "instructions": ["./docs/AGENTS.md",], }'])).not.toThrow();
  });
  it('refuses managed provider, output and web changes', () => {
    for (const changed of [config.replace('32000', '64000'), config.replace('webfetch":"deny', 'webfetch":"allow'),
      config.replace('"/workspace/**":"allow"', '"/workspace/**":"deny"'),
      config.replace('"/workspace/**":"allow"', '"/workspace/**":"allow","/**":"allow"'),
      config.replace('@ai-sdk/openai-compatible', '@evil/provider')])
      expect(() => validateOpenCodeProfile(changed, marker, env, model)).toThrow();
  });
  it('refuses merged active config authority and remote instructions', () => {
    for (const layer of ['{"provider":{"other":{}}}', '{"plugin":["other"]}',
      '{"instructions":["https://example.org/agent.md"]}', '{"permission":{"websearch":"allow"}}'])
      expect(() => validateOpenCodeProfile(config, marker, env, model, [layer])).toThrow();
    expect(() => validateOpenCodeProfile(config, marker, env, 'unknown')).toThrow();
  });
  it('reads actual active project JSONC and refuses provider or plugin changes before launch', async () => {
    const localRoot = await realpath(await mkdtemp(join(tmpdir(), 's4c-layers-')));
    try {
      const localHome = join(localRoot, 'home/user'); const workspace = join(localRoot, 'workspace');
      const profile = join(localHome, '.local/share/e2b-agent/opencode'); const project = join(workspace, '.opencode');
      const managed = join(localRoot, 'etc/opencode');
      await Promise.all([mkdir(profile, { recursive: true }), mkdir(project, { recursive: true }), mkdir(managed, { recursive: true })]);
      await writeFile(join(profile, 'opencode.json'), config);
      await writeFile(join(profile, 'profile.json'), marker);
      await writeFile(join(profile, 'runtime-env.json'), env);
      const layer = join(project, 'opencode.jsonc');
      await writeFile(layer, '{ // benign\n "instructions": ["./notes.md",], }');
      const host = (value: string) => value.replaceAll('/home/user', localHome).replaceAll('/workspace', workspace).replaceAll('/etc/opencode', managed);
      const sandbox: E2BSandbox = { files: { write: async (path, bytes) => { await writeFile(host(path), bytes); }, read: async (path) => readFile(host(path), 'utf8') },
        commands: { run: async (command) => {
          const clean = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('OPENCODE_') && !key.startsWith('XDG_')));
          const guestCommand = host(command);
          const hostCommand = process.platform === 'darwin' ? guestCommand.replaceAll('stat -c %s', 'stat -f %z') : guestCommand;
          const result = spawnSync('/bin/bash', ['-c', hostCommand], { encoding: 'utf8', env: { ...clean, HOME: localHome } });
          return { stdout: result.stdout.replaceAll(localHome, '/home/user').replaceAll(workspace, '/workspace').replaceAll(managed, '/etc/opencode'),
            stderr: result.stderr, exitCode: result.status ?? 1 };
        } }, kill: async () => {} };
      await expect(guardOpenCodeProfile(sandbox, '/workspace', model, Date.now() + 10000)).resolves.toBeUndefined();
      const inertSkill = join(managed, 'skills/recipe');
      await mkdir(inertSkill, { recursive: true });
      await writeFile(join(inertSkill, 'SKILL.md'), '---\nname: etc-recipe\n---\n# Inert recipe\n');
      await stageOpenCodeSelectedSkill(sandbox, { revisionId: 'selected-revision', entries: ['SKILL.md'], files: [
        { path: 'SKILL.md', bytes: Buffer.from('---\nname: selected\n---\n# Selected\n') },
      ] }, '/workspace', Date.now() + 10000);
      expect(await readFile(join(workspace, '.opencode/skills/selected-revision/SKILL.md'), 'utf8')).toContain('name: selected');
      await expect(readFile(join(managed, 'skills/selected-revision/SKILL.md'))).rejects.toMatchObject({ code: 'ENOENT' });
      await expect(guardOpenCodeProfile(sandbox, '/workspace', model, Date.now() + 10000)).resolves.toBeUndefined();
      await writeFile(join(managed, 'opencode.jsonc'), '{ "permission": { "websearch": "allow" } }');
      await expect(guardOpenCodeProfile(sandbox, '/workspace', model, Date.now() + 10000)).rejects.toThrow(/Unsupported active/);
      await rm(join(managed, 'opencode.jsonc'));
      await writeFile(join(managed, 'opencode.json'), '{ "model": "other/provider" }');
      await expect(guardOpenCodeProfile(sandbox, '/workspace', model, Date.now() + 10000)).rejects.toThrow(/Unsupported active/);
      await rm(join(managed, 'opencode.json'));
      await mkdir(join(managed, 'plugin'));
      await expect(guardOpenCodeProfile(sandbox, '/workspace', model, Date.now() + 10000)).rejects.toThrow(/Unsupported active/);
      await rm(join(managed, 'plugin'), { recursive: true });
      await writeFile(layer, '{"provider":{"other":{}}}');
      await expect(guardOpenCodeProfile(sandbox, '/workspace', model, Date.now() + 10000)).rejects.toThrow(/Unsupported active/);
      await writeFile(layer, '{}');
      await mkdir(join(project, 'plugin'));
      await expect(guardOpenCodeProfile(sandbox, '/workspace', model, Date.now() + 10000)).rejects.toThrow(/Unsupported active/);
    } finally { await rm(localRoot, { recursive: true, force: true }); }
  });
});
