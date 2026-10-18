import { isAlias, parseDocument, visit } from 'yaml';
import { isDeepStrictEqual } from 'node:util';
import type { E2BSandbox } from './sandbox-manager.js';
import { withinDeadline } from './deadline.js';
import { HERMES_PROFILE_ROOT } from './hermes-runtime-adapter.js';

const base = 'https://foundation-models.api.cloud.ru/v1';
const object = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const equal = isDeepStrictEqual;
const configPath = `${HERMES_PROFILE_ROOT}/config.yaml`;
const pathHook = `${HERMES_PROFILE_ROOT}/manus-path-restore.sh`;
const nativeShellInit = ['~/.profile', '~/.bash_profile', '~/.bashrc'];
const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";

function pathHookBytes(path: string) {
  if (Buffer.byteLength(path) > 16384 || path.includes('\0')) throw new Error('Invalid Hermes preparation PATH');
  return `export PATH=${quote(path)}\n`;
}

function shellInitFiles(value: unknown): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > 33 || value.some((item) => typeof item !== 'string'
    || Buffer.byteLength(item) > 1024 || /[\x00-\x1f\x7f]/.test(item))) throw new Error('Unsupported Hermes shell init files');
  return value;
}

function effectiveShellInitFiles(terminal: Record<string, unknown>) {
  if (terminal.auto_source_bashrc !== undefined && typeof terminal.auto_source_bashrc !== 'boolean')
    throw new Error('Unsupported Hermes auto source setting');
  const explicit = shellInitFiles(terminal.shell_init_files);
  if (explicit.length > 32) throw new Error('Unsupported Hermes shell init files');
  // Hermes resolves existence and ~/$VAR paths after loading its own runtime env and dotenv.
  return explicit.length ? explicit : terminal.auto_source_bashrc === false ? [] : nativeShellInit;
}

function data(value: string): Record<string, unknown> {
  if (Buffer.byteLength(value) > 65_536) throw new Error('Hermes config exceeded limit');
  const parsed = parseDocument(value, { uniqueKeys: true, strict: true });
  let unsafe = false;
  visit(parsed, { Node: (_key, node) => { if (node.tag || isAlias(node)) unsafe = true; } });
  if (parsed.errors.length || parsed.warnings.length || unsafe) throw new Error('Unsafe Hermes YAML');
  try {
    const value: unknown = parsed.toJS({ maxAliasCount: 0 });
    if (value !== null && value !== undefined && (typeof value !== 'object' || Array.isArray(value))) throw new Error('Unsafe Hermes YAML root');
    return object(value);
  }
  catch { throw new Error('Unsafe Hermes YAML'); }
}

function mergeConfig(profile: Record<string, unknown>, managed: Record<string, unknown>) {
  const result = { ...profile, ...managed };
  for (const key of ['providers', 'model', 'terminal', 'agent', 'display', 'context', 'memory']) {
    if (key in managed) {
      if (!managed[key] || typeof managed[key] !== 'object' || Array.isArray(managed[key])) throw new Error('Invalid Hermes managed configuration');
      result[key] = { ...object(profile[key]), ...object(managed[key]) };
    }
  }
  if ('providers' in managed) {
    result.providers = { ...object(profile.providers), ...object(managed.providers) };
    for (const [key, value] of Object.entries(object(managed.providers))) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid Hermes managed provider');
      (result.providers as Record<string, unknown>)[key] = { ...object(object(profile.providers)[key]), ...object(value) };
    }
  }
  return result;
}

function compatibleCwd(value: unknown, cwd: string) {
  return value === undefined || value === '.' || value === cwd;
}

function activeAuthority(doc: Record<string, unknown>, model: string, cwd: string, endpoint?: string) {
  const provider = object(object(doc.providers).cloudru_fm);
  const identity = object(doc.model);
  const terminal = object(doc.terminal);
  const agent = object(doc.agent);
  for (const key of ['context', 'memory']) if (key in doc && (!doc[key] || typeof doc[key] !== 'object' || Array.isArray(doc[key])))
    throw new Error(`Unsupported Hermes ${key} selector`);
  const contextConfig = object(doc.context);
  const memory = object(doc.memory);
  if (contextConfig.engine !== undefined && contextConfig.engine !== 'compressor')
    throw new Error('Unsupported Hermes context engine selector');
  if (memory.provider !== undefined && memory.provider !== '')
    throw new Error('Unsupported Hermes memory provider selector');
  const fixedProvider = { api: base, key_env: 'FM_API_KEY', transport: 'chat_completions', context_length: 196608, discover_models: false };
  if (!equal(provider, fixedProvider) || Object.keys(object(doc.providers)).some((key) => key !== 'cloudru_fm')
    || !equal(identity, { provider: 'custom:cloudru_fm', default: model })
    || terminal.backend !== 'local' || !compatibleCwd(terminal.cwd, cwd)
    || ['shell', 'command', 'env', 'path', 'working_dir', 'host', 'url', 'remote', 'container', 'ssh'].some((key) => key in terminal)
    || !Array.isArray(agent.disabled_toolsets) || !agent.disabled_toolsets.includes('web') || !agent.disabled_toolsets.includes('search')
      || agent.disabled_toolsets.some((item: unknown) => typeof item !== 'string')
    || ['mcp_servers', 'plugins', 'external_dirs', 'skills', 'toolsets'].some((key) => key in agent)
    || ['plugins', 'skills', 'external_dirs', 'toolsets', 'profile', 'config'].some((key) => key in doc)
    || (Array.isArray(doc.fallback_providers) ? doc.fallback_providers.length > 0 : doc.fallback_providers !== undefined && doc.fallback_providers !== null))
    throw new Error('Hermes profile authority changed');
  if (endpoint ? !equal(doc.mcp_servers, { manus_web: { url: endpoint,
    tools: { include: ['search', 'fetch_content'], resources: false, prompts: false } } }) : 'mcp_servers' in doc)
    throw new Error('Hermes managed web changed');
  if ('system_prompt' in agent && (typeof agent.system_prompt !== 'string' || Buffer.byteLength(agent.system_prompt) > 20_000))
    throw new Error('Unsupported Hermes native prompt');
  const display = object(doc.display);
  if (display.personality !== undefined && display.personality !== null && display.personality !== '')
    throw new Error('Unsupported Hermes personality override');
}

export function validateHermesProfile(config: string, marker: string, runtimeEnv: string, model: string, context: number, cwd = '/workspace', endpoint?: string): string {
  if (context !== 196608) throw new Error('Hermes context unavailable');
  const doc = data(config);
  const agent = object(doc.agent);
  const nativePrompt = agent.system_prompt;
  activeAuthority(doc, model, cwd, endpoint);
  if (!equal(object(JSON.parse(marker)), { runtime: 'hermes', model, base, context: String(context) })
    || !equal(object(JSON.parse(runtimeEnv)), { HERMES_HOME: HERMES_PROFILE_ROOT }))
    throw new Error('Hermes profile identity changed');
  return nativePrompt ? nativePrompt + '\n\n' : '';
}

/** Refuse known native override layers and dotenv authority before passing the FM key. */
export async function guardHermesProfile(sandbox: E2BSandbox, cwd: string, model: string, context: number, deadlineAt: number,
  handoffEnv: Record<string, string> = {}, endpoint?: string) {
  if (!compatibleCwd(handoffEnv.TERMINAL_CWD, cwd)) throw new Error('Hermes terminal cwd redirected by preparation');
  const paths = [configPath, `${HERMES_PROFILE_ROOT}/profile.json`, `${HERMES_PROFILE_ROOT}/runtime-env.json`];
  const optionalPaths = [`${HERMES_PROFILE_ROOT}/.env`, '/etc/hermes/config.yaml', '/etc/hermes/.env'];
  const [config, marker, runtimeEnv] = await Promise.all(paths.map((path) => withinDeadline(() => sandbox.files.read(path), deadlineAt)));
  const nativePrompt = validateHermesProfile(config, marker, runtimeEnv, model, context, cwd, endpoint);
  const code = `import os,sys,stat
home=${JSON.stringify(HERMES_PROFILE_ROOT)}
cwd=os.path.realpath(${JSON.stringify(cwd)})
if cwd!='/workspace' and not cwd.startswith('/workspace/'): sys.exit(2)
if os.environ.get('TERMINAL_CWD') not in (None,'.',cwd): sys.exit(6)
paths=[home+'/.env','/etc/hermes/config.yaml','/etc/hermes/.env']
for key in ('HERMES_PROFILE','HERMES_CONFIG','HERMES_ENV','HERMES_MANAGED_DIR'):
 if os.environ.get(key): sys.exit(3)
for path in paths:
 if os.path.lexists(path):
  st=os.lstat(path)
  if not stat.S_ISREG(st.st_mode) or st.st_size>65536: sys.exit(4)
if os.path.lexists(home+'/plugins'): sys.exit(4)
parents=['/workspace']; current='/workspace'
for part in cwd[len('/workspace'):].strip('/').split('/'):
 if part: current=os.path.join(current,part); parents.append(current)
for parent in parents:
 for name in ('.hermes/skills','.agents/skills','.hermes/config.yaml','.hermes/.env'):
  if os.path.lexists(os.path.join(parent,name)): sys.exit(5)
print(chr(10).join(path for path in paths if os.path.lexists(path)))`;
  const result = await withinDeadline(() => sandbox.commands.run(`/usr/bin/python3 -c ${quote(code)}`, { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
  if (result.exitCode !== 0 || Buffer.byteLength(result.stdout) > 512) throw new Error('Unsafe Hermes native override layer');
  const existing = new Set(result.stdout.trim().split('\n').filter(Boolean));
  let managed: Record<string, unknown> = {};
  for (const path of existing) {
    if (!optionalPaths.includes(path)) throw new Error('Unsafe Hermes native override layer');
    const content = await withinDeadline(() => sandbox.files.read(path), deadlineAt);
    if (path.endsWith('config.yaml')) {
      managed = data(content);
    } else for (const line of content.split(/\r?\n/)) {
      const clean = line.trim();
      if (!clean || clean.startsWith('#')) continue;
      const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(clean);
      if (!match || /^(FM_|HERMES_|E2B_SKILLS_DIR$|OPENAI_|ANTHROPIC_|API_KEY$)/.test(match[1]!))
        throw new Error('Unsafe Hermes dotenv authority');
      if (match[1] === 'TERMINAL_CWD') {
        const raw = clean.slice(match[0].length).trim();
        const value = /^(['"])(.*)\1$/.exec(raw)?.[2] ?? raw;
        if (!compatibleCwd(value, cwd)) throw new Error('Hermes terminal cwd redirected by dotenv');
      }
    }
  }
  const effective = mergeConfig(data(config), managed);
  const prompt = Object.keys(managed).length
    ? validateHermesProfile(JSON.stringify(effective), marker, runtimeEnv, model, context, cwd, endpoint) : nativePrompt;
  if (handoffEnv.PATH !== undefined) {
    if ('shell_init_files' in object(managed.terminal)) throw new Error('Unsupported Hermes managed shell init override');
    const configured = effectiveShellInitFiles(object(effective.terminal));
    if (configured.includes(pathHook)) throw new Error('Hermes PATH hook already configured');
    const hook = pathHookBytes(handoffEnv.PATH);
    const original = data(config);
    const updated = { ...original, terminal: { ...object(original.terminal), shell_init_files: [...configured, pathHook] } };
    const serialized = JSON.stringify(updated) + '\n';
    if (Buffer.byteLength(serialized) > 65_536) throw new Error('Hermes config exceeded limit');
    const check = await withinDeadline(() => sandbox.commands.run(`/usr/bin/python3 -c ${quote(`import os,stat,sys
p=${JSON.stringify(pathHook)}
sys.exit(1) if os.path.lexists(p) else None`)}`, { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
    if (check.exitCode !== 0) throw new Error('Hermes PATH hook target already exists');
    await withinDeadline(() => sandbox.files.write(pathHook, hook), deadlineAt);
    await withinDeadline(() => sandbox.files.write(configPath, serialized), deadlineAt);
    await verifyHermesPathRestore(sandbox, handoffEnv.PATH, model, context, cwd, deadlineAt, endpoint);
  }
  return prompt;
}

/** Recheck the managed hook at the native launch boundary, after all staging writes. */
export async function verifyHermesPathRestore(sandbox: E2BSandbox, path: string | undefined, model: string, context: number,
  cwd: string, deadlineAt: number, endpoint?: string) {
  if (path === undefined) return;
  const code = `import os,stat,sys
for p in (${JSON.stringify(pathHook)},${JSON.stringify(configPath)}):
 s=os.lstat(p)
 if not stat.S_ISREG(s.st_mode) or s.st_mode & 0o022: sys.exit(2)
p='/etc/hermes/config.yaml'
if os.path.lexists(p):
 s=os.lstat(p)
 if not stat.S_ISREG(s.st_mode) or s.st_size>65536: sys.exit(3)
 print('managed')`;
  const result = await withinDeadline(() => sandbox.commands.run(`/usr/bin/python3 -c ${quote(code)}`,
    { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
  if (result.exitCode !== 0 || (result.stdout !== '' && result.stdout !== 'managed\n')) throw new Error('Hermes PATH hook identity changed');
  const paths = [pathHook, configPath, `${HERMES_PROFILE_ROOT}/profile.json`, `${HERMES_PROFILE_ROOT}/runtime-env.json`];
  if (result.stdout) paths.push('/etc/hermes/config.yaml');
  const [hook, config, marker, runtimeEnv, managedText = ''] = await Promise.all(paths
    .map((file) => withinDeadline(() => sandbox.files.read(file), deadlineAt)));
  if (hook !== pathHookBytes(path)) throw new Error('Hermes PATH hook changed');
  const managed = data(managedText);
  if ('shell_init_files' in object(managed.terminal)) throw new Error('Unsupported Hermes managed shell init override');
  validateHermesProfile(JSON.stringify(mergeConfig(data(config), managed)), marker, runtimeEnv, model, context, cwd, endpoint);
  const files = shellInitFiles(object(data(config).terminal).shell_init_files);
  if (files.at(-1) !== pathHook || files.slice(0, -1).includes(pathHook)) throw new Error('Hermes PATH hook order changed');
}
