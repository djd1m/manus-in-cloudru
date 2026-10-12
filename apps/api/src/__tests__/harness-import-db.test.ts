import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@manusru/db';
import { HarnessImportService, PreviewExpired } from '../services/harness-import.js';
import { inspectSourceFiles } from '../services/harness-archive.js';
import { decodeSourceBundle, SourceInputError } from '../services/harness-archive.js';
import { HarnessLibrary, HarnessConflict, HarnessMissing } from '../services/harness-library.js';
import { createSelectedTask } from '../services/harness-selection.js';
import { TaskRepository } from '../services/task-repository.js';
import { executeTask } from '../services/execute-task.js';
import { WsManager } from '../services/ws-manager.js';
import type { SandboxManager, FmRuntimeCredential } from '@manusru/sandbox';

const db = new PrismaClient();
const service = new HarnessImportService(db);
const library = new HarnessLibrary(db);
const users: string[] = [];
async function user() { const value = await db.user.create({ data: { email: `${randomUUID()}@example.test`, name: 'S2 import test' } }); users.push(value.id); return value.id; }
const passive = () => inspectSourceFiles([{ path: 'SKILL.md', bytes: Buffer.from('Read references/marker.md') }, { path: 'references/marker.md', bytes: Buffer.from('fixture-S2-unique') }]);
const input = (inspected = passive()) => ({ kind: 'upload' as const, ref: 'fixture.zip', proposedName: 'Fixture', inspected, transportDigest: 'a'.repeat(64) });
const submit = (userId: string, revisionId: string) => createSelectedTask(db, { userId, text: 'Use source', template: null, executionMode: 'demo', selection: { runtimeId: 'claude', harnessRevisionId: revisionId }, templateReference: 'alias', modelId: 'MiniMaxAI/MiniMax-M2.5' });

describe.skipIf(process.env.RUN_DB_TESTS !== '1')('S2 owned immutable imports on PostgreSQL', () => {
  beforeAll(async () => { await db.$connect(); });
  afterAll(async () => { await db.task.deleteMany({ where: { userId: { in: users } } }); await db.user.deleteMany({ where: { id: { in: users } } }); await db.$disconnect(); });
  it('owns previews, confirms idempotently and pins v2 task content through overlay edits', async () => {
    const a = await user(); const b = await user(); const source = passive();
    const preview = await service.create(a, input(source));
    await expect(service.get(b, preview.id)).rejects.toBeInstanceOf(HarnessMissing);
    await expect(service.confirm(b, preview.id, { expectedContentDigest: source.contentDigest })).rejects.toBeInstanceOf(HarnessMissing);
    const confirm = () => service.confirm(a, preview.id, { expectedContentDigest: source.contentDigest });
    const [first, second] = await Promise.all([confirm(), confirm()]);
    expect(second).toEqual(first);
    await expect(service.confirm(a, preview.id, { expectedContentDigest: source.contentDigest, displayName: 'Other' })).rejects.toBeInstanceOf(HarnessConflict);
    const before = await submit(a, first.revisionId);
    expect(before.snapshot.schemaVersion).toBe(2);
    if (before.snapshot.schemaVersion === 2) expect(before.snapshot.contentDigest).toBe(source.contentDigest);
    const edited = await library.edit(a, first.harnessId, first.revisionId, 'Fixture', 'Fixture', 'Overlay');
    const current = await db.harnessRevision.findUniqueOrThrow({ where: { id: edited.currentRevisionId! } });
    expect(current.sourceId).not.toBeNull();
    expect((await db.task.findUniqueOrThrow({ where: { id: before.task.id } })).executionSnapshot).toMatchObject({ instructions: '', contentDigest: source.contentDigest });
  });
  it('rejects replacement after a rename and blocks executable sources through selection/default', async () => {
    const id = await user(); const target = await library.create(id, 'Old', 'Overlay');
    const source = passive();
    const preview = await service.create(id, { ...input(source), targetHarnessId: target.id, expectedRevisionId: target.currentRevisionId!, expectedName: 'Old' });
    await library.edit(id, target.id, target.currentRevisionId!, 'Old', 'Renamed', 'Overlay');
    await expect(service.confirm(id, preview.id, { expectedContentDigest: source.contentDigest })).rejects.toBeInstanceOf(HarnessConflict);
    const executable = inspectSourceFiles([{ path: 'SKILL.md', bytes: Buffer.from('Read') }, { path: 'scripts/run.sh', bytes: Buffer.from('echo hi') }]);
    const execPreview = await service.create(id, input(executable));
    const result = await service.confirm(id, execPreview.id, { expectedContentDigest: executable.contentDigest });
    await expect(submit(id, result.revisionId)).rejects.toBeInstanceOf(HarnessConflict);
    const preference = (await library.list(id)).preference;
    await expect(library.setDefault(id, result.harnessId, preference.version)).rejects.toBeInstanceOf(HarnessConflict);
  });
  it('expires unconfirmed previews without writes but permits exact confirmed retry after expiry', async () => {
    const id = await user(); const inspected = passive();
    const expired = await service.create(id, input(inspected));
    await db.harnessImportPreview.update({ where: { id: expired.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const before = await db.harnessRevision.count({ where: { harness: { userId: id } } });
    await expect(service.get(id, expired.id)).rejects.toBeInstanceOf(PreviewExpired);
    await expect(service.confirm(id, expired.id, { expectedContentDigest: inspected.contentDigest })).rejects.toBeInstanceOf(PreviewExpired);
    expect(await db.harnessRevision.count({ where: { harness: { userId: id } } })).toBe(before);
    const valid = await service.create(id, input(inspected));
    const result = await service.confirm(id, valid.id, { expectedContentDigest: inspected.contentDigest, displayName: 'Chosen', selectedSourceEntries: ['SKILL.md'] });
    expect((await service.get(id, valid.id)).confirmedSelection).toEqual({ displayName: 'Chosen', selectedSourceEntries: ['SKILL.md'] });
    await db.harnessImportPreview.update({ where: { id: valid.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await service.confirm(id, valid.id, { expectedContentDigest: inspected.contentDigest, displayName: 'Chosen', selectedSourceEntries: ['SKILL.md'] })).toEqual(result);
    await expect(service.confirm(id, valid.id, { expectedContentDigest: inspected.contentDigest, displayName: 'Different', selectedSourceEntries: ['SKILL.md'] })).rejects.toBeInstanceOf(HarnessConflict);
  });
  it('rejects digest and entry mismatches before any revision and preserves overlay on replacement', async () => {
    const id = await user(); const initial = await library.create(id, 'Original', 'User overlay');
    const inspected = passive();
    const preview = await service.create(id, { ...input(inspected), targetHarnessId: initial.id, expectedRevisionId: initial.currentRevisionId!, expectedName: 'Original' });
    const count = await db.harnessRevision.count({ where: { harnessId: initial.id } });
    await expect(service.confirm(id, preview.id, { expectedContentDigest: '0'.repeat(64), selectedSourceEntries: ['SKILL.md'] })).rejects.toBeInstanceOf(HarnessConflict);
    await expect(service.confirm(id, preview.id, { expectedContentDigest: inspected.contentDigest, selectedSourceEntries: ['missing.md'] })).rejects.toThrow();
    expect(await db.harnessRevision.count({ where: { harnessId: initial.id } })).toBe(count);
    const previousTask = await submit(id, initial.currentRevisionId!);
    const result = await service.confirm(id, preview.id, { expectedContentDigest: inspected.contentDigest, selectedSourceEntries: ['SKILL.md'] });
    const revision = await db.harnessRevision.findUniqueOrThrow({ where: { id: result.revisionId } });
    expect(revision.instructions).toBe('User overlay');
    expect(revision.sourceId).not.toBeNull();
    expect((await db.task.findUniqueOrThrow({ where: { id: previousTask.task.id } })).executionSnapshot).toMatchObject({ harnessRevisionId: initial.currentRevisionId });
  });
  it('reclaims expired unreferenced bytes but retains a source referenced by a revision', async () => {
    const id = await user();
    const first = await service.create(id, input());
    const second = await service.create(id, input());
    const used = await service.confirm(id, second.id, { expectedContentDigest: second.source.contentDigest });
    const firstRow = await db.harnessImportPreview.findUniqueOrThrow({ where: { id: first.id } });
    const secondRow = await db.harnessImportPreview.findUniqueOrThrow({ where: { id: second.id } });
    await db.harnessImportPreview.update({ where: { id: first.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await service.create(id, input());
    expect(await db.harnessSource.findUnique({ where: { id: firstRow.sourceId } })).toBeNull();
    expect(await db.harnessSource.findUnique({ where: { id: secondRow.sourceId } })).not.toBeNull();
    expect((await db.harnessRevision.findUniqueOrThrow({ where: { id: used.revisionId } })).sourceId).toBe(secondRow.sourceId);
  });
  it('admits five live previews and serializes concurrent sixth refusal', async () => {
    const id = await user();
    const attempts = await Promise.allSettled(Array.from({ length: 6 }, () => service.create(id, input())));
    expect(attempts.filter((result) => result.status === 'fulfilled')).toHaveLength(5);
    const refused = attempts.filter((result): result is PromiseRejectedResult => result.status === 'rejected');
    expect(refused).toHaveLength(1);
    expect(refused[0].reason).toBeInstanceOf(SourceInputError);
    expect((refused[0].reason as SourceInputError).status).toBe(429);
    expect(await db.harnessImportPreview.count({ where: { userId: id, confirmedHarnessId: null } })).toBe(5);
    expect(await db.harnessSource.count({ where: { userId: id } })).toBe(5);
  });
  it('keeps an old imported v2 task bound to its original source after replacement', async () => {
    const id = await user();
    const first = inspectSourceFiles([{ path: 'SKILL.md', bytes: Buffer.from('Read references/marker.md') }, { path: 'references/marker.md', bytes: Buffer.from('before-replacement') }]);
    const second = inspectSourceFiles([{ path: 'SKILL.md', bytes: Buffer.from('Read references/marker.md') }, { path: 'references/marker.md', bytes: Buffer.from('after-replacement') }]);
    const original = await service.create(id, input(first));
    const confirmed = await service.confirm(id, original.id, { expectedContentDigest: first.contentDigest });
    const oldTask = await submit(id, confirmed.revisionId);
    if (oldTask.snapshot.schemaVersion !== 2) throw new Error('Expected imported v2 task');
    const replacement = await service.create(id, { ...input(second), targetHarnessId: confirmed.harnessId, expectedRevisionId: confirmed.revisionId, expectedName: 'Fixture' });
    const replaced = await service.confirm(id, replacement.id, { expectedContentDigest: second.contentDigest });
    const repository = new TaskRepository(db);
    const oldBytes = await repository.loadSelectedSource(oldTask.task.id, oldTask.snapshot);
    expect(decodeSourceBundle(Buffer.from(oldBytes), first.contentDigest).files.find((file) => file.path === 'references/marker.md')?.bytes.toString()).toBe('before-replacement');
    const newTask = await submit(id, replaced.revisionId);
    if (newTask.snapshot.schemaVersion !== 2) throw new Error('Expected replacement v2 task');
    const newBytes = await repository.loadSelectedSource(newTask.task.id, newTask.snapshot);
    expect(decodeSourceBundle(Buffer.from(newBytes), second.contentDigest).files.find((file) => file.path === 'references/marker.md')?.bytes.toString()).toBe('after-replacement');
    expect((await db.task.findUniqueOrThrow({ where: { id: oldTask.task.id } })).executionSnapshot).toMatchObject({ sourceId: oldTask.snapshot.sourceId, contentDigest: first.contentDigest });
  });
  it('rejects missing, corrupt-digest and foreign sources before sandbox allocation', async () => {
    const owner = await user(); const other = await user();
    const ownedPreview = await service.create(owner, input());
    const owned = await service.confirm(owner, ownedPreview.id, { expectedContentDigest: ownedPreview.source.contentDigest });
    const selected = await submit(owner, owned.revisionId);
    if (selected.snapshot.schemaVersion !== 2) throw new Error('Expected imported v2 task');
    const foreignPreview = await service.create(other, input());
    const foreign = await service.confirm(other, foreignPreview.id, { expectedContentDigest: foreignPreview.source.contentDigest });
    const foreignRevision = await db.harnessRevision.findUniqueOrThrow({ where: { id: foreign.revisionId } });
    const repository = new TaskRepository(db);
    const invalid = [
      { ...selected.snapshot, sourceId: randomUUID() },
      { ...selected.snapshot, contentDigest: '0'.repeat(64) },
      { ...selected.snapshot, sourceId: foreignRevision.sourceId! },
    ];
    for (const snapshot of invalid) {
      await expect(repository.loadSelectedSource(selected.task.id, snapshot)).rejects.toThrow('Selected source unavailable');
      const next = await submit(owner, owned.revisionId);
      let allocations = 0;
      const sandbox = { createAndExecute: async function* () { allocations++; } } as unknown as SandboxManager;
      const logger = { info() {}, error() {}, debug() {}, warn() {} };
      const ws = new WsManager(logger);
      await executeTask(next.task.id, 'Use source', null, sandbox, repository, ws, logger, {} as FmRuntimeCredential, snapshot);
      expect(allocations).toBe(0);
      expect((await db.task.findUniqueOrThrow({ where: { id: next.task.id } })).status).toBe('failed');
    }
  });
});
