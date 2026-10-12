import { describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { FmSettingsService } from '../services/fm-settings.js';
import { testProbeSnapshot, testRuntimeAsset, testRuntimeConfig } from './personal-runtime-fixture.js';

describe.skipIf(process.env.RUN_DB_TESTS !== '1')('S1 HTTP wiring through createApp and real PostgreSQL', () => {
  it('loads the owned library and runs CRUD/default routes through the application registration', async () => {
    const { createApp } = await import('../app.js');
    const { config } = await import('../config.js');
    const { prisma } = await import('@manusru/db');
    const app = await createApp({ mode: 'live', sandboxFactory: { create: async () => { throw new Error('No sandbox needed'); } },
      testPreparation: { config: testRuntimeConfig, assetControl: {
        getTags: async () => [{ tag: `build-${testRuntimeAsset.expectedBuildId}`, buildId: testRuntimeAsset.expectedBuildId }],
        getBuildStatus: async () => ({ templateID: testRuntimeAsset.expectedTemplateId,
          buildID: testRuntimeAsset.expectedBuildId, status: 'ready' }),
      } } });
    const email = `s1-http-${randomUUID()}@example.test`;
    try {
      const registered = await app.inject({ method: 'POST', url: '/api/auth/register',
        headers: { origin: 'http://localhost:3210' },
        payload: { email, name: 'S1 HTTP', password: 'LocalTestPassword!42' } });
      expect(registered.statusCode).toBe(201);
      const cookie = String(registered.headers['set-cookie']).split(';')[0];
      const headers = { cookie, origin: 'http://localhost:3210' };
      const initial = await app.inject({ method: 'GET', url: '/api/harnesses', headers });
      expect(initial.statusCode).toBe(200);
      expect(initial.json().harnesses).toHaveLength(1);
      const base = initial.json().harnesses[0];
      const created = await app.inject({ method: 'POST', url: '/api/harnesses', headers,
        payload: { name: 'Свой', instructions: 'Создай CSV' } });
      expect(created.statusCode).toBe(201);
      const own = created.json();
      const preflight = await app.inject({ method: 'OPTIONS', url: `/api/harnesses/${own.id}`, headers: {
        origin: config.CORS_ORIGINS[0], 'access-control-request-method': 'PATCH',
        'access-control-request-headers': 'content-type',
      } });
      expect(preflight.statusCode).toBe(204);
      expect(preflight.headers['access-control-allow-origin']).toBe(config.CORS_ORIGINS[0]);
      expect(String(preflight.headers['access-control-allow-methods'])).toContain('PATCH');
      const edited = await app.inject({ method: 'PATCH', url: `/api/harnesses/${own.id}`, headers,
        payload: { name: 'Новое имя', instructions: 'Создай CSV', expectedRevisionId: own.currentRevisionId, expectedName: 'Свой' } });
      expect(edited.statusCode).toBe(200);
      expect(edited.json().currentRevisionId).toBe(own.currentRevisionId);
      const preference = await app.inject({ method: 'GET', url: '/api/runtime-preferences', headers });
      expect(preference.statusCode).toBe(200);
      expect(preference.json().harnessId).toBe(base.id);
      const account = await prisma.user.findUniqueOrThrow({ where: { email } });
      await new FmSettingsService(prisma, config.FM_ENCRYPTION_KEY).put(account.id, 'http-test-key', 'MiniMaxAI/MiniMax-M2.5');
      const credential = await prisma.fmSettings.findUniqueOrThrow({ where: { userId: account.id } });
      const checkId = randomUUID();
      const checkTask = await prisma.task.create({ data: { userId: account.id, purpose: 'runtime_validation',
        inputText: 'test probe', status: 'completed', cleanupState: 'confirmed', executionSnapshot: testProbeSnapshot(checkId, 1,
          credential.configurationGeneration, credential.model) } });
      const check = await prisma.personalRuntimeValidation.create({ data: { userId: account.id,
        id: checkId, runtimeId: 'claude', taskId: checkTask.id, settingsVersion: 1,
        configurationGeneration: credential.configurationGeneration, modelId: credential.model,
        status: 'succeeded', checkedAt: new Date() } });
      await prisma.userRuntimeSetting.upsert({ where: { userId_runtimeId: { userId: account.id, runtimeId: 'claude' } },
        create: { userId: account.id, runtimeId: 'claude', defaultHarnessId: base.id, latestCheckId: check.id },
        update: { latestCheckId: check.id } });
      const changed = await app.inject({ method: 'PUT', url: '/api/runtime-preferences', headers,
        payload: { runtimeId: 'claude', harnessId: own.id, expectedVersion: preference.json().version } });
      expect(changed.statusCode).toBe(200);
      expect(changed.json().harnessId).toBe(own.id);
      const deleted = await app.inject({ method: 'DELETE', url: `/api/harnesses/${base.id}`, headers,
        payload: { expectedRevisionId: base.currentRevision.id, expectedName: base.name } });
      expect(deleted.statusCode).toBe(204);
      const final = await app.inject({ method: 'GET', url: '/api/harnesses', headers });
      expect(final.statusCode).toBe(200);
      expect(final.json().harnesses.map((h: { id: string }) => h.id)).toEqual([own.id]);
    } finally {
      await app.close();
      const user = await prisma.user.findUnique({ where: { email } });
      if (user) {
        await prisma.task.deleteMany({ where: { userId: user.id } });
        await prisma.user.delete({ where: { id: user.id } });
      }
    }
  });
});
