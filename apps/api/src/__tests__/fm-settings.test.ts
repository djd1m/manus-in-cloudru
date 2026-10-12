import { describe, it, expect, vi } from 'vitest';
import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import { FmSettingsService } from '../services/fm-settings.js';
import { fmSettingsRoutes } from '../routes/fm-settings.js';
import { authPlugin } from '../plugins/auth.js';
import { createAuthHeaders, createMockLucia } from './test-helpers.js';

const USER_A = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
const USER_B = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';

function fixture() {
  const rows = new Map<string, any>();
  const prisma = { fmSettings: {
    findUnique: vi.fn(async ({ where }: { where: { userId: string } }) => rows.get(where.userId) ?? null),
    upsert: vi.fn(async ({ where, create, update }: any) => {
      const row = { ...(rows.get(where.userId) ? { ...rows.get(where.userId), ...update } : create), updatedAt: new Date() };
      rows.set(where.userId, row);
      return row;
    }),
    update: vi.fn(async ({ where, data }: any) => {
      const row = rows.get(where.userId);
      if (!row) throw { code: 'P2025' };
      Object.assign(row, data, { updatedAt: new Date() });
      return row;
    }),
    deleteMany: vi.fn(async ({ where }: any) => { rows.delete(where.userId); }),
  } };
  Object.assign(prisma, { $queryRaw: vi.fn(async () => [{ id: USER_A }]),
    $transaction: vi.fn(async (fn: (tx: typeof prisma) => Promise<unknown>) => fn(prisma)) });
  return { rows, prisma, service: new FmSettingsService(prisma as never, '33'.repeat(32)) };
}

describe('FM settings', () => {
  it('saves per-user encrypted keys, keeps key on model-only update, and deletes it', async () => {
    const { rows, service } = fixture();
    await service.put(USER_A, 'secret-a', 'MiniMaxAI/MiniMax-M3');
    const generation = rows.get(USER_A).configurationGeneration;
    await service.put(USER_A, 'secret-a', 'MiniMaxAI/MiniMax-M3');
    expect(rows.get(USER_A).configurationGeneration).not.toBe(generation);
    const replacementGeneration = rows.get(USER_A).configurationGeneration;
    await service.put(USER_A, undefined, 'MiniMaxAI/MiniMax-M3');
    expect(rows.get(USER_A).configurationGeneration).toBe(replacementGeneration);
    expect(JSON.stringify(rows.get(USER_A))).not.toContain('secret-a');
    expect(await service.resolveForTask(USER_A)).toEqual({ apiKey: 'secret-a', model: 'MiniMaxAI/MiniMax-M3' });
    expect(await service.resolveForTask(USER_B)).toBeNull();
    await service.put(USER_A, undefined, 'another/model');
    expect(rows.get(USER_A).configurationGeneration).not.toBe(generation);
    expect(await service.resolveForTask(USER_A)).toEqual({ apiKey: 'secret-a', model: 'another/model' });
    await service.delete(USER_A);
    expect(await service.resolveForTask(USER_A)).toBeNull();
  });

  it('maps a delete between model-only read and update to FM_KEY_REQUIRED', async () => {
    const { prisma, service } = fixture();
    await service.put(USER_A, 'secret-a', 'model-a');
    prisma.fmSettings.update.mockImplementationOnce(async () => { throw { code: 'P2025' }; });
    await expect(service.put(USER_A, undefined, 'model-b')).rejects.toThrow('FM_KEY_REQUIRED');
  });

  it('requires auth, isolates users, and never returns the key from HTTP', async () => {
    const { service } = fixture();
    const lucia = createMockLucia();
    const app = Fastify({ logger: false });
    await app.register(cookie, { secret: 'test-session-secret-must-be-at-least-32-chars!!' });
    await app.register(authPlugin, { lucia: lucia as never, allowedOrigins: ['http://localhost:3210'] });
    await app.register(fmSettingsRoutes, { prefix: '/api/settings/fm', fmSettings: service });
    await app.ready();
    try {
      const cookieA = createAuthHeaders(lucia, USER_A);
      const cookieB = createAuthHeaders(lucia, USER_B);
      expect((await app.inject({ method: 'GET', url: '/api/settings/fm' })).statusCode).toBe(401);
      const saved = await app.inject({ method: 'PUT', url: '/api/settings/fm', headers: { cookie: cookieA, origin: 'http://localhost:3210' }, payload: { apiKey: 'secret-a', model: 'MiniMaxAI/MiniMax-M3' } });
      expect(saved.statusCode).toBe(200);
      expect(saved.body).not.toContain('secret-a');
      expect(saved.json()).toMatchObject({ configured: true, model: 'MiniMaxAI/MiniMax-M3' });
      expect((await app.inject({ method: 'GET', url: '/api/settings/fm', headers: { cookie: cookieB } })).json()).toMatchObject({ configured: false });
      expect((await app.inject({ method: 'PUT', url: '/api/settings/fm', headers: { cookie: cookieA, origin: 'https://attacker.example' }, payload: { model: 'model' } })).statusCode).toBe(403);
      expect((await app.inject({ method: 'DELETE', url: '/api/settings/fm', headers: { cookie: cookieA, origin: 'http://localhost:3210' } })).json()).toMatchObject({ configured: false });
    } finally { await app.close(); }
  });
});
