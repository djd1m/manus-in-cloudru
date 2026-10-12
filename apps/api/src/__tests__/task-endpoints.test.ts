/**
 * HTTP integration tests for task CRUD endpoints.
 *
 * All tests use app.inject() — no real network is started.
 * External dependencies (Lucia auth, TaskRepository, SandboxManager) are
 * replaced by in-memory mocks provided by test-helpers.ts.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  createTestApp,
  createAuthHeaders,
  buildTaskRecord,
  type TestApp,
} from './test-helpers.js';
import { missingPrivateE2bConnectionFields, privateE2bConnectionSchema } from '../e2b-connection-config.js';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const VALID_UUID = '00000000-0000-4000-8000-000000000001';
const USER_ID_A = 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
const USER_ID_B = 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';

const USER_A = {
  id: USER_ID_A,
  email: 'user-a@test.example',
  name: 'Пользователь А',
  plan: 'free',
};

const USER_B = {
  id: USER_ID_B,
  email: 'user-b@test.example',
  name: 'Пользователь Б',
  plan: 'free',
};

// ---------------------------------------------------------------------------
// Test lifecycle
// ---------------------------------------------------------------------------

let ctx: TestApp;

beforeEach(async () => {
  ctx = await createTestApp();
});

afterEach(async () => {
  await ctx.teardown();
});

// ---------------------------------------------------------------------------
// POST /api/tasks
// ---------------------------------------------------------------------------

describe('POST /api/tasks', () => {
  it('returns 201 with taskId and pending status for valid request', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/tasks',
      headers: { cookie },
      payload: { text: 'Написать резюме' },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json<{ taskId: string; status: string; createdAt: string }>();
    expect(body.taskId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(body.status).toBe('pending');
    expect(body.createdAt).toBeDefined();
  });

  it('calls taskRepository.createWithSelection with correct owner, input and runtime reference', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    await ctx.app.inject({
      method: 'POST',
      url: '/api/tasks',
      headers: { cookie },
      payload: { text: 'Написать резюме', template: 'document' },
    });

    expect(ctx.taskRepo.createWithSelection).toHaveBeenCalledWith(expect.objectContaining({
      userId: USER_ID_A, text: 'Написать резюме', template: 'document',
      executionMode: 'live', templateReference: 'test-template',
    }));
  });

  it('returns 201 when template is null (omitted)', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/tasks',
      headers: { cookie },
      payload: { text: 'Задача без шаблона' },
    });

    expect(res.statusCode).toBe(201);
  });

  it('returns 400 when text is missing', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/tasks',
      headers: { cookie },
      payload: {},
    });

    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: string }>().error).toBe('VALIDATION_ERROR');
  });

  it('returns 400 when text is empty string', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/tasks',
      headers: { cookie },
      payload: { text: '' },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: string }>().error).toBe('VALIDATION_ERROR');
  });

  it('returns 400 when text exceeds 10 000 characters', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/tasks',
      headers: { cookie },
      payload: { text: 'а'.repeat(10_001) },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: string }>().error).toBe('VALIDATION_ERROR');
  });

  it('returns 400 when template value is invalid', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/tasks',
      headers: { cookie },
      payload: { text: 'Valid text', template: 'invalid_template' },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: string }>().error).toBe('VALIDATION_ERROR');
  });

  it('returns 401 when request has no session cookie', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/tasks',
      payload: { text: 'Написать резюме' },
    });

    expect(res.statusCode).toBe(401);
    expect(res.json<{ error: string }>().error).toBe('UNAUTHORIZED');
  });

  it('returns 401 when session cookie is invalid', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/tasks',
      headers: { cookie: 'manusru_session=totally-fake-session' },
      payload: { text: 'Написать резюме' },
    });

    expect(res.statusCode).toBe(401);
    expect(res.json<{ error: string }>().error).toBe('UNAUTHORIZED');
  });

  it('returns 429 when rate limit is exceeded', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    // Exhaust the 10-request window
    for (let i = 0; i < 10; i++) {
      await ctx.app.inject({
        method: 'POST',
        url: '/api/tasks',
        headers: { cookie },
        payload: { text: `Задача ${i}` },
      });
    }

    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/tasks',
      headers: { cookie },
      payload: { text: 'Одиннадцатая задача' },
    });

    expect(res.statusCode).toBe(429);
    expect(res.json<{ error: string }>().error).toBe('RATE_LIMIT_EXCEEDED');
    expect(res.headers['retry-after']).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// GET /api/tasks
// ---------------------------------------------------------------------------

describe('GET /api/tasks', () => {
  it('returns 200 with empty tasks array when user has no tasks', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'GET',
      url: '/api/tasks',
      headers: { cookie },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json<{ tasks: unknown[] }>();
    expect(Array.isArray(body.tasks)).toBe(true);
    expect(body.tasks).toHaveLength(0);
  });

  it('returns only tasks belonging to the authenticated user', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    // Seed tasks for user A and user B
    ctx.taskRepo._seed(buildTaskRecord({ id: VALID_UUID, userId: USER_ID_A, text: 'Задача А' }));
    ctx.taskRepo._seed(
      buildTaskRecord({
        id: '00000000-0000-4000-8000-000000000002',
        userId: USER_ID_B,
        text: 'Задача Б',
      }),
    );

    const res = await ctx.app.inject({
      method: 'GET',
      url: '/api/tasks',
      headers: { cookie },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json<{ tasks: Array<{ id: string }> }>();
    expect(body.tasks).toHaveLength(1);
    expect(body.tasks[0]?.id).toBe(VALID_UUID);
  });

  it('returns tasks with required fields', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    ctx.taskRepo._seed(
      buildTaskRecord({
        id: VALID_UUID,
        userId: USER_ID_A,
        text: 'Задача с полями',
        template: 'research',
        status: 'completed',
        completedAt: new Date('2026-01-02T00:00:00.000Z'),
      }),
    );

    const res = await ctx.app.inject({
      method: 'GET',
      url: '/api/tasks',
      headers: { cookie },
    });

    expect(res.statusCode).toBe(200);
    const task = res.json<{ tasks: Array<Record<string, unknown>> }>().tasks[0];
    expect(task).toBeDefined();
    expect(task!['id']).toBe(VALID_UUID);
    expect(task!['text']).toBe('Задача с полями');
    expect(task!['template']).toBe('research');
    expect(task!['status']).toBe('completed');
    expect(task!['createdAt']).toBeDefined();
    expect(task!['completedAt']).toBeDefined();
  });

  it('filters by status when ?status= query param is provided', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    ctx.taskRepo._seed(
      buildTaskRecord({ id: VALID_UUID, userId: USER_ID_A, status: 'completed' }),
    );
    ctx.taskRepo._seed(
      buildTaskRecord({
        id: '00000000-0000-4000-8000-000000000003',
        userId: USER_ID_A,
        status: 'failed',
      }),
    );

    const res = await ctx.app.inject({
      method: 'GET',
      url: '/api/tasks?status=completed',
      headers: { cookie },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json<{ tasks: Array<{ id: string; status: string }> }>();
    expect(body.tasks.every((t) => t.status === 'completed')).toBe(true);
  });

  it('returns 400 for invalid status query param', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'GET',
      url: '/api/tasks?status=invalid_status',
      headers: { cookie },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: string }>().error).toBe('VALIDATION_ERROR');
  });

  it('returns 401 when request has no session cookie', async () => {
    const res = await ctx.app.inject({
      method: 'GET',
      url: '/api/tasks',
    });

    expect(res.statusCode).toBe(401);
    expect(res.json<{ error: string }>().error).toBe('UNAUTHORIZED');
  });
});

// ---------------------------------------------------------------------------
// GET /api/tasks/:id
// ---------------------------------------------------------------------------

describe('GET /api/tasks/:id', () => {
  it('returns 200 with task detail for the task owner', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    ctx.taskRepo._seed(
      buildTaskRecord({
        id: VALID_UUID,
        userId: USER_ID_A,
        text: 'Детали задачи',
        artifacts: [{ path: '/artifacts/out.pdf', size: 1024 }],
      }),
    );

    const res = await ctx.app.inject({
      method: 'GET',
      url: `/api/tasks/${VALID_UUID}`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json<{
      task: {
        id: string;
        text: string;
        artifacts: Array<{ path: string; size: number }>;
      };
      events: unknown[];
    }>();
    expect(body.task.id).toBe(VALID_UUID);
    expect(body.task.text).toBe('Детали задачи');
    expect(body.task.artifacts).toEqual([{ path: '/artifacts/out.pdf', size: 1024 }]);
    expect(Array.isArray(body.events)).toBe(true);
  });

  it('returns 404 for unknown task id', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'GET',
      url: `/api/tasks/${VALID_UUID}`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(404);
    expect(res.json<{ error: string }>().error).toBe('NOT_FOUND');
  });

  it('returns 400 for malformed (non-UUID) task id', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'GET',
      url: '/api/tasks/not-a-uuid',
      headers: { cookie },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: string }>().error).toBe('VALIDATION_ERROR');
  });

  it('returns 403 when the authenticated user does not own the task', async () => {
    // Seed task owned by user B
    ctx.taskRepo._seed(
      buildTaskRecord({ id: VALID_UUID, userId: USER_ID_B, text: 'Чужая задача' }),
    );

    // Request as user A
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    const res = await ctx.app.inject({
      method: 'GET',
      url: `/api/tasks/${VALID_UUID}`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(403);
    expect(res.json<{ error: string }>().error).toBe('FORBIDDEN');
  });

  it('returns 401 when request has no session cookie', async () => {
    const res = await ctx.app.inject({
      method: 'GET',
      url: `/api/tasks/${VALID_UUID}`,
    });

    expect(res.statusCode).toBe(401);
    expect(res.json<{ error: string }>().error).toBe('UNAUTHORIZED');
  });
});

// ---------------------------------------------------------------------------
// DELETE /api/tasks/:id
// ---------------------------------------------------------------------------

describe('DELETE /api/tasks/:id', () => {
  it('rejects pending tasks before the worker can start', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    ctx.taskRepo._seed(buildTaskRecord({ id: VALID_UUID, userId: USER_ID_A, status: 'pending' }));
    const response = await ctx.app.inject({ method: 'DELETE', url: `/api/tasks/${VALID_UUID}`, headers: { cookie } });
    expect(response.statusCode).toBe(409);
    expect(ctx.taskRepo.delete).not.toHaveBeenCalled();
  });

  it('returns 204 when deleting own completed task', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    ctx.taskRepo._seed(
      buildTaskRecord({
        id: VALID_UUID,
        userId: USER_ID_A,
        status: 'completed',
        completedAt: new Date(),
      }),
    );

    const res = await ctx.app.inject({
      method: 'DELETE',
      url: `/api/tasks/${VALID_UUID}`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(204);
    expect(ctx.taskRepo.delete).toHaveBeenCalledWith(VALID_UUID);
  });

  it('returns 204 when deleting own failed task', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    ctx.taskRepo._seed(
      buildTaskRecord({ id: VALID_UUID, userId: USER_ID_A, status: 'failed' }),
    );

    const res = await ctx.app.inject({
      method: 'DELETE',
      url: `/api/tasks/${VALID_UUID}`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(204);
  });

  it('returns 204 when deleting own interrupted task', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    ctx.taskRepo._seed(
      buildTaskRecord({ id: VALID_UUID, userId: USER_ID_A, status: 'interrupted' }),
    );

    const res = await ctx.app.inject({
      method: 'DELETE',
      url: `/api/tasks/${VALID_UUID}`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(204);
  });

  it('returns 404 for unknown task id', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'DELETE',
      url: `/api/tasks/${VALID_UUID}`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(404);
    expect(res.json<{ error: string }>().error).toBe('NOT_FOUND');
  });

  it('returns 400 for malformed task id', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'DELETE',
      url: '/api/tasks/not-a-uuid',
      headers: { cookie },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: string }>().error).toBe('VALIDATION_ERROR');
  });

  it('returns 403 when trying to delete another user\'s task', async () => {
    ctx.taskRepo._seed(
      buildTaskRecord({ id: VALID_UUID, userId: USER_ID_B, status: 'completed' }),
    );
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'DELETE',
      url: `/api/tasks/${VALID_UUID}`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(403);
    expect(res.json<{ error: string }>().error).toBe('FORBIDDEN');
  });

  it('returns 409 when trying to delete an executing task', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    ctx.taskRepo._seed(
      buildTaskRecord({ id: VALID_UUID, userId: USER_ID_A, status: 'executing' }),
    );

    const res = await ctx.app.inject({
      method: 'DELETE',
      url: `/api/tasks/${VALID_UUID}`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(409);
    const body = res.json<{ error: string; status: string }>();
    expect(body.error).toBe('TASK_ACTIVE');
    expect(body.status).toBe('executing');
  });

  it('returns 409 when trying to delete a task in creating_sandbox state', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    ctx.taskRepo._seed(
      buildTaskRecord({ id: VALID_UUID, userId: USER_ID_A, status: 'creating_sandbox' }),
    );

    const res = await ctx.app.inject({
      method: 'DELETE',
      url: `/api/tasks/${VALID_UUID}`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(409);
    expect(res.json<{ error: string }>().error).toBe('TASK_ACTIVE');
  });

  it('returns 401 when request has no session cookie', async () => {
    const res = await ctx.app.inject({
      method: 'DELETE',
      url: `/api/tasks/${VALID_UUID}`,
    });

    expect(res.statusCode).toBe(401);
    expect(res.json<{ error: string }>().error).toBe('UNAUTHORIZED');
  });
});

// ---------------------------------------------------------------------------
// POST /api/tasks/:id/interrupt
// ---------------------------------------------------------------------------

describe('POST /api/tasks/:id/interrupt', () => {
  it('returns 200 and sets status to interrupted for an executing task', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    ctx.taskRepo._seed(
      buildTaskRecord({ id: VALID_UUID, userId: USER_ID_A, status: 'executing' }),
    );

    const res = await ctx.app.inject({
      method: 'POST',
      url: `/api/tasks/${VALID_UUID}/interrupt`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json<{ taskId: string; status: string }>();
    expect(body.taskId).toBe(VALID_UUID);
    expect(body.status).toBe('interrupted');
    expect(ctx.taskRepo.updateStatus).toHaveBeenCalledWith(VALID_UUID, 'interrupted');
  });

  it('returns 200 and interrupts a task in creating_sandbox state', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    ctx.taskRepo._seed(
      buildTaskRecord({ id: VALID_UUID, userId: USER_ID_A, status: 'creating_sandbox' }),
    );

    const res = await ctx.app.inject({
      method: 'POST',
      url: `/api/tasks/${VALID_UUID}/interrupt`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json<{ status: string }>().status).toBe('interrupted');
  });

  it('broadcasts a status_changed event via wsManager', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    ctx.taskRepo._seed(
      buildTaskRecord({ id: VALID_UUID, userId: USER_ID_A, status: 'executing' }),
    );

    await ctx.app.inject({
      method: 'POST',
      url: `/api/tasks/${VALID_UUID}/interrupt`,
      headers: { cookie },
    });

    expect(ctx.wsMgr.broadcast).toHaveBeenCalledWith(
      VALID_UUID,
      expect.objectContaining({
        type: 'status_changed',
        data: { status: 'interrupted' },
      }),
    );
  });

  it('returns 404 for unknown task id', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'POST',
      url: `/api/tasks/${VALID_UUID}/interrupt`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(404);
    expect(res.json<{ error: string }>().error).toBe('NOT_FOUND');
  });

  it('returns 400 for malformed task id', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/tasks/not-a-uuid/interrupt',
      headers: { cookie },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json<{ error: string }>().error).toBe('VALIDATION_ERROR');
  });

  it('returns 403 when trying to interrupt another user\'s task', async () => {
    ctx.taskRepo._seed(
      buildTaskRecord({ id: VALID_UUID, userId: USER_ID_B, status: 'executing' }),
    );
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);

    const res = await ctx.app.inject({
      method: 'POST',
      url: `/api/tasks/${VALID_UUID}/interrupt`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(403);
    expect(res.json<{ error: string }>().error).toBe('FORBIDDEN');
  });

  it('returns 409 when task is already completed', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    ctx.taskRepo._seed(
      buildTaskRecord({
        id: VALID_UUID,
        userId: USER_ID_A,
        status: 'completed',
        completedAt: new Date(),
      }),
    );

    const res = await ctx.app.inject({
      method: 'POST',
      url: `/api/tasks/${VALID_UUID}/interrupt`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(409);
    const body = res.json<{ error: string; status: string }>();
    expect(body.error).toBe('TASK_NOT_RUNNING');
    expect(body.status).toBe('completed');
  });

  it('returns 409 when task is already failed', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    ctx.taskRepo._seed(
      buildTaskRecord({ id: VALID_UUID, userId: USER_ID_A, status: 'failed' }),
    );

    const res = await ctx.app.inject({
      method: 'POST',
      url: `/api/tasks/${VALID_UUID}/interrupt`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(409);
    expect(res.json<{ error: string }>().error).toBe('TASK_NOT_RUNNING');
  });

  it('returns 409 when task is in pending state (not yet running)', async () => {
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    ctx.taskRepo._seed(
      buildTaskRecord({ id: VALID_UUID, userId: USER_ID_A, status: 'pending' }),
    );

    const res = await ctx.app.inject({
      method: 'POST',
      url: `/api/tasks/${VALID_UUID}/interrupt`,
      headers: { cookie },
    });

    expect(res.statusCode).toBe(409);
    expect(res.json<{ error: string }>().error).toBe('TASK_NOT_RUNNING');
  });

  it('returns 401 when request has no session cookie', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: `/api/tasks/${VALID_UUID}/interrupt`,
    });

    expect(res.statusCode).toBe(401);
    expect(res.json<{ error: string }>().error).toBe('UNAUTHORIZED');
  });
});

// ---------------------------------------------------------------------------
// vi.mock guard — ensure executeTask is not actually invoked during tests
// (it is launched via setImmediate, so we prevent async sandbox side-effects)
// ---------------------------------------------------------------------------

vi.mock('../services/execute-task.js', () => ({
  executeTask: vi.fn(async () => undefined),
}));

describe('FM preflight and durable artifact download', () => {
  it('rejects missing FM key before creating a task', async () => {
    await ctx.teardown();
    ctx = await createTestApp({ resolveFmCredential: async () => null });
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    const response = await ctx.app.inject({ method: 'POST', url: '/api/tasks', headers: { cookie }, payload: { text: 'Задача' } });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ error: 'RUNTIME_UNAVAILABLE' });
    expect(ctx.taskRepo.createWithSelection).not.toHaveBeenCalled();
  });

  it('rejects missing private E2B configuration before creating a task', async () => {
    await ctx.teardown();
    const profile = privateE2bConnectionSchema.parse({
      E2B_API_KEY: 'control-key', E2B_API_URL: 'http://127.0.0.1:4300', E2B_TEMPLATE_ID: 'own-template',
    });
    ctx = await createTestApp({ isSandboxConfigured: () => missingPrivateE2bConnectionFields(profile).length === 0 });
    const cookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    const response = await ctx.app.inject({ method: 'POST', url: '/api/tasks', headers: { cookie }, payload: { text: 'Задача' } });
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ error: 'SANDBOX_NOT_CONFIGURED' });
    expect(ctx.taskRepo.createWithSelection).not.toHaveBeenCalled();
  });

  it('downloads stored bytes only for the task owner', async () => {
    const ownerCookie = createAuthHeaders(ctx.lucia, USER_ID_A, USER_A);
    const otherCookie = createAuthHeaders(ctx.lucia, USER_ID_B, USER_B);
    ctx.taskRepo._seed(buildTaskRecord({ id: VALID_UUID, userId: USER_ID_A, status: 'completed', artifacts: [{ path: 'report.bin', size: 3 }] }));
    ctx.taskRepo.getArtifact.mockResolvedValue({ path: 'report.bin', size: 3, content: Buffer.from([0, 255, 1]) });
    const url = `/api/tasks/${VALID_UUID}/artifacts/0`;
    expect((await ctx.app.inject({ method: 'GET', url })).statusCode).toBe(401);
    expect((await ctx.app.inject({ method: 'GET', url, headers: { cookie: otherCookie } })).statusCode).toBe(403);
    const response = await ctx.app.inject({ method: 'GET', url, headers: { cookie: ownerCookie } });
    expect(response.statusCode).toBe(200);
    expect(response.rawPayload).toEqual(Buffer.from([0, 255, 1]));
    expect(response.headers['content-disposition']).toContain('report.bin');
  });
});
