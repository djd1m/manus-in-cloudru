import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createAuthHeaders, createTestApp, type TestApp } from './test-helpers.js';

const userId = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
const revisionId = '00000000-0000-4000-8000-000000000001';
let ctx: TestApp;
beforeEach(async () => { ctx = await createTestApp(); });
afterEach(async () => { await ctx.teardown(); });

describe('S1 task selection HTTP validation', () => {
  it('preserves unsupported web metadata validation semantics', async () => {
    const cookie = createAuthHeaders(ctx.lucia, userId);
    const res = await ctx.app.inject({ method: 'POST', url: '/api/tasks', headers: { cookie },
      payload: { text: 'Обычная задача', runtimeId: 'codex', harnessRevisionId: revisionId, requiresWeb: true } });
    expect(res.statusCode).toBe(201);
    expect(ctx.taskRepo.createWithSelection).toHaveBeenCalledWith(expect.objectContaining({
      selection: expect.not.objectContaining({ requiresWeb: expect.anything() }),
    }));
  });
  it.each([
    { runtimeId: 'claude' },
    { harnessRevisionId: revisionId },
    { runtimeId: null, harnessRevisionId: null },
    { runtimeId: 'unsupported', harnessRevisionId: revisionId },
  ])('rejects incomplete or unavailable runtime selection %j before repository access', async (selection) => {
    const cookie = createAuthHeaders(ctx.lucia, userId);
    const res = await ctx.app.inject({ method: 'POST', url: '/api/tasks', headers: { cookie }, payload: { text: 'Тест', ...selection } });
    expect(res.statusCode).toBe(400);
    expect(ctx.taskRepo.createWithSelection).not.toHaveBeenCalled();
  });
  it.each(['opencode', 'hermes'])('accepts a complete %s selection and passes its identity to task admission', async (runtimeId) => {
    const cookie = createAuthHeaders(ctx.lucia, userId);
    const res = await ctx.app.inject({ method: 'POST', url: '/api/tasks', headers: { cookie },
      payload: { text: 'Тест', runtimeId, harnessRevisionId: revisionId } });
    expect(res.statusCode).toBe(201);
    expect(ctx.taskRepo.createWithSelection).toHaveBeenCalledWith(expect.objectContaining({
      selection: expect.objectContaining({ runtimeId, harnessRevisionId: revisionId }),
    }));
  });
});
