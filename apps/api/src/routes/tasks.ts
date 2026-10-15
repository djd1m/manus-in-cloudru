import type { FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { CreateTaskBodySchema, TaskParamsSchema, SendMessageBodySchema, TaskListQuerySchema } from '../schemas.js';
import type { TaskRepository } from '../services/task-repository.js';
import type { WsManager } from '../services/ws-manager.js';
import type { RateLimiter } from '../middleware/rate-limiter.js';
import type { SandboxManager } from '@manusru/sandbox';
import type { FmRuntimeCredential, WebRelayHost } from '@manusru/sandbox';
import { FmCredentialUnavailableError } from '../services/fm-settings.js';
import { executeTask } from '../services/execute-task.js';
import { HarnessConflict } from '../services/harness-library.js';
import { RuntimeUnavailable } from '../services/runtime-admission.js';
import type { PrismaClient } from '@manusru/db';
import { invalidateCurrentCredentialCheck } from '../services/runtime-admission.js';
import type { ExecutionSnapshot, ExecutionSelection, TaskWebBinding } from '@manusru/shared';

export interface TaskRouteDeps {
  db: PrismaClient;
  taskRepository: TaskRepository;
  wsManager: WsManager;
  rateLimiter: RateLimiter;
  sandboxManager: SandboxManager;
  authorizeLaunch: (input: { userId: string; text: string; template: string | null; executionMode: 'live' | 'demo'; selection: ExecutionSelection;
    templateReference: string; modelId: string; taskTimeoutMs?: number; preparationAvailable?: boolean }) => Promise<{
      task: { id: string; createdAt: Date; executionMode: string; template: string | null }; snapshot: ExecutionSnapshot; credential: FmRuntimeCredential }>;
  isSandboxConfigured: () => boolean;
  sandboxMode?: 'live' | 'demo';
  templateReference: string;
  taskTimeoutMs?: number;
  createWebHost?: (taskId: string, ownerId: string, binding: TaskWebBinding) => WebRelayHost;
}

export async function taskRoutes(
  app: FastifyInstance,
  opts: TaskRouteDeps,
): Promise<void> {
  const { taskRepository, wsManager, rateLimiter, sandboxManager } = opts;

  /**
   * GET /
   * Lists tasks for the authenticated user.
   */
  app.get('/', { preHandler: [app.authenticate] }, async (req, reply) => {
    let query;
    try {
      query = TaskListQuerySchema.parse(req.query);
    } catch (error) {
      if (error instanceof ZodError) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'VALIDATION_ERROR',
          message: 'Неверные параметры запроса',
          details: error.issues,
        });
      }
      throw error;
    }

    const tasks = await taskRepository.listByUser(req.user!.id, query.status);

    return reply.send({
      tasks: tasks.map((t) => ({
        id: t.id,
        text: t.text,
        template: t.template,
        status: t.status,
        createdAt: t.createdAt.toISOString(),
        completedAt: t.completedAt?.toISOString() ?? null,
      })),
    });
  });

  /**
   * POST /
   * Creates a new task and launches sandbox execution.
   */
  app.post('/', { preHandler: [app.authenticate] }, async (req, reply) => {
    let body;
    try {
      body = CreateTaskBodySchema.parse(req.body);
    } catch (error) {
      if (error instanceof ZodError) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'VALIDATION_ERROR',
          message: 'Неверные данные запроса',
          details: error.issues,
        });
      }
      throw error;
    }

    // Rate limit check (per IP — use req.ip which respects Fastify trustProxy setting)
    if (rateLimiter.isExceeded(req.ip)) {
      const retryAfter = rateLimiter.getRetryAfter(req.ip);
      reply.header('Retry-After', String(retryAfter));
      req.log.warn({ ip: req.ip, userId: req.user?.id, retryAfter }, 'Rate limit exceeded');
      return reply.status(429).send({
        statusCode: 429,
        error: 'RATE_LIMIT_EXCEEDED',
        message: `Слишком много запросов. Повторите попытку через ${retryAfter} сек.`,
        retryAfterMs: retryAfter * 1000,
      });
    }

    const userId = req.user!.id;
    if (!opts.isSandboxConfigured()) {
      return reply.status(409).send({ error: 'SANDBOX_NOT_CONFIGURED', message: 'Личный сервер E2B не настроен' });
    }
    rateLimiter.increment(req.ip);
    let launch;
    try {
      launch = await opts.authorizeLaunch({
        userId, text: body.text, template: body.template, executionMode: opts.sandboxMode ?? 'live',
        selection: body, templateReference: opts.templateReference, modelId: '', taskTimeoutMs: opts.taskTimeoutMs, preparationAvailable: (opts.sandboxMode ?? 'live') === 'live',
      });
    } catch (error) {
      if (error instanceof HarnessConflict) return reply.status(409).send({ error: 'SELECTION_STALE', message: error.message });
      if (error instanceof RuntimeUnavailable || error instanceof FmCredentialUnavailableError) return reply.status(409).send({ error: 'RUNTIME_UNAVAILABLE', message: error.message });
      throw error;
    }
    const { task, snapshot, credential: fm } = launch;

    app.log.info(
      { taskId: task.id, userId, template: task.template },
      'Task created',
    );

    // Launch sandbox execution (non-blocking)
    setImmediate(() => {
      executeTask(
        task.id,
        body.text,
        body.template,
        sandboxManager,
        taskRepository,
        wsManager,
        app.log,
        fm,
        snapshot,
        snapshot.schemaVersion === 4 || snapshot.schemaVersion === 5 || snapshot.schemaVersion === 6 || snapshot.schemaVersion === 7 ? () => invalidateCurrentCredentialCheck(opts.db, userId, snapshot.authorization, snapshot.runtimeId) : undefined,
        snapshot.schemaVersion === 4 && snapshot.web ? opts.createWebHost?.(task.id, userId, snapshot.web) : undefined,
      ).catch((error) => {
        app.log.error({ taskId: task.id, err: error }, 'Unhandled error in executeTask');
      });
    });

    return reply.status(201).send({
      taskId: task.id,
      status: 'pending',
      demo: task.executionMode === 'demo',
      createdAt: task.createdAt.toISOString(),
    });
  });

  app.get('/:id/artifacts/:index', { preHandler: [app.authenticate] }, async (req, reply) => {
    const params = req.params as { id: string; index: string };
    const parsed = TaskParamsSchema.safeParse({ id: params.id });
    const index = Number(params.index);
    if (!parsed.success || !Number.isSafeInteger(index) || index < 0) {
      return reply.status(400).send({ error: 'VALIDATION_ERROR' });
    }
    const task = await taskRepository.getById(parsed.data.id);
    if (!task || task.purpose !== 'user') return reply.status(404).send({ error: 'NOT_FOUND' });
    if (task.userId !== req.user!.id) return reply.status(403).send({ error: 'FORBIDDEN' });
    const item = task.artifacts[index];
    if (!item) return reply.status(404).send({ error: 'NOT_FOUND' });
    const artifact = await taskRepository.getArtifact(task.id, item.path);
    if (!artifact) return reply.status(404).send({ error: 'NOT_FOUND' });
    const filename = item.path.split('/').at(-1) ?? 'artifact';
    reply.header('Cache-Control', 'private, no-store');
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    reply.type('application/octet-stream');
    return reply.send(artifact.content);
  });

  /**
   * GET /:id
   * Returns task details and its event log.
   */
  app.get('/:id', { preHandler: [app.authenticate] }, async (req, reply) => {
    let params;
    try {
      params = TaskParamsSchema.parse(req.params);
    } catch (error) {
      if (error instanceof ZodError) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'VALIDATION_ERROR',
          message: 'Неверный идентификатор задачи',
          details: error.issues,
        });
      }
      throw error;
    }

    const task = await taskRepository.getById(params.id);
    if (task === undefined || task.purpose !== 'user') {
      return reply.status(404).send({
        statusCode: 404,
        error: 'NOT_FOUND',
        message: 'Задача не найдена',
      });
    }

    if (task.userId !== req.user!.id) {
      return reply.status(403).send({
        statusCode: 403,
        error: 'FORBIDDEN',
        message: 'Нет доступа к этой задаче',
      });
    }

    return reply.send({
      task: {
        id: task.id,
        text: task.text,
        template: task.template,
        status: task.status,
        createdAt: task.createdAt.toISOString(),
        completedAt: task.completedAt?.toISOString() ?? null,
        error: task.error,
        artifacts: task.artifacts,
        demo: task.executionMode === 'demo',
        executionSnapshot: task.executionSnapshot,
        preparationState: task.preparationState, cleanupState: task.cleanupState, cleanupReason: task.cleanupReason, createOutcome: task.createOutcome,
      },
      events: task.events,
    });
  });

  /**
   * DELETE /:id
   * Deletes a task. Cannot delete active tasks.
   */
  app.delete('/:id', { preHandler: [app.authenticate] }, async (req, reply) => {
    let params;
    try {
      params = TaskParamsSchema.parse(req.params);
    } catch (error) {
      if (error instanceof ZodError) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'VALIDATION_ERROR',
          message: 'Неверный идентификатор задачи',
          details: error.issues,
        });
      }
      throw error;
    }

    const task = await taskRepository.getById(params.id);
    if (task === undefined || task.purpose !== 'user') {
      return reply.status(404).send({
        statusCode: 404,
        error: 'NOT_FOUND',
        message: 'Задача не найдена',
      });
    }

    if (task.userId !== req.user!.id) {
      return reply.status(403).send({
        statusCode: 403,
        error: 'FORBIDDEN',
        message: 'Нет доступа к этой задаче',
      });
    }

    if (task.status === 'pending' || task.status === 'executing' || task.status === 'creating_sandbox') {
      return reply.status(409).send({
        statusCode: 409,
        error: 'TASK_ACTIVE',
        message: 'Нельзя удалить активную задачу',
        status: task.status,
      });
    }

    const deleted = await taskRepository.delete(params.id);
    if (deleted === false) return reply.status(409).send({ error: 'TASK_ACTIVE', message: 'Задача стала активной' });

    app.log.info({ taskId: params.id }, 'Task deleted');

    return reply.status(204).send();
  });

  app.post('/:id/retry-cleanup', { preHandler: [app.authenticate] }, async (req, reply) => {
    const params = TaskParamsSchema.parse(req.params);
    const task = await taskRepository.getById(params.id);
    if (!task || task.purpose !== 'user' || task.userId !== req.user!.id) return reply.status(404).send({ error: 'NOT_FOUND' });
    const sandboxId = await taskRepository.beginCleanupRetry(params.id, req.user!.id);
    if (!sandboxId) return reply.status(409).send({ error: 'CLEANUP_NOT_RETRYABLE' });
    let killFailed = false;
    try { await sandboxManager.killById(sandboxId); }
    catch { killFailed = true; }
    await taskRepository.lifecycleCleanup(params.id, killFailed ? 'failed' : 'confirmed');
    return reply.send({ taskId: params.id, cleanupState: (await taskRepository.getById(params.id))?.cleanupState });
  });

  /**
   * POST /:id/interrupt
   * Interrupts a running task.
   */
  app.post('/:id/interrupt', { preHandler: [app.authenticate] }, async (req, reply) => {
    let params;
    try {
      params = TaskParamsSchema.parse(req.params);
    } catch (error) {
      if (error instanceof ZodError) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'VALIDATION_ERROR',
          message: 'Неверный идентификатор задачи',
          details: error.issues,
        });
      }
      throw error;
    }

    const task = await taskRepository.getById(params.id);
    if (task === undefined || task.purpose !== 'user') {
      return reply.status(404).send({
        statusCode: 404,
        error: 'NOT_FOUND',
        message: 'Задача не найдена',
      });
    }

    if (task.userId !== req.user!.id) {
      return reply.status(403).send({
        statusCode: 403,
        error: 'FORBIDDEN',
        message: 'Нет доступа к этой задаче',
      });
    }

    if (task.status !== 'executing' && task.status !== 'creating_sandbox') {
      return reply.status(409).send({
        statusCode: 409,
        error: 'TASK_NOT_RUNNING',
        message: 'Задача не выполняется',
        status: task.status,
      });
    }

    const changed = await taskRepository.updateStatus(params.id, 'interrupted');
    if (changed === false) {
      return reply.status(409).send({ error: 'TASK_NOT_RUNNING', message: 'Задача уже завершилась' });
    }
    await sandboxManager.interrupt(params.id);

    app.log.info({ taskId: params.id }, 'Task interrupted');

    wsManager.broadcast(params.id, {
      type: 'status_changed' as import('@manusru/shared').SandboxEvent['type'],
      data: { status: 'interrupted' },
      timestamp: Date.now(),
    });

    return reply.send({ taskId: params.id, status: 'interrupted' });
  });

  /**
   * POST /:id/message
   * Sends a follow-up message to a running task.
   */
  app.post('/:id/message', { preHandler: [app.authenticate] }, async (req, reply) => {
    let params;
    let body;
    try {
      params = TaskParamsSchema.parse(req.params);
    } catch (error) {
      if (error instanceof ZodError) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'VALIDATION_ERROR',
          message: 'Неверный идентификатор задачи',
          details: error.issues,
        });
      }
      throw error;
    }

    try {
      body = SendMessageBodySchema.parse(req.body);
    } catch (error) {
      if (error instanceof ZodError) {
        return reply.status(400).send({
          statusCode: 400,
          error: 'VALIDATION_ERROR',
          message: 'Неверные данные сообщения',
          details: error.issues,
        });
      }
      throw error;
    }

    const task = await taskRepository.getById(params.id);
    if (task === undefined || task.purpose !== 'user') {
      return reply.status(404).send({
        statusCode: 404,
        error: 'NOT_FOUND',
        message: 'Задача не найдена',
      });
    }

    if (task.userId !== req.user!.id) {
      return reply.status(403).send({
        statusCode: 403,
        error: 'FORBIDDEN',
        message: 'Нет доступа к этой задаче',
      });
    }

    if (task.status !== 'executing') {
      return reply.status(409).send({
        statusCode: 409,
        error: 'TASK_NOT_RUNNING',
        message: 'Задача не выполняется',
        status: task.status,
      });
    }

    if (!task.sessionId) {
      return reply.status(409).send({
        statusCode: 409,
        error: 'SESSION_NOT_READY',
        message: 'Сессия агента ещё не инициализирована',
      });
    }

    // Message forwarding requires SandboxAgentClient.getAgentClient() — not yet available.
    // Return 501 until sandbox message forwarding is implemented.
    return reply.status(501).send({
      statusCode: 501,
      error: 'NOT_IMPLEMENTED',
      message: 'Пересылка сообщений агенту ещё не реализована',
    });
  });
}
