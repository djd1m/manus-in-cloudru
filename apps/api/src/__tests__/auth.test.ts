import { describe, it, expect, beforeEach, vi, beforeAll } from 'vitest';
import Fastify, { type FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import { authPlugin } from '../plugins/auth.js';
import { authRoutes } from '../routes/auth.js';
import { taskRoutes } from '../routes/tasks.js';
import { RateLimiter } from '../middleware/rate-limiter.js';
import type { TaskRecord } from '../services/task-repository.js';
import type { SandboxEvent } from '@manusru/shared';

// ── Mock argon2 ─────────────────────────────────────────────────────────────

vi.mock('@node-rs/argon2', () => ({
  hash: vi.fn(async (password: string) => `hashed:${password}`),
  verify: vi.fn(async (hash: string, password: string) => hash === `hashed:${password}`),
}));

// ── Mock Lucia ──────────────────────────────────────────────────────────────

function createMockLucia() {
  const sessions = new Map<string, { id: string; userId: string; fresh: boolean; expiresAt: Date }>();
  let sessionCounter = 0;

  // Store users for getUserAttributes
  let userStore: Map<string, Record<string, unknown>> = new Map();

  return {
    _sessions: sessions,
    _setUserStore(store: Map<string, Record<string, unknown>>) {
      userStore = store;
    },
    createSession: vi.fn(async (userId: string, _attrs: Record<string, unknown>) => {
      const id = `session-${++sessionCounter}`;
      const session = { id, userId, fresh: false, expiresAt: new Date(Date.now() + 86400000) };
      sessions.set(id, session);
      return session;
    }),
    validateSession: vi.fn(async (sessionId: string) => {
      const session = sessions.get(sessionId);
      if (!session) return { session: null, user: null };
      const userData = userStore.get(session.userId);
      if (!userData) return { session: null, user: null };
      return {
        session,
        user: {
          id: session.userId,
          email: userData['email'],
          name: userData['name'],
          plan: userData['plan'] ?? 'free',
        },
      };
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
      serialize: () => `manusru_session=${sessionId}; Path=/; HttpOnly; SameSite=Lax`,
    })),
    createBlankSessionCookie: vi.fn(() => ({
      name: 'manusru_session',
      value: '',
      serialize: () => 'manusru_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0',
    })),
  };
}

// ── Mock Prisma ─────────────────────────────────────────────────────────────

function createMockPrisma() {
  const users = new Map<string, Record<string, unknown>>();

  return {
    _users: users,
    user: {
      findUnique: vi.fn(async ({ where }: { where: { email?: string; id?: string } }) => {
        if (where.email) {
          for (const user of users.values()) {
            if (user['email'] === where.email) return user;
          }
          return null;
        }
        if (where.id) return users.get(where.id) ?? null;
        return null;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = crypto.randomUUID();
        const user = {
          id,
          email: data['email'],
          name: data['name'],
          passwordHash: data['passwordHash'],
          plan: 'free',
          tasksUsedThisMonth: 0,
          createdAt: new Date(),
        };
        users.set(id, user);
        return user;
      }),
    },
  };
}

// ── Mock TaskRepository ─────────────────────────────────────────────────────

function createMockTaskRepository() {
  const tasks = new Map<string, TaskRecord>();
  const events = new Map<string, SandboxEvent[]>();

  return {
    _tasks: tasks,
    create: vi.fn(async (userId: string, text: string, template: string | null) => {
      const id = crypto.randomUUID();
      const record: TaskRecord = {
        id,
        userId,
        purpose: 'user',
        text,
        template,
        status: 'pending',
        createdAt: new Date(),
        completedAt: null,
        error: null,
        sessionId: null,
        artifacts: [],
        events: [],
      };
      tasks.set(id, record);
      events.set(id, []);
      return record;
    }),
    getById: vi.fn(async (id: string) => {
      const task = tasks.get(id);
      if (!task) return undefined;
      return { ...task, events: events.get(id) ?? [] };
    }),
    updateStatus: vi.fn(async () => {}),
    addEvent: vi.fn(async () => {}),
    getEventBuffer: vi.fn(async () => []),
    setSessionId: vi.fn(async () => {}),
    setError: vi.fn(async () => {}),
    setArtifacts: vi.fn(async () => {}),
    complete: vi.fn(async () => {}),
    fail: vi.fn(async () => {}),
    listByUser: vi.fn(async () => []),
    listByStatus: vi.fn(async () => []),
  };
}

// ── Mock WsManager ──────────────────────────────────────────────────────────

function createMockWsManager() {
  return {
    subscribe: vi.fn(),
    unsubscribe: vi.fn(),
    broadcast: vi.fn(),
    closeAll: vi.fn(),
    getSubscriberCount: vi.fn(() => 0),
  };
}

// ── Mock SandboxManager ─────────────────────────────────────────────────────

function createMockSandboxManager() {
  return {
    createAndExecute: vi.fn(async function* () {}),
  };
}

// ── Test App Builder ────────────────────────────────────────────────────────

async function buildApp() {
  const app = Fastify({ logger: false });
  const mockPrisma = createMockPrisma();
  const mockLucia = createMockLucia();
  const loginRateLimiter = new RateLimiter({ windowMs: 300_000, maxRequests: 5 });
  const taskRateLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 10 });
  const taskRepository = createMockTaskRepository();
  const wsManager = createMockWsManager();
  const sandboxManager = createMockSandboxManager();

  // Link lucia's user store to prisma's user store
  mockLucia._setUserStore(mockPrisma._users);

  await app.register(cookie, { secret: 'test-secret-that-is-at-least-32-chars' });
  await app.register(authPlugin, { lucia: mockLucia as never });

  await app.register(
    async (routeApp) => {
      await routeApp.register(authRoutes, {
        prefix: '/auth',
        prisma: mockPrisma,
        loginRateLimiter,
      } as never);

      await routeApp.register(taskRoutes, {
        prefix: '/tasks',
        taskRepository,
        wsManager,
        rateLimiter: taskRateLimiter,
        sandboxManager,
        resolveFmCredential: async () => ({ apiKey: 'fm-test-key', model: 'MiniMaxAI/MiniMax-M3' }),
        isSandboxConfigured: () => true,
      } as never);
    },
    { prefix: '/api' },
  );

  await app.ready();

  return { app, mockPrisma, mockLucia, loginRateLimiter, taskRepository };
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function extractSessionCookie(response: { headers: Record<string, unknown> }): string {
  const setCookie = response.headers['set-cookie'] as string | undefined;
  if (!setCookie) return '';
  const match = setCookie.match(/manusru_session=([^;]+)/);
  return match ? `manusru_session=${match[1]}` : '';
}

// ── Tests ───────────────────────────────────────────────────────────────────

describe('Auth', () => {
  let app: FastifyInstance;
  let mockPrisma: ReturnType<typeof createMockPrisma>;
  let mockLucia: ReturnType<typeof createMockLucia>;
  let loginRateLimiter: RateLimiter;
  let taskRepository: ReturnType<typeof createMockTaskRepository>;

  beforeEach(async () => {
    const built = await buildApp();
    app = built.app;
    mockPrisma = built.mockPrisma;
    mockLucia = built.mockLucia;
    loginRateLimiter = built.loginRateLimiter;
    taskRepository = built.taskRepository;
  });

  // ── Register ────────────────────────────────────────────────────────────

  describe('POST /api/auth/register', () => {
    it('creates user and returns 201 with cookie', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'Test@Example.com',
          password: 'password123',
          name: 'Тест Юзер',
        },
      });

      expect(res.statusCode).toBe(201);
      const body = res.json();
      expect(body.email).toBe('test@example.com');
      expect(body.name).toBe('Тест Юзер');
      expect(body.plan).toBe('free');
      expect(body.id).toBeDefined();
      expect(res.headers['set-cookie']).toContain('manusru_session=');
    });

    it('returns 409 for duplicate email', async () => {
      await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'dup@example.com',
          password: 'password123',
          name: 'First',
        },
      });

      const res = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'dup@example.com',
          password: 'password456',
          name: 'Second',
        },
      });

      expect(res.statusCode).toBe(409);
      expect(res.json().error).toBe('EMAIL_TAKEN');
    });

    it('returns 400 for invalid data', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'not-an-email',
          password: 'short',
          name: '',
        },
      });

      expect(res.statusCode).toBe(400);
      expect(res.json().error).toBe('VALIDATION_ERROR');
    });
  });

  // ── Login ─────────────────────────────────────────────────────────────

  describe('POST /api/auth/login', () => {
    it('returns 200 with cookie for correct credentials', async () => {
      // Register first
      await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'user@example.com',
          password: 'correctpass',
          name: 'Юзер',
        },
      });

      const res = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: {
          email: 'user@example.com',
          password: 'correctpass',
        },
      });

      expect(res.statusCode).toBe(200);
      expect(res.json().email).toBe('user@example.com');
      expect(res.headers['set-cookie']).toContain('manusru_session=');
    });

    it('returns 401 for wrong password', async () => {
      await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'user2@example.com',
          password: 'correctpass',
          name: 'Юзер',
        },
      });

      const res = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: {
          email: 'user2@example.com',
          password: 'wrongpass',
        },
      });

      expect(res.statusCode).toBe(401);
      expect(res.json().error).toBe('INVALID_CREDENTIALS');
    });

    it('returns 401 for unknown email', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: {
          email: 'nonexistent@example.com',
          password: 'anypassword',
        },
      });

      expect(res.statusCode).toBe(401);
      expect(res.json().error).toBe('INVALID_CREDENTIALS');
    });

    it('returns 429 when rate limit exceeded', async () => {
      // Exhaust login rate limit (5 attempts)
      for (let i = 0; i < 5; i++) {
        await app.inject({
          method: 'POST',
          url: '/api/auth/login',
          payload: {
            email: 'ratelimit@example.com',
            password: 'pass',
          },
        });
      }

      const res = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: {
          email: 'ratelimit@example.com',
          password: 'pass',
        },
      });

      expect(res.statusCode).toBe(429);
      expect(res.json().error).toBe('RATE_LIMIT_EXCEEDED');
    });
  });

  // ── Me ────────────────────────────────────────────────────────────────

  describe('GET /api/auth/me', () => {
    it('returns user info with valid session', async () => {
      const registerRes = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'me@example.com',
          password: 'password123',
          name: 'Me Юзер',
        },
      });

      const sessionCookie = extractSessionCookie(registerRes);

      const res = await app.inject({
        method: 'GET',
        url: '/api/auth/me',
        headers: { cookie: sessionCookie },
      });

      expect(res.statusCode).toBe(200);
      expect(res.json().email).toBe('me@example.com');
      expect(res.json().name).toBe('Me Юзер');
    });

    it('returns 401 without session', async () => {
      const res = await app.inject({
        method: 'GET',
        url: '/api/auth/me',
      });

      expect(res.statusCode).toBe(401);
      expect(res.json().error).toBe('UNAUTHORIZED');
    });
  });

  // ── Logout ────────────────────────────────────────────────────────────

  describe('POST /api/auth/logout', () => {
    it('invalidates session and clears cookie', async () => {
      const registerRes = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          email: 'logout@example.com',
          password: 'password123',
          name: 'Logout',
        },
      });

      const sessionCookie = extractSessionCookie(registerRes);

      const logoutRes = await app.inject({
        method: 'POST',
        url: '/api/auth/logout',
        headers: { cookie: sessionCookie },
      });

      expect(logoutRes.statusCode).toBe(200);
      expect(logoutRes.json().success).toBe(true);
      expect(logoutRes.headers['set-cookie']).toContain('Max-Age=0');

      // Session should now be invalid
      const meRes = await app.inject({
        method: 'GET',
        url: '/api/auth/me',
        headers: { cookie: sessionCookie },
      });

      expect(meRes.statusCode).toBe(401);
    });

    it('returns 401 without session', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/auth/logout',
      });

      expect(res.statusCode).toBe(401);
    });
  });

  // ── Task auth ─────────────────────────────────────────────────────────

  describe('Task route auth', () => {
    it('POST /api/tasks returns 401 without session', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/api/tasks',
        payload: { text: 'some task' },
      });

      expect(res.statusCode).toBe(401);
    });

    it('GET /api/tasks/:id returns 403 for wrong owner', async () => {
      // Register user A
      const regA = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: { email: 'a@example.com', password: 'password123', name: 'A' },
      });
      const cookieA = extractSessionCookie(regA);
      const userA = regA.json();

      // Register user B
      const regB = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: { email: 'b@example.com', password: 'password123', name: 'B' },
      });
      const cookieB = extractSessionCookie(regB);

      // Create task as user A (directly in mock repo)
      const task = await taskRepository.create(userA.id, 'user A task', null);

      // Try to access as user B
      const res = await app.inject({
        method: 'GET',
        url: `/api/tasks/${task.id}`,
        headers: { cookie: cookieB },
      });

      expect(res.statusCode).toBe(403);
      expect(res.json().error).toBe('FORBIDDEN');
    });

    it('GET /api/tasks/:id returns 200 for correct owner', async () => {
      const regRes = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: { email: 'owner@example.com', password: 'password123', name: 'Owner' },
      });
      const sessionCookie = extractSessionCookie(regRes);
      const user = regRes.json();

      // Create task for this user
      const task = await taskRepository.create(user.id, 'my task', null);

      const res = await app.inject({
        method: 'GET',
        url: `/api/tasks/${task.id}`,
        headers: { cookie: sessionCookie },
      });

      expect(res.statusCode).toBe(200);
      expect(res.json().task.id).toBe(task.id);
    });
  });
});
