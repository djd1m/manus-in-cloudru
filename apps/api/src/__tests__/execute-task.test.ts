import { describe, it, expect, beforeEach, vi } from 'vitest';
import { executeTask } from '../services/execute-task.js';
import type { TaskRepository, TaskRecord } from '../services/task-repository.js';
import { WsManager } from '../services/ws-manager.js';
import type { SandboxEvent } from '@manusru/shared';
import type { ExecutionSnapshot } from '@manusru/shared';
import type { SandboxManager } from '@manusru/sandbox';
import { SandboxError } from '@manusru/sandbox';

// ── Mock logger ────────────────────────────────────────────────────────────

function createMockLogger() {
  return {
    info: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    warn: vi.fn(),
  };
}

// ── Mock SandboxManager ────────────────────────────────────────────────────

function createMockSandboxManager(events: SandboxEvent[]) {
  return {
    createAndExecute: async function* () {
      for (const event of events) {
        yield event;
      }
    },
  };
}

function createErrorSandboxManager(error: Error) {
  return {
    createAndExecute: async function* () {
      throw error;
    },
  };
}

// ── Mock TaskRepository (in-memory) ────────────────────────────────────────

function createMockTaskRepository(): TaskRepository {
  const tasks = new Map<string, TaskRecord>();
  const events = new Map<string, SandboxEvent[]>();

  return {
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
    updateStatus: vi.fn(async (id: string, status: TaskRecord['status']) => {
      const task = tasks.get(id);
      if (task) task.status = status;
    }),
    addEvent: vi.fn(async (id: string, event: SandboxEvent) => {
      const buf = events.get(id);
      if (buf && buf.length < 500) buf.push(event);
    }),
    getEventBuffer: vi.fn(async (id: string) => events.get(id) ?? []),
    setSessionId: vi.fn(async (id: string, sessionId: string) => {
      const task = tasks.get(id);
      if (task) task.sessionId = sessionId;
    }),
    setError: vi.fn(async (id: string, message: string) => {
      const task = tasks.get(id);
      if (task) task.error = message;
    }),
    setArtifacts: vi.fn(async (id: string, artifacts: Array<{ path: string; size: number }>) => {
      const task = tasks.get(id);
      if (task) task.artifacts = artifacts;
    }),
    persistArtifacts: vi.fn(async (id: string, artifacts: Array<{ path: string; size: number; content: Buffer }>) => {
      const task = tasks.get(id);
      if (task) task.artifacts = artifacts.map(({ path, size }) => ({ path, size }));
    }),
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
      events.get(id)?.push(event);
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
      events.get(id)?.push(event);
      return true;
    }),
    listByUser: vi.fn(async () => []),
    listByStatus: vi.fn(async () => []),
  } as unknown as TaskRepository;
}

// ── Tests ─────────────────────────────────────────────────────────────────

describe('executeTask', () => {
  const fm = { apiKey: 'fm-test-key', model: 'MiniMaxAI/MiniMax-M3' };
  let taskRepository: TaskRepository;
  let wsManager: WsManager;
  let logger: ReturnType<typeof createMockLogger>;

  beforeEach(() => {
    taskRepository = createMockTaskRepository();
    logger = createMockLogger();
    wsManager = new WsManager(logger);
  });

  it('transitions status: pending → creating_sandbox → executing → completed', async () => {
    const task = await taskRepository.create('user-1', 'test task', null);

    const events: SandboxEvent[] = [
      { type: 'agent_message', data: { message: 'hello' }, timestamp: Date.now() },
      { type: 'task_complete', data: {}, timestamp: Date.now() },
    ];

    const mockSandbox = createMockSandboxManager(events);

    await executeTask(
      task.id, 'test task', null,
      mockSandbox as never,
      taskRepository, wsManager, logger, fm,
    );

    const result = await taskRepository.getById(task.id);
    expect(result?.status).toBe('completed');
    expect(result?.completedAt).toBeInstanceOf(Date);
  });

  it('buffers events in task store', async () => {
    const task = await taskRepository.create('user-1', 'test task', null);

    const events: SandboxEvent[] = [
      { type: 'agent_message', data: { message: 'hello' }, timestamp: Date.now() },
      { type: 'tool_call', data: { tool: 'Read' }, timestamp: Date.now() },
      { type: 'task_complete', data: {}, timestamp: Date.now() },
    ];

    const mockSandbox = createMockSandboxManager(events);

    await executeTask(
      task.id, 'test task', null,
      mockSandbox as never,
      taskRepository, wsManager, logger, fm,
    );

    // task_complete is also buffered
    const buffer = await taskRepository.getEventBuffer(task.id);
    expect(buffer).toHaveLength(3);
  });

  it('sets status to failed on error', async () => {
    const task = await taskRepository.create('user-1', 'test task', null);

    const mockSandbox = createErrorSandboxManager(new Error('boom'));

    await executeTask(
      task.id, 'test task', null,
      mockSandbox as never,
      taskRepository, wsManager, logger, fm,
    );

    const result = await taskRepository.getById(task.id);
    expect(result?.status).toBe('failed');
    expect(result?.error).toBe('Internal error');
  });

  it('keeps the public event and stored message for a sandbox stream failure', async () => {
    const task = await taskRepository.create('user-1', 'test task', null);
    const broadcast = vi.spyOn(wsManager, 'broadcast');
    const mockSandbox = createErrorSandboxManager(new SandboxError('Sandbox execution failed', 'STREAM_ERROR', task.id));
    await executeTask(task.id, 'test task', null, mockSandbox as never, taskRepository, wsManager, logger, fm);
    const result = await taskRepository.getById(task.id);
    expect(result?.status).toBe('failed');
    expect(result?.error).toBe('Sandbox execution failed');
    expect(result?.events.at(-1)).toMatchObject({ type: 'error', data: { message: 'Ошибка выполнения задачи', code: 'STREAM_ERROR' } });
    expect(broadcast).toHaveBeenCalledWith(task.id, expect.objectContaining({ type: 'error',
      data: { message: 'Ошибка выполнения задачи', code: 'STREAM_ERROR' } }));
  });

  it('stops execution when task is interrupted', async () => {
    const task = await taskRepository.create('user-1', 'test task', null);
    const eventsReceived: SandboxEvent[] = [];

    const events: SandboxEvent[] = [
      { type: 'agent_message', data: { message: 'hello' }, timestamp: Date.now() },
      { type: 'agent_message', data: { message: 'still working' }, timestamp: Date.now() },
      { type: 'task_complete', data: {}, timestamp: Date.now() },
    ];

    // Create a sandbox that interrupts the task after first event
    const mockSandbox = {
      createAndExecute: async function* () {
        for (const event of events) {
          yield event;
          eventsReceived.push(event);
          if (eventsReceived.length === 1) {
            // Simulate external interrupt
            await taskRepository.updateStatus(task.id, 'interrupted');
          }
        }
      },
    };

    await executeTask(
      task.id, 'test task', null,
      mockSandbox as never,
      taskRepository, wsManager, logger, fm,
    );

    // Should have stopped after detecting interrupted status
    const result = await taskRepository.getById(task.id);
    expect(result?.status).toBe('interrupted');
  });

  it('sets artifacts from artifacts_ready event', async () => {
    const task = await taskRepository.create('user-1', 'test task', null);

    const mockSandbox = {
      createAndExecute: async function* (_task: unknown, _fm: unknown, persist: (items: Array<{path: string; size: number; content: Buffer}>) => Promise<void>) {
        await persist([{ path: 'report.pdf', size: 3, content: Buffer.from('abc') }]);
        yield { type: 'artifacts_ready', data: { files: [{ path: 'report.pdf', size: 3 }] }, timestamp: Date.now() } as SandboxEvent;
        yield { type: 'task_complete', data: { result: 'done' }, timestamp: Date.now() } as SandboxEvent;
      },
    };

    await executeTask(
      task.id, 'test task', null,
      mockSandbox as never,
      taskRepository, wsManager, logger, fm,
    );

    const result = await taskRepository.getById(task.id);
    expect(result?.artifacts).toEqual([{ path: 'report.pdf', size: 3 }]);
  });

  it('does not announce completion when interrupt wins during sandbox cleanup', async () => {
    const task = await taskRepository.create('user-1', 'task', null);
    let cleanupStarted!: () => void;
    let finishCleanup!: () => void;
    const started = new Promise<void>((resolve) => { cleanupStarted = resolve; });
    const cleanup = new Promise<void>((resolve) => { finishCleanup = resolve; });
    const sandbox = { createAndExecute: async function* () {
      try { yield { type: 'task_complete', data: { result: 'result' }, timestamp: Date.now() } as SandboxEvent; }
      finally { cleanupStarted(); await cleanup; }
    } };
    const broadcast = vi.spyOn(wsManager, 'broadcast');
    const running = executeTask(task.id, 'task', null, sandbox as never, taskRepository, wsManager, logger, fm);
    await started;
    await taskRepository.updateStatus(task.id, 'interrupted');
    finishCleanup();
    await running;
    expect((await taskRepository.getById(task.id))?.status).toBe('interrupted');
    expect(broadcast.mock.calls.some(([, event]) => event.type === 'task_complete')).toBe(false);
  });

  it('does not report success when terminal DB commit fails', async () => {
    const task = await taskRepository.create('user-1', 'task', null);
    vi.mocked(taskRepository.completeWithEvent).mockRejectedValueOnce(new Error('database unavailable'));
    const broadcast = vi.spyOn(wsManager, 'broadcast');
    await executeTask(task.id, 'task', null, createMockSandboxManager([
      { type: 'task_complete', data: { result: 'result' }, timestamp: Date.now() },
    ]) as never, taskRepository, wsManager, logger, fm);
    expect((await taskRepository.getById(task.id))?.status).toBe('failed');
    expect(broadcast.mock.calls.some(([, event]) => event.type === 'task_complete')).toBe(false);
  });
  it('rejects corrupt selected source before allocating a sandbox', async () => {
    const task = await taskRepository.create('user-1', 'task', null);
    const repo = Object.assign(taskRepository, { loadSelectedSource: vi.fn().mockResolvedValue(Buffer.from('corrupt bundle')) });
    const allocate = vi.fn();
    const sandbox = { createAndExecute: allocate };
    const snapshot: ExecutionSnapshot = {
      schemaVersion: 2, runtimeId: 'claude', adapterVersion: 's2-source-bridge', runtimeVersion: null,
      templateReference: 'alias', registryVersion: 'a', templateIdentityKind: 'alias', imageDigest: null,
      harnessId: crypto.randomUUID(), harnessName: 'Fixture', harnessRevisionId: crypto.randomUUID(),
      instructionDigest: 'b', instructions: '', preparationFingerprint: 'c', modelId: 'demo',
      sourceId: crypto.randomUUID(), contentDigest: '0'.repeat(64), sourceKind: 'upload', resolvedCommit: null,
      selectedSourceEntries: ['SKILL.md'], format: 'skill', eligibility: 'passive',
    };
    await executeTask(task.id, 'task', null, sandbox as unknown as SandboxManager, repo, wsManager, logger, fm, snapshot);
    expect(repo.loadSelectedSource).toHaveBeenCalledOnce();
    expect(allocate).not.toHaveBeenCalled();
    expect((await repo.getById(task.id))?.status).toBe('failed');
  });
});
