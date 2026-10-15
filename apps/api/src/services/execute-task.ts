import type { SandboxEvent } from '@manusru/shared';
import type { ExecutionSnapshot } from '@manusru/shared';
import { executionMaterialOf } from '@manusru/shared';
import type { SandboxManager } from '@manusru/sandbox';
import type { FmRuntimeCredential } from '@manusru/sandbox';
import { SandboxError } from '@manusru/sandbox';
import type { TaskRepository } from './task-repository.js';
import type { WsManager } from './ws-manager.js';
import { decodeSourceBundle } from './harness-archive.js';
import type { WebRelayHost } from '@manusru/sandbox';

interface ExecuteTaskLogger {
  info(obj: Record<string, unknown>, msg: string): void;
  error(obj: Record<string, unknown>, msg: string): void;
}

export async function executeTask(
  taskId: string,
  text: string,
  template: string | null,
  sandboxManager: SandboxManager,
  taskRepository: TaskRepository,
  wsManager: WsManager,
  logger: ExecuteTaskLogger,
  fm: FmRuntimeCredential,
  executionSnapshot?: ExecutionSnapshot,
  onPreciseCredentialFailure?: () => Promise<void>,
  webHost?: WebRelayHost,
): Promise<void> {
  const creating = await taskRepository.updateStatus(taskId, 'creating_sandbox');
  if (creating === false) return;
  wsManager.broadcast(taskId, {
    type: 'status_changed' as SandboxEvent['type'],
    data: { status: 'creating_sandbox' },
    timestamp: Date.now(),
  });

  let preciseCredentialFailure = false;
  try {
    const plan = executionMaterialOf(executionSnapshot);
    const binding = plan?.sourceBinding;
    const harnessSource = binding ? (() => {
      return taskRepository.loadSelectedSource(taskId, executionSnapshot!).then((bundle) => {
        const inspected = decodeSourceBundle(Buffer.from(bundle), binding.contentDigest);
        if (binding.selectedSourceEntries.some((entry) => !inspected.files.some((file) => file.path === entry))) throw new Error('Selected entry unavailable');
        return { revisionId: plan!.harnessRevisionId, entries: binding.selectedSourceEntries, files: inspected.files };
      });
    })() : undefined;
    const selectedSource = await harnessSource;
    const taskInput = {
      taskId,
      text,
      files: [] as Array<{ name: string; content: Buffer; size: number }>,
      template: template as 'research' | 'code' | 'browse' | 'webapp' | 'document' | null,
      executionSnapshot,
      webHost,
      harnessSource: selectedSource,
      deadlineAt: (await taskRepository.getById(taskId))?.executionDeadlineAt?.getTime(),
    };

    const executing = await taskRepository.updateStatus(taskId, 'executing');
    if (executing === false) return;
    wsManager.broadcast(taskId, {
      type: 'status_changed' as SandboxEvent['type'],
      data: { status: 'executing' },
      timestamp: Date.now(),
    });

    let finalEvent: SandboxEvent | undefined;
    for await (const event of sandboxManager.createAndExecute(
      taskInput, fm, (artifacts) => taskRepository.persistArtifacts(taskId, artifacts),
      { pending: () => taskRepository.lifecyclePending(taskId), notCreated: () => taskRepository.lifecycleNotCreated(taskId), known: (id) => taskRepository.lifecycleKnown(taskId, id),
        unknown: () => taskRepository.lifecycleUnknown(taskId), cleanup: (state) => taskRepository.lifecycleCleanup(taskId, state),
        preparation: (state) => taskRepository.lifecyclePreparation(taskId, state) },
    )) {
      // Check if task was interrupted externally
      const task = await taskRepository.getById(taskId);
      if (task?.status === 'interrupted') {
        logger.info({ taskId }, 'Task interrupted, stopping execution');
        break;
      }

      if (event.type === 'task_complete') {
        finalEvent = event;
        continue;
      }
      if (event.type === 'error' && ['invalid_api_key', 'authentication_error'].includes(String(event.data['code'] ?? ''))) preciseCredentialFailure = true;

      // Buffer event (capped at 500) and fan out after persistence.
      await taskRepository.addEvent(taskId, event);
      wsManager.broadcast(taskId, event);

    }

    const task = await taskRepository.getById(taskId);
    if (task && task.status === 'executing') {
      if (!finalEvent) throw new SandboxError('Agent finished without a result', 'STREAM_ERROR', taskId);
      const committed = await taskRepository.completeWithEvent(taskId, finalEvent);
      if (committed) {
        wsManager.broadcast(taskId, finalEvent);
        logger.info({ taskId, durationMs: Date.now() - task.createdAt.getTime() }, 'Task completed');
      }
    }
  } catch (error: unknown) {
    const current = await taskRepository.getById(taskId);
    if (current?.status === 'interrupted') return;
    let publicEvent: SandboxEvent;
    let storedMessage: string;
    if (error instanceof SandboxError) {
      logger.error({ taskId, code: error.code }, 'Sandbox error');
      storedMessage = error.message;
      publicEvent = {
        type: 'error',
        data: { message: error.code === 'WEB_CAPABILITY_FAILED' ? 'Веб-доступ для задачи недоступен' : 'Ошибка выполнения задачи', code: error.code },
        timestamp: Date.now(),
      };
    } else {
      logger.error({ taskId, kind: error instanceof Error ? error.name : 'unknown' }, 'Unexpected task execution error');
      storedMessage = 'Internal error';
      publicEvent = {
        type: 'error',
        data: { message: 'Внутренняя ошибка' },
        timestamp: Date.now(),
      };
    }
    const failed = await taskRepository.failWithEvent(taskId, storedMessage, publicEvent);
    if (failed) wsManager.broadcast(taskId, publicEvent);
    if (preciseCredentialFailure) await onPreciseCredentialFailure?.();
  } finally {
    webHost?.revoke();
    wsManager.cleanup(taskId);
  }
}
