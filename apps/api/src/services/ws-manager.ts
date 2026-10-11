import type { WebSocket } from 'ws';
import type { SandboxEvent } from '@manusru/shared';

interface WsManagerLogger {
  info(obj: Record<string, unknown>, msg: string): void;
  debug(obj: Record<string, unknown>, msg: string): void;
  warn(obj: Record<string, unknown>, msg: string): void;
  info(msg: string): void;
}

export class WsManager {
  // Map<taskId, Set<WebSocket>>
  private subscribers = new Map<string, Set<WebSocket>>();

  constructor(private readonly logger: WsManagerLogger) {}

  /**
   * Add a WebSocket client to a task's subscriber list.
   * Creates the Set on first subscription for this taskId.
   */
  subscribe(taskId: string, ws: WebSocket): void {
    let subs = this.subscribers.get(taskId);

    if (subs === undefined) {
      subs = new Set<WebSocket>();
      this.subscribers.set(taskId, subs);
    }

    subs.add(ws);

    this.logger.info(
      { taskId, subscriberCount: subs.size },
      'WebSocket client subscribed to task',
    );
  }

  /**
   * Remove a WebSocket from a task's subscriber list.
   * Deletes the Set entirely when it becomes empty.
   */
  unsubscribe(taskId: string, ws: WebSocket): void {
    const subs = this.subscribers.get(taskId);

    if (subs === undefined) {
      return;
    }

    subs.delete(ws);

    if (subs.size === 0) {
      this.subscribers.delete(taskId);
      this.logger.debug({ taskId }, 'Last subscriber removed, cleaned up task entry');
    } else {
      this.logger.debug(
        { taskId, subscriberCount: subs.size },
        'WebSocket client unsubscribed from task',
      );
    }
  }

  /**
   * Broadcast an event to all open subscribers of a task.
   * Closed or erroring connections are pruned during iteration.
   */
  broadcast(taskId: string, event: SandboxEvent): void {
    const subs = this.subscribers.get(taskId);

    if (subs === undefined || subs.size === 0) {
      this.logger.debug({ taskId }, 'No subscribers for broadcast, skipping');
      return;
    }

    const payload = JSON.stringify(event);
    const stale: WebSocket[] = [];

    for (const ws of subs) {
      if (ws.readyState === ws.OPEN) {
        try {
          ws.send(payload);
        } catch (error) {
          this.logger.warn(
            { taskId, errorMessage: error instanceof Error ? error.message : String(error) },
            'Failed to send event to WebSocket client',
          );
          stale.push(ws);
        }
      } else {
        // Connection is closing or already closed — mark for pruning
        stale.push(ws);
      }
    }

    // Remove stale connections discovered during broadcast
    for (const ws of stale) {
      subs.delete(ws);
    }

    if (stale.length > 0) {
      this.logger.debug(
        { taskId, pruned: stale.length, remaining: subs.size },
        'Pruned stale WebSocket connections during broadcast',
      );
    }

    if (subs.size === 0) {
      this.subscribers.delete(taskId);
    }
  }

  /**
   * Get the number of active subscribers for a task.
   */
  getSubscriberCount(taskId: string): number {
    return this.subscribers.get(taskId)?.size ?? 0;
  }

  /**
   * Close all WebSocket connections across all tasks.
   * Used during graceful shutdown.
   */
  closeAll(): void {
    for (const taskId of [...this.subscribers.keys()]) {
      this.cleanup(taskId);
    }
    this.logger.info('Closed all WebSocket connections');
  }

  /**
   * Close all WebSocket connections for a task and remove the entry.
   * Called on task completion or failure.
   */
  cleanup(taskId: string): void {
    const subs = this.subscribers.get(taskId);

    if (subs === undefined) {
      return;
    }

    for (const ws of subs) {
      try {
        ws.close();
      } catch (error) {
        this.logger.warn(
          { taskId, errorMessage: error instanceof Error ? error.message : String(error) },
          'Error closing WebSocket during cleanup',
        );
      }
    }

    this.subscribers.delete(taskId);

    this.logger.info({ taskId }, 'Cleaned up all WebSocket subscribers for task');
  }
}

// ── Singleton ──────────────────────────────────────────────────────────────

let _instance: WsManager | undefined;

/**
 * Initialise (or replace) the module-level singleton.
 * Must be called once at application startup before routes are registered.
 */
export function createWsManager(logger: WsManagerLogger): WsManager {
  _instance = new WsManager(logger);
  return _instance;
}

/**
 * Return the singleton instance.
 * Throws if `createWsManager` has not been called first.
 */
export function getWsManager(): WsManager {
  if (_instance === undefined) {
    throw new Error('WsManager singleton not initialised — call createWsManager first');
  }
  return _instance;
}
