import { modelContextLength, type TaskInput } from '@manusru/shared';
import type { FmRuntimeCredential, E2BSandbox } from './sandbox-manager.js';
import { withinDeadline } from './deadline.js';
import { parseDocument } from 'yaml';

export { OPENCODE_ADAPTER_VERSION, OPENCODE_PARSER_VERSION } from '@manusru/shared';
const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
const validSkillPart = (part: string) => Boolean(part && part !== '.' && part !== '..' && !/[\\\u0000-\u001f\u007f]/u.test(part));
export function opencodeCommandEnv(fm: FmRuntimeCredential): Record<string, string> {
  const contextLength = modelContextLength(fm.model);
  if (contextLength === null) throw new Error('Model context metadata unavailable');
  return { FM_API_KEY: fm.apiKey, FM_MODEL: fm.model, FM_CONTEXT_LENGTH: String(contextLength) };
}
/** Observe the binary under the same restored cwd/PATH as the runner. */
export async function observeOpenCodeExecutable(sandbox: E2BSandbox, deadlineAt: number,
  handoff: { cwd?: string; env?: Record<string, string> } = {}): Promise<{ path: string; sha256: string }> {
  const code = 'import hashlib,json,os,shutil,stat,sys; p=shutil.which("opencode"); p=os.path.realpath(p) if p else ""; s=os.stat(p) if p else None; sys.exit(3) if not s or not stat.S_ISREG(s.st_mode) or s.st_uid != 0 or s.st_mode & 0o022 else None; print(json.dumps({"path":p,"sha256":hashlib.sha256(open(p,"rb").read()).hexdigest()}))';
  const restored = Object.entries(handoff.env ?? {}).map(([key, value]) => quote(`${key}=${value}`)).join(' ');
  const result = await withinDeadline(() => sandbox.commands.run(`cd ${quote(handoff.cwd ?? '/workspace')} && /usr/bin/env -- ${restored} /usr/bin/python3 -c ${quote(code)}`,
    { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
  if (result.exitCode !== 0 || result.stdout.length > 2048) throw new Error('Trusted OpenCode executable unavailable');
  let parsed: unknown;
  try { parsed = JSON.parse(result.stdout.trim()); } catch { throw new Error('OpenCode executable observation invalid'); }
  if (!parsed || typeof parsed !== 'object' || !('path' in parsed) || !('sha256' in parsed) ||
    typeof parsed.path !== 'string' || !parsed.path.startsWith('/') || typeof parsed.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(parsed.sha256))
    throw new Error('OpenCode executable observation invalid');
  return { path: parsed.path, sha256: parsed.sha256 };
}
export function opencodeArgv(handoff: { cwd?: string; env?: Record<string, string> }, modelId: string): string {
  if (modelContextLength(modelId) === null) throw new Error('Model context metadata unavailable');
  const env = handoff.env ?? {};
  return ['#!/bin/bash', 'set -euo pipefail', `cd ${quote(handoff.cwd ?? '/workspace')}`,
    ...(!Object.hasOwn(env, 'TERM') ? ['export TERM=dumb'] : []),
    ...(!Object.hasOwn(env, 'CI') ? ['export CI=1'] : []),
    `exec /usr/bin/env -- ${Object.entries(env).map(([key, value]) => quote(`${key}=${value}`)).join(' ')} /usr/bin/python3 /opt/e2b-agent/run-agent.py run --format json --model ${quote('cloudru_fm/' + modelId)} "$(cat /tmp/prompt.txt)"`,
  ].join('\n');
}

const skillScan = `# S4C_SKILL_SCAN
import json,os,sys
roots=json.loads(sys.argv[1]); cwd=sys.argv[2]; active=[]; count=0; markers=[]
for root in roots:
    parent=os.path.dirname(root)
    for part in (parent,root):
        if os.path.lexists(part) and (os.path.islink(part) or not os.path.isdir(part)):
            sys.exit(3)
    if not os.path.lexists(root): continue
    with os.scandir(root) as children:
        if next(children,None) is None: continue
    if not root.endswith(('/skill','/skills')): sys.exit(4)
    count+=1
    pending=[root]
    while pending:
        base=pending.pop()
        with os.scandir(base) as assets:
            for asset in assets:
                count+=1
                if count>1000 or asset.is_symlink(): sys.exit(7)
                if asset.name in ('.','..') or chr(92) in asset.name or any(ord(char)<32 or ord(char)==127 for char in asset.name): sys.exit(5)
                if asset.is_dir(follow_symlinks=False): pending.append(asset.path)
                elif asset.is_file(follow_symlinks=False):
                    if asset.name=='SKILL.md':
                        with open(asset.path,'rb') as skill_file:
                            markers.append(skill_file.read(8200).decode('utf-8','replace'))
                else: sys.exit(7)
    active.append(root)
if len(active)>1: sys.exit(8)
print(json.dumps({'activeRoot':active[0] if active else None,'entryCount':count,'markers':markers}))`;

function openCodeSkillName(marker: string): string {
  const frontmatter = /^---\r?\n([\s\S]{0,8192}?)\r?\n---(?:\r?\n|$)/.exec(marker);
  if (!frontmatter) throw new Error('Invalid OpenCode skill metadata');
  const document = parseDocument(frontmatter[1], { uniqueKeys: true });
  if (document.errors.length) throw new Error('Invalid OpenCode skill metadata');
  const metadata: unknown = document.toJS({ maxAliasCount: 0 });
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata) ||
    typeof (metadata as Record<string, unknown>).name !== 'string' || !(metadata as { name: string }).name.trim() ||
    ((metadata as Record<string, unknown>).description !== undefined && typeof (metadata as Record<string, unknown>).description !== 'string'))
    throw new Error('Invalid OpenCode skill metadata');
  return (metadata as { name: string }).name;
}

/** The admitted recipe may install multiple skills in one discoverable root. */
async function inspectOpenCodeSkillRoots(sandbox: E2BSandbox, roots: string[], cwd: string, deadlineAt: number): Promise<{ activeRoot: string | null; entryCount: number; skillNames: Set<string> }> {
  const result = await withinDeadline(() => sandbox.commands.run(`/usr/bin/python3 -c ${quote(skillScan)} ${quote(JSON.stringify(roots))} ${quote(cwd)}`,
    { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
  if (result.exitCode !== 0 || result.stdout.length > 8 * 1024 * 1024) throw new Error('Unmanaged OpenCode skill root exists');
  let parsed: unknown;
  try { parsed = JSON.parse(result.stdout.trim()); } catch { throw new Error('OpenCode skill root observation invalid'); }
  if (!parsed || typeof parsed !== 'object' || !('activeRoot' in parsed) || !('entryCount' in parsed) || !('markers' in parsed) ||
    (parsed.activeRoot !== null && (typeof parsed.activeRoot !== 'string' || !roots.includes(parsed.activeRoot))) ||
    typeof parsed.entryCount !== 'number' || !Number.isInteger(parsed.entryCount) || parsed.entryCount < 0 || parsed.entryCount > 1000 ||
    !Array.isArray(parsed.markers) || parsed.markers.length > parsed.entryCount ||
    parsed.markers.some((marker: unknown) => typeof marker !== 'string' || marker.length > 8200))
    throw new Error('OpenCode skill root observation invalid');
  const skillNames = new Set<string>();
  for (const marker of parsed.markers as string[]) {
    const name = openCodeSkillName(marker);
    if (skillNames.has(name)) throw new Error('OpenCode skill name collision');
    skillNames.add(name);
  }
  return { activeRoot: parsed.activeRoot, entryCount: parsed.entryCount, skillNames };
}
export async function scanOpenCodeSkillRoots(sandbox: E2BSandbox, roots: string[], cwd: string, deadlineAt: number): Promise<string | null> {
  return (await inspectOpenCodeSkillRoots(sandbox, roots, cwd, deadlineAt)).activeRoot;
}
function discoveryRoots(cwd: string): string[] {
  if (cwd !== '/workspace' && !cwd.startsWith('/workspace/')) throw new Error('Invalid OpenCode cwd');
  const parts = cwd === '/workspace' ? [] : cwd.slice('/workspace/'.length).split('/');
  if (parts.some((part) => !part || part === '.' || part === '..')) throw new Error('Invalid OpenCode cwd');
  const ancestors = ['/workspace', ...parts.reduce<string[]>((all, part) => [...all, `${all.at(-1) ?? '/workspace'}/${part}`], [])];
  return ['/home/user/.config/opencode/skills', '/home/user/.opencode/skills',
    '/home/user/.config/opencode/skill', '/home/user/.opencode/skill',
    ...ancestors.flatMap((dir) => [`${dir}/.opencode/skills`, `${dir}/.opencode/skill`])];
}
export async function guardOpenCodeSkillRoots(sandbox: E2BSandbox, cwd: string, _selectedSourceSkill: boolean, deadlineAt: number): Promise<boolean> {
  const { activeRoot } = await inspectOpenCodeSkillRoots(sandbox, discoveryRoots(cwd), cwd, deadlineAt);
  return Boolean(activeRoot);
}

/** Validation and task dispatch share the same native discovery and source staging boundary. */
export async function stageOpenCodeSelectedSkill(sandbox: E2BSandbox, source: TaskInput['harnessSource'], cwd: string, deadlineAt: number) {
  const entries = source?.entries ?? [];
  const { activeRoot, entryCount, skillNames } = await inspectOpenCodeSkillRoots(sandbox, discoveryRoots(cwd), cwd, deadlineAt);
  if (!source) return;
  const skillEntries = entries.filter((entry) => entry === 'SKILL.md' || entry.endsWith('/SKILL.md'));
  if (!skillEntries.length) return;
  if (!/^[A-Za-z0-9_.-]{1,100}$/.test(source.revisionId) || source.revisionId === '.' || source.revisionId === '..')
    throw new Error('Invalid selected skill');
  const parents = skillEntries.map((entry) => entry.slice(0, -'SKILL.md'.length));
  if (new Set(parents).size !== parents.length || parents.some((parent, index) => parents.some((other, otherIndex) =>
    index !== otherIndex && parent.startsWith(other)))) throw new Error('Overlapping OpenCode skill selections');
  const selected = skillEntries.map((entry, index) => {
    const parent = parents[index]!;
    if (parent && (parent.split('/').slice(0, -1).some((part) => !validSkillPart(part)) || !parent.endsWith('/')))
      throw new Error('Invalid selected skill path');
    const files = source.files.filter((file) => file.path.startsWith(parent));
    const marker = files.find((file) => file.path === entry)?.bytes.toString('utf8') ?? '';
    const skillName = openCodeSkillName(marker);
    const folders = new Set<string>(); const paths = new Set<string>();
    for (const file of files) {
      const relative = file.path.slice(parent.length);
      if (!relative || relative.split('/').some((part) => !validSkillPart(part)) || paths.has(relative))
        throw new Error('Invalid selected skill path');
      paths.add(relative);
      const parts = relative.split('/');
      for (let i = 1; i < parts.length; i++) folders.add(parts.slice(0, i).join('/'));
    }
    return { parent, files, folders, paths, skillName,
      name: skillEntries.length === 1 ? source.revisionId : `${source.revisionId}-${index + 1}` };
  });
  if (new Set(selected.map((item) => item.skillName)).size !== selected.length || selected.some((item) => skillNames.has(item.skillName)))
    throw new Error('OpenCode skill name collision');
  const skillRoot = activeRoot ?? `${cwd}/.opencode/skills`;
  const newEntries = selected.reduce((total, item) => total + 1 + item.folders.size + item.paths.size, 0);
  if (entryCount + (activeRoot ? 0 : 1) + newEntries > 1000) throw new Error('OpenCode skill asset budget exceeded');
  for (const folder of (activeRoot ? [] : [`${cwd}/.opencode`, skillRoot])) {
    const result = await withinDeadline(() => sandbox.commands.run(`if test -e ${quote(folder)}; then test -d ${quote(folder)} && test ! -L ${quote(folder)}; else mkdir -m 700 ${quote(folder)}; fi`,
      { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
    if (result.exitCode !== 0) throw new Error('Could not stage selected OpenCode skill');
  }
  for (const item of selected) {
    const target = `${skillRoot}/${item.name}`;
    const created = await withinDeadline(() => sandbox.commands.run(`mkdir -m 700 ${quote(target)}`,
      { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
    if (created.exitCode !== 0) throw new Error('Selected OpenCode skill target collides with recipe skill');
    for (const relative of [...item.folders].sort((a, b) => a.length - b.length)) {
      const result = await withinDeadline(() => sandbox.commands.run(`mkdir -m 700 ${quote(`${target}/${relative}`)}`,
        { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
      if (result.exitCode !== 0) throw new Error('Could not stage selected OpenCode skill');
    }
    for (const file of item.files) await withinDeadline(() => sandbox.files.write(`${target}/${file.path.slice(item.parent.length)}`, file.bytes), deadlineAt);
  }
  await inspectOpenCodeSkillRoots(sandbox, discoveryRoots(cwd), cwd, deadlineAt);
}
