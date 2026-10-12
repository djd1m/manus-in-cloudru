import type { FastifyInstance } from 'fastify';
import type { WsManager } from '../services/ws-manager.js';
import type { TaskRepository } from '../services/task-repository.js';

export interface WsStreamRouteDeps {
  taskRepository: TaskRepository;
  wsManager: WsManager;
  allowedOrigins: string[];
}

/**
 * WS /stream
 * Streams sandbox events for a task to the connected client in real time.
 */
export async function wsStreamRoutes(
  app: FastifyInstance,
  opts: WsStreamRouteDeps,
): Promise<void> {
  const { taskRepository, wsManager } = opts;

  app.get('/:id/stream', { websocket: true }, async (socket, req) => {
    const { id: taskId } = req.params as { id: string };

    if (req.headers.origin && !opts.allowedOrigins.includes(req.headers.origin)) {
      socket.close(4003, 'Origin forbidden');
      return;
    }

    // Browser WebSockets carry the session cookie and an Origin header.
    app.log.info(
      { taskId, hasCookie: !!req.headers.cookie, hasUser: !!req.user },
      'WS stream connection attempt',
    );
    if (!req.user) {
      app.log.warn({ taskId, ip: req.ip }, 'WS rejected: unauthenticated');
      socket.close(4001, 'Unauthorized');
      return;
    }

    // Validate UUID format
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!UUID_RE.test(taskId)) {
      socket.close(4000, 'Invalid task ID');
      return;
    }

    const task = await taskRepository.getById(taskId);

    if (task === undefined || task.purpose !== 'user') {
      app.log.warn({ taskId }, 'WebSocket stream requested for unknown task');
      socket.close(4004, 'Task not found');
      return;
    }

    if (task.userId !== req.user.id) {
      app.log.warn(
        { taskId, requestingUserId: req.user.id, ip: req.ip },
        'WS rejected: forbidden',
      );
      socket.close(4003, 'Forbidden');
      return;
    }

    // Register first, then re-read durable state. Completion can occur while the
    // first ownership lookup is in flight; the second read closes that gap.
    wsManager.subscribe(taskId, socket);
    socket.on('close', (code: number) => {
      wsManager.unsubscribe(taskId, socket);
      app.log.debug({ taskId, code }, 'WebSocket disconnected');
    });
    socket.on('error', () => {
      wsManager.unsubscribe(taskId, socket);
      app.log.warn({ taskId }, 'WebSocket error on task stream');
    });
    const current = await taskRepository.getById(taskId);
    if (socket.readyState !== socket.OPEN) {
      wsManager.unsubscribe(taskId, socket);
      return;
    }
    if (!current || current.purpose !== 'user' || current.userId !== req.user.id) {
      wsManager.unsubscribe(taskId, socket);
      socket.close(4003, 'Forbidden');
      return;
    }

    // Replay buffered events for reconnects
    for (const event of current.events) {
      if (socket.readyState === socket.OPEN) {
        socket.send(JSON.stringify(event));
      }
    }

    if (['completed', 'failed', 'interrupted'].includes(current.status)) {
      wsManager.unsubscribe(taskId, socket);
      socket.close(1000, 'Task already finished');
      return;
    }

    // Send current task state for UI hydration
    if (socket.readyState !== socket.OPEN) return;
    socket.send(
      JSON.stringify({
        type: 'task_state',
        data: {
          id: current.id,
          status: current.status,
          createdAt: current.createdAt.toISOString(),
        },
        timestamp: Date.now(),
      }),
    );

    app.log.debug(
      { taskId, remoteAddress: req.ip, subscriberCount: wsManager.getSubscriberCount(taskId) },
      'WebSocket client connected to task stream',
    );

  });
}
