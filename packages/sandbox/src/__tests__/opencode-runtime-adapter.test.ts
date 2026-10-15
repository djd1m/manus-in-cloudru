import { mkdtemp, mkdir, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import type { E2BSandbox } from '../sandbox-manager.js';
import { inspectOpenCodeInstructions } from '../opencode-instructions.js';
import { helperBytes } from '../harness-preparation.js';
import { opencodeArgv, stageOpenCodeSelectedSkill } from '../opencode-runtime-adapter.js';

const revisionId = '11111111-2222-4333-8444-555555555565';
const source = { revisionId, entries: ['docs/SKILL.md'], files: [
  { path: 'docs/SKILL.md', bytes: Buffer.from('---\nname: selected\ndescription: selected skill\n---\n# Selected\n') },
  { path: 'docs/references/marker.md', bytes: Buffer.from('reference bytes\n') },
] };
function localSandbox(root: string): E2BSandbox {
  const home = join(root, 'home/user');
  const host = (path: string) => path.replaceAll('/home/user', home).replaceAll('/workspace', join(root, 'workspace'));
  return { files: { write: async (path, bytes) => { await writeFile(host(path), bytes); }, read: async (path) => readFile(host(path), 'utf8') },
    commands: { run: async (command) => {
      const guestCommand = host(command);
      const hostCommand = process.platform === 'darwin' ? guestCommand.replaceAll('stat -c %s', 'stat -f %z') : guestCommand;
      const result = spawnSync('/bin/bash', ['-c', hostCommand], { encoding: 'utf8' });
      return { stdout: result.stdout.replaceAll(home, '/home/user').replaceAll(join(root, 'workspace'), '/workspace'),
        stderr: result.stderr, exitCode: result.status ?? 1 };
    } }, kill: async () => {} };
}

describe('OpenCode native source and shell', () => {
  it('uses the same bounded AGENTS.md preflight for a safe recipe cwd containing an apostrophe', async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 's4c-instructions-')));
    try {
      const cwd = "/workspace/O'Brien";
      const workspace = join(root, 'workspace');
      await mkdir(workspace);
      const helper = join(root, 'helper.py'); const output = join(root, 'handoff.json'); const recipe = join(root, 'recipe.json');
      await writeFile(helper, helperBytes());
      await writeFile(recipe, JSON.stringify({ cwd: workspace, steps: [
        `mkdir "O'Brien" && cd "O'Brien" && printf 'Keep the recipe instructions.\\n' > AGENTS.md`,
      ], timeoutMs: 10000 }));
      const configurator = resolve(process.cwd(), '../../e2b-template/configure.py');
      const script = `import importlib.util,json,os,pathlib,sys\n` +
        `s=importlib.util.spec_from_file_location('h',sys.argv[1]);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)\n` +
        `m.WORK_DIR=pathlib.Path(sys.argv[2]).parent\n` +
        `r=json.loads(pathlib.Path(sys.argv[5]).read_text())\n` +
        `sys.exit(m.prepare(r,pathlib.Path(sys.argv[3]),configurator_path=sys.argv[4],workspace=pathlib.Path(sys.argv[2]),runtime='opencode'))\n`;
      const prepared = spawnSync('python3', ['-c', script, helper, workspace, output, configurator, recipe], { encoding: 'utf8',
        env: { ...process.env, HOME: root, FM_API_KEY: '', FM_MODEL: 'MiniMaxAI/MiniMax-M2.5', FM_CONTEXT_LENGTH: '196608' } });
      expect(prepared.status, prepared.stderr).toBe(0);
      const handoff = JSON.parse(await readFile(output, 'utf8')) as { exitCode: number; cwd: string };
      expect(handoff.exitCode).toBe(0);
      expect(handoff.cwd).toBe(join(workspace, "O'Brien"));
      const path = join(root, 'workspace/O\'Brien/AGENTS.md');
      const sandbox = localSandbox(root);
      await stageOpenCodeSelectedSkill(sandbox, source, cwd, Date.now() + 10000);
      await expect(inspectOpenCodeInstructions(sandbox, cwd, Date.now() + 10000)).resolves.toBe('Keep the recipe instructions.\n');
      expect(await readFile(join(workspace, "O'Brien/.opencode/skills", revisionId, 'references/marker.md'), 'utf8'))
        .toBe('reference bytes\n');
      await rm(path);
      await symlink(join(root, 'workspace/O\'Brien/target.md'), path);
      await expect(inspectOpenCodeInstructions(sandbox, cwd, Date.now() + 10000)).rejects.toThrow(/Unsafe OpenCode instructions/);
      await rm(path);
      await writeFile(path, 'x'.repeat(20001));
      await expect(inspectOpenCodeInstructions(sandbox, cwd, Date.now() + 10000)).rejects.toThrow(/Unsafe OpenCode instructions/);
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it('keeps admitted recipe and selected source skills in one native root with reference bytes', async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 's4c-skill-')));
    try {
      const workspace = join(root, 'workspace');
      const recipeSkill = join(workspace, '.opencode/skills/recipe');
      await mkdir(join(root, 'home/user'), { recursive: true });
      await mkdir(join(recipeSkill, 'nested'), { recursive: true });
      await writeFile(join(recipeSkill, 'nested/SKILL.md'), '---\nname: recipe\n---\n# Recipe\n');
      const sandbox = localSandbox(root);
      await expect(stageOpenCodeSelectedSkill(sandbox, { ...source, files: [
        { path: 'docs/SKILL.md', bytes: Buffer.from('---\ndescription: missing name\n---\n# Unsupported') },
      ] }, '/workspace', Date.now() + 10000)).rejects.toThrow(/metadata/);
      await stageOpenCodeSelectedSkill(sandbox, source, '/workspace', Date.now() + 10000);
      expect(await readFile(join(workspace, `.opencode/skills/${revisionId}/references/marker.md`), 'utf8')).toBe('reference bytes\n');
      await expect(stageOpenCodeSelectedSkill(sandbox, source, '/workspace', Date.now() + 10000)).rejects.toThrow(/collision|collides/);
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it('shares the supported singular skill root with a distinct selected source skill', async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 's4c-singular-skill-')));
    try {
      const recipeSkill = join(root, 'workspace/.opencode/skill/recipe');
      await mkdir(join(root, 'home/user'), { recursive: true });
      await mkdir(recipeSkill, { recursive: true });
      await writeFile(join(recipeSkill, 'SKILL.md'), '---\nname: recipe\n---\n# Recipe\n');
      await stageOpenCodeSelectedSkill(localSandbox(root), source, '/workspace', Date.now() + 10000);
      expect(await readFile(join(root, 'workspace/.opencode/skill', revisionId, 'references/marker.md'), 'utf8'))
        .toBe('reference bytes\n');
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it('stages multiple selected skills in the same root and rejects duplicate metadata names', async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 's4c-multi-')));
    try {
      await mkdir(join(root, 'home/user'), { recursive: true });
      await mkdir(join(root, 'workspace'));
      const sandbox = localSandbox(root);
      const multiple = { revisionId, entries: ['one/SKILL.md', 'two/SKILL.md'], files: [
        { path: 'one/SKILL.md', bytes: Buffer.from('---\nname: one\n---\n# One\n') },
        { path: 'one/references/a.md', bytes: Buffer.from('one reference') },
        { path: 'two/SKILL.md', bytes: Buffer.from('---\nname: two\n---\n# Two\n') },
      ] };
      await expect(stageOpenCodeSelectedSkill(sandbox, { ...multiple, files: multiple.files.map((file) =>
        file.path === 'two/SKILL.md' ? { ...file, bytes: Buffer.from('---\nname: one\n---\n# Duplicate\n') } : file) },
      '/workspace', Date.now() + 10000)).rejects.toThrow(/name collision/);
      await stageOpenCodeSelectedSkill(sandbox, multiple, '/workspace', Date.now() + 10000);
      expect(await readFile(join(root, 'workspace', `.opencode/skills/${revisionId}-1/references/a.md`), 'utf8')).toBe('one reference');
      expect(await readFile(join(root, 'workspace', `.opencode/skills/${revisionId}-2/SKILL.md`), 'utf8')).toContain('name: two');
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it('rejects a selected skill whose metadata name is already supplied by the recipe', async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 's4c-name-collision-')));
    try {
      const recipeSkill = join(root, 'workspace/.opencode/skills/recipe');
      await mkdir(join(root, 'home/user'), { recursive: true });
      await mkdir(recipeSkill, { recursive: true });
      await writeFile(join(recipeSkill, 'SKILL.md'), '---\nname: selected\n---\n# Recipe\n');
      await expect(stageOpenCodeSelectedSkill(localSandbox(root), source, '/workspace', Date.now() + 10000))
        .rejects.toThrow(/name collision/);
      await expect(readFile(join(root, 'workspace/.opencode/skills', revisionId, 'SKILL.md'))).rejects.toMatchObject({ code: 'ENOENT' });
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it('rejects duplicate native names in separate recipe skill directories', async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 's4c-recipe-collision-')));
    try {
      await mkdir(join(root, 'home/user'), { recursive: true });
      for (const dir of ['first', 'second']) {
        const skill = join(root, 'workspace/.opencode/skills', dir);
        await mkdir(skill, { recursive: true });
        await writeFile(join(skill, 'SKILL.md'), '---\nname: same\n---\n# Recipe\n');
      }
      await expect(stageOpenCodeSelectedSkill(localSandbox(root), undefined, '/workspace', Date.now() + 10000))
        .rejects.toThrow(/name collision/);
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it('checks nested native SKILL.md names against selected source names', async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 's4c-nested-skill-')));
    try {
      await mkdir(join(root, 'home/user'), { recursive: true });
      const recipe = join(root, 'workspace/.opencode/skills/recipe');
      await mkdir(join(recipe, 'nested'), { recursive: true });
      await writeFile(join(recipe, 'SKILL.md'), '---\nname: recipe\n---\n# Recipe\n');
      const nested = join(recipe, 'nested/SKILL.md');
      await writeFile(nested, '---\nname: selected\n---\n# Nested\n');
      const sandbox = localSandbox(root);
      await expect(stageOpenCodeSelectedSkill(sandbox, source, '/workspace', Date.now() + 10000))
        .rejects.toThrow(/name collision/);
      await writeFile(nested, '---\nname: nested\n---\n# Nested\n');
      await stageOpenCodeSelectedSkill(sandbox, source, '/workspace', Date.now() + 10000);
      expect(await readFile(join(root, 'workspace/.opencode/skills', revisionId, 'SKILL.md'), 'utf8'))
        .toContain('name: selected');
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it('restores admitted cwd/env through an outer login and nonlogin child shell', async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 's4c-shell-')));
    try {
      const home = join(root, 'home'); const cwd = join(root, 'work'); const bin = join(root, 'bin');
      await Promise.all([mkdir(home), mkdir(cwd), mkdir(bin)]);
      await writeFile(join(home, '.bash_profile'), 'export S4C_LOGIN=loaded\nexport PATH=/usr/bin:/bin\nunset S4C_VALUE\ncd "$HOME"\n');
      const marker = join(root, 'marker');
      await writeFile(join(bin, 'bare-s4c'), `#!/bin/bash\n[[ "$S4C_VALUE" == retained ]] || exit 91\n[[ "$(pwd -P)" == '${cwd}' ]] || exit 92\nprintf '%s' ok > '${marker}'\n`, { mode: 0o700 });
      const native = join(root, 'native.py');
      await writeFile(native, `import os,subprocess,sys\nassert sys.argv[1:5] == ['run','--format','json','--model']\nassert os.environ['S4C_LOGIN']=='loaded'\nsubprocess.run(['/bin/bash','-c','bare-s4c'],check=True)\n`);
      const prompt = join(root, 'prompt'); await writeFile(prompt, 'task');
      const runner = opencodeArgv({ cwd, env: { PATH: `${bin}:/usr/bin:/bin`, S4C_VALUE: 'retained' } }, 'MiniMaxAI/MiniMax-M2.5')
        .replace('/opt/e2b-agent/run-agent.py', native).replace('/tmp/prompt.txt', prompt);
      const launch = spawnSync('/bin/bash', ['-l', '-c', runner], { encoding: 'utf8', env: { ...process.env, HOME: home } });
      expect(launch.status, launch.stderr).toBe(0);
      expect(await readFile(marker, 'utf8')).toBe('ok');
    } finally { await rm(root, { recursive: true, force: true }); }
  });
});
