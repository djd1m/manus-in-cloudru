import { mkdtemp, mkdir, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import type { E2BSandbox } from '../sandbox-manager.js';
import { hermesArgv, stageHermesSelectedSkill } from '../hermes-runtime-adapter.js';

const revisionId = '11111111-2222-4333-8444-555555555565';
const source = { revisionId, entries: ['one/SKILL.md', 'two/SKILL.md'], files: [
  { path: 'one/SKILL.md', bytes: Buffer.from('---\nname: one\ndescription: first\n---\n# One\n') },
  { path: 'one/references/marker.md', bytes: Buffer.from('immutable sibling\n') },
  { path: 'two/SKILL.md', bytes: Buffer.from('---\nname: two\ndescription: second\n---\n# Two\n') },
] };
function localSandbox(hostRoot: string): E2BSandbox {
  const home = join(hostRoot, 'home/user');
  const host = (path: string) => path.replaceAll('/home/user', home).replaceAll('/workspace', join(hostRoot, 'workspace'));
  return { files: { write: async (path, bytes) => { await writeFile(host(path), bytes); }, read: async (path) => readFile(host(path), 'utf8') },
    commands: { run: async (command) => { const result = spawnSync('/bin/bash', ['-c', host(command)], { encoding: 'utf8' });
      return { stdout: result.stdout.replaceAll(home, '/home/user'), stderr: result.stderr, exitCode: result.status ?? 1 }; } }, kill: async () => {} };
}

describe('Hermes selected native source', () => {
  it('stages multiple selected skills with sibling references and refuses duplicate semantics', async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 's4d-skill-')));
    try {
      await mkdir(join(root, 'home/user/.local/share/e2b-agent/hermes'), { recursive: true });
      await mkdir(join(root, 'workspace'));
      const sandbox = localSandbox(root);
      await stageHermesSelectedSkill(sandbox, source, Date.now() + 30000);
      expect(await readFile(join(root, `home/user/.local/share/e2b-agent/hermes/skills/${revisionId}-1/references/marker.md`), 'utf8')).toBe('immutable sibling\n');
      await expect(stageHermesSelectedSkill(sandbox, { ...source, revisionId: '11111111-2222-4333-8444-555555555566',
        files: source.files.map((file) => file.path === 'two/SKILL.md' ? { ...file, bytes: Buffer.from('---\nname: one\n---\n') } : file) }, Date.now() + 30000)).rejects.toThrow('collision');
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it('restores the handoff cwd and ordinary environment while keeping managed prompt last', () => {
    const script = hermesArgv({ cwd: "/workspace/O'Brien", env: { PATH: '/workspace/bin:/usr/bin', USER_VALUE: 'retained' } },
      'MiniMaxAI/MiniMax-M2.5', 'managed instructions');
    expect(script).toContain("cd '/workspace/O'\\''Brien'");
    expect(script).toContain("'USER_VALUE=retained'");
    expect(script).toContain("'HERMES_EPHEMERAL_SYSTEM_PROMPT=managed instructions'");
    expect(script).toContain('chat -q "$(cat /tmp/prompt.txt)" --oneshot --format stream-json --toolsets terminal,file,skills');
    expect(script).not.toContain('manus_web');
    expect(script).not.toContain('max_tokens');
  });
  it('audits recipe skills with no selected source or passive Markdown, including duplicates and links', async () => {
    const hostRoot = await realpath(await mkdtemp(join(tmpdir(), 's4d-recipe-skills-')));
    try {
      const skills = join(hostRoot, 'home/user/.local/share/e2b-agent/hermes/skills');
      await mkdir(join(skills, 'first'), { recursive: true });
      await mkdir(join(skills, 'second'));
      await writeFile(join(skills, 'first/SKILL.md'), '---\nname: duplicate\n---\n# First\n');
      await writeFile(join(skills, 'second/SKILL.md'), '---\nname: duplicate\n---\n# Second\n');
      const sandbox = localSandbox(hostRoot);
      await expect(stageHermesSelectedSkill(sandbox, undefined, Date.now() + 30000)).rejects.toThrow('collision');
      await writeFile(join(skills, 'second/SKILL.md'), '---\nname: distinct\n---\n# Second\n');
      const markdown = { revisionId, entries: ['README.md'], files: [{ path: 'README.md', bytes: Buffer.from('# Passive') }] };
      await expect(stageHermesSelectedSkill(sandbox, markdown, Date.now() + 30000)).resolves.toBeUndefined();
      await mkdir(join(skills, 'first/nested'));
      await writeFile(join(skills, 'first/nested/SKILL.md'), '---\nname: nested\n---\n# Nested\n');
      await expect(stageHermesSelectedSkill(sandbox, undefined, Date.now() + 30000)).rejects.toThrow('Nested');
      await rm(join(skills, 'first/nested'), { recursive: true });
      await symlink('first', join(skills, 'linked'));
      await expect(stageHermesSelectedSkill(sandbox, markdown, Date.now() + 30000)).rejects.toThrow('root');
    } finally { await rm(hostRoot, { recursive: true, force: true }); }
  });
  it('accepts quoted recipe skill paths and keeps their semantic names in the staging union', async () => {
    const hostRoot = await realpath(await mkdtemp(join(tmpdir(), 's4d-quoted-skills-')));
    try {
      const skills = join(hostRoot, 'home/user/.local/share/e2b-agent/hermes/skills');
      await mkdir(join(skills, "O'Brien"), { recursive: true });
      await mkdir(join(skills, 'my skill'));
      await mkdir(join(hostRoot, 'workspace'));
      await writeFile(join(skills, "O'Brien/SKILL.md"), '---\nname: apostrophe\n---\n# Recipe\n');
      await writeFile(join(skills, 'my skill/SKILL.md'), '---\nname: space\n---\n# Recipe\n');
      const sandbox = localSandbox(hostRoot);
      await expect(stageHermesSelectedSkill(sandbox, undefined, Date.now() + 30000)).resolves.toBeUndefined();
      await expect(stageHermesSelectedSkill(sandbox, source, Date.now() + 30000)).resolves.toBeUndefined();
      expect(await readFile(join(hostRoot, `home/user/.local/share/e2b-agent/hermes/skills/${revisionId}-1/SKILL.md`), 'utf8'))
        .toContain('name: one');
      await expect(stageHermesSelectedSkill(sandbox, { ...source, revisionId: '11111111-2222-4333-8444-555555555566',
        files: source.files.map((file) => file.path === 'two/SKILL.md'
          ? { ...file, bytes: Buffer.from('---\nname: apostrophe\n---\n# Collision\n') } : file) }, Date.now() + 30000)).rejects.toThrow('collision');
    } finally { await rm(hostRoot, { recursive: true, force: true }); }
  });
  it('rejects nested selected markers and a selected name colliding with a recipe skill', async () => {
    const hostRoot = await realpath(await mkdtemp(join(tmpdir(), 's4d-union-skills-')));
    try {
      const skills = join(hostRoot, 'home/user/.local/share/e2b-agent/hermes/skills');
      await mkdir(join(skills, 'recipe'), { recursive: true });
      await writeFile(join(skills, 'recipe/SKILL.md'), '---\nname: one\n---\n# Existing\n');
      const sandbox = localSandbox(hostRoot);
      await expect(stageHermesSelectedSkill(sandbox, source, Date.now() + 30000)).rejects.toThrow('collision');
      const nested = { ...source, entries: ['one/SKILL.md'], files: [...source.files,
        { path: 'one/nested/SKILL.md', bytes: Buffer.from('---\nname: hidden\n---\n# Hidden\n') }] };
      await expect(stageHermesSelectedSkill(sandbox, nested, Date.now() + 30000)).rejects.toThrow('Nested');
    } finally { await rm(hostRoot, { recursive: true, force: true }); }
  });
  it('counts the existing recipe catalog against the combined 1000 entry limit', async () => {
    const hostRoot = await realpath(await mkdtemp(join(tmpdir(), 's4d-budget-skills-')));
    try {
      const skills = join(hostRoot, 'home/user/.local/share/e2b-agent/hermes/skills');
      await mkdir(skills, { recursive: true });
      await Promise.all(Array.from({ length: 999 }, (_, i) => writeFile(join(skills, `asset-${i}`), 'x')));
      const sandbox = localSandbox(hostRoot);
      await expect(stageHermesSelectedSkill(sandbox, source, Date.now() + 30000)).rejects.toThrow('budget');
      await writeFile(join(skills, 'asset-999'), 'x');
      await expect(stageHermesSelectedSkill(sandbox, undefined, Date.now() + 30000)).resolves.toBeUndefined();
      await writeFile(join(skills, 'asset-1000'), 'x');
      await expect(stageHermesSelectedSkill(sandbox, undefined, Date.now() + 30000)).rejects.toThrow('root');
    } finally { await rm(hostRoot, { recursive: true, force: true }); }
  });
});
