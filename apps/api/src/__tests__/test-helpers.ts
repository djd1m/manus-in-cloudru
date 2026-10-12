/**
 * Shared test helpers for Fastify HTTP integration tests.
 *
 * Provides reusable factories for building a fully-wired Fastify instance
 * (using app.inject() — no real network), mocking auth sessions, and
 * supplying typed mock doubles for TaskRepository and SandboxManager.
 */

import Fastify, { type FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import { vi } from 'vitest';
import { authPlugin } from '../plugins/auth.js';
import { taskRoutes } from '../routes/tasks.js';
import { RateLimiter } from '../middleware/rate-limiter.js';
import type { TaskRecord } from '../services/task-repository.js';
import type { SandboxEvent } from '@manusru/shared';
import { RuntimeUnavailable } from '../services/runtime-admission.js';

// ---------------------------------------------------------------------------
// Mock Lucia auth
// ---------------------------------------------------------------------------

/**
 * In-memory Lucia mock. Call `seedSession(userId, userRecord)` before making
 * requests that require authentication, then pass the returned cookie header
 * value in `{ headers: { cookie: sessionCookie } }` of app.inject().
 */
export function createMockLucia() {
  type UserRecord = {
    id: string;
    email: string;
    name: string;
    plan: string;
  };

  const sessions = new Map<
    string,
    { id: string; userId: string; fresh: boolean; expiresAt: Date }
  >();
  const users = new Map<string, UserRecord>();
  let counter = 0;

  const lucia = {
    _sessions: sessions,
    _users: users,

    /** Seed a session directly — returns the cookie header string to pass to inject(). */
    seedSession(userId: string, user: UserRecord): string {
      users.set(userId, user);
      const sessionId = `test-session-${++counter}`;
      sessions.set(sessionId, {
        id: sessionId,
        userId,
        fresh: false,
        expiresAt: new Date(Date.now() + 86_400_000),
      });
      return `manusru_session=${sessionId}`;
    },

    createSession: vi.fn(async (userId: string, _attrs: Record<string, unknown>) => {
      const id = `session-${++counter}`;
      const s = { id, userId, fresh: false, expiresAt: new Date(Date.now() + 86_400_000) };
      sessions.set(id, s);
      return s;
    }),

    validateSession: vi.fn(async (sessionId: string) => {
      const session = sessions.get(sessionId);
      if (!session) return { session: null, user: null };
      const user = users.get(session.userId);
      if (!user) return { session: null, user: null };
      return { session, user };
    }),

    invalidateSession: vi.fn(async (sessionId: string) => {
      sessions.delete(sessionId);
    }),

    readSessionCookie: vi.fn((cookieHeader: string) => {
      const match = cookieHeader.match(/manusru_session=([^;]+)/);
      return match?.[1] ?? null;
    }),

    createSessionCookie: vi.fn((sessionId: string) => ({
      name: 'manusru_session',
      value: sessionId,
      serialize: () =>
        `manusru_session=${sessionId}; Path=/; HttpOnly; SameSite=Lax`,
    })),

    createBlankSessionCookie: vi.fn(() => ({
      name: 'manusru_session',
      value: '',
      serialize: () =>
        'manusru_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0',
    })),
  };

  return lucia;
}

export type MockLucia = ReturnType<typeof createMockLucia>;

// ---------------------------------------------------------------------------
// Auth helpers
// ---------------------------------------------------------------------------

/**
 * Returns a cookie header string that authenticates `userId` in a Fastify
 * inject() call.  Requires the MockLucia instance returned by createMockLucia().
 *
 * Usage:
 *   const lucia = createMockLucia();
 *   const cookie = createAuthHeaders(lucia, 'user-abc', { id: 'user-abc', ... });
 *   await app.inject({ method: 'GET', url: '...', headers: { cookie } });
 */
export function createAuthHeaders(
  lucia: MockLucia,
  userId: string,
  user: { id: string; email: string; name: string; plan: string } = {
    id: userId,
    email: `${userId}@test.example`,
    name: 'Test User',
    plan: 'free',
  },
): string {
  return lucia.seedSession(userId, user);
}

// ---------------------------------------------------------------------------
// Mock TaskRepository
// ---------------------------------------------------------------------------

/**
 * Returns a fully in-memory TaskRepository mock with vi.fn()-wrapped methods.
 * The internal `_tasks` and `_events` maps allow direct state manipulation in tests.
 */
export function mockTaskRepository() {
  const tasks = new Map<string, TaskRecord>();
  const eventBuffers = new Map<string, SandboxEvent[]>();

  return {
    _tasks: tasks,
    _events: eventBuffers,

    /** Directly seed a task record for test setup. */
    _seed(record: TaskRecord): TaskRecord {
      tasks.set(record.id, record);
      eventBuffers.set(record.id, [...record.events]);
      return record;
    },

    create: vi.fn(async (userId: string, text: string, template: string | null, executionMode: 'live' | 'demo' = 'live') => {
      const id = crypto.randomUUID();
      const record: TaskRecord = {
        id,
        userId,
        purpose: 'user',
        text,
        template,
        executionMode,
        status: 'pending',
        createdAt: new Date(),
        completedAt: null,
        error: null,
        sessionId: null,
        artifacts: [],
        events: [],
      };
      tasks.set(id, record);
      eventBuffers.set(id, []);
      return record;
    }),
    createWithSelection: vi.fn(async (input: { userId: string; text: string; template: string | null; executionMode: 'live' | 'demo' }) => {
      const id = crypto.randomUUID();
      const record: TaskRecord = {
        id, userId: input.userId, purpose: 'user', text: input.text, template: input.template,
        executionMode: input.executionMode, status: 'pending', createdAt: new Date(),
        completedAt: null, error: null, sessionId: null, artifacts: [], events: [],
      };
      tasks.set(id, record);
      eventBuffers.set(id, []);
      return record;
    }),

    getById: vi.fn(async (id: string) => {
      const task = tasks.get(id);
      if (!task) return undefined;
      return { ...task, events: [...(eventBuffers.get(id) ?? [])] };
    }),

    updateStatus: vi.fn(
      async (id: string, status: TaskRecord['status']) => {
        const task = tasks.get(id);
        if (task) task.status = status;
      },
    ),

    addEvent: vi.fn(async (id: string, event: SandboxEvent) => {
      const buf = eventBuffers.get(id);
      if (buf && buf.length < 500) buf.push(event);
    }),

    getEventBuffer: vi.fn(async (id: string) => eventBuffers.get(id) ?? []),

    setSessionId: vi.fn(async (id: string, sessionId: string) => {
      const task = tasks.get(id);
      if (task) task.sessionId = sessionId;
    }),

    setError: vi.fn(async (id: string, message: string) => {
      const task = tasks.get(id);
      if (task) task.error = message;
    }),

    setArtifacts: vi.fn(
      async (id: string, artifacts: Array<{ path: string; size: number }>) => {
        const task = tasks.get(id);
        if (task) task.artifacts = artifacts;
      },
    ),
    persistArtifacts: vi.fn(async (id: string, artifacts: Array<{ path: string; size: number; content: Buffer }>) => {
      const task = tasks.get(id);
      if (task) task.artifacts = artifacts.map(({ path, size }) => ({ path, size }));
    }),
    getArtifact: vi.fn(async (): Promise<{ path: string; size: number; content: Buffer } | null> => null),

    complete: vi.fn(async (id: string) => {
      const task = tasks.get(id);
      if (task) {
        task.status = 'completed';
        task.completedAt = new Date();
      }
    }),
    completeWithEvent: vi.fn(async (id: string, event: SandboxEvent) => {
      const task = tasks.get(id);
      if (!task || task.status !== 'executing') return false;
      task.status = 'completed';
      task.completedAt = new Date();
      eventBuffers.get(id)?.push(event);
      return true;
    }),

    fail: vi.fn(async (id: string) => {
      const task = tasks.get(id);
      if (task) {
        task.status = 'failed';
        task.completedAt = new Date();
      }
    }),
    failWithEvent: vi.fn(async (id: string, message: string, event: SandboxEvent) => {
      const task = tasks.get(id);
      if (!task || !['creating_sandbox', 'executing'].includes(task.status)) return false;
      task.status = 'failed';
      task.error = message;
      task.completedAt = new Date();
      eventBuffers.get(id)?.push(event);
      return true;
    }),

    delete: vi.fn(async (id: string) => {
      if (!['completed', 'failed', 'interrupted'].includes(tasks.get(id)?.status ?? '')) return false;
      tasks.delete(id);
      eventBuffers.delete(id);
      return true;
    }),

    listByUser: vi.fn(async (userId: string, status?: TaskRecord['status']) => {
      const result: TaskRecord[] = [];
      for (const task of tasks.values()) {
        if (task.userId === userId && task.purpose === 'user' && (status === undefined || task.status === status)) {
          result.push({ ...task, events: [...(eventBuffers.get(task.id) ?? [])] });
        }
      }
      return result;
    }),

    listByStatus: vi.fn(async (status?: TaskRecord['status']) => {
      const result: TaskRecord[] = [];
      for (const task of tasks.values()) {
        if (status === undefined || task.status === status) {
          result.push({ ...task, events: [...(eventBuffers.get(task.id) ?? [])] });
        }
      }
      return result;
    }),
  };
}

export type MockTaskRepository = ReturnType<typeof mockTaskRepository>;

// ---------------------------------------------------------------------------
// Mock SandboxManager
// ---------------------------------------------------------------------------

/**
 * Returns a SandboxManager mock that emits no events by default.
 * Override `createAndExecute` per-test with vi.fn() return values when needed.
 */
export function mockSandboxManager() {
  return {
    createAndExecute: vi.fn(async function* (): AsyncGenerator<SandboxEvent> {
      // no-op by default — override per test
    }),
    interrupt: vi.fn(async () => {}),
  };
}

export type MockSandboxManager = ReturnType<typeof mockSandboxManager>;

// ---------------------------------------------------------------------------
// Mock WsManager
// ---------------------------------------------------------------------------

export function mockWsManager() {
  return {
    subscribe: vi.fn(),
    unsubscribe: vi.fn(),
    broadcast: vi.fn(),
    closeAll: vi.fn(),
    cleanup: vi.fn(),
    getSubscriberCount: vi.fn(() => 0),
  };
}

export type MockWsManager = ReturnType<typeof mockWsManager>;

// ---------------------------------------------------------------------------
// App factory
// ---------------------------------------------------------------------------

export interface TestApp {
  app: FastifyInstance;
  lucia: MockLucia;
  taskRepo: MockTaskRepository;
  sandboxMgr: MockSandboxManager;
  wsMgr: MockWsManager;
  rateLimiter: RateLimiter;
  /** Tear down — call in afterEach. */
  teardown: () => Promise<void>;
}

/**
 * Builds a fully-wired Fastify instance suitable for inject()-based HTTP testing.
 * All external dependencies (Lucia, Prisma, SandboxManager) are replaced with
 * in-memory mocks. No real network server is started.
 *
 * Typical usage:
 *
 *   let ctx: TestApp;
 *   beforeEach(async () => { ctx = await createTestApp(); });
 *   afterEach(async () => { await ctx.teardown(); });
 */
export async function createTestApp(options: {
  resolveFmCredential?: (userId: string) => Promise<{ apiKey: string; model: string } | null>;
  isSandboxConfigured?: () => boolean;
} = {}): Promise<TestApp> {
  const lucia = createMockLucia();
  const taskRepo = mockTaskRepository();
  const sandboxMgr = mockSandboxManager();
  const wsMgr = mockWsManager();
  const rateLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 10 });

  const app = Fastify({ logger: false });

  await app.register(cookie, {
    secret: 'test-session-secret-must-be-at-least-32-chars!!',
  });

  await app.register(authPlugin, { lucia: lucia as never });

  await app.register(
    async (routeApp) => {
      await routeApp.register(taskRoutes, {
        prefix: '/tasks',
        taskRepository: taskRepo,
        wsManager: wsMgr,
        rateLimiter,
        sandboxManager: sandboxMgr,
        authorizeLaunch: async (input: Parameters<typeof taskRepo.createWithSelection>[0]) => {
          const credential = await (options.resolveFmCredential ?? (async () => ({ apiKey: 'fm-test-key', model: 'MiniMaxAI/MiniMax-M2.5' })))(input.userId);
          if (!credential) throw new RuntimeUnavailable('Добавьте личный ключ FM');
          const task = await taskRepo.createWithSelection(input);
          const snapshot = { schemaVersion: 1 as const, runtimeId: 'claude' as const, adapterVersion: 's1-claude' as const,
            runtimeVersion: null, templateReference: 'test-template', registryVersion: 'test',
            templateIdentityKind: 'alias' as const, imageDigest: null, harnessId: crypto.randomUUID(),
            harnessName: 'test', harnessRevisionId: crypto.randomUUID(), instructionDigest: 'test',
            instructions: '', preparationFingerprint: 'test', modelId: credential.model };
          task.executionSnapshot = snapshot;
          return { task, snapshot, credential };
        },
        isSandboxConfigured: options.isSandboxConfigured ?? (() => true),
        templateReference: 'test-template',
      } as never);
    },
    { prefix: '/api' },
  );

  await app.ready();

  const teardown = async () => {
    rateLimiter.destroy();
    await app.close();
  };

  return { app, lucia, taskRepo, sandboxMgr, wsMgr, rateLimiter, teardown };
}

// ---------------------------------------------------------------------------
// Task record builder
// ---------------------------------------------------------------------------

/**
 * Builds a minimal TaskRecord with sensible defaults.
 * Override only what the test cares about.
 */
export function buildTaskRecord(overrides: Partial<TaskRecord> = {}): TaskRecord {
  return {
    id: crypto.randomUUID(),
    userId: 'default-user-id',
    purpose: 'user',
    text: 'Тестовая задача',
    template: null,
    status: 'pending',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    completedAt: null,
    error: null,
    sessionId: null,
    artifacts: [],
    events: [],
    ...overrides,
  };
}
