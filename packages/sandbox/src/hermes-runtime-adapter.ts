import { modelContextLength, type TaskInput } from '@manusru/shared';
import type { E2BSandbox } from './sandbox-manager.js';
import { withinDeadline } from './deadline.js';
import { parseDocument } from 'yaml';

const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
const root = '/home/user/.local/share/e2b-agent/hermes';
export const HERMES_PROFILE_ROOT = root;

export async function observeHermesExecutable(sandbox: E2BSandbox, deadlineAt: number,
  handoff: { cwd?: string; env?: Record<string, string> } = {}): Promise<{ path: string; sha256: string }> {
  const code = 'import hashlib,json,os,shutil,stat,sys; p=shutil.which("hermes"); p=os.path.realpath(p) if p else ""; s=os.stat(p) if p else None; sys.exit(3) if not s or not stat.S_ISREG(s.st_mode) or s.st_uid != 0 or s.st_mode & 0o022 else None; print(json.dumps({"path":p,"sha256":hashlib.sha256(open(p,"rb").read()).hexdigest()}))';
  const env = Object.entries(handoff.env ?? {}).map(([key, value]) => quote(`${key}=${value}`)).join(' ');
  const result = await withinDeadline(() => sandbox.commands.run(`cd ${quote(handoff.cwd ?? '/workspace')} && /usr/bin/env -- ${env} /usr/bin/python3 -c ${quote(code)}`,
    { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
  if (result.exitCode !== 0 || result.stdout.length > 2048) throw new Error('Trusted Hermes executable unavailable');
  let parsed: { path?: unknown; sha256?: unknown };
  try { parsed = JSON.parse(result.stdout.trim()); } catch { throw new Error('Hermes executable observation invalid'); }
  if (typeof parsed.path !== 'string' || !parsed.path.startsWith('/') || typeof parsed.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(parsed.sha256))
    throw new Error('Hermes executable observation invalid');
  return { path: parsed.path, sha256: parsed.sha256 };
}

export function hermesArgv(handoff: { cwd?: string; env?: Record<string, string> }, modelId: string, prompt: string, web = false): string {
  if (modelContextLength(modelId) !== 196608) throw new Error('Hermes model context unavailable');
  const env = handoff.env ?? {};
  return ['#!/bin/bash', 'set -euo pipefail', `cd ${quote(handoff.cwd ?? '/workspace')}`,
    `exec /usr/bin/env -- ${Object.entries(env).map(([key, value]) => quote(`${key}=${value}`)).join(' ')} ${quote(`HERMES_EPHEMERAL_SYSTEM_PROMPT=${prompt}`)} /usr/bin/python3 /opt/e2b-agent/run-agent.py chat -q "$(cat /tmp/prompt.txt)" --oneshot --format stream-json --toolsets terminal,file,skills${web ? ',manus_web' : ''}`,
  ].join('\n');
}

/** Selected source bytes are already verified by the shared archive/source boundary. */
export async function stageHermesSelectedSkill(sandbox: E2BSandbox, source: TaskInput['harnessSource'], deadlineAt: number) {
  const markers = source?.entries.filter((entry) => entry === 'SKILL.md' || entry.endsWith('/SKILL.md')) ?? [];
  if (markers.length && (!source || !/^[A-Za-z0-9_.-]{1,100}$/.test(source.revisionId))) throw new Error('Invalid selected Hermes skill');
  const prefixes = markers.map((entry) => entry.slice(0, -'SKILL.md'.length));
  if (new Set(prefixes).size !== prefixes.length || prefixes.some((prefix, index) => prefixes.some((other, otherIndex) => index !== otherIndex && prefix.startsWith(other))))
    throw new Error('Overlapping Hermes skill selections');
  const names = new Set<string>();
  const selected = markers.map((marker, index) => {
    const prefix = prefixes[index]!;
    const files = source!.files.filter((file) => file.path.startsWith(prefix));
    if (files.some((file) => file.path !== marker && file.path.endsWith('/SKILL.md'))) throw new Error('Nested Hermes skill markers');
    const text = files.find((file) => file.path === marker)?.bytes.toString('utf8') ?? '';
    const frontmatter = /^---\r?\n([\s\S]{0,8192}?)\r?\n---(?:\r?\n|$)/.exec(text);
    if (!frontmatter) throw new Error('Invalid Hermes skill metadata');
    const doc = parseDocument(frontmatter[1]!, { uniqueKeys: true });
    const meta = doc.toJS({ maxAliasCount: 0 });
    if (doc.errors.length || !meta || typeof meta !== 'object' || typeof meta.name !== 'string' || !/^[A-Za-z0-9_.-]{1,100}$/.test(meta.name) || names.has(meta.name))
      throw new Error('Hermes skill name collision');
    names.add(meta.name);
    if (files.length > 1000 || files.some((file) => file.bytes.length > 256 * 1024 || file.path.slice(prefix.length).split('/').some((part) => !part || part === '.' || part === '..' || /[\\\x00-\x1f]/.test(part))))
      throw new Error('Invalid Hermes skill assets');
    return { files, prefix, target: `${root}/skills/${source!.revisionId}${markers.length === 1 ? '' : `-${index + 1}`}` };
  });
  const scan = `import json,os,stat,sys
p=${JSON.stringify(`${root}/skills`)}
count=0; markers=[]
if os.path.lexists(p):
 if os.path.islink(p) or not os.path.isdir(p): sys.exit(2)
 for base,dirs,files in os.walk(p):
  for name in dirs+files:
   path=os.path.join(base,name); st=os.lstat(path); count+=1
   if count>1000 or stat.S_ISLNK(st.st_mode) or not (stat.S_ISDIR(st.st_mode) or stat.S_ISREG(st.st_mode)) or stat.S_ISREG(st.st_mode) and st.st_size>262144: sys.exit(3)
   if name=='SKILL.md' and stat.S_ISREG(st.st_mode): markers.append({'path':os.path.relpath(path,p),'text':open(path,encoding='utf-8').read(8193)})
print(json.dumps({'count':count,'markers':markers}))`;
  const existing = await withinDeadline(() => sandbox.commands.run(`/usr/bin/python3 -c ${quote(scan)}`, { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
  if (existing.exitCode !== 0 || Buffer.byteLength(existing.stdout) > 262144) throw new Error('Unsafe Hermes skill root');
  const inventory = JSON.parse(existing.stdout) as { count: number; markers: Array<{ path: string; text: string }> };
  if (!Number.isInteger(inventory.count) || inventory.count < 0 || inventory.count > 1000 || !Array.isArray(inventory.markers)) throw new Error('Invalid Hermes skill inventory');
  const existingNames = new Set<string>();
  const existingPaths = new Set<string>();
  for (const marker of inventory.markers) {
    if (!marker || typeof marker.path !== 'string' || typeof marker.text !== 'string'
      || !/^(?:[^/]+\/)*SKILL\.md$/.test(marker.path)
      || marker.path.split('/').some((part) => part === '.' || part === '..' || /[\\\x00-\x1f\x7f]/.test(part)))
      throw new Error('Invalid Hermes skill inventory');
    const frontmatter = /^---\r?\n([\s\S]{0,8192}?)\r?\n---(?:\r?\n|$)/.exec(marker.text);
    if (!frontmatter) throw new Error('Invalid Hermes recipe skill metadata');
    const doc = parseDocument(frontmatter[1]!, { uniqueKeys: true });
    const meta = doc.toJS({ maxAliasCount: 0 });
    if (doc.errors.length || !meta || typeof meta !== 'object' || typeof meta.name !== 'string' || !/^[A-Za-z0-9_.-]{1,100}$/.test(meta.name)
      || names.has(meta.name) || existingNames.has(meta.name)) throw new Error('Hermes skill name collision');
    existingNames.add(meta.name);
    for (const path of existingPaths) if (marker.path.startsWith(path.slice(0, -'SKILL.md'.length)) || path.startsWith(marker.path.slice(0, -'SKILL.md'.length)))
      throw new Error('Nested Hermes recipe skill markers');
    existingPaths.add(marker.path);
  }
  if (!selected.length) return;
  const allDirs = new Set<string>();
  for (const item of selected) {
    allDirs.add(item.target);
    for (const file of item.files) {
      const parts = file.path.slice(item.prefix.length).split('/');
      for (let i = 1; i < parts.length; i++) allDirs.add(`${item.target}/${parts.slice(0, i).join('/')}`);
    }
  }
  if (inventory.count + allDirs.size + selected.reduce((n, item) => n + item.files.length, 0) > 1000) throw new Error('Hermes skill asset budget exceeded');
  const parent = await withinDeadline(() => sandbox.commands.run(`if test -e ${quote(`${root}/skills`)}; then test -d ${quote(`${root}/skills`)} && test ! -L ${quote(`${root}/skills`)}; else mkdir -m 700 ${quote(`${root}/skills`)}; fi`,
    { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
  if (parent.exitCode !== 0) throw new Error('Unsafe Hermes skill root');
  for (const dir of [...allDirs].sort((a, b) => a.length - b.length)) {
    const result = await withinDeadline(() => sandbox.commands.run(`mkdir -m 700 ${quote(dir)}`, { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
    if (result.exitCode !== 0) throw new Error('Hermes skill target collides with native content');
  }
  for (const item of selected) for (const file of item.files)
    await withinDeadline(() => sandbox.files.write(`${item.target}/${file.path.slice(item.prefix.length)}`, file.bytes), deadlineAt);
}
