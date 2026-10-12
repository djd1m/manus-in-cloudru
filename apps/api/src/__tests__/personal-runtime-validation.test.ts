import { describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { invalidateCurrentCredentialCheck, requirePersonalReady, RuntimeUnavailable } from '../services/runtime-admission.js';
import { testProbeSnapshot, testRuntimeAsset, testRuntimeConfig } from './personal-runtime-fixture.js';

describe.skipIf(process.env.RUN_DB_TESTS !== '1')('personal runtime routes through real app registration', () => {
  it('keeps internal tasks private and refuses purpose spoofing and foreign validation lookup', async () => {
    const { createApp } = await import('../app.js');
    const { prisma } = await import('@manusru/db');
    const app = await createApp({ mode: 'demo' });
    const emails = [`s4a-a-${randomUUID()}@test.example`, `s4a-b-${randomUUID()}@test.example`];
    const register = async (email: string) => {
      const response = await app.inject({ method: 'POST', url: '/api/auth/register',
        headers: { origin: 'http://localhost:3210' },
        payload: { email, name: 'S4a API', password: 'LocalTestPassword!42' } });
      expect(response.statusCode).toBe(201);
      return { cookie: String(response.headers['set-cookie']).split(';')[0], origin: 'http://localhost:3210' };
    };
    try {
      const a = await register(emails[0]!);
      const b = await register(emails[1]!);
      const own = await prisma.user.findUniqueOrThrow({ where: { email: emails[0]! } });
      expect((await app.inject({ method: 'GET', url: '/api/runtime-settings' })).statusCode).toBe(401);
      const initial = await app.inject({ method: 'GET', url: '/api/runtime-settings', headers: a });
      expect(initial.statusCode).toBe(200);
      expect(initial.json().runtimes[0]).toMatchObject({ runtimeId: 'claude', enabled: true, ready: false, latestCheck: null });
      const saved = await app.inject({ method: 'PUT', url: '/api/settings/fm', headers: a,
        payload: { apiKey: 'local-test-only', model: 'MiniMaxAI/MiniMax-M2.5' } });
      expect(saved.statusCode).toBe(200);
      const fm = await prisma.fmSettings.findUniqueOrThrow({ where: { userId: own.id } });
      const checkId = randomUUID();
      const task = await prisma.task.create({ data: { userId: own.id, purpose: 'runtime_validation',
        inputText: 'private internal task', status: 'completed', cleanupState: 'confirmed',
        executionSnapshot: testProbeSnapshot(checkId, 1, fm.configurationGeneration, fm.model) } });
      const check = await prisma.personalRuntimeValidation.create({ data: { id: checkId, userId: own.id, runtimeId: 'claude',
        taskId: task.id, settingsVersion: 1, configurationGeneration: fm.configurationGeneration,
        modelId: fm.model, status: 'succeeded', checkedAt: new Date() } });
      await prisma.userRuntimeSetting.update({ where: { userId_runtimeId: { userId: own.id, runtimeId: 'claude' } },
        data: { latestCheckId: check.id } });
      await invalidateCurrentCredentialCheck(prisma, own.id, { checkId: check.id, settingsVersion: 1,
        configurationGeneration: fm.configurationGeneration });
      const afterRejection = await app.inject({ method: 'GET', url: '/api/runtime-settings', headers: a });
      expect(afterRejection.json().runtimes[0]).toMatchObject({ ready: false,
        latestCheck: { status: 'failed', reason: 'Провайдер явно отклонил текущий ключ' } });
      await expect(prisma.$transaction((tx) => requirePersonalReady(tx, own.id, testRuntimeAsset.selector, testRuntimeConfig))).rejects.toBeInstanceOf(RuntimeUnavailable);
      expect((await app.inject({ method: 'GET', url: `/api/tasks/${task.id}`, headers: a })).statusCode).toBe(404);
      expect((await app.inject({ method: 'GET', url: `/api/tasks/${task.id}/artifacts/0`, headers: a })).statusCode).toBe(404);
      expect((await app.inject({ method: 'GET', url: `/api/runtime-validations/${check.id}`, headers: b })).statusCode).toBe(404);
      const spoof = await app.inject({ method: 'POST', url: '/api/tasks', headers: a,
        payload: { text: 'spoof', purpose: 'runtime_validation' } });
      expect(spoof.statusCode).toBe(409);
      expect(await prisma.task.count({ where: { userId: own.id, purpose: 'runtime_validation' } })).toBe(1);
      expect((await app.inject({ method: 'POST', url: '/api/runtime-validations', headers: a,
        payload: { runtimeId: 'claude', expectedSettingsVersion: 1 } })).statusCode).toBe(409);
      expect((await app.inject({ method: 'PUT', url: '/api/settings/fm', headers: a,
        payload: { model: 'unknown/model' } })).statusCode).toBe(200);
      const unknown = await app.inject({ method: 'GET', url: '/api/runtime-settings', headers: a });
      expect(unknown.json().runtimes[0]).toMatchObject({ available: false, ready: false,
        reason: 'Контекст выбранной модели неизвестен' });
    } finally {
      await app.close();
      const users = await prisma.user.findMany({ where: { email: { in: emails } }, select: { id: true } });
      await prisma.task.deleteMany({ where: { userId: { in: users.map((user) => user.id) } } });
      await prisma.user.deleteMany({ where: { id: { in: users.map((user) => user.id) } } });
    }
  });
});
