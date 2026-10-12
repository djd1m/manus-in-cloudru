import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildTaskRecord, createAuthHeaders, createTestApp } from './test-helpers.js';

vi.mock('../services/execute-task.js', () => ({ executeTask: vi.fn(async () => undefined) }));

describe('private runtime task HTTP boundary', () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;
  beforeEach(async () => { ctx = await createTestApp(); });
  afterEach(async () => { await ctx.teardown(); });

  it('hides an owned internal task from normal list, detail, artifact, interrupt and cleanup', async () => {
    const owner = '11111111-2222-4333-8444-555555555555';
    const cookie = createAuthHeaders(ctx.lucia, owner);
    const task = ctx.taskRepo._seed(buildTaskRecord({ userId: owner, purpose: 'runtime_validation', status: 'completed',
      artifacts: [{ path: 'runtime-check.txt', size: 3 }] }));
    const list = await ctx.app.inject({ method: 'GET', url: '/api/tasks', headers: { cookie } });
    expect(list.json().tasks).toHaveLength(0);
    for (const [method, url] of [
      ['GET', `/api/tasks/${task.id}`], ['GET', `/api/tasks/${task.id}/artifacts/0`],
      ['POST', `/api/tasks/${task.id}/interrupt`], ['POST', `/api/tasks/${task.id}/retry-cleanup`],
      ['DELETE', `/api/tasks/${task.id}`],
    ] as const) {
      const response = await ctx.app.inject({ method, url, headers: { cookie } });
      expect(response.statusCode).toBe(404);
    }
  });

  it('ignores a client supplied internal purpose and creates an ordinary user task', async () => {
    const owner = '11111111-2222-4333-8444-555555555555';
    const cookie = createAuthHeaders(ctx.lucia, owner);
    const response = await ctx.app.inject({ method: 'POST', url: '/api/tasks', headers: { cookie },
      payload: { text: 'normal task', purpose: 'runtime_validation' } });
    expect(response.statusCode).toBe(201);
    expect(ctx.taskRepo._tasks.get(response.json().taskId)?.purpose).toBe('user');
  });
});
