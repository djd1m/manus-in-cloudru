import { randomUUID } from 'node:crypto';
import { withinDeadline, type E2BSandboxFactory } from '@manusru/sandbox';
import type { PrismaClient, Task, TaskEvent, Prisma } from '@manusru/db';
import type { SandboxEvent } from '@manusru/shared';
import type { Artifact } from '@manusru/shared';
import { DEFAULT_TASK_TIMEOUT_MS, ExecutionSnapshotSchema, type ExecutionSnapshot, type ExecutionSelection } from '@manusru/shared';
import { createSelectedTask } from './harness-selection.js';
import type { PreparationConfig } from './harness-preparation-config.js';
import { reserveCleanupAttempt } from './cleanup-retry.js';

// ── Types ────────────────────────────────────────────────────────────────────

const MAX_EVENT_BUFFER = 500;
const processId = randomUUID();

type TaskStatus =
  | 'pending'
  | 'creating_sandbox'
  | 'executing'
  | 'completed'
  | 'failed'
  | 'interrupted';

export interface TaskRecord {
  id: string;
  userId: string;
  text: string;
  template: string | null;
  executionMode?: 'live' | 'demo';
  status: TaskStatus;
  createdAt: Date;
  completedAt: Date | null;
  error: string | null;
  sessionId: string | null;
  artifacts: Array<{ path: string; size: number }>;
  events: SandboxEvent[];
  executionSnapshot?: ExecutionSnapshot | null;
  executionDeadlineAt?: Date | null;
  preparationState?: string;
  cleanupState?: string;
  cleanupReason?: string | null;
  createOutcome?: string;
  lifecycleVersion?: number;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function taskToRecord(task: Task, events: TaskEvent[] = []): TaskRecord {
  return {
    id: task.id,
    userId: task.userId,
    text: task.inputText,
    template: task.template,
    executionMode: task.executionMode as 'live' | 'demo',
    status: task.status as TaskStatus,
    createdAt: task.createdAt,
    completedAt: task.completedAt,
    error: task.error,
    sessionId: task.sessionId,
    artifacts: task.artifacts as Array<{ path: string; size: number }>,
    events: events.map((e) => ({
      type: e.type as SandboxEvent['type'],
      data: e.data as Record<string, unknown>,
      timestamp: e.createdAt.getTime(),
    })),
    executionDeadlineAt: task.executionDeadlineAt, preparationState: task.preparationState, cleanupState: task.cleanupState, cleanupReason: task.cleanupReason, createOutcome: task.createOutcome, lifecycleVersion: task.lifecycleVersion,
    executionSnapshot: task.executionSnapshot ? ExecutionSnapshotSchema.parse(task.executionSnapshot) : null,
  };
}

// ── Repository ──────────────────────────────────────────────────────────────

export class TaskRepository {
  constructor(private readonly prisma: PrismaClient, private readonly preparationConfig?: PreparationConfig) {}

  async loadSelectedSource(taskId: string, snapshot: Extract<ExecutionSnapshot, { schemaVersion: 2 }> | Extract<ExecutionSnapshot, { schemaVersion: 3 }>) {
    const task = await this.prisma.task.findUnique({ where: { id: taskId }, select: { userId: true } });
    if (!task) throw new Error('Task unavailable');
    const binding = snapshot.schemaVersion === 2 ? snapshot : snapshot.sourceBinding;
    if (!binding) throw new Error('Selected source unavailable');
    const source = await this.prisma.harnessSource.findFirst({ where: { id: binding.sourceId, userId: task.userId } });
    if (!source || source.contentDigest !== binding.contentDigest || (snapshot.schemaVersion === 2 && (source.manifest as { eligibility?: string }).eligibility !== 'passive')) throw new Error('Selected source unavailable');
    return source.bundle;
  }

  async createWithSelection(input: { userId: string; text: string; template: string | null; executionMode: 'live' | 'demo'; selection: ExecutionSelection; templateReference: string; modelId: string; taskTimeoutMs?: number; preparationAvailable?: boolean }) {
    const { task } = await createSelectedTask(this.prisma, { ...input, preparationConfig: this.preparationConfig });
    return taskToRecord(task);
  }

  async create(
    userId: string,
    text: string,
    template: string | null,
    executionMode: 'live' | 'demo' = 'live',
  ): Promise<TaskRecord> {
    const task = await this.prisma.task.create({
      data: {
        userId,
        inputText: text,
        template: template as Task['template'],
        executionMode,
        status: 'pending', lifecycleVersion: 2, cleanupState: 'not_needed', executionDeadlineAt: new Date(Date.now() + DEFAULT_TASK_TIMEOUT_MS),
      },
    });
    return taskToRecord(task);
  }

  async getById(id: string): Promise<TaskRecord | undefined> {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: {
        events: { orderBy: { sequence: 'asc' } },
      },
    });
    if (!task) return undefined;
    return taskToRecord(task, task.events);
  }

  async updateStatus(id: string, status: TaskStatus): Promise<boolean> {
    const from: TaskStatus[] = status === 'creating_sandbox' ? ['pending']
      : status === 'executing' ? ['creating_sandbox']
      : status === 'interrupted' ? ['creating_sandbox', 'executing']
      : [];
    if (!from.length) throw new Error(`Unsupported status transition: ${status}`);
    const result = await this.prisma.task.updateMany({
      where: { id, status: { in: from } },
      data: { status: status as Task['status'], ...(status === 'interrupted' ? { cancelRequestedAt: new Date() } : {}) },
    });
    return result.count === 1;
  }

  async lifecyclePending(id: string) {
    await this.prisma.task.update({ where: { id }, data: { createOutcome: 'pending', cleanupState: 'unknown', ownerProcessId: processId } });
  }
  async lifecycleNotCreated(id: string) {
    await this.prisma.task.update({ where: { id }, data: { createOutcome: 'not_started', cleanupState: 'not_needed' } });
  }
  async lifecycleKnown(id: string, sandboxId: string) {
    const updated = await this.prisma.task.updateMany({ where: { id, OR: [{ sandboxId: null }, { sandboxId }] },
      data: { sandboxId, createOutcome: 'known' } });
    if (!updated.count) throw new Error('Sandbox identity changed before persistence');
    await this.prisma.task.updateMany({ where: { id, cleanupState: 'unknown' }, data: { cleanupState: 'pending' } });
  }
  async lifecycleUnknown(id: string) {
    await this.prisma.task.updateMany({ where: { id, sandboxId: null, createOutcome: 'pending', cleanupState: 'unknown' },
      data: { createOutcome: 'unknown', cleanupState: 'unknown' } });
  }
  async lifecyclePreparation(id: string, state: 'running' | 'succeeded' | 'failed') {
    await this.prisma.task.update({ where: { id }, data: { preparationState: state } });
  }
  async lifecycleCleanup(id: string, state: 'confirmed' | 'failed') {
    const row = await this.prisma.task.findUniqueOrThrow({ where: { id } });
    if (!row.sandboxId && row.executionMode !== 'demo') throw new Error('Cannot confirm cleanup without a retained sandbox ID');
    const attempt = row.cleanupAttemptCount === 0 ? reserveCleanupAttempt(row)! : null;
    await this.prisma.task.update({ where: { id }, data: { cleanupState: state, cleanupAttemptedAt: new Date(),
      cleanupAttemptCount: state === 'confirmed' ? 0 : attempt?.cleanupAttemptCount,
      cleanupNextAttemptAt: state === 'confirmed' ? null : attempt?.cleanupNextAttemptAt,
      cleanupReason: state === 'failed' ? 'Не удалось очистить среду' : null } });
  }

  async reconcileCleanup(factory: E2BSandboxFactory, userId?: string) {
    let cursor: string | undefined;
    while (true) {
      const rows = await this.prisma.task.findMany({ where: { lifecycleVersion: 2, ...(userId ? { userId } : {}),
        OR: [{ status: { in: ['pending', 'creating_sandbox', 'executing'] } }, { cleanupState: { in: ['pending', 'failed', 'unknown'] } }],
      }, orderBy: { id: 'asc' }, take: 100, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}) });
      if (!rows.length) break;
      cursor = rows.at(-1)!.id;
      for (const task of rows) {
      if (task.ownerProcessId === processId) continue;
      if (task.status === 'pending' || task.status === 'creating_sandbox' || task.status === 'executing') {
        await this.prisma.task.updateMany({ where: { id: task.id, status: { in: ['pending', 'creating_sandbox', 'executing'] } },
          data: { status: 'interrupted', completedAt: new Date(), cancelRequestedAt: new Date() } });
      }
      if (task.sandboxId && factory.killById && task.cleanupState !== 'confirmed') {
        const reservation = reserveCleanupAttempt(task);
        if (!reservation) continue;
        const claimed = await this.prisma.task.updateMany({ where: { id: task.id, cleanupState: task.cleanupState,
          cleanupAttemptCount: task.cleanupAttemptCount, cleanupNextAttemptAt: task.cleanupNextAttemptAt },
          data: { ...reservation, cleanupState: 'pending' } });
        if (!claimed.count) continue;
        try {
          await withinDeadline(factory.killById(task.sandboxId), Date.now() + 10000);
          await this.lifecycleCleanup(task.id, 'confirmed');
        } catch { await this.lifecycleCleanup(task.id, 'failed'); }
      }
      }
    }
  }

  async beginCleanupRetry(id: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const task = await tx.task.findFirst({ where: { id, userId, lifecycleVersion: 2,
        status: { in: ['completed', 'failed', 'interrupted'] }, cleanupState: 'failed', sandboxId: { not: null } } });
      if (!task?.sandboxId) return null;
      const reservation = reserveCleanupAttempt(task);
      if (!reservation) return null;
      const updated = await tx.task.updateMany({ where: { id, cleanupState: 'failed', cleanupAttemptCount: task.cleanupAttemptCount,
        cleanupNextAttemptAt: task.cleanupNextAttemptAt }, data: { ...reservation, cleanupState: 'pending' } });
      return updated.count === 1 ? task.sandboxId : null;
    });
  }

  async addEvent(id: string, event: SandboxEvent): Promise<void> {
    // Get current event count to enforce buffer cap and determine sequence
    const count = await this.prisma.taskEvent.count({
      where: { taskId: id },
    });

    const terminal = event.type === 'artifacts_ready' || event.type === 'task_complete' || event.type === 'error';
    if (count >= MAX_EVENT_BUFFER || (!terminal && count >= MAX_EVENT_BUFFER - 3)) return;

    await this.prisma.taskEvent.create({
      data: {
        taskId: id,
        sequence: count,
        type: event.type as TaskEvent['type'],
        data: event.data as Prisma.InputJsonValue,
      },
    });
  }

  async getEventBuffer(id: string): Promise<SandboxEvent[]> {
    const events = await this.prisma.taskEvent.findMany({
      where: { taskId: id },
      orderBy: { sequence: 'asc' },
      take: MAX_EVENT_BUFFER,
    });
    return events.map((e) => ({
      type: e.type as SandboxEvent['type'],
      data: e.data as Record<string, unknown>,
      timestamp: e.createdAt.getTime(),
    }));
  }

  async setSessionId(id: string, sessionId: string): Promise<void> {
    await this.prisma.task.update({
      where: { id },
      data: { sessionId },
    });
  }

  async setError(id: string, message: string): Promise<void> {
    await this.prisma.task.update({
      where: { id },
      data: { error: message },
    });
  }

  async setArtifacts(
    id: string,
    artifacts: Array<{ path: string; size: number }>,
  ): Promise<void> {
    await this.prisma.task.update({
      where: { id },
      data: { artifacts },
    });
  }

  async persistArtifacts(id: string, artifacts: Artifact[]): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.storedArtifact.deleteMany({ where: { taskId: id } });
      if (artifacts.length) {
        await tx.storedArtifact.createMany({ data: artifacts.map((artifact) => ({
          taskId: id,
          path: artifact.path,
          size: artifact.size,
          content: Uint8Array.from(artifact.content),
        })) });
      }
      await tx.task.update({
        where: { id },
        data: { artifacts: artifacts.map(({ path, size }) => ({ path, size })) },
      });
    });
  }

  async getArtifact(taskId: string, path: string): Promise<{ path: string; size: number; content: Buffer } | null> {
    const artifact = await this.prisma.storedArtifact.findUnique({ where: { taskId_path: { taskId, path } } });
    return artifact ? { path: artifact.path, size: artifact.size, content: Buffer.from(artifact.content) } : null;
  }

  async complete(id: string): Promise<boolean> {
    const result = await this.prisma.task.updateMany({
      where: { id, status: 'executing' },
      data: { status: 'completed', completedAt: new Date() },
    });
    return result.count === 1;
  }

  async completeWithEvent(id: string, event: SandboxEvent): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.task.updateMany({
        where: { id, status: 'executing' },
        data: { status: 'completed', completedAt: new Date() },
      });
      if (updated.count !== 1) return false;
      const sequence = await tx.taskEvent.count({ where: { taskId: id } });
      if (sequence >= MAX_EVENT_BUFFER) throw new Error('No room for final task event');
      await tx.taskEvent.create({
        data: { taskId: id, sequence, type: 'task_complete', data: event.data as Prisma.InputJsonValue },
      });
      return true;
    });
  }

  async fail(id: string): Promise<boolean> {
    const result = await this.prisma.task.updateMany({
      where: { id, status: { in: ['creating_sandbox', 'executing'] } },
      data: { status: 'failed', completedAt: new Date() },
    });
    return result.count === 1;
  }

  async failWithEvent(id: string, message: string, event: SandboxEvent): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.task.updateMany({
        where: { id, status: { in: ['creating_sandbox', 'executing'] } },
        data: { status: 'failed', error: message, completedAt: new Date() },
      });
      if (updated.count !== 1) return false;
      const sequence = await tx.taskEvent.count({ where: { taskId: id } });
      if (sequence >= MAX_EVENT_BUFFER) throw new Error('No room for failure event');
      await tx.taskEvent.create({
        data: { taskId: id, sequence, type: 'error', data: event.data as Prisma.InputJsonValue },
      });
      return true;
    });
  }

  async listByUser(
    userId: string,
    status?: TaskStatus,
  ): Promise<TaskRecord[]> {
    const tasks = await this.prisma.task.findMany({
      where: {
        userId,
        ...(status ? { status: status as Task['status'] } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
    return tasks.map((t) => taskToRecord(t));
  }

  async delete(id: string): Promise<boolean> {
    const deleted = await this.prisma.task.deleteMany({
      where: { id, status: { in: ['completed', 'failed', 'interrupted'] }, OR: [
        { lifecycleVersion: 1, sandboxId: null }, { cleanupState: { in: ['confirmed', 'not_needed'] } },
      ] },
    });
    return deleted.count === 1;
  }

  async listByStatus(status?: TaskStatus): Promise<TaskRecord[]> {
    const tasks = await this.prisma.task.findMany({
      where: status ? { status: status as Task['status'] } : {},
      orderBy: { createdAt: 'desc' },
    });
    return tasks.map((t) => taskToRecord(t));
  }
}
