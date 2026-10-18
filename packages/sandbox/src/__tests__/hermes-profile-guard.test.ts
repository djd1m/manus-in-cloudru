import { describe, expect, it } from 'vitest';
import { guardHermesProfile, validateHermesProfile, verifyHermesPathRestore } from '../hermes-profile-guard.js';
import type { E2BSandbox } from '../sandbox-manager.js';
import { mkdtemp, mkdir, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const model = 'MiniMaxAI/MiniMax-M2.5';
const base = 'https://foundation-models.api.cloud.ru/v1';
const profile = { providers: { cloudru_fm: { api: base, key_env: 'FM_API_KEY', transport: 'chat_completions', context_length: 196608, discover_models: false } },
  model: { provider: 'custom:cloudru_fm', default: model }, terminal: { backend: 'local' }, agent: { disabled_toolsets: ['web', 'search'] } };
const marker = JSON.stringify({ runtime: 'hermes', model, base, context: '196608' });
const env = JSON.stringify({ HERMES_HOME: '/home/user/.local/share/e2b-agent/hermes' });

describe('Hermes managed profile', () => {
  it('admits only the managed Hermes MCP toolset', () => {
    const endpoint = 'http://127.0.0.1:23456/mcp';
    const doc = { ...profile, mcp_servers: { manus_web: { url: endpoint,
      tools: { include: ['search', 'fetch_content'], resources: false, prompts: false } } } };
    const validate = (value: unknown) => validateHermesProfile(JSON.stringify(value), marker, env, model, 196608, '/workspace', endpoint);
    expect(() => validate(doc)).not.toThrow();
    expect(() => validate({ ...doc, mcp_servers: { manus_web: { ...doc.mcp_servers.manus_web,
      tools: { ...doc.mcp_servers.manus_web.tools, resources: true } } } })).toThrow();
    expect(() => validate({ ...doc, mcp_servers: { manus_web: { ...doc.mcp_servers.manus_web,
      tools: { include: ['search', 'fetch_content', 'browser'] } } } })).toThrow();
    expect(() => validate({ ...doc, mcp_servers: { manus_web: { ...doc.mcp_servers.manus_web, url: 'http://127.0.0.1:23457/mcp' } } })).toThrow();
  });
  it('accepts the keyless fixed provider and native web denial', () => {
    expect(() => validateHermesProfile(JSON.stringify(profile), marker, env, model, 196608)).not.toThrow();
    expect(validateHermesProfile(JSON.stringify({ ...profile, agent: { ...profile.agent, system_prompt: 'recipe instructions' } }), marker, env, model, 196608))
      .toBe('recipe instructions\n\n');
  });
  it('rejects competing provider and tool authority', () => {
    expect(() => validateHermesProfile(JSON.stringify({ ...profile, providers: { cloudru_fm: { ...profile.providers.cloudru_fm, key_cmd: 'print-secret' } } }), marker, env, model, 196608)).toThrow();
    expect(() => validateHermesProfile(JSON.stringify({ ...profile, agent: { disabled_toolsets: [] } }), marker, env, model, 196608)).toThrow();
    expect(() => validateHermesProfile('{ invalid', marker, env, model, 196608)).toThrow();
    expect(() => validateHermesProfile(JSON.stringify({ ...profile, fallback_providers: [{ provider: 'other', model: 'other' }] }), marker, env, model, 196608)).toThrow('authority');
  });
  it('accepts native current-directory semantics, benign settings and an exclamation in a recipe prompt', () => {
    const compatible = { ...profile, terminal: { backend: 'local', cwd: '.', timeout: 30 },
      agent: { ...profile.agent, max_iterations: 80, system_prompt: 'Follow !IMPORTANT recipe guidance.' },
      display: { color: 'blue' }, context: { engine: 'compressor', max_items: 50 },
      memory: { provider: '', enabled: false } };
    expect(validateHermesProfile(JSON.stringify(compatible), marker, env, model, 196608, '/workspace/qa'))
      .toBe('Follow !IMPORTANT recipe guidance.\n\n');
    expect(() => validateHermesProfile(JSON.stringify({ ...compatible, terminal: { backend: 'local', cwd: '/tmp' } }),
      marker, env, model, 196608, '/workspace/qa')).toThrow('authority');
    expect(() => validateHermesProfile(JSON.stringify({ ...compatible, context: { engine: 'unmanaged' } }),
      marker, env, model, 196608, '/workspace/qa')).toThrow('context engine selector');
    expect(() => validateHermesProfile(JSON.stringify({ ...compatible, memory: { provider: 'unmanaged' } }),
      marker, env, model, 196608, '/workspace/qa')).toThrow('memory provider selector');
  });
  it('rejects actual YAML tags and aliases without scanning scalar text', () => {
    expect(() => validateHermesProfile(JSON.stringify(profile).replace('"local"', '!unsafe local'), marker, env, model, 196608)).toThrow();
    expect(() => validateHermesProfile('providers: &p {cloudru_fm: {}}\nmodel: *p', marker, env, model, 196608)).toThrow();
  });
  it('allows comment-only native override files and ordinary env while refusing authority redirects', async () => {
    const home = '/home/user/.local/share/e2b-agent/hermes';
    const existing = [`${home}/.env`, '/etc/hermes/config.yaml', '/etc/hermes/.env'];
    const values: Record<string, string> = { [`${home}/config.yaml`]: JSON.stringify({ ...profile, terminal: { backend: 'local', cwd: '.' },
      agent: { ...profile.agent, system_prompt: 'recipe prompt' } }), [`${home}/profile.json`]: marker,
      [`${home}/runtime-env.json`]: env, [`${home}/.env`]: '# comment\nORDINARY=retained\n',
      '/etc/hermes/config.yaml': '# no override\n', '/etc/hermes/.env': '\n# comment\n' };
    const sandbox = { files: { read: async (path: string) => values[path] ?? '', write: async (path: string, content: string) => { values[path] = content; } },
      commands: { run: async (command: string) => ({ exitCode: 0,
        stdout: command.includes("print('managed')") ? 'managed\n' : command.includes('chr(10).join') ? existing.join('\n') + '\n' : '', stderr: '' }) },
      kill: async () => {} } as E2BSandbox;
    await expect(guardHermesProfile(sandbox, '/workspace/qa', model, 196608, Date.now() + 30000)).resolves.toBe('recipe prompt\n\n');
    values[`${home}/.env`] = 'FM_API_KEY=redirect';
    await expect(guardHermesProfile(sandbox, '/workspace/qa', model, 196608, Date.now() + 30000)).rejects.toThrow('dotenv');
    values[`${home}/.env`] = '# safe';
    values['/etc/hermes/config.yaml'] = 'terminal:\n  backend: local\n  cwd: /tmp\n';
    await expect(guardHermesProfile(sandbox, '/workspace/qa', model, 196608, Date.now() + 30000)).rejects.toThrow('authority');
    values['/etc/hermes/config.yaml'] = 'terminal:\n  timeout: 30\nagent:\n  system_prompt: managed guidance\ncontext:\n  engine: compressor\nmemory:\n  provider: ""\n  enabled: false\n';
    await expect(guardHermesProfile(sandbox, '/workspace/qa', model, 196608, Date.now() + 30000,
      { TERMINAL_CWD: '.', PATH: '/workspace/bin:/usr/bin' })).resolves.toBe('managed guidance\n\n');
    expect(JSON.parse(values[`${home}/config.yaml`]!).terminal.shell_init_files)
      .toEqual(['~/.profile', '~/.bash_profile', '~/.bashrc', `${home}/manus-path-restore.sh`]);
    values['/etc/hermes/config.yaml'] = 'terminal:\n  shell_init_files:\n    - /home/user/.profile\n';
    await expect(guardHermesProfile(sandbox, '/workspace/qa', model, 196608, Date.now() + 30000,
      { PATH: '/workspace/bin:/usr/bin' })).rejects.toThrow('managed shell init override');
    values['/etc/hermes/config.yaml'] = 'fallback_providers:\n  - provider: other\n    model: other\n';
    await expect(guardHermesProfile(sandbox, '/workspace/qa', model, 196608, Date.now() + 30000)).rejects.toThrow('authority');
    values['/etc/hermes/config.yaml'] = 'context:\n  engine: unmanaged\n';
    await expect(guardHermesProfile(sandbox, '/workspace/qa', model, 196608, Date.now() + 30000)).rejects.toThrow('context engine selector');
    values['/etc/hermes/config.yaml'] = 'memory:\n  provider: unmanaged\n';
    await expect(guardHermesProfile(sandbox, '/workspace/qa', model, 196608, Date.now() + 30000)).rejects.toThrow('memory provider selector');
    values['/etc/hermes/config.yaml'] = '# safe';
    values[`${home}/.env`] = 'TERMINAL_CWD=/tmp';
    await expect(guardHermesProfile(sandbox, '/workspace/qa', model, 196608, Date.now() + 30000)).rejects.toThrow('cwd');
    values[`${home}/.env`] = '# safe';
    await expect(guardHermesProfile(sandbox, '/workspace/qa', model, 196608, Date.now() + 30000,
      { TERMINAL_CWD: '/tmp' })).rejects.toThrow('cwd');
  });
  it('executes the generated Python guard command on owned mapped paths', async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 'hermes-guard-')));
    try {
      await mkdir(join(root, 'workspace/qa'), { recursive: true });
      const home = '/home/user/.local/share/e2b-agent/hermes';
      const values: Record<string, string> = { [`${home}/config.yaml`]: JSON.stringify(profile),
        [`${home}/profile.json`]: marker, [`${home}/runtime-env.json`]: env };
      const sandbox = { files: { read: async (path: string) => values[path] ?? '', write: async () => {} },
        commands: { run: async (command: string) => {
          const mapped = command.replaceAll('/workspace', join(root, 'workspace'))
            .replaceAll(home, join(root, 'home/user/.local/share/e2b-agent/hermes'))
            .replaceAll('/etc/hermes', join(root, 'etc/hermes'));
          const result = spawnSync('/bin/bash', ['-c', mapped], { encoding: 'utf8' });
          return { exitCode: result.status ?? 1, stdout: result.stdout, stderr: result.stderr };
        } }, kill: async () => {} } as E2BSandbox;
      await expect(guardHermesProfile(sandbox, '/workspace/qa', model, 196608, Date.now() + 30000)).resolves.toBe('');
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it('runs ordinary init files before the managed PATH-only hook and checks its launch identity', async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 'hermes-path-')));
    const home = '/home/user/.local/share/e2b-agent/hermes';
    const map = (path: string) => path.replaceAll('/home/user', join(root, 'home/user')).replaceAll('/workspace', join(root, 'workspace'))
      .replaceAll('/etc/hermes', join(root, 'etc/hermes'));
    const shellQuote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
    try {
      await mkdir(map(home), { recursive: true });
      await mkdir(map('/home/user'), { recursive: true });
      await mkdir(map('/workspace/qa'), { recursive: true });
      await mkdir(join(root, "workspace/O'Brien bin"));
      await writeFile(join(root, "workspace/O'Brien bin/hermes-probe"), '#!/bin/sh\nprintf PROBE_OK\n', { mode: 0o700 });
      await writeFile(map('/home/user/.profile'), 'export PATH=/usr/bin\n');
      await writeFile(map('/home/user/.bashrc'), 'export PATH=/usr/local/bin:/usr/bin\n');
      const configured = { ...profile, terminal: { backend: 'local', cwd: '.',
        shell_init_files: ['/home/user/.profile', '/home/user/.bashrc'] } };
      await writeFile(map(`${home}/config.yaml`), JSON.stringify(configured));
      await writeFile(map(`${home}/profile.json`), marker);
      await writeFile(map(`${home}/runtime-env.json`), env);
      const sandbox = { files: { read: async (path: string) => readFile(map(path), 'utf8').catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return ''; throw error;
      }), write: async (path: string, content: string) => { await writeFile(map(path), content); } },
        commands: { run: async (command: string) => {
          const run = spawnSync('/bin/bash', ['-c', map(command)], { encoding: 'utf8' });
          return { exitCode: run.status ?? 1, stdout: run.stdout, stderr: run.stderr };
        } }, kill: async () => {} } as E2BSandbox;
      const preparedPath = `${join(root, "workspace/O'Brien bin")}:/usr/bin`;
      await expect(guardHermesProfile(sandbox, '/workspace/qa', model, 196608, Date.now() + 30000,
        { PATH: preparedPath, ORDINARY: 'retained' })).resolves.toBe('');
      const config = JSON.parse(await readFile(map(`${home}/config.yaml`), 'utf8'));
      expect(config.terminal.shell_init_files).toEqual(['/home/user/.profile', '/home/user/.bashrc', `${home}/manus-path-restore.sh`]);
      const hook = await readFile(map(`${home}/manus-path-restore.sh`), 'utf8');
      expect(hook).not.toMatch(/FM_|API_KEY|ORDINARY|context|model/);
      const source = config.terminal.shell_init_files.map((file: string) => `. ${shellQuote(map(file))}`).join('\n');
      const run = spawnSync('/bin/bash', ['--noprofile', '--norc', '-c', `${source}\ncommand -v hermes-probe && hermes-probe && printf ':%s' "$ORDINARY"`],
        { encoding: 'utf8', env: { PATH: '/usr/bin', ORDINARY: 'retained' } });
      expect(run.status).toBe(0);
      expect(run.stdout).toBe(`${join(root, "workspace/O'Brien bin/hermes-probe")}\nPROBE_OK:retained`);
      await expect(verifyHermesPathRestore(sandbox, preparedPath, model, 196608, '/workspace/qa', Date.now() + 30000)).resolves.toBeUndefined();
      await writeFile(map(`${home}/manus-path-restore.sh`), 'export PATH=/usr/bin\n');
      await expect(verifyHermesPathRestore(sandbox, preparedPath, model, 196608, '/workspace/qa', Date.now() + 30000)).rejects.toThrow('changed');
      await writeFile(map(`${home}/manus-path-restore.sh`), hook);
      config.model.default = 'untrusted-model';
      await writeFile(map(`${home}/config.yaml`), JSON.stringify(config));
      await expect(verifyHermesPathRestore(sandbox, preparedPath, model, 196608, '/workspace/qa', Date.now() + 30000)).rejects.toThrow('authority');
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it.each([
    { label: 'native defaults include a present bash_profile', terminal: {}, expected: ['~/.profile', '~/.bash_profile', '~/.bashrc'], mark: 'PBR' },
    { label: 'auto source disabled uses only the managed hook', terminal: { auto_source_bashrc: false }, expected: [], mark: '' },
    { label: 'an empty explicit list falls back to native defaults', terminal: { shell_init_files: [] }, expected: ['~/.profile', '~/.bash_profile', '~/.bashrc'], mark: 'PBR' },
    { label: 'home and guest env expansions preserve order and skip missing files',
      terminal: { shell_init_files: ['~/.profile', '$INIT_ROOT/extra.sh', '$INIT_ROOT/missing.sh'] },
      expected: ['~/.profile', '$INIT_ROOT/extra.sh', '$INIT_ROOT/missing.sh'], mark: 'PX' },
    { label: 'runtime and dotenv variables resolve only at native startup',
      terminal: { shell_init_files: ['$HERMES_HOME/custom-init.sh', '$ORDINARY_DOTENV_DIR/custom.sh'] },
      expected: ['$HERMES_HOME/custom-init.sh', '$ORDINARY_DOTENV_DIR/custom.sh'], mark: 'HD' },
  ])('$label', async ({ terminal, expected, mark }) => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 'hermes-native-init-')));
    const home = '/home/user/.local/share/e2b-agent/hermes';
    const map = (value: string) => value.replaceAll('/home/user', join(root, 'home/user'))
      .replaceAll('/workspace', join(root, 'workspace')).replaceAll('/etc/hermes', join(root, 'etc/hermes'));
    const shellQuote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
    try {
      await mkdir(map(home), { recursive: true });
      await mkdir(map('/workspace/qa'), { recursive: true });
      await mkdir(map('/workspace/bin'), { recursive: true });
      await writeFile(map('/home/user/.profile'), 'export PATH=/usr/bin\nexport INIT_MARK="${INIT_MARK}P"\n');
      await writeFile(map('/home/user/.bash_profile'), 'export PATH=/usr/bin\nexport INIT_MARK="${INIT_MARK}B"\n');
      await writeFile(map('/home/user/.bashrc'), 'export PATH=/usr/bin\nexport INIT_MARK="${INIT_MARK}R"\n');
      await writeFile(map('/workspace/qa/extra.sh'), 'export PATH=/usr/bin\nexport INIT_MARK="${INIT_MARK}X"\n');
      await writeFile(map(`${home}/custom-init.sh`), 'export PATH=/usr/bin\nexport INIT_MARK="${INIT_MARK}H"\n');
      await writeFile(map('/workspace/qa/custom.sh'), 'export PATH=/usr/bin\nexport INIT_MARK="${INIT_MARK}D"\n');
      await writeFile(map(`${home}/.env`), 'ORDINARY_DOTENV_DIR=/workspace/qa\n');
      await writeFile(map('/workspace/bin/hermes-probe'), '#!/bin/sh\nprintf PROBE_OK\n', { mode: 0o700 });
      await writeFile(map(`${home}/config.yaml`), JSON.stringify({ ...profile, terminal: { backend: 'local', ...terminal } }));
      await writeFile(map(`${home}/profile.json`), marker);
      await writeFile(map(`${home}/runtime-env.json`), env);
      const commands: string[] = [];
      const sandbox = { files: { read: async (path: string) => readFile(map(path), 'utf8').catch((error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') return ''; throw error;
      }), write: async (path: string, content: string) => { await writeFile(map(path), content); } },
        commands: { run: async (command: string, options?: { envs?: Record<string, string> }) => {
          commands.push(command);
          const vars = Object.fromEntries(Object.entries(options?.envs ?? {}).map(([key, value]) => [key, map(value)]));
          const run = spawnSync('/bin/bash', ['-c', map(command)], { encoding: 'utf8',
            env: { HOME: map('/home/user'), PATH: '/usr/bin', ...vars } });
          const stdout = command.includes('chr(10).join') ? run.stdout.replaceAll(map('/home/user'), '/home/user')
            .replaceAll(map('/etc/hermes'), '/etc/hermes') : run.stdout;
          return { exitCode: run.status ?? 1, stdout, stderr: run.stderr };
        } }, kill: async () => {} } as E2BSandbox;
      const preparedPath = `${map('/workspace/bin')}:/usr/bin`;
      await expect(guardHermesProfile(sandbox, '/workspace/qa', model, 196608, Date.now() + 30000,
        { PATH: preparedPath, INIT_ROOT: '/workspace/qa', ORDINARY: 'retained' })).resolves.toBe('');
      const config = JSON.parse(await readFile(map(`${home}/config.yaml`), 'utf8'));
      const files = config.terminal.shell_init_files as string[];
      expect(files).toEqual([...expected, `${home}/manus-path-restore.sh`]);
      expect(commands.some((command) => command.includes('os.path.isfile') || command.includes('os.path.expandvars'))).toBe(false);
      const hook = await readFile(map(`${home}/manus-path-restore.sh`), 'utf8');
      expect(hook).not.toMatch(/FM_|API_KEY|INIT_ROOT|ORDINARY|context|model/);
      const nativeEnv = JSON.parse(await readFile(map(`${home}/runtime-env.json`), 'utf8')) as { HERMES_HOME: string };
      const [dotenvName, dotenvValue] = (await readFile(map(`${home}/.env`), 'utf8')).trim().split('=');
      expect(dotenvName).toBe('ORDINARY_DOTENV_DIR');
      const nativeDotenvDir = dotenvValue!;
      const nativeFiles = (await Promise.all(files.map(async (file) => {
        const expanded = map(file.replace(/^~/, '/home/user').replaceAll('$INIT_ROOT', '/workspace/qa')
          .replaceAll('$HERMES_HOME', nativeEnv.HERMES_HOME).replaceAll('$ORDINARY_DOTENV_DIR', nativeDotenvDir));
        try { return (await stat(expanded)).isFile() ? expanded : null; } catch { return null; }
      }))).filter((file): file is string => file !== null);
      const sources = nativeFiles.map((file) => `. ${shellQuote(file)}`).join('\n');
      const run = spawnSync('/bin/bash', ['--noprofile', '--norc', '-c', `${sources}\ncommand -v hermes-probe && hermes-probe && printf ':%s:%s' "$INIT_MARK" "$ORDINARY"`],
        { encoding: 'utf8', env: { HOME: map('/home/user'), HERMES_HOME: map(nativeEnv.HERMES_HOME), ORDINARY_DOTENV_DIR: map(nativeDotenvDir),
          PATH: '/usr/bin', INIT_MARK: '', ORDINARY: 'retained' } });
      expect(run.status).toBe(0);
      expect(run.stdout).toBe(`${map('/workspace/bin/hermes-probe')}\nPROBE_OK:${mark}:retained`);
    } finally { await rm(root, { recursive: true, force: true }); }
  });
});
