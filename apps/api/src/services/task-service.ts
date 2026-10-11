/**
 * @deprecated Use TaskRepository from './task-repository.ts' instead.
 * This in-memory implementation is kept as a fallback for testing without a database.
 */
import { randomUUID } from 'node:crypto';

import type { SandboxEvent } from '@manusru/shared';

// ── Types ────────────────────────────────────────────────────────────────────

const MAX_EVENT_BUFFER = 500;

interface TaskRecord {
  id: string;
  text: string;
  template: string | null;
  status:
    | 'pending'
    | 'creating_sandbox'
    | 'executing'
    | 'completed'
    | 'failed'
    | 'interrupted';
  createdAt: Date;
  completedAt: Date | null;
  error: string | null;
  sessionId: string | null;
  artifacts: Array<{ path: string; size: number }>;
  events: SandboxEvent[];
}

export type { TaskRecord };

// ── Service ──────────────────────────────────────────────────────────────────

export class TaskService {
  private tasks = new Map<string, TaskRecord>();

  /**
   * Creates a new task record in pending state and returns it.
   */
  create(text: string, template: string | null): TaskRecord {
    const id = randomUUID();
    const record: TaskRecord = {
      id,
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
    this.tasks.set(id, record);
    return record;
  }

  /**
   * Returns the task record for the given id, or undefined if not found.
   */
  getById(id: string): TaskRecord | undefined {
    return this.tasks.get(id);
  }

  /**
   * Updates the status of an existing task. Silently ignores unknown ids.
   */
  updateStatus(id: string, status: TaskRecord['status']): void {
    const record = this.tasks.get(id);
    if (record === undefined) {
      return;
    }
    record.status = status;
  }

  /**
   * Appends a sandbox event to the task's event log.
   * Capped at MAX_EVENT_BUFFER (500) to limit memory usage.
   * Silently ignores unknown ids.
   */
  addEvent(id: string, event: SandboxEvent): void {
    const record = this.tasks.get(id);
    if (record === undefined) {
      return;
    }
    if (record.events.length < MAX_EVENT_BUFFER) {
      record.events.push(event);
    }
  }

  /**
   * Returns the event buffer for a task, or empty array if not found.
   */
  getEventBuffer(id: string): SandboxEvent[] {
    return this.tasks.get(id)?.events ?? [];
  }

  /**
   * Sets the Sandbox Agent session ID for a task.
   */
  setSessionId(id: string, sessionId: string): void {
    const record = this.tasks.get(id);
    if (record !== undefined) {
      record.sessionId = sessionId;
    }
  }

  /**
   * Sets the error message for a task.
   */
  setError(id: string, message: string): void {
    const record = this.tasks.get(id);
    if (record !== undefined) {
      record.error = message;
    }
  }

  /**
   * Replaces the artifact list for a task.
   * Silently ignores unknown ids.
   */
  setArtifacts(
    id: string,
    artifacts: Array<{ path: string; size: number }>,
  ): void {
    const record = this.tasks.get(id);
    if (record === undefined) {
      return;
    }
    record.artifacts = artifacts;
  }

  /**
   * Marks a task as completed and records the completion timestamp.
   * Silently ignores unknown ids.
   */
  complete(id: string): void {
    const record = this.tasks.get(id);
    if (record === undefined) {
      return;
    }
    record.status = 'completed';
    record.completedAt = new Date();
  }

  /**
   * Marks a task as failed and records the completion timestamp.
   * Silently ignores unknown ids.
   */
  fail(id: string): void {
    const record = this.tasks.get(id);
    if (record === undefined) {
      return;
    }
    record.status = 'failed';
    record.completedAt = new Date();
  }

  /**
   * Returns all tasks, optionally filtered by status.
   */
  listByStatus(status?: TaskRecord['status']): TaskRecord[] {
    const all = Array.from(this.tasks.values());
    if (status === undefined) {
      return all;
    }
    return all.filter((t) => t.status === status);
  }
}

// ── Singleton ────────────────────────────────────────────────────────────────

export const taskService = new TaskService();
