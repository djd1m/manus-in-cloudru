import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@manusru/db';
import { HarnessLibrary, HarnessConflict, HarnessMissing } from '../services/harness-library.js';
import { HarnessValidationService } from '../services/harness-validation.js';
import { helperDigest, type E2BSandbox } from '@manusru/sandbox';
import { TaskRepository } from '../services/task-repository.js';
import { createSelectedTask } from '../services/harness-selection.js';
import { preparationFingerprint } from '../services/harness-preparation-state.js';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AuthenticationError } from 'e2b';

const db = new PrismaClient();
const library = new HarnessLibrary(db);
const users: string[] = [];
async function user() { const value = await db.user.create({ data: { email: `${randomUUID()}@example.test`, name: 'S3 validation test' } }); users.push(value.id); return value.id; }
const config = { asset: null, maxMs: 900000, reason: 'operator asset unavailable' };
const service = new HarnessValidationService(db, { create: async () => { throw new Error('syntax must stay local'); } }, null, config);
const recipe = { schemaVersion: 1 as const, steps: ['echo syntax'], cwd: '/workspace', timeoutMs: 300000 };
const knownModel = 'MiniMaxAI/MiniMax-M2.5';

describe.skipIf(process.env.RUN_DB_TESTS !== '1')('S3 owned validation and cleanup on PostgreSQL', () => {
  beforeAll(async () => { await db.$connect(); });
  afterAll(async () => { await db.task.deleteMany({ where: { userId: { in: users } } });
    await db.harnessValidation.deleteMany({ where: { userId: { in: users } } });
    await db.user.deleteMany({ where: { id: { in: users } } }); await db.$disconnect(); });
  it('preserves recipe across overlay edits and requires current owner revision', async () => {
    const a = await user(); const b = await user();
    const harness = await library.create(a, 'Custom', 'overlay');
    await expect(library.saveRecipe(b, harness.id, harness.currentRevisionId!, 'Custom', recipe)).rejects.toBeInstanceOf(HarnessMissing);
    const saved = await library.saveRecipe(a, harness.id, harness.currentRevisionId!, 'Custom', recipe);
    const edited = await library.edit(a, harness.id, saved.id, 'Custom', 'Renamed', 'new overlay');
    const current = await db.harnessRevision.findUniqueOrThrow({ where: { id: edited.currentRevisionId! } });
    expect(current.recipe).toMatchObject(recipe);
    await expect(service.admit(b, harness.id, current.id, 'syntax')).rejects.toBeInstanceOf(HarnessMissing);
    await expect(service.admit(a, harness.id, saved.id, 'syntax')).rejects.toBeInstanceOf(HarnessConflict);
    await expect(library.remove(a, harness.id, saved.id, 'Custom')).rejects.toBeInstanceOf(HarnessConflict);
  });
  it('holds admission through terminal cleanup failure', async () => {
    const a = await user(); const harness = await library.create(a, 'Custom', '');
    const saved = await library.saveRecipe(a, harness.id, harness.currentRevisionId!, 'Custom', recipe);
    const blocked = await db.harnessValidation.create({ data: { userId: a, harnessRevisionId: saved.id, kind: 'preparation', fingerprint: 'old', expectedConfig: {},
      status: 'succeeded', deadlineAt: new Date(), createOutcome: 'known', sandboxId: 'owned-sandbox', cleanupState: 'failed' } });
    await expect(service.admit(a, harness.id, saved.id, 'syntax')).rejects.toBeInstanceOf(HarnessConflict);
    await expect(library.remove(a, harness.id, saved.id, 'Custom')).rejects.toBeInstanceOf(HarnessConflict);
    await db.harnessValidation.delete({ where: { id: blocked.id } });
  });
  it('respects persisted cleanup backoff across repeated recovery and retry', async () => {
    const a = await user(); const harness = await library.create(a, 'Backoff', '');
    const saved = await library.saveRecipe(a, harness.id, harness.currentRevisionId!, 'Backoff', recipe);
    const next = new Date(Date.now() + 60000);
    const validation = await db.harnessValidation.create({ data: { userId: a, harnessRevisionId: saved.id,
      kind: 'syntax', fingerprint: 'backoff', expectedConfig: {}, status: 'failed', deadlineAt: new Date(),
      sandboxId: 'validation-backoff', createOutcome: 'known', cleanupState: 'failed', cleanupAttemptCount: 2,
      cleanupNextAttemptAt: next } });
    const task = await db.task.create({ data: { userId: a, inputText: 'backoff', status: 'failed', lifecycleVersion: 2,
      sandboxId: 'task-backoff', createOutcome: 'known', cleanupState: 'failed', cleanupAttemptCount: 2,
      cleanupNextAttemptAt: next } });
    const killed: string[] = [];
    const factory = { create: async () => { throw new Error('create forbidden'); }, killById: async (id: string) => { killed.push(id); } };
    const recovery = new HarnessValidationService(db, factory, null, config);
    await recovery.reconcile(); await recovery.reconcile();
    const tasks = new TaskRepository(db);
    await tasks.reconcileCleanup(factory, a); await tasks.reconcileCleanup(factory, a);
    expect(killed).toEqual([]);
    await expect(recovery.retryCleanup(a, validation.id)).rejects.toBeInstanceOf(HarnessConflict);
    expect(await tasks.beginCleanupRetry(task.id, a)).toBeNull();
    await db.harnessValidation.update({ where: { id: validation.id }, data: { cleanupNextAttemptAt: new Date(Date.now() - 1) } });
    await db.task.update({ where: { id: task.id }, data: { cleanupNextAttemptAt: new Date(Date.now() - 1) } });
    await recovery.reconcile(); await tasks.reconcileCleanup(factory, a);
    expect(killed.sort()).toEqual(['task-backoff', 'validation-backoff']);
  });
  it('retains a task ID and confirmed cleanup across repeated lifecycle callbacks', async () => {
    const a = await user(); const repo = new TaskRepository(db);
    const task = await db.task.create({ data: { userId: a, inputText: 'identity', status: 'failed',
      lifecycleVersion: 2, executionMode: 'live', createOutcome: 'pending', cleanupState: 'unknown' } });
    await repo.lifecycleKnown(task.id, 'task-identity');
    await repo.lifecycleCleanup(task.id, 'confirmed');
    await repo.lifecycleKnown(task.id, 'task-identity');
    await repo.lifecycleUnknown(task.id);
    expect(await db.task.findUniqueOrThrow({ where: { id: task.id } }))
      .toMatchObject({ sandboxId: 'task-identity', createOutcome: 'known', cleanupState: 'confirmed' });
    await expect(repo.lifecycleKnown(task.id, 'different-identity')).rejects.toThrow('Sandbox identity changed');
  });
  it('records a late sandbox ID after cancellation and retains failed cleanup admission', async () => {
    const a = await user(); const harness = await library.create(a, 'Late', '');
    const saved = await library.saveRecipe(a, harness.id, harness.currentRevisionId!, 'Late', recipe);
    await db.fmSettings.create({ data: { userId: a, model: knownModel, ciphertext: Buffer.from([1]), nonce: Buffer.from([1]), tag: Buffer.from([1]) } });
    const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'template',
      expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'template:build-00000000-0000-4000-8000-000000000000',
      operatorAssetRevision: 'r1', cliVersion: '2.1.296', profileSchemaVersion: 1 as const,
      launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: helperDigest(), imageDigest: null };
    let release: ((sandbox: E2BSandbox) => void) | undefined;
    let signalEntered!: () => void;
    const factoryEntered = new Promise<void>((resolve) => { signalEntered = resolve; });
    const factory = { create: () => new Promise<E2BSandbox>((resolve) => { release = resolve; signalEntered(); }) };
    const control = { getTags: async () => [{ tag: 'build-' + asset.expectedBuildId, buildId: asset.expectedBuildId }],
      getBuildStatus: async () => ({ templateID: 'template', buildID: asset.expectedBuildId, status: 'ready' }) };
    const late = new HarnessValidationService(db, factory as never, control, { asset, maxMs: 900000, reason: null });
    const job = await late.admit(a, harness.id, saved.id, 'preparation');
    const sandbox = { sandboxId: 'late-owned', kill: async () => { throw new Error('kill failed'); },
      commands: { run: async () => { throw new Error('user code must not run'); } },
      files: { write: async () => {}, read: async () => '' } };
    try {
      await factoryEntered;
      await late.cancel(a, job.id);
      release!(sandbox);
      await vi.waitFor(async () => {
        expect((await db.harnessValidation.findUniqueOrThrow({ where: { id: job.id } })).cleanupState).toBe('failed');
      });
      const row = await db.harnessValidation.findUniqueOrThrow({ where: { id: job.id } });
      expect(row.sandboxId).toBe('late-owned');
      expect(row.status).toBe('cancelled');
      expect(row.cleanupState).toBe('failed');
      await expect(late.admit(a, harness.id, saved.id, 'syntax')).rejects.toBeInstanceOf(HarnessConflict);
      await expect(library.remove(a, harness.id, saved.id, 'Late')).rejects.toBeInstanceOf(HarnessConflict);
    } finally {
      release?.(sandbox);
      await vi.waitFor(() => expect((late as unknown as { runningIds: Set<string> }).runningIds.has(job.id)).toBe(false));
    }
  });
  it.each([false, true])('recovers a normal known identity after a temporary persistence failure (kill fails: %s)', async (killFails) => {
    const a = await user(); const harness = await library.create(a, 'Late recover', '');
    const saved = await library.saveRecipe(a, harness.id, harness.currentRevisionId!, 'Late recover', recipe);
    const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'template',
      expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'template:build-00000000-0000-4000-8000-000000000000',
      operatorAssetRevision: 'r1', cliVersion: '2.1.296', profileSchemaVersion: 1 as const,
      launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: helperDigest(), imageDigest: null };
    let failWrite = true;
    const flaky = db.$extends({ query: { harnessValidation: { async updateMany({ args, query }) {
      if (failWrite && args.data.sandboxId === 'late-recovered-id') { failWrite = false; throw new Error('temporary database failure'); }
      return query(args);
    } } } });
    let release: ((sandbox: E2BSandbox) => void) | undefined;
    let signalEntered!: () => void;
    const factoryEntered = new Promise<void>((resolve) => { signalEntered = resolve; });
    let kills = 0;
    const kill = async () => { kills++; if (killFails) throw new Error('kill failed'); };
    const control = { getTags: async () => [{ tag: 'build-' + asset.expectedBuildId, buildId: asset.expectedBuildId }],
      getBuildStatus: async () => ({ templateID: 'template', buildID: asset.expectedBuildId, status: 'ready' }) };
    const recovery = new HarnessValidationService(flaky as unknown as PrismaClient,
      { create: () => new Promise<E2BSandbox>((resolve) => { release = resolve; signalEntered(); }) }, control,
      { asset, maxMs: 900000, reason: null });
    const job = await recovery.admit(a, harness.id, saved.id, 'syntax');
    const sandbox = { sandboxId: 'late-recovered-id', kill,
      files: { write: async () => {}, read: async () => '' },
      commands: { run: async () => { throw new Error('must not execute after cancellation'); } } };
    try {
      await factoryEntered;
      await recovery.cancel(a, job.id);
      release!(sandbox);
      await vi.waitFor(async () => {
        expect((await db.harnessValidation.findUniqueOrThrow({ where: { id: job.id } })).cleanupState)
          .toBe(killFails ? 'failed' : 'confirmed');
      });
      expect(failWrite).toBe(false);
      expect(kills).toBe(1);
      expect(await db.harnessValidation.findUniqueOrThrow({ where: { id: job.id } }))
        .toMatchObject({ sandboxId: 'late-recovered-id', createOutcome: 'known', cleanupState: killFails ? 'failed' : 'confirmed' });
    } finally {
      release?.(sandbox);
      await vi.waitFor(() => expect((recovery as unknown as { runningIds: Set<string> }).runningIds.has(job.id)).toBe(false));
    }
  });
  it('releases admission after an authoritative create rejection', async () => {
    const a = await user(); const harness = await library.create(a, 'Rejected', '');
    const saved = await library.saveRecipe(a, harness.id, harness.currentRevisionId!, 'Rejected', recipe);
    const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'template',
      expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'template:build-00000000-0000-4000-8000-000000000000',
      operatorAssetRevision: 'r1', cliVersion: '2.1.296', profileSchemaVersion: 1 as const,
      launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: helperDigest(), imageDigest: null };
    const control = { getTags: async () => [{ tag: 'build-' + asset.expectedBuildId, buildId: asset.expectedBuildId }],
      getBuildStatus: async () => ({ templateID: 'template', buildID: asset.expectedBuildId, status: 'ready' }) };
    const rejected = new HarnessValidationService(db, { create: async () => { throw new AuthenticationError('Unauthorized'); } },
      control, { asset, maxMs: 900000, reason: null });
    const first = await rejected.admit(a, harness.id, saved.id, 'syntax');
    for (let index = 0; index < 100; index++) {
      if ((await db.harnessValidation.findUniqueOrThrow({ where: { id: first.id } })).status === 'failed') break;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    const row = await db.harnessValidation.findUniqueOrThrow({ where: { id: first.id } });
    expect(row).toMatchObject({ status: 'failed', createOutcome: 'not_started', cleanupState: 'not_needed' });
    const second = await rejected.admit(a, harness.id, saved.id, 'syntax');
    for (let index = 0; index < 100; index++) {
      if ((await db.harnessValidation.findUniqueOrThrow({ where: { id: second.id } })).status === 'failed') break;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    expect((await db.harnessValidation.findUniqueOrThrow({ where: { id: second.id } })).cleanupState).toBe('not_needed');
  });
  it('does not start syntax after cancellation during the guest asset probe', async () => {
    const a = await user(); const harness = await library.create(a, 'Cancel probe', '');
    const saved = await library.saveRecipe(a, harness.id, harness.currentRevisionId!, 'Cancel probe', recipe);
    const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'template',
      expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'template:build-00000000-0000-4000-8000-000000000000',
      operatorAssetRevision: 'r1', cliVersion: '2.1.296', profileSchemaVersion: 1 as const,
      launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: helperDigest(), imageDigest: null };
    let release!: (value: { templateId: string }) => void;
    let reached!: () => void;
    const entered = new Promise<void>((resolve) => { reached = resolve; });
    const commands: string[] = [];
    const sandbox = { sandboxId: 'probe-cancel', getInfo: () => { reached(); return new Promise<{ templateId: string }>((resolve) => { release = resolve; }); },
      files: { write: async () => {}, read: async () => '' },
      commands: { run: async (command: string) => { commands.push(command); return { exitCode: 0,
        stdout: command.includes('sha256sum') ? `${asset.launcherSha256}  /opt/e2b-agent/run-agent.py\n${asset.configuratorSha256}  /opt/e2b-agent/configure.py\n${asset.cliVersion} (Claude Code)\n` : '', stderr: '' }; } },
      kill: async () => { throw new Error('kill failed'); } };
    const control = { getTags: async () => [{ tag: 'build-' + asset.expectedBuildId, buildId: asset.expectedBuildId }],
      getBuildStatus: async () => ({ templateID: 'template', buildID: asset.expectedBuildId, status: 'ready' }) };
    const runner = new HarnessValidationService(db, { create: async () => sandbox }, control, { asset, maxMs: 900000, reason: null });
    const job = await runner.admit(a, harness.id, saved.id, 'syntax');
    await entered;
    await runner.cancel(a, job.id);
    release({ templateId: asset.expectedTemplateId });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(commands).not.toContain('bash -n /tmp/manus-recipe-syntax.sh');
    expect((await db.harnessValidation.findUniqueOrThrow({ where: { id: job.id } })).status).toBe('cancelled');
  });
  it.each(['syntax', 'preparation'] as const)('does not dispatch %s after cancellation during helper upload', async (kind) => {
    const a = await user(); const harness = await library.create(a, `Cancel upload ${kind}`, '');
    const saved = await library.saveRecipe(a, harness.id, harness.currentRevisionId!, `Cancel upload ${kind}`, recipe);
    if (kind === 'preparation') await db.fmSettings.create({ data: { userId: a, model: knownModel,
      ciphertext: Buffer.from([1]), nonce: Buffer.from([1]), tag: Buffer.from([1]) } });
    const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'template',
      expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'template:build-00000000-0000-4000-8000-000000000000',
      operatorAssetRevision: 'r1', cliVersion: '2.1.296', profileSchemaVersion: 1 as const,
      launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: helperDigest(), imageDigest: null };
    let release!: () => void;
    let entered!: () => void;
    const waiting = new Promise<void>((resolve) => { entered = resolve; });
    const gate = new Promise<void>((resolve) => { release = resolve; });
    const commands: string[] = [];
    const upload = kind === 'syntax' ? '/tmp/manus-recipe-syntax.sh' : '/tmp/manus-recipe.json';
    const sandbox = { sandboxId: `upload-${kind}`, getInfo: async () => ({ templateId: 'template' }),
      kill: async () => { throw new Error('kill failed'); },
      files: { write: async (path: string) => { if (path === upload) { entered(); await gate; } }, read: async () => '' },
      commands: { run: async (command: string) => { commands.push(command); return { exitCode: 0,
        stdout: command.includes('sha256sum') ? `${asset.launcherSha256}  /opt/e2b-agent/run-agent.py\n${asset.configuratorSha256}  /opt/e2b-agent/configure.py\n${asset.cliVersion} (Claude Code)\n` : '', stderr: '' }; } } };
    const control = { getTags: async () => [{ tag: `build-${asset.expectedBuildId}`, buildId: asset.expectedBuildId }],
      getBuildStatus: async () => ({ templateID: 'template', buildID: asset.expectedBuildId, status: 'ready' }) };
    const runner = new HarnessValidationService(db, { create: async () => sandbox }, control,
      { asset, maxMs: 900000, reason: null });
    const job = await runner.admit(a, harness.id, saved.id, kind);
    await waiting;
    await runner.cancel(a, job.id);
    release();
    await vi.waitFor(() => expect((runner as unknown as { runningIds: Set<string> }).runningIds.has(job.id)).toBe(false));
    expect(commands.some((command) => command.startsWith('python3 /tmp/manus-harness-prepare.py')
      || command === 'bash -n /tmp/manus-recipe-syntax.sh')).toBe(false);
    expect((await db.harnessValidation.findUniqueOrThrow({ where: { id: job.id } })).status).toBe('cancelled');
  });
  it.each(['repair', 'unsafe', 'repair-failed'] as const)('preflights validation workspace before recipe: %s', async (mode) => {
    const a = await user(); const harness = await library.create(a, `Preflight ${mode}`, '');
    const saved = await library.saveRecipe(a, harness.id, harness.currentRevisionId!, `Preflight ${mode}`, recipe);
    await db.fmSettings.create({ data: { userId: a, model: knownModel, ciphertext: Buffer.from([1]), nonce: Buffer.from([1]), tag: Buffer.from([1]) } });
    const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'template',
      expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'template:build-00000000-0000-4000-8000-000000000000',
      operatorAssetRevision: 'r1', cliVersion: '2.1.296', profileSchemaVersion: 1 as const,
      launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: helperDigest(), imageDigest: null };
    const control = { getTags: async () => [{ tag: `build-${asset.expectedBuildId}`, buildId: asset.expectedBuildId }],
      getBuildStatus: async () => ({ templateID: 'template', buildID: asset.expectedBuildId, status: 'ready' }) };
    const commands: string[] = [];
    let writableChecks = 0;
    const kill = vi.fn(async () => {});
    const sandbox = { sandboxId: `preflight-${mode}`, getInfo: async () => ({ templateId: 'template' }), kill,
      files: { write: async () => {}, read: async () => JSON.stringify({ exitCode: 0, step: 1, log: '', truncated: false,
        cwd: '/workspace', env: {} }) },
      commands: { run: async (command: string) => {
        commands.push(command);
        if (command.includes('sha256sum /opt/e2b-agent/run-agent.py')) return { exitCode: 0,
          stdout: `${asset.launcherSha256}  /opt/e2b-agent/run-agent.py\n${asset.configuratorSha256}  /opt/e2b-agent/configure.py\n${asset.cliVersion} (Claude Code)\n`, stderr: '' };
        if (command.startsWith('test ! -L /workspace')) return { exitCode: mode === 'unsafe' ? 1 : 0, stdout: '', stderr: '' };
        if (command.startsWith('test -d /workspace')) return { exitCode: writableChecks++ === 0 ? 1 : 0, stdout: '', stderr: '' };
        if (command.startsWith('sudo -n install')) return { exitCode: mode === 'repair-failed' ? 1 : 0, stdout: '', stderr: '' };
        return { exitCode: 0, stdout: '', stderr: '' };
      } } };
    const runner = new HarnessValidationService(db, { create: async () => sandbox }, control, { asset, maxMs: 900000, reason: null });
    const job = await runner.admit(a, harness.id, saved.id, 'preparation');
    let row = await db.harnessValidation.findUniqueOrThrow({ where: { id: job.id } });
    for (let index = 0; index < 100 && !['succeeded', 'failed'].includes(row.status); index++) {
      await new Promise((resolve) => setTimeout(resolve, 10));
      row = await db.harnessValidation.findUniqueOrThrow({ where: { id: job.id } });
    }
    for (let index = 0; index < 100 && row.cleanupState !== 'confirmed'; index++) {
      await new Promise((resolve) => setTimeout(resolve, 10));
      row = await db.harnessValidation.findUniqueOrThrow({ where: { id: job.id } });
    }
    expect(row.status).toBe(mode === 'repair' ? 'succeeded' : 'failed');
    expect(row.cleanupState).toBe('confirmed');
    expect(kill).toHaveBeenCalledOnce();
    expect(commands.some((command) => command.startsWith('sudo -n install'))).toBe(mode !== 'unsafe');
    expect(commands.some((command) => command.startsWith('python3 /tmp/manus-harness-prepare.py'))).toBe(mode === 'repair');
  });
  it('refuses deletion of new unknown create even after a terminal task result', async () => {
    const a = await user(); const repo = new TaskRepository(db);
    const current = await db.task.create({ data: { userId: a, inputText: 'test', status: 'completed', lifecycleVersion: 2,
      createOutcome: 'unknown', cleanupState: 'unknown' } });
    expect(await repo.delete(current.id)).toBe(false);
    await expect(createSelectedTask(db, { userId: a, text: 'new', template: null, executionMode: 'demo', selection: {}, templateReference: 'alias', modelId: 'model' })).rejects.toBeInstanceOf(HarnessConflict);
    expect(await db.task.findUnique({ where: { id: current.id } })).not.toBeNull();
    const legacy = await db.task.create({ data: { userId: a, inputText: 'old', status: 'completed', lifecycleVersion: 1,
      createOutcome: 'not_started', cleanupState: 'unknown' } });
    expect(await repo.delete(legacy.id)).toBe(true);
  });
  it('serializes cancellation against a successful terminal validation', async () => {
    const a = await user(); const harness = await library.create(a, 'Race', '');
    const runner = service as unknown as { finish(id: string, status: string): Promise<void> };
    for (let index = 0; index < 20; index++) {
      const job = await db.harnessValidation.create({ data: { userId: a, harnessRevisionId: harness.currentRevisionId!, kind: 'syntax',
        fingerprint: `race-${index}`, expectedConfig: {}, status: 'running', deadlineAt: new Date(Date.now() + 60000) } });
      await Promise.all([service.cancel(a, job.id), runner.finish(job.id, 'succeeded')]);
      const row = await db.harnessValidation.findUniqueOrThrow({ where: { id: job.id } });
      expect(['cancelled', 'succeeded']).toContain(row.status);
      if (row.cancelRequestedAt) expect(row.status).toBe('cancelled');
    }
  });
  it('recovers old pending tasks and terminal known cleanup without replay', async () => {
    const a = await user(); const repo = new TaskRepository(db);
    const pending = await db.task.create({ data: { userId: a, inputText: 'pending', status: 'pending', lifecycleVersion: 2, cleanupState: 'not_needed' } });
    const known = await db.task.create({ data: { userId: a, inputText: 'known', status: 'failed', lifecycleVersion: 2,
      sandboxId: 'known-id', createOutcome: 'known', cleanupState: 'pending' } });
    const unknown = await db.task.create({ data: { userId: a, inputText: 'unknown', status: 'failed', lifecycleVersion: 2,
      createOutcome: 'unknown', cleanupState: 'unknown' } });
    const killed: string[] = [];
    await repo.reconcileCleanup({ create: async () => { throw new Error('must not create'); }, killById: async (id) => { killed.push(id); } }, a);
    expect((await db.task.findUniqueOrThrow({ where: { id: pending.id } })).status).toBe('interrupted');
    expect((await db.task.findUniqueOrThrow({ where: { id: known.id } })).cleanupState).toBe('confirmed');
    expect((await db.task.findUniqueOrThrow({ where: { id: unknown.id } })).cleanupState).toBe('unknown');
    expect(killed).toEqual(['known-id']);
  });
  it('keeps eligibility after more than 100 unrelated newer checks', async () => {
    const a = await user(); const harness = await library.create(a, 'Stable', '');
    const saved = await library.saveRecipe(a, harness.id, harness.currentRevisionId!, 'Stable', recipe);
    await db.fmSettings.create({ data: { userId: a, model: knownModel, ciphertext: Buffer.from([1]), nonce: Buffer.from([1]), tag: Buffer.from([1]) } });
    const asset = { identityKind: 'operator-observed-build-v1' as const, expectedTemplateId: 'template',
      expectedBuildId: '00000000-0000-4000-8000-000000000000', selector: 'template:build-00000000-0000-4000-8000-000000000000',
      operatorAssetRevision: 'r1', cliVersion: '2.1.296', profileSchemaVersion: 1 as const,
      launcherSha256: 'a'.repeat(64), configuratorSha256: 'b'.repeat(64), helperSha256: helperDigest(), imageDigest: null };
    const folder = mkdtempSync(join(tmpdir(), 'manus-asset-'));
    const prior = process.env.HARNESS_RUNTIME_ASSET_FILE;
    try {
      const file = join(folder, 'asset.json'); writeFileSync(file, JSON.stringify(asset)); process.env.HARNESS_RUNTIME_ASSET_FILE = file;
      const fingerprint = preparationFingerprint({ harnessId: harness.id, recipe, sourceDigest: null, entries: [], asset, modelId: knownModel });
      await db.harnessValidation.create({ data: { userId: a, harnessRevisionId: saved.id, kind: 'preparation', fingerprint,
        expectedConfig: {}, status: 'succeeded', cleanupState: 'confirmed', deadlineAt: new Date() } });
      for (let index = 0; index < 101; index++) await db.harnessValidation.create({ data: { userId: a, harnessRevisionId: saved.id,
        kind: 'syntax', fingerprint: `newer-${index}`, expectedConfig: {}, status: 'failed', deadlineAt: new Date() } });
      const row = (await library.list(a)).harnesses.find((item) => item.id === harness.id);
      expect(row?.preparation.eligible).toBe(true);
    } finally {
      if (prior === undefined) delete process.env.HARNESS_RUNTIME_ASSET_FILE;
      else process.env.HARNESS_RUNTIME_ASSET_FILE = prior;
      rmSync(folder, { recursive: true, force: true });
    }
  });
  it('bounds multibyte logs and prevents stale progress after a terminal append', async () => {
    const a = await user(); const harness = await library.create(a, 'Log', '');
    const job = await db.harnessValidation.create({ data: { userId: a, harnessRevisionId: harness.currentRevisionId!, kind: 'syntax',
      fingerprint: 'log', expectedConfig: {}, status: 'running', deadlineAt: new Date(Date.now() + 60000) } });
    const runner = service as unknown as { append(id: string, log: string, step: number, exitCode: number | null, truncated?: boolean): Promise<void> };
    await runner.append(job.id, 'я'.repeat(100000), 1, null);
    const first = await db.harnessValidation.findUniqueOrThrow({ where: { id: job.id } });
    expect(Buffer.byteLength(JSON.stringify(first.log))).toBeLessThanOrEqual(262144);
    expect(first.logTruncated).toBe(true);
    await runner.append(job.id, 'final', 2, 0, true);
    await runner.append(job.id, 'late progress', 1, null);
    const final = await db.harnessValidation.findUniqueOrThrow({ where: { id: job.id } });
    expect(final.exitCode).toBe(0);
    expect(final.logCursor).toBe(first.logCursor);
    expect(final.log).toEqual(first.log);
    expect(final.logTruncated).toBe(true);
  });
});
