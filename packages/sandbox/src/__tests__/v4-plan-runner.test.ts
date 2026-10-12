import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import type { Logger } from 'pino';
import { CLAUDE_ADAPTER_VERSION, CLAUDE_PARSER_VERSION, MODEL_METADATA_VERSION, type TaskInput } from '@manusru/shared';
import { SandboxManager, type E2BSandbox } from '../sandbox-manager.js';

const selector = 'template:build-00000000-0000-4000-8000-000000000000';
const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'template',
  expectedBuildId: '00000000-0000-4000-8000-000000000000', selector, operatorAssetRevision: 'r1', cliVersion: '2.1.296',
  profileSchemaVersion: 1 as const, launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64),
  helperSha256: 'c'.repeat(64), imageDigest: null };
const revision = '11111111-2222-4333-8444-555555555556';
const base = { runtimeId: 'claude' as const, runtimeVersion: null, templateReference: selector,
  registryVersion: createHash('sha256').update(selector).digest('hex'), templateIdentityKind: 'alias' as const,
  imageDigest: null, harnessId: '11111111-2222-4333-8444-555555555557', harnessName: 'Selected',
  harnessRevisionId: revision, instructionDigest: 'digest', instructions: 'selected only', preparationFingerprint: 'fingerprint',
  modelId: 'MiniMaxAI/MiniMax-M2.5' };
const passive = { ...base, schemaVersion: 2 as const, adapterVersion: 's2-source-bridge' as const,
  sourceId: '11111111-2222-4333-8444-555555555558', contentDigest: 'a'.repeat(64), sourceKind: 'upload' as const,
  resolvedCommit: null, selectedSourceEntries: ['SKILL.md'], format: 'skill' as const, eligibility: 'passive' as const };
const recipe = { ...base, schemaVersion: 3 as const, adapterVersion: 's3-claude-preparation' as const,
  recipe: { schemaVersion: 1 as const, steps: ['export SELECTED=1'], cwd: '/workspace', timeoutMs: 300000 },
  asset, sourceBinding: null, preparationValidationId: '11111111-2222-4333-8444-555555555559',
  preparationMaxMs: 900000, networkProfile: 'npm-bootstrap-v1' as const };
const outer = { schemaVersion: 4 as const, runtimeId: 'claude' as const, purpose: 'user' as const,
  templateReference: selector, registryVersion: base.registryVersion, modelId: base.modelId, contextLength: 196608,
  modelMetadataVersion: MODEL_METADATA_VERSION, adapterVersion: CLAUDE_ADAPTER_VERSION, parserVersion: CLAUDE_PARSER_VERSION,
  asset, authorization: { checkId: '11111111-2222-4333-8444-555555555560', settingsVersion: 1,
    configurationGeneration: '11111111-2222-4333-8444-555555555561' } };
const credential = { apiKey: 'synthetic-private', model: base.modelId };
const logger = { info: vi.fn(), error: vi.fn() } as unknown as Logger;

function fixture(nativeResult: string | null, plan: typeof passive | typeof recipe) {
  const writes = new Map<string, string | Buffer>();
  const runs: string[] = [];
  const sandbox: E2BSandbox = { sandboxId: 'owned-id', files: {
    write: vi.fn(async (path, content) => { writes.set(path, content); }),
    read: vi.fn(async (path) => path === '/tmp/manus-handoff.json'
      ? JSON.stringify({ exitCode: 0, step: plan.schemaVersion === 3 ? 1 : 0, log: '', truncated: false, cwd: '/workspace', env: {} })
      : ''),
  }, commands: { run: vi.fn(async (cmd, opts) => {
    runs.push(cmd);
    if (cmd === '/tmp/run-claude.sh' && nativeResult) opts?.onStdout?.(`${nativeResult}\n`);
    if (cmd.startsWith('find /artifacts')) return { stdout: '/artifacts/result.txt\t2\n', stderr: '', exitCode: 0 };
    if (cmd.startsWith('base64 -w0')) return { stdout: Buffer.from('ok').toString('base64'), stderr: '', exitCode: 0 };
    return { stdout: '', stderr: '', exitCode: 0 };
  }) }, kill: vi.fn(async () => {}) };
  const factory = { create: vi.fn(async () => sandbox) };
  const manager = new SandboxManager({ templateId: selector, taskTimeoutMs: 120000 }, factory, logger,
    { pre: async () => {}, guest: async () => {} });
  const task: TaskInput = { taskId: '11111111-2222-4333-8444-555555555562', text: 'do work', files: [], template: null,
    executionSnapshot: { ...outer, executionPlan: plan },
    ...(plan.schemaVersion === 2 ? { harnessSource: { revisionId: revision, entries: ['SKILL.md'],
      files: [{ path: 'SKILL.md', bytes: Buffer.from('selected source only') }] } } : {}) };
  return { manager, task, factory, sandbox, writes, runs };
}

describe('v4 runner retains S3 and S2 execution plans', () => {
  it('stages a passive v2 source without npm network profile', async () => {
    const f = fixture('{"type":"result","subtype":"success","is_error":false,"result":"done"}', passive);
    const events = [];
    for await (const event of f.manager.createAndExecute(f.task, credential)) events.push(event.type);
    expect(events).toContain('task_complete');
    expect(f.factory.create).toHaveBeenCalledWith(selector, expect.objectContaining({ envs: {}, networkProfile: undefined }));
    expect(f.writes.get(`/workspace/.manus/harness/${revision}/source/SKILL.md`)).toEqual(Buffer.from('selected source only'));
    expect(String(f.writes.get('/workspace/CLAUDE.md'))).toContain(`/workspace/.manus/harness/${revision}/source/SKILL.md`);
    expect(f.runs.some((cmd) => cmd.startsWith('python3 /tmp/manus-harness-prepare.py'))).toBe(true);
  });
  it('runs the selected v3 recipe with npm profile and its handoff', async () => {
    const f = fixture('{"type":"result","subtype":"success","is_error":false,"result":"done"}', recipe);
    for await (const _ of f.manager.createAndExecute(f.task, credential)) { /* drain */ }
    expect(f.factory.create).toHaveBeenCalledWith(selector, expect.objectContaining({ envs: {}, networkProfile: 'npm-bootstrap-v1' }));
    expect(f.writes.get('/tmp/manus-recipe.json')).toContain('export SELECTED=1');
    expect(String(f.writes.get('/tmp/run-claude.sh'))).toContain("cd '/workspace'");
  });
  it.each([null, '{"type":"result","subtype":"future","is_error":false,"result":"done"}'])
  ('refuses an exact artifact without verified native terminal: %s', async (terminal) => {
    const f = fixture(terminal, passive);
    await expect((async () => { for await (const _ of f.manager.createAndExecute(f.task, credential)) { /* drain */ } })())
      .rejects.toThrow();
    expect(f.sandbox.kill).toHaveBeenCalledOnce();
  });
});
