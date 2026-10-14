import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TaskRepository } from '../services/task-repository.js';
import { MODEL_METADATA_VERSION, type SandboxEvent } from '@manusru/shared';
import { testRuntimeAsset } from './personal-runtime-fixture.js';

// ── Helpers ──────────────────────────────────────────────────────────────────

function makeSandboxEvent(type: SandboxEvent['type'] = 'agent_message'): SandboxEvent {
  return { type, data: { message: 'hello' }, timestamp: Date.now() };
}

const TEST_USER_ID = '00000000-0000-0000-0000-000000000001';
const UNKNOWN_ID = '00000000-0000-0000-0000-ffffffffffff';

// ── Mock PrismaClient ────────────────────────────────────────────────────────

function createMockPrisma() {
  const tasks = new Map<string, Record<string, unknown>>();
  const taskEvents = new Map<string, Array<Record<string, unknown>>>();
  let eventIdCounter = 0;

  return {
    task: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const id = crypto.randomUUID();
        const record = {
          id,
          userId: data['userId'],
          inputText: data['inputText'],
          inputFiles: [],
          template: data['template'] ?? null,
          executionMode: data['executionMode'] ?? 'live',
          status: data['status'] ?? 'pending',
          sandboxId: null,
          sessionId: null,
          artifacts: [],
          tokensUsed: null,
          error: null,
          startedAt: null,
          completedAt: null,
          createdAt: new Date(),
        };
        tasks.set(id, record);
        taskEvents.set(id, []);
        return record;
      }),
      findUnique: vi.fn(async ({ where, include }: { where: { id: string }; include?: Record<string, unknown> }) => {
        const task = tasks.get(where.id);
        if (!task) return null;
        if (include?.['events']) {
          const events = taskEvents.get(where.id) ?? [];
          return { ...task, events: [...events].sort((a, b) => (a['sequence'] as number) - (b['sequence'] as number)) };
        }
        return task;
      }),
      update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const task = tasks.get(where.id);
        if (!task) throw new Error('Record not found');
        Object.assign(task, data);
        return task;
      }),
      updateMany: vi.fn(async ({ where, data }: { where: { id: string; status?: string | { in: string[] } }; data: Record<string, unknown> }) => {
        const task = tasks.get(where.id);
        if (!task) return { count: 0 };
        const allowed = typeof where.status === 'string' ? task['status'] === where.status
          : !where.status || where.status.in.includes(task['status'] as string);
        if (!allowed) return { count: 0 };
        Object.assign(task, data);
        return { count: 1 };
      }),
      findMany: vi.fn(async ({ where }: { where?: Record<string, unknown> } = {}) => {
        let result = Array.from(tasks.values());
        if (where?.['status']) {
          result = result.filter((t) => t['status'] === where['status']);
        }
        if (where?.['userId']) {
          result = result.filter((t) => t['userId'] === where['userId']);
        }
        return result;
      }),
    },
    taskEvent: {
      count: vi.fn(async ({ where }: { where: { taskId: string } }) => {
        return (taskEvents.get(where.taskId) ?? []).length;
      }),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const taskId = data['taskId'] as string;
        if (!tasks.has(taskId)) throw new Error('FK constraint');
        const events = taskEvents.get(taskId) ?? [];
        const record = {
          id: `event-${++eventIdCounter}`,
          ...data,
          createdAt: new Date(),
        };
        events.push(record);
        taskEvents.set(taskId, events);
        return record;
      }),
      findMany: vi.fn(async ({ where, take }: { where: { taskId: string }; orderBy?: unknown; take?: number }) => {
        const events = taskEvents.get(where.taskId) ?? [];
        const sorted = [...events].sort((a, b) => (a['sequence'] as number) - (b['sequence'] as number));
        return take ? sorted.slice(0, take) : sorted;
      }),
    },
    _tasks: tasks,
    _taskEvents: taskEvents,
  };
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('TaskRepository', () => {
  let repo: TaskRepository;
  let mockPrisma: ReturnType<typeof createMockPrisma>;

  beforeEach(() => {
    mockPrisma = createMockPrisma();
    repo = new TaskRepository(mockPrisma as never);
  });

  // ── create() ───────────────────────────────────────────────────────────────

  describe('create()', () => {
    it('returns a record with a valid UUID id', async () => {
      const record = await repo.create(TEST_USER_ID, 'do something', null);
      expect(record.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
    });

    it('sets status to pending', async () => {
      const record = await repo.create(TEST_USER_ID, 'task text', null);
      expect(record.status).toBe('pending');
    });

    it('stores the provided text', async () => {
      const text = 'analyse sales data';
      const record = await repo.create(TEST_USER_ID, text, null);
      expect(record.text).toBe(text);
    });

    it('stores the provided template', async () => {
      const record = await repo.create(TEST_USER_ID, 'build a webapp', 'webapp');
      expect(record.template).toBe('webapp');
    });

    it('stores null template when none is given', async () => {
      const record = await repo.create(TEST_USER_ID, 'some task', null);
      expect(record.template).toBeNull();
    });

    it('persists demo provenance on the task record across reads', async () => {
      const record = await repo.create(TEST_USER_ID, 'demo', null, 'demo');
      expect(record.executionMode).toBe('demo');
      expect((await repo.getById(record.id))?.executionMode).toBe('demo');
    });

    it('initialises artifacts and events as empty arrays', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      expect(record.artifacts).toEqual([]);
      expect(record.events).toEqual([]);
    });

    it('sets completedAt to null', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      expect(record.completedAt).toBeNull();
    });

    it('sets createdAt to a recent date', async () => {
      const before = new Date();
      const record = await repo.create(TEST_USER_ID, 'task', null);
      const after = new Date();
      expect(record.createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(record.createdAt.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it('generates unique ids for each call', async () => {
      const a = await repo.create(TEST_USER_ID, 'first', null);
      const b = await repo.create(TEST_USER_ID, 'second', null);
      expect(a.id).not.toBe(b.id);
    });
  });

  // ── getById() ──────────────────────────────────────────────────────────────

  describe('getById()', () => {
    it('returns the record for a known id', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      const found = await repo.getById(record.id);
      expect(found?.id).toBe(record.id);
    });

    it('returns undefined for an unknown id', async () => {
      expect(await repo.getById(UNKNOWN_ID)).toBeUndefined();
    });
  });

  // ── updateStatus() ────────────────────────────────────────────────────────

  describe('updateStatus()', () => {
    it('changes the status of an existing task', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      await repo.updateStatus(record.id, 'creating_sandbox');
      await repo.updateStatus(record.id, 'executing');
      const found = await repo.getById(record.id);
      expect(found?.status).toBe('executing');
    });

    it('returns false for an unknown or invalid transition', async () => {
      expect(await repo.updateStatus(UNKNOWN_ID, 'executing')).toBe(false);
      const record = await repo.create(TEST_USER_ID, 'task', null);
      expect(await repo.updateStatus(record.id, 'executing')).toBe(false);
    });
  });

  // ── addEvent() ────────────────────────────────────────────────────────────

  describe('addEvent()', () => {
    it('appends an event to the record', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      await repo.addEvent(record.id, makeSandboxEvent('tool_call'));
      const found = await repo.getById(record.id);
      expect(found?.events).toHaveLength(1);
    });

    it('appends multiple events in order', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      await repo.addEvent(record.id, makeSandboxEvent('agent_message'));
      await repo.addEvent(record.id, makeSandboxEvent('tool_result'));
      const found = await repo.getById(record.id);
      expect(found?.events).toHaveLength(2);
      expect(found?.events[0]?.type).toBe('agent_message');
      expect(found?.events[1]?.type).toBe('tool_result');
    });

    it('propagates an unknown task event write', async () => {
      await expect(
        repo.addEvent(UNKNOWN_ID, makeSandboxEvent()),
      ).rejects.toThrow('FK constraint');
    });
  });

  // ── setArtifacts() ────────────────────────────────────────────────────────

  describe('setArtifacts()', () => {
    it('replaces the artifacts array on the record', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      const artifacts = [{ path: '/artifacts/report.pdf', size: 1024 }];
      await repo.setArtifacts(record.id, artifacts);
      const found = await repo.getById(record.id);
      expect(found?.artifacts).toEqual(artifacts);
    });

    it('overwrites previously set artifacts', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      await repo.setArtifacts(record.id, [{ path: '/old.txt', size: 10 }]);
      const next = [{ path: '/new.txt', size: 20 }];
      await repo.setArtifacts(record.id, next);
      const found = await repo.getById(record.id);
      expect(found?.artifacts).toEqual(next);
    });

    it('propagates an unknown task write', async () => {
      await expect(repo.setArtifacts(UNKNOWN_ID, [])).rejects.toThrow('Record not found');
    });
  });

  // ── complete() ────────────────────────────────────────────────────────────

  describe('complete()', () => {
    it('sets status to completed', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      await repo.updateStatus(record.id, 'creating_sandbox');
      await repo.updateStatus(record.id, 'executing');
      await repo.complete(record.id);
      const found = await repo.getById(record.id);
      expect(found?.status).toBe('completed');
    });

    it('sets completedAt to a recent date', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      await repo.updateStatus(record.id, 'creating_sandbox');
      await repo.updateStatus(record.id, 'executing');
      const before = new Date();
      await repo.complete(record.id);
      const after = new Date();
      const found = await repo.getById(record.id);
      expect(found?.completedAt).not.toBeNull();
      expect(found!.completedAt!.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(found!.completedAt!.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it('returns false for unknown or interrupted tasks', async () => {
      expect(await repo.complete(UNKNOWN_ID)).toBe(false);
      const record = await repo.create(TEST_USER_ID, 'task', null);
      await repo.updateStatus(record.id, 'creating_sandbox');
      await repo.updateStatus(record.id, 'interrupted');
      expect(await repo.complete(record.id)).toBe(false);
    });
  });

  // ── fail() ────────────────────────────────────────────────────────────────

  describe('fail()', () => {
    it('sets status to failed', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      await repo.updateStatus(record.id, 'creating_sandbox');
      await repo.fail(record.id);
      const found = await repo.getById(record.id);
      expect(found?.status).toBe('failed');
    });

    it('sets completedAt to a recent date', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      await repo.updateStatus(record.id, 'creating_sandbox');
      const before = new Date();
      await repo.fail(record.id);
      const after = new Date();
      const found = await repo.getById(record.id);
      expect(found?.completedAt).not.toBeNull();
      expect(found!.completedAt!.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(found!.completedAt!.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it('returns false for unknown tasks', async () => {
      expect(await repo.fail(UNKNOWN_ID)).toBe(false);
    });
  });

  // ── event buffer cap ─────────────────────────────────────────────────────

  describe('addEvent() buffer cap', () => {
    it('reserves capacity for artifacts and final result after 600 progress events', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      for (let i = 0; i < 600; i++) {
        await repo.addEvent(record.id, makeSandboxEvent());
      }
      let events = await repo.getEventBuffer(record.id);
      expect(events).toHaveLength(497);
      await repo.addEvent(record.id, { type: 'artifacts_ready', data: { files: [] }, timestamp: Date.now() });
      await repo.addEvent(record.id, { type: 'task_complete', data: { result: 'durable final result' }, timestamp: Date.now() });
      events = (await repo.getById(record.id))!.events;
      expect(events).toHaveLength(499);
      expect(events.at(-1)?.data['result']).toBe('durable final result');
    });
  });

  // ── getEventBuffer() ─────────────────────────────────────────────────────

  describe('getEventBuffer()', () => {
    it('returns events for an existing task', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      await repo.addEvent(record.id, makeSandboxEvent());
      const events = await repo.getEventBuffer(record.id);
      expect(events).toHaveLength(1);
    });

    it('returns empty array for unknown id', async () => {
      const events = await repo.getEventBuffer(UNKNOWN_ID);
      expect(events).toEqual([]);
    });
  });

  // ── setSessionId() ──────────────────────────────────────────────────────

  describe('setSessionId()', () => {
    it('sets sessionId on existing task', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      await repo.setSessionId(record.id, 'session-123');
      const found = await repo.getById(record.id);
      expect(found?.sessionId).toBe('session-123');
    });

    it('propagates unknown id writes', async () => {
      await expect(repo.setSessionId(UNKNOWN_ID, 'session')).rejects.toThrow('Record not found');
    });
  });

  // ── setError() ──────────────────────────────────────────────────────────

  describe('setError()', () => {
    it('sets error message on existing task', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      await repo.setError(record.id, 'Something failed');
      const found = await repo.getById(record.id);
      expect(found?.error).toBe('Something failed');
    });

    it('propagates unknown id writes', async () => {
      await expect(repo.setError(UNKNOWN_ID, 'err')).rejects.toThrow('Record not found');
    });
  });

  // ── new fields on create ────────────────────────────────────────────────

  describe('new fields', () => {
    it('initialises sessionId as null', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      expect(record.sessionId).toBeNull();
    });

    it('initialises error as null', async () => {
      const record = await repo.create(TEST_USER_ID, 'task', null);
      expect(record.error).toBeNull();
    });
  });

  // ── listByStatus() ────────────────────────────────────────────────────────

  describe('listByStatus()', () => {
    it('returns all tasks when no status filter is given', async () => {
      await repo.create(TEST_USER_ID, 'a', null);
      await repo.create(TEST_USER_ID, 'b', null);
      const result = await repo.listByStatus();
      expect(result).toHaveLength(2);
    });

    it('returns only tasks matching the given status', async () => {
      const t1 = await repo.create(TEST_USER_ID, 'first', null);
      await repo.create(TEST_USER_ID, 'second', null);
      await repo.updateStatus(t1.id, 'creating_sandbox');
      await repo.updateStatus(t1.id, 'executing');
      await repo.complete(t1.id);

      const completed = await repo.listByStatus('completed');
      expect(completed).toHaveLength(1);
      expect(completed[0]?.id).toBe(t1.id);
    });

    it('returns an empty array when no tasks match the status', async () => {
      await repo.create(TEST_USER_ID, 'task', null);
      const result = await repo.listByStatus('executing');
      expect(result).toHaveLength(0);
    });
  });

  // ── listByUser() ────────────────────────────────────────────────────────

  describe('listByUser()', () => {
    it('returns only tasks for the given user', async () => {
      const otherUserId = '00000000-0000-0000-0000-000000000002';
      await repo.create(TEST_USER_ID, 'user1 task', null);
      await repo.create(otherUserId, 'user2 task', null);

      const result = await repo.listByUser(TEST_USER_ID);
      expect(result).toHaveLength(1);
      expect(result[0]?.text).toBe('user1 task');
    });

    it('reads completed historical Codex tasks with the previous adapter version', async () => {
      const task = await repo.create(TEST_USER_ID, 'historical Codex task', null);
      const material = {
        harnessId: '11111111-2222-4333-8444-555555555560', harnessName: 'Selected',
        harnessRevisionId: '11111111-2222-4333-8444-555555555561', instructionDigest: 'digest', instructions: 'historical',
        sourceBinding: null, recipe: null, preparationFingerprint: null, preparationValidationId: null, preparationMaxMs: null,
      };
      const snapshot = { schemaVersion: 5, runtimeId: 'codex', purpose: 'user',
        templateReference: testRuntimeAsset.selector, registryVersion: 'historical-registry',
        modelId: 'MiniMaxAI/MiniMax-M2.5', contextLength: 196608, modelMetadataVersion: MODEL_METADATA_VERSION,
        adapterVersion: 's4b-codex', parserVersion: 's4b-codex-json',
        authorization: { checkId: '11111111-2222-4333-8444-555555555562', settingsVersion: 1,
          configurationGeneration: '11111111-2222-4333-8444-555555555563' },
        material, asset: testRuntimeAsset };
      Object.assign(mockPrisma._tasks.get(task.id)!, { status: 'completed', executionSnapshot: snapshot });
      expect((await repo.getById(task.id))?.executionSnapshot).toMatchObject(snapshot);
      expect((await repo.listByUser(TEST_USER_ID))[0]?.executionSnapshot).toMatchObject(snapshot);
      expect((await repo.listByStatus('completed'))[0]?.executionSnapshot).toMatchObject(snapshot);

      Object.assign(mockPrisma._tasks.get(task.id)!, { executionSnapshot: { ...snapshot, adapterVersion: 'unknown-adapter' } });
      await expect(repo.getById(task.id)).rejects.toThrow();
      await expect(repo.listByUser(TEST_USER_ID)).rejects.toThrow();
    });
  });
});
