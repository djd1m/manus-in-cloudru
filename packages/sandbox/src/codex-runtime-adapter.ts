import { modelContextLength, type TaskInput } from '@manusru/shared';
import type { FmRuntimeCredential } from './sandbox-manager.js';
import type { E2BSandbox } from './sandbox-manager.js';
import { withinDeadline } from './deadline.js';

export const CODEX_ADAPTER_VERSION = 's4b-codex-shell-v2';
export const CODEX_PARSER_VERSION = 's4b-codex-json';
export function codexCommandEnv(fm: FmRuntimeCredential): Record<string, string> {
  const contextLength = modelContextLength(fm.model);
  if (contextLength === null) throw new Error('Model context metadata unavailable');
  return { FM_API_KEY: fm.apiKey, FM_MODEL: fm.model, FM_CONTEXT_LENGTH: String(contextLength) };
}
const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
const validSkillPart = (part: string) => Boolean(part && part !== '.' && part !== '..' && !/[\\\u0000-\u001f\u007f]/u.test(part));
/** Resolve the executable after the same post-login cwd/env restoration as the native launcher. */
export async function observeCodexExecutable(sandbox: E2BSandbox, deadlineAt: number,
  handoff: { cwd?: string; env?: Record<string, string> } = {}): Promise<{ path: string; sha256: string }> {
  const code = 'import hashlib,json,os,shutil,stat,sys; p=shutil.which("codex"); p=os.path.realpath(p) if p else ""; s=os.stat(p) if p else None; sys.exit(3) if not s or not stat.S_ISREG(s.st_mode) or s.st_uid != 0 or s.st_mode & 0o022 else None; print(json.dumps({"path":p,"sha256":hashlib.sha256(open(p,"rb").read()).hexdigest()}))';
  const restored = Object.entries(handoff.env ?? {}).map(([key, value]) => quote(`${key}=${value}`)).join(' ');
  const result = await withinDeadline(() => sandbox.commands.run(`cd ${quote(handoff.cwd ?? '/workspace')} && /usr/bin/env -- ${restored} /usr/bin/python3 -c ${quote(code)}`,
    { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
  if (result.exitCode !== 0 || result.stdout.length > 2048) throw new Error('Trusted Codex executable unavailable');
  let parsed: unknown;
  try { parsed = JSON.parse(result.stdout.trim()); } catch { throw new Error('Codex executable observation invalid'); }
  if (!parsed || typeof parsed !== 'object' || !('path' in parsed) || !('sha256' in parsed) ||
    typeof parsed.path !== 'string' || !parsed.path.startsWith('/') || typeof parsed.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(parsed.sha256))
    throw new Error('Codex executable observation invalid');
  return { path: parsed.path, sha256: parsed.sha256 };
}
export function codexArgv(handoff: { cwd?: string; env?: Record<string, string> }, modelId: string): string {
  const contextLength = modelContextLength(modelId);
  if (contextLength === null) throw new Error('Model context metadata unavailable');
  const env = handoff.env ?? {};
  return ['#!/bin/bash', 'set -euo pipefail', `cd ${quote(handoff.cwd ?? '/workspace')}`,
    ...(!Object.hasOwn(env, 'TERM') ? ['export TERM=dumb'] : []),
    ...(!Object.hasOwn(env, 'CI') ? ['export CI=1'] : []),
    `exec /usr/bin/env -- ${Object.entries(env).map(([key, value]) => quote(`${key}=${value}`)).join(' ')} /usr/bin/python3 /opt/e2b-agent/run-agent.py exec -c approval_policy=never -c model_context_window=${contextLength} -c allow_login_shell=false -c features.shell_snapshot=false -c features.shell_snapshot_v2=false --sandbox workspace-write --add-dir /artifacts --json --skip-git-repo-check "$(cat /tmp/prompt.txt)"`,
  ].join('\n');
}

const skillScan = `# S4B_SKILL_SCAN
import json,os,re,sys
roots=json.loads(sys.argv[1]); cwd=sys.argv[2]; active=[]; count=0
for root in roots:
    parent=os.path.dirname(root)
    for part in (parent,root):
        if os.path.lexists(part) and (os.path.islink(part) or not os.path.isdir(part)):
            sys.exit(3)
    if not os.path.lexists(root): continue
    found=False
    with os.scandir(root) as children:
        for child in children:
            if not found:
                if root == '/etc/codex/skills' or root not in ('/home/user/.agents/skills',cwd+'/.agents/skills'):
                    sys.exit(4)
                found=True
                count+=1
                if count>1000: sys.exit(7)
            if not re.fullmatch(r'[A-Za-z0-9_.-]{1,100}',child.name) or child.name in ('.','..') or not child.is_dir(follow_symlinks=False):
                sys.exit(5)
            marker=os.path.join(child.path,'SKILL.md')
            if os.path.islink(marker) or not os.path.isfile(marker): sys.exit(6)
            count+=1
            if count>1000: sys.exit(7)
            pending=[child.path]
            while pending:
                base=pending.pop()
                with os.scandir(base) as assets:
                    for asset in assets:
                        count+=1
                        if count>1000 or asset.is_symlink(): sys.exit(7)
                        if asset.is_dir(follow_symlinks=False): pending.append(asset.path)
                        elif not asset.is_file(follow_symlinks=False): sys.exit(7)
    if not found: continue
    active.append(root)
if len(active)>1: sys.exit(8)
print(json.dumps({'activeRoot':active[0] if active else None,'entryCount':count}))`;

/** The admitted recipe may install multiple skills in one discoverable root. */
async function inspectCodexSkillRoots(sandbox: E2BSandbox, roots: string[], cwd: string, deadlineAt: number): Promise<{ activeRoot: string | null; entryCount: number }> {
  const result = await withinDeadline(() => sandbox.commands.run(`/usr/bin/python3 -c ${quote(skillScan)} ${quote(JSON.stringify(roots))} ${quote(cwd)}`,
    { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
  if (result.exitCode !== 0 || result.stdout.length > 256) throw new Error('Unmanaged Codex skill root exists');
  let parsed: unknown;
  try { parsed = JSON.parse(result.stdout.trim()); } catch { throw new Error('Codex skill root observation invalid'); }
  if (!parsed || typeof parsed !== 'object' || !('activeRoot' in parsed) || !('entryCount' in parsed) ||
    (parsed.activeRoot !== null && parsed.activeRoot !== '/home/user/.agents/skills' && parsed.activeRoot !== `${cwd}/.agents/skills`) ||
    typeof parsed.entryCount !== 'number' || !Number.isInteger(parsed.entryCount) || parsed.entryCount < 0 || parsed.entryCount > 1000)
    throw new Error('Codex skill root observation invalid');
  return { activeRoot: parsed.activeRoot, entryCount: parsed.entryCount };
}
export async function scanCodexSkillRoots(sandbox: E2BSandbox, roots: string[], cwd: string, deadlineAt: number): Promise<string | null> {
  return (await inspectCodexSkillRoots(sandbox, roots, cwd, deadlineAt)).activeRoot;
}
function discoveryRoots(cwd: string): string[] {
  if (cwd !== '/workspace' && !cwd.startsWith('/workspace/')) throw new Error('Invalid Codex cwd');
  const parts = cwd === '/workspace' ? [] : cwd.slice('/workspace/'.length).split('/');
  if (parts.some((part) => !part || part === '.' || part === '..')) throw new Error('Invalid Codex cwd');
  const ancestors = ['/workspace', ...parts.reduce<string[]>((all, part) => [...all, `${all.at(-1) ?? '/workspace'}/${part}`], [])];
  return ['/home/user/.agents/skills', '/etc/codex/skills', ...ancestors.map((dir) => `${dir}/.agents/skills`)];
}
export async function guardCodexSkillRoots(sandbox: E2BSandbox, cwd: string, _selectedSourceSkill: boolean, deadlineAt: number): Promise<boolean> {
  const { activeRoot } = await inspectCodexSkillRoots(sandbox, discoveryRoots(cwd), cwd, deadlineAt);
  return Boolean(activeRoot);
}

/** Validation and task dispatch share the same native discovery and source staging boundary. */
export async function stageCodexSelectedSkill(sandbox: E2BSandbox, source: TaskInput['harnessSource'], cwd: string, deadlineAt: number) {
  const entries = source?.entries ?? [];
  const selectedSourceSkill = Boolean(source && entries.length === 1 && entries[0].endsWith('SKILL.md'));
  const { activeRoot, entryCount } = await inspectCodexSkillRoots(sandbox, discoveryRoots(cwd), cwd, deadlineAt);
  if (!selectedSourceSkill || !source) return;
  const selectedParent = entries[0].slice(0, -'SKILL.md'.length);
  const selectedFiles = source.files.filter((file) => file.path.startsWith(selectedParent));
  if (selectedParent && selectedParent.split('/').slice(0, -1).some((part) => !validSkillPart(part)) ||
    (selectedParent && !selectedParent.endsWith('/'))) throw new Error('Invalid selected skill path');
  if (!/^[A-Za-z0-9_.-]{1,100}$/.test(source.revisionId) || source.revisionId === '.' || source.revisionId === '..' ||
    !selectedFiles.some((file) => file.path === entries[0])) throw new Error('Invalid selected skill');
  const skillRoot = activeRoot ?? `${cwd}/.agents/skills`;
  const target = `${skillRoot}/${source.revisionId}`;
  const folders = new Set<string>();
  const paths = new Set<string>();
  for (const file of selectedFiles) {
    const relative = file.path.slice(selectedParent.length);
    if (!relative || relative.split('/').some((part) => !validSkillPart(part)) || paths.has(relative))
      throw new Error('Invalid selected skill path');
    paths.add(relative);
    const fileParts = relative.split('/');
    for (let i = 1; i < fileParts.length; i++) folders.add(fileParts.slice(0, i).join('/'));
  }
  if (entryCount + (activeRoot ? 0 : 1) + 1 + folders.size + paths.size > 1000) throw new Error('Codex skill asset budget exceeded');
  for (const folder of (activeRoot ? [] : [`${cwd}/.agents`, skillRoot])) {
    const result = await withinDeadline(() => sandbox.commands.run(`if test -e ${quote(folder)}; then test -d ${quote(folder)} && test ! -L ${quote(folder)}; else mkdir -m 700 ${quote(folder)}; fi`,
      { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
    if (result.exitCode !== 0) throw new Error('Could not stage selected Codex skill');
  }
  const created = await withinDeadline(() => sandbox.commands.run(`mkdir -m 700 ${quote(target)}`,
    { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
  if (created.exitCode !== 0) throw new Error('Selected Codex skill target collides with recipe skill');
  for (const relative of [...folders].sort((a, b) => a.length - b.length)) {
    const result = await withinDeadline(() => sandbox.commands.run(`mkdir -m 700 ${quote(`${target}/${relative}`)}`,
      { timeoutMs: Math.max(1, deadlineAt - Date.now()) }), deadlineAt);
    if (result.exitCode !== 0) throw new Error('Could not stage selected Codex skill');
  }
  for (const file of selectedFiles) await withinDeadline(() => sandbox.files.write(`${target}/${file.path.slice(selectedParent.length)}`, file.bytes), deadlineAt);
  await inspectCodexSkillRoots(sandbox, discoveryRoots(cwd), cwd, deadlineAt);
}
