import { parse, printParseErrorCode, type ParseError } from 'jsonc-parser';
import type { E2BSandbox } from './sandbox-manager.js';
import { withinDeadline } from './deadline.js';
import { modelContextLength, OPENCODE_OUTPUT_TOKEN_BUDGET } from '@manusru/shared';

const root = '/home/user/.local/share/e2b-agent/opencode';
const base = 'https://foundation-models.api.cloud.ru/v1';
const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
const object = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Unsafe OpenCode configuration');
  return value as Record<string, unknown>;
};
export function parseManagedOpenCodeConfig(raw: string): Record<string, unknown> {
  if (Buffer.byteLength(raw) > 65536) throw new Error('OpenCode configuration too large');
  const errors: ParseError[] = [];
  const parsed: unknown = parse(raw, errors, { allowTrailingComma: true, disallowComments: false });
  if (errors.length) throw new Error(`Invalid OpenCode JSONC: ${printParseErrorCode(errors[0]!.error)}`);
  return object(parsed);
}
function same(left: unknown, right: unknown) { return JSON.stringify(left) === JSON.stringify(right); }
const managedPermissions = { bash: 'allow', read: 'allow', edit: 'allow',
  external_directory: { '/workspace/**': 'allow', '/artifacts/**': 'allow' }, webfetch: 'deny', websearch: 'deny' };

/** Validates only the supported active native subset before a credentialed command. */
export function validateOpenCodeProfile(config: string, marker: string, runtimeEnv: string,
  model: string, activeLayers: string[] = [], profileRoot = root, endpoint?: string) {
  const context = modelContextLength(model);
  if (context === null) throw new Error('OpenCode model context unavailable');
  const doc = parseManagedOpenCodeConfig(config);
  if (!same(Object.keys(doc).sort(), ['$schema', 'model', 'permission', 'provider', 'shell', ...(endpoint ? ['mcp'] : [])].sort()) ||
    doc.$schema !== 'https://opencode.ai/config.json' || doc.model !== `cloudru_fm/${model}` || doc.shell !== '/bin/bash' ||
    !same(doc.permission, endpoint ? { ...managedPermissions, manus_web_search: 'allow', manus_web_fetch_content: 'allow' } : managedPermissions)) throw new Error('OpenCode managed policy changed');
  if (endpoint && !same(doc.mcp, { manus_web: { type: 'remote', url: endpoint, enabled: true, oauth: false, timeout: 30000 } }))
    throw new Error('OpenCode managed web changed');
  const provider = object(doc.provider);
  if (!same(Object.keys(provider), ['cloudru_fm'])) throw new Error('OpenCode provider changed');
  const cloud = object(provider.cloudru_fm);
  if (!same(cloud, { npm: '@ai-sdk/openai-compatible', name: 'Cloud.ru FM',
    options: { baseURL: base, apiKey: '{env:FM_API_KEY}' },
    models: { [model]: { name: model, limit: { context, output: OPENCODE_OUTPUT_TOKEN_BUDGET } } } }))
    throw new Error('OpenCode provider changed');
  if (!same(object(JSON.parse(marker)), { runtime: 'opencode', model, base, context: String(context) }))
    throw new Error('OpenCode profile identity changed');
  if (!same(object(JSON.parse(runtimeEnv)), { OPENCODE_CONFIG: `${profileRoot}/opencode.json`,
    OPENCODE_DISABLE_EXTERNAL_SKILLS: '1', OPENCODE_DISABLE_DEFAULT_PLUGINS: '1',
    OPENCODE_DISABLE_MODELS_FETCH: '1' })) throw new Error('OpenCode environment changed');
  for (const layer of activeLayers) {
    const addition = parseManagedOpenCodeConfig(layer);
    if (Object.keys(addition).some((key) => key !== 'instructions')) throw new Error('Unsupported active OpenCode config');
    if ('instructions' in addition && (!Array.isArray(addition.instructions) || addition.instructions.length > 20 ||
      addition.instructions.some((entry) => typeof entry !== 'string' || !/^\.\/?[A-Za-z0-9_./*-]{1,256}$/.test(entry) || entry.includes('..'))))
      throw new Error('Unsupported OpenCode instructions');
  }
}

const scan = `import base64,json,os,stat,sys
cwd=sys.argv[1]; root=sys.argv[2]; home=os.path.expanduser('~')
if cwd!='/workspace' and not cwd.startswith('/workspace/'): sys.exit(4)
ancestors=['/workspace']; current='/workspace'
for part in cwd[len('/workspace/'):].split('/'):
 if not part: continue
 if part in ('.','..'): sys.exit(4)
 current=os.path.join(current,part); ancestors.append(current)
dirs=['/etc/opencode',os.path.join(home,'.config','opencode'),os.path.join(home,'.opencode')]+[os.path.join(p,'.opencode') for p in ancestors]
files=[os.path.join(home,'.config','opencode',name) for name in ('config.json','opencode.json','opencode.jsonc')]+[os.path.join(home,'.opencode',name) for name in ('config.json','opencode.json','opencode.jsonc')]+[os.path.join(p,name) for p in ancestors for name in ('opencode.json','opencode.jsonc')]+[os.path.join(d,name) for d in dirs for name in ('config.json','opencode.json','opencode.jsonc')]
env=os.environ
if any(k.startswith('OPENCODE_') for k in env if k not in ('OPENCODE_CONFIG','OPENCODE_DISABLE_EXTERNAL_SKILLS','OPENCODE_DISABLE_DEFAULT_PLUGINS','OPENCODE_DISABLE_MODELS_FETCH')): sys.exit(5)
if any(k.startswith('XDG_') and k in ('XDG_CONFIG_HOME','XDG_DATA_HOME','XDG_CACHE_HOME','XDG_STATE_HOME') for k in env): sys.exit(5)
for path in (os.path.join(home,'.local','share','opencode','auth.json'),os.path.join(home,'.config','opencode','auth.json'),os.path.join(home,'.opencode','auth.json')):
 if os.path.lexists(path): sys.exit(10)
result=[]; total=0
for d in dirs:
 if not os.path.lexists(d): continue
 if os.path.islink(d) or not os.path.isdir(d): sys.exit(6)
 for name in os.listdir(d):
  if name in ('plugin','plugins','agent','agents','command','commands','tool','tools','package.json','bun.lock','bun.lockb','node_modules'):
   sys.exit(7)
for d in [os.path.join(home,'.agents','skills'),os.path.join(home,'.claude','skills')]+[os.path.join(p,kind,'skills') for p in ancestors for kind in ('.agents','.claude')]:
 if os.path.lexists(d) and (os.path.islink(d) or not os.path.isdir(d) or os.listdir(d)): sys.exit(9)
for path in dict.fromkeys(files):
 if not os.path.lexists(path) or path==os.path.join(root,'opencode.json'): continue
 info=os.lstat(path)
 if not stat.S_ISREG(info.st_mode) or info.st_size>65536: sys.exit(8)
 total+=info.st_size
 if total>262144: sys.exit(8)
 result.append(base64.b64encode(open(path,'rb').read()).decode())
print(json.dumps(result))`;

export async function guardOpenCodeProfile(sandbox: E2BSandbox, cwd: string, model: string, deadlineAt: number, endpoint?: string) {
  const reads = await Promise.all(['opencode.json', 'profile.json', 'runtime-env.json'].map(async (name) => {
    const path = `${root}/${name}`;
    const check = await withinDeadline(() => sandbox.commands.run(`test -f ${quote(path)} && test ! -L ${quote(path)} && test "$(stat -c %s ${quote(path)})" -le 65536`,
      { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
    if (check.exitCode !== 0) throw new Error('Unsafe managed OpenCode file');
    return withinDeadline(() => sandbox.files.read(path), deadlineAt);
  }));
  const observed = await withinDeadline(() => sandbox.commands.run(`/usr/bin/python3 -c ${quote(scan)} ${quote(cwd)} ${quote(root)}`,
    { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
  if (observed.exitCode !== 0 || Buffer.byteLength(observed.stdout) > 360000) throw new Error('Unsupported active OpenCode config');
  const encoded: unknown = JSON.parse(observed.stdout);
  if (!Array.isArray(encoded) || encoded.some((entry) => typeof entry !== 'string')) throw new Error('Invalid OpenCode config observation');
  validateOpenCodeProfile(reads[0]!, reads[1]!, reads[2]!, model,
    encoded.map((entry: string) => Buffer.from(entry, 'base64').toString('utf8')), root, endpoint);
}
