import { describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { config as loadDotenv } from 'dotenv';
import { PrismaClient } from '@manusru/db';
import { FmSettingsService } from '../services/fm-settings.js';
import { TaskRepository } from '../services/task-repository.js';

// Runs against the explicitly selected local integration database.
const enabled = process.env['RUN_DB_TESTS'] === '1';
if (enabled && !process.env['DATABASE_URL']) loadDotenv({ path: resolve(process.cwd(), '../../.env'), quiet: true });

describe.skipIf(!enabled)('real PostgreSQL FM and artifact writes', () => {
  it('stores encrypted per-user settings and downloadable binary artifacts across service instances', async () => {
    const prisma = new PrismaClient();
    const userA = randomUUID();
    const userB = randomUUID();
    try {
      await prisma.user.createMany({ data: [
        { id: userA, email: `${userA}@test.example`, name: 'A' },
        { id: userB, email: `${userB}@test.example`, name: 'B' },
      ] });
      const settings = new FmSettingsService(prisma, '44'.repeat(32));
      await settings.put(userA, 'db-secret-a', 'MiniMaxAI/MiniMax-M3');
      const stored = await prisma.fmSettings.findUniqueOrThrow({ where: { userId: userA } });
      expect(Buffer.from(stored.ciphertext).toString()).not.toContain('db-secret-a');
      expect(await settings.resolveForTask(userB)).toBeNull();
      expect(await new FmSettingsService(prisma, '44'.repeat(32)).resolveForTask(userA))
        .toEqual({ apiKey: 'db-secret-a', model: 'MiniMaxAI/MiniMax-M3' });
      const repository = new TaskRepository(prisma);
      const task = await repository.create(userA, 'Тест', null);
      expect(await repository.updateStatus(task.id, 'creating_sandbox')).toBe(true);
      expect(await repository.updateStatus(task.id, 'executing')).toBe(true);
      await repository.persistArtifacts(task.id, [{ path: 'result.bin', size: 3, content: Buffer.from([0, 255, 1]) }]);
      expect(await repository.getArtifact(task.id, 'result.bin'))
        .toEqual(expect.objectContaining({ content: Buffer.from([0, 255, 1]) }));
      expect(await repository.completeWithEvent(task.id, {
        type: 'task_complete', data: { result: 'durable DB result' }, timestamp: Date.now(),
      })).toBe(true);
      expect((await repository.getById(task.id))?.events.at(-1)?.data['result']).toBe('durable DB result');
      expect(await repository.updateStatus(task.id, 'interrupted')).toBe(false);
      await repository.delete(task.id);
      expect(await repository.getArtifact(task.id, 'result.bin')).toBeNull();
    } finally {
      await prisma.user.deleteMany({ where: { id: { in: [userA, userB] } } });
      await prisma.$disconnect();
    }
  });
});
