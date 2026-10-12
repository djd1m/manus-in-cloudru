import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@manusru/db';
import { HarnessLibrary, HarnessConflict, HarnessMissing } from '../services/harness-library.js';
import { createSelectedTask } from '../services/harness-selection.js';

const db = new PrismaClient();
const library = new HarnessLibrary(db);
const users: string[] = [];
async function user() {
  const created = await db.user.create({ data: { email: `${randomUUID()}@example.test`, name: 'S1 library test' } });
  users.push(created.id); return created.id;
}
describe.skipIf(process.env.RUN_DB_TESTS !== '1')('S1 library with real PostgreSQL', () => {
  beforeAll(async () => { await db.$connect(); });
  afterAll(async () => {
    await db.task.deleteMany({ where: { userId: { in: users } } });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await db.$disconnect();
  });
  it('serializes edit against edit and task submit against delete', async () => {
    const id = await user();
    const h = await library.create(id, 'Ревизия', 'Один');
    const edits = await Promise.allSettled([
      library.edit(id, h.id, h.currentRevisionId!, 'Ревизия', 'Ревизия', 'Два'),
      library.edit(id, h.id, h.currentRevisionId!, 'Ревизия', 'Ревизия', 'Три'),
    ]);
    expect(edits.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(edits.filter((r) => r.status === 'rejected')).toHaveLength(1);
    const current = (await library.list(id)).harnesses.find((item) => item.id === h.id)!;
    const submit = () => createSelectedTask(db, { userId: id, text: 'Тест', template: null, executionMode: 'demo',
      selection: { runtimeId: 'claude', harnessRevisionId: current.currentRevision.id }, templateReference: 'alias', modelId: 'MiniMaxAI/MiniMax-M2.5' });
    const editRace = await Promise.allSettled([submit(), library.edit(id, h.id, current.currentRevision.id, 'Ревизия', 'Ревизия', 'Четыре')]);
    if (editRace[0].status === 'fulfilled') expect(editRace[0].value.snapshot.instructions).toBe(current.currentRevision.instructions);
    else expect(editRace[0].reason).toBeInstanceOf(HarnessConflict);
    expect(editRace[1].status).toBe('fulfilled');
    const afterEdit = (await library.list(id)).harnesses.find((item) => item.id === h.id)!;
    const latestSubmit = () => createSelectedTask(db, { userId: id, text: 'Тест', template: null, executionMode: 'demo',
      selection: { runtimeId: 'claude', harnessRevisionId: afterEdit.currentRevision.id }, templateReference: 'alias', modelId: 'MiniMaxAI/MiniMax-M2.5' });
    const race = await Promise.allSettled([latestSubmit(), library.remove(id, h.id, afterEdit.currentRevision.id, afterEdit.name)]);
    if (race[0].status === 'fulfilled') expect(race[0].value.snapshot.instructions).toBe(afterEdit.currentRevision.instructions);
    else expect(race[0].reason).toBeInstanceOf(HarnessConflict);
    expect(race[1].status).toBe('fulfilled');
    await expect(latestSubmit()).rejects.toBeInstanceOf(HarnessConflict);
  });
  it('enforces owner predicates on edit, delete and default writes', async () => {
    const a = await user(); const b = await user();
    const h = await library.create(a, 'Чужой', 'Секрет пользователя A');
    expect((await library.list(b)).harnesses.some((item) => item.id === h.id)).toBe(false);
    await expect(library.edit(b, h.id, h.currentRevisionId!, 'Чужой', 'X', 'Y')).rejects.toBeInstanceOf(HarnessMissing);
    await expect(library.remove(b, h.id, h.currentRevisionId!, 'Чужой')).rejects.toBeInstanceOf(HarnessMissing);
    const prefs = await library.list(b);
    await expect(library.setDefault(b, h.id, prefs.preference.version)).rejects.toBeInstanceOf(HarnessConflict);
  });
  it('renames identity without changing revision or invalidating an open selection', async () => {
    const id = await user();
    const h = await library.create(id, 'Старое имя', 'Те же инструкции');
    const renamed = await library.edit(id, h.id, h.currentRevisionId!, 'Старое имя', 'Новое имя', 'Те же инструкции');
    expect(renamed.currentRevisionId).toBe(h.currentRevisionId);
    expect(await db.harnessRevision.count({ where: { harnessId: h.id } })).toBe(1);
    const task = await createSelectedTask(db, { userId: id, text: 'Тест', template: null, executionMode: 'demo',
      selection: { runtimeId: 'claude', harnessRevisionId: h.currentRevisionId! }, templateReference: 'alias', modelId: 'MiniMaxAI/MiniMax-M2.5' });
    expect(task.snapshot.harnessName).toBe('Новое имя');
    expect(task.snapshot.instructions).toBe('Те же инструкции');
    expect(task.snapshot.harnessRevisionId).toBe(h.currentRevisionId);
    await expect(library.edit(id, h.id, h.currentRevisionId!, 'Старое имя', 'Чужое изменение', 'Те же инструкции')).rejects.toBeInstanceOf(HarnessConflict);
    await expect(library.remove(id, h.id, h.currentRevisionId!, 'Старое имя')).rejects.toBeInstanceOf(HarnessConflict);
    expect((await library.list(id)).harnesses.some((item) => item.id === h.id)).toBe(true);
  });
});
