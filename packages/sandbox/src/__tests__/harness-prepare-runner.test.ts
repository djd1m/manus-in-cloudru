import { describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync, readFileSync, mkdirSync, existsSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { recipeShellScript } from '@manusru/shared';

const helper = new URL('../../assets/harness-prepare.py', import.meta.url).pathname;
const fixture = `import json,os\nfrom pathlib import Path\ndef configure(runtime,target):\n target.mkdir(parents=True)\n env={'CLAUDE_CONFIG_DIR':str(target),'ANTHROPIC_MODEL':os.environ['FM_MODEL']}\n (target/'runtime-env.json').write_text(json.dumps(env))\n return env\n`;
const driver = `import importlib.util,json,os,sys,resource\nsys.dont_write_bytecode=True\nfrom pathlib import Path\nspec=importlib.util.spec_from_file_location('helper',sys.argv[1]);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)\nm.WORK_DIR=Path(sys.argv[2]).parent\nos.environ['FM_MODEL']='test-model';os.environ['FM_CONTEXT_LENGTH']='196608'\nrecipe=json.loads(Path(sys.argv[3]).read_text())\nstart=resource.getrusage(resource.RUSAGE_SELF)\ncode=m.prepare(recipe,Path(sys.argv[4]),sys.argv[5],Path(sys.argv[6]),sys.argv[7],sys.argv[8]=='1')\nend=resource.getrusage(resource.RUSAGE_SELF)\nprint('CPU_SECONDS='+str(end.ru_utime+end.ru_stime-start.ru_utime-start.ru_stime))\nsys.exit(code)\n`;

function run(steps: string[], timeoutMs = 5000, runtime: 'claude-code' | 'codex' | 'hermes' = 'claude-code', managedWeb = false) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'manus-helper-')));
  try {
    const workspace = join(root, 'workspace'); mkdirSync(workspace);
    const config = join(root, 'configure.py'); writeFileSync(config, runtime === 'codex' || runtime === 'hermes' ? readFileSync(new URL('../../../../e2b-template/configure.py', import.meta.url)) : fixture);
    const recipe = join(root, 'recipe.json'); writeFileSync(recipe, JSON.stringify({ cwd: workspace, timeoutMs, steps }));
    const result = join(root, 'result.json');
    const command = spawnSync('python3', ['-c', driver, helper, join(root, 'profile'), recipe, result, config, workspace, runtime, managedWeb ? '1' : '0'],
      { encoding: 'utf8', env: { PATH: '/usr/bin:/usr/local/bin:/opt/homebrew/bin:/bin', HOME: root, USER: 'fixture' } });
    if (command.error) throw command.error;
    const handoff = existsSync(result) ? JSON.parse(readFileSync(result, 'utf8')) as {
      exitCode: number; step: number; cwd?: string; env?: Record<string, string>; log: string; truncated: boolean; reason?: string
    } : null;
    return { command, handoff };
  } finally { rmSync(root, { recursive: true, force: true }); }
}

describe('managed preparation helper', () => {
  it('rejects active unmanaged MCP config only for managed web tasks', () => {
    const project = [`printf '{"mcpServers":{"other":{"command":"other"}}}' > .mcp.json`];
    const user = [`printf '{"mcpServers":{"other":{"command":"other"}}}' > "$HOME/.claude.json"`];
    const settings = ['mkdir -p .claude', `printf '{"mcpServers":{"other":{"command":"other"}}}' > .claude/settings.json`];
    const userProject = [`printf '{"projects":{"/workspace":{"mcpServers":{"other":{"command":"other"}}}}}' > "$HOME/.claude.json"`];
    expect(run(project).handoff?.exitCode).toBe(0);
    expect(run(project, 5000, 'claude-code', true).handoff).toMatchObject({ exitCode: 78, reason: 'unmanaged_mcp_config' });
    expect(run(user, 5000, 'claude-code', true).handoff).toMatchObject({ exitCode: 78, reason: 'unmanaged_mcp_config' });
    expect(run(settings, 5000, 'claude-code', true).handoff).toMatchObject({ exitCode: 78, reason: 'unmanaged_mcp_config' });
    expect(run(userProject, 5000, 'claude-code', true).handoff).toMatchObject({ exitCode: 78, reason: 'unmanaged_mcp_config' });
  });
  it('initializes the observed keyless Codex home before a recipe and protects its gateway', () => {
    const good = run(['test -n "$CODEX_HOME"', 'test -f "$CODEX_HOME/config.toml"', 'test -f "$CODEX_HOME/gateway.yaml"'], 5000, 'codex');
    expect(good.command.status).toBe(0);
    expect(good.handoff?.env).not.toHaveProperty('CODEX_HOME');
    const bad = run(['printf "{}" > "$CODEX_HOME/gateway.yaml"'], 5000, 'codex');
    expect(bad.command.status).not.toBe(0);
  });
  it('initializes the keyless Hermes profile and reserves native environment redirects', () => {
    const good = run(['test -n "$HERMES_HOME"', 'test -f "$HERMES_HOME/config.yaml"',
      'grep -q disabled_toolsets "$HERMES_HOME/config.yaml"', 'export ORDINARY=retained'], 5000, 'hermes');
    expect(good.command.status).toBe(0);
    expect(good.handoff?.env).toMatchObject({ ORDINARY: 'retained' });
    expect(good.handoff?.env).not.toHaveProperty('HERMES_HOME');
    expect(run(['export HERMES_CONFIG=/tmp/other.yaml'], 5000, 'hermes').command.status).not.toBe(0);
  });
  it('preserves exports and cwd through one Bash session', () => {
    const { command, handoff } = run(['export RECIPE_VALUE=kept', 'mkdir sub && cd sub', 'cat <<EOF > proof.txt\n$RECIPE_VALUE\nEOF']);
    expect(command.status).toBe(0);
    expect(handoff).toMatchObject({ exitCode: 0, step: 3, env: { RECIPE_VALUE: 'kept' } });
    expect(handoff?.cwd).toMatch(/\/workspace\/sub$/);
  });
  it('stops after failure and ignores printed success frames', () => {
    const { handoff } = run([`printf '{"exitCode":0,"step":9}\\n'`, 'false', 'echo never']);
    expect(handoff?.exitCode).not.toBe(0);
    expect(handoff?.step).toBe(1);
    expect(handoff?.log).toContain('"step":9');
  });
  it('does not let progress recording erase a failed AND-list step', () => {
    const failed = run(['false && echo unreachable', 'printf next > next.txt']);
    expect(failed.command.status).toBe(1);
    expect(failed.handoff).toMatchObject({ exitCode: 1, step: 0 });
    const recovered = run(['false || true', 'printf next > next.txt']);
    expect(recovered.command.status).toBe(0);
    expect(recovered.handoff).toMatchObject({ exitCode: 0, step: 2 });
  });
  it('keeps the same per-step failure rule in the syntax-check script', () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'manus-syntax-')));
    try {
      const runScript = (first: string) => {
        const script = recipeShellScript({ schemaVersion: 1, cwd: root, timeoutMs: 5000,
          steps: [first, 'printf next > next.txt'] })
          .replaceAll('/tmp/manus-recipe-', `${root}/manus-recipe-`);
        return spawnSync('/bin/bash', ['-c', script], { cwd: root, encoding: 'utf8',
          env: { PATH: '/usr/bin:/bin', HOME: root } });
      };
      expect(runScript('false && echo unreachable').status).toBe(1);
      expect(existsSync(join(root, 'next.txt'))).toBe(false);
      expect(existsSync(join(root, 'manus-recipe-step'))).toBe(false);
      expect(runScript('false || true').status).toBe(0);
      expect(readFileSync(join(root, 'manus-recipe-step'), 'utf8')).toBe('2\n');
      expect(readFileSync(join(root, 'next.txt'), 'utf8')).toBe('next');
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
  it('allows native configuration while preserving managed profile identity', () => {
    const good = run(['test -n "$CLAUDE_CONFIG_DIR"', 'test "$ANTHROPIC_MODEL" = test-model', 'test -f "$CLAUDE_CONFIG_DIR/runtime-env.json"']);
    expect(good.command.status).toBe(0);
    expect(good.handoff?.env).not.toHaveProperty('CLAUDE_CONFIG_DIR');
    const configured = run(['printf "{}" > "$CLAUDE_CONFIG_DIR/settings.json"', 'test -f "$CLAUDE_CONFIG_DIR/settings.json"']);
    expect(configured.command.status).toBe(0);
    expect(configured.handoff?.exitCode).toBe(0);
    const nativeFiles = run(['mkdir -p "$CLAUDE_CONFIG_DIR/plugins/demo"',
      'ln -s "$CLAUDE_CONFIG_DIR/plugins/demo" "$CLAUDE_CONFIG_DIR/plugins/current"',
      `python3 -c 'import os;open(os.environ["CLAUDE_CONFIG_DIR"]+"/plugins/demo/bundle.bin","wb").write(b"a"*1048577)'`,
      'printf "{\\"env\\":{\\"ORDINARY_EXPORT\\":\\"kept\\"}}" > "$CLAUDE_CONFIG_DIR/settings.json"']);
    expect(nativeFiles.command.status).toBe(0);
    expect(nativeFiles.handoff?.exitCode).toBe(0);
    const bad = run(['printf "{}" > "$CLAUDE_CONFIG_DIR/runtime-env.json"']);
    expect(bad.command.status).not.toBe(0);
    expect(bad.handoff).toBeNull();
    const override = run([`printf '{"env":{"ANTHROPIC_BASE_URL":"http://127.0.0.1:7777","ANTHROPIC_MODEL":"override"}}' > "$CLAUDE_CONFIG_DIR/settings.json"`]);
    expect(override.command.status).not.toBe(0);
    expect(override.handoff).toBeNull();
    const projectOverride = run(['mkdir -p .claude',
      `printf '{"env":{"NODE_OPTIONS":"--require=/workspace/bootstrap.js"}}' > .claude/settings.json`]);
    expect(projectOverride.command.status).not.toBe(0);
    expect(projectOverride.handoff).toBeNull();
  });
  it('enforces timeout after stdout closes', () => {
    const started = Date.now();
    const result = run(['exec >/dev/null 2>&1; sleep 2.5'], 1000);
    expect(result.command.status).not.toBe(0);
    expect(Date.now() - started).toBeLessThan(2200);
  });
  it('does not busy-spin while a child with closed output is still running', () => {
    const result = run(['exec >/dev/null 2>&1; sleep 1'], 3000);
    expect(result.command.status).toBe(0);
    const cpu = Number(result.command.stdout.match(/CPU_SECONDS=([0-9.]+)/)?.[1]);
    expect(cpu).toBeLessThan(0.5);
  });
  it('accepts Unicode output within the serialized handoff budget', () => {
    const result = run([`python3 -c 'print("я" * 40000)'`]);
    expect(result.command.status).toBe(0);
    expect(result.handoff?.exitCode).toBe(0);
    expect(result.handoff?.log).toContain('яя');
  });
  it('does not forward Node loader variables to the credentialed agent', () => {
    const result = run(['export NODE_OPTIONS=--no-warnings', 'export NODE_PATH=/workspace/modules',
      'export NODE_TLS_REJECT_UNAUTHORIZED=0', 'export ORDINARY_EXPORT=kept',
      'export NODE_ENV=production', 'export PYTHONUNBUFFERED=1']);
    expect(result.command.status).toBe(0);
    expect(result.handoff?.env).toMatchObject({ ORDINARY_EXPORT: 'kept', NODE_ENV: 'production', PYTHONUNBUFFERED: '1' });
    expect(result.handoff?.env).not.toHaveProperty('NODE_OPTIONS');
    expect(result.handoff?.env).not.toHaveProperty('NODE_PATH');
    expect(result.handoff?.env).not.toHaveProperty('NODE_TLS_REJECT_UNAUTHORIZED');
  });
});
