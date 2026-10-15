'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Download, StopCircle, Wifi, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TaskStatusBadge } from '@/components/task-status-badge';
import { TaskEventList } from '@/components/task-event-list';
import { useTaskStore } from '@/stores/task-store';
import { TEMPLATE_LABELS } from '@/types/api';
import type { TaskTemplate } from '@/types/api';

export default function TaskDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [cleanupError, setCleanupError] = useState<string | null>(null);
  const {
    currentTask,
    events,
    isLoadingDetail,
    wsStatus,
    error,
    fetchTask,
    connectStream,
    disconnectStream,
    interruptTask,
  } = useTaskStore();

  useEffect(() => {
    let active = true;
    if (params.id) void fetchTask(params.id).then((found) => {
      if (active && found) connectStream(params.id);
    });
    return () => { active = false; disconnectStream(); };
  }, [params.id, fetchTask, connectStream, disconnectStream]);

  if (isLoadingDetail) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!currentTask) {
    return (
      <div className="workspace-panel flex flex-col items-center justify-center py-16">
        <h2 className="text-lg font-medium">{error ?? 'Задача не найдена'}</h2>
        <Button variant="ghost" className="mt-4" onClick={() => router.push('/tasks')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          К списку задач
        </Button>
      </div>
    );
  }

  const isRunning = currentTask.status === 'executing' || currentTask.status === 'creating_sandbox';
  const date = new Date(currentTask.createdAt).toLocaleString('ru-RU');

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push('/tasks')} aria-label="К списку задач">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <TaskStatusBadge status={currentTask.status} />
            {currentTask.template && (
              <span className="text-xs text-muted-foreground">
                {TEMPLATE_LABELS[currentTask.template as TaskTemplate]}
              </span>
            )}
            {(isRunning || currentTask.status === 'pending') && <div className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
              {wsStatus === 'connected' ? (
                <Wifi className="h-3 w-3 text-green-500" />
              ) : (
                <WifiOff className="h-3 w-3 text-red-500" />
              )}
              {wsStatus}
            </div>}
          </div>
          <time className="text-xs text-muted-foreground">{date}</time>
        </div>
        {isRunning && (
          <Button variant="destructive" size="sm" onClick={() => { void interruptTask(currentTask.id).catch(() => {}); }}>
            <StopCircle className="mr-2 h-4 w-4" />
            Прервать
          </Button>
        )}
      </div>

      {currentTask.demo && <div role="status" className="rounded-lg border border-[#FFB020] bg-[#FFF4E5] p-3 text-sm text-[#6F4C00]">Демо-режим: результат создан тестовой средой без вызовов Cloud.ru Foundation Models и E2B.</div>}

      <Card className="workspace-panel">
        <CardHeader>
          <CardTitle className="text-base">Описание задачи</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap text-sm">{currentTask.text}</p>
        </CardContent>
      </Card>

      <Card className="workspace-panel"><CardHeader><CardTitle className="text-base">Среда задачи</CardTitle></CardHeader><CardContent className="space-y-2 text-sm">
        {currentTask.executionSnapshot ? <>
          <p>{currentTask.executionSnapshot.runtimeId === 'codex' ? 'Codex' : currentTask.executionSnapshot.runtimeId === 'opencode' ? 'OpenCode' : currentTask.executionSnapshot.runtimeId === 'hermes' ? 'Hermes' : 'Claude'} · {((currentTask.executionSnapshot.schemaVersion === 5 || currentTask.executionSnapshot.schemaVersion === 6 || currentTask.executionSnapshot.schemaVersion === 7) ? currentTask.executionSnapshot.material : currentTask.executionSnapshot.schemaVersion === 4 ? currentTask.executionSnapshot.executionPlan : currentTask.executionSnapshot)?.harnessName}</p>
          <p className="text-muted-foreground">Ревизия инструкций: {((currentTask.executionSnapshot.schemaVersion === 5 || currentTask.executionSnapshot.schemaVersion === 6 || currentTask.executionSnapshot.schemaVersion === 7) ? currentTask.executionSnapshot.material : currentTask.executionSnapshot.schemaVersion === 4 ? currentTask.executionSnapshot.executionPlan : currentTask.executionSnapshot)?.harnessRevisionId}</p>
          <p className="whitespace-pre-wrap">{((currentTask.executionSnapshot.schemaVersion === 5 || currentTask.executionSnapshot.schemaVersion === 6 || currentTask.executionSnapshot.schemaVersion === 7) ? currentTask.executionSnapshot.material : currentTask.executionSnapshot.schemaVersion === 4 ? currentTask.executionSnapshot.executionPlan : currentTask.executionSnapshot)?.instructions || 'Без дополнительных инструкций'}</p>
          {((currentTask.executionSnapshot.schemaVersion === 5 || currentTask.executionSnapshot.schemaVersion === 6 || currentTask.executionSnapshot.schemaVersion === 7) ? currentTask.executionSnapshot.material?.recipe : (currentTask.executionSnapshot.schemaVersion === 4 ? currentTask.executionSnapshot.executionPlan : currentTask.executionSnapshot)?.schemaVersion === 3) ? <p className="text-muted-foreground">Команды подготовки проверены для наблюдаемой сборки. {currentTask.preparationState === 'succeeded' ? 'В этой задаче команды успешно повторены.' : 'Повтор команд в этой задаче ещё не подтверждён.'} Идентичность образа подтверждается оператором.</p> : <p className="text-amber-700">Версия среды не закреплена</p>}
        </> : <p className="text-muted-foreground">Для исторической задачи выбор среды неизвестен.</p>}
      </CardContent></Card>

      {(currentTask.executionSnapshot?.schemaVersion === 3 || (currentTask.executionSnapshot?.schemaVersion === 4 && currentTask.executionSnapshot.executionPlan?.schemaVersion === 3) || ((currentTask.executionSnapshot?.schemaVersion === 5 || currentTask.executionSnapshot?.schemaVersion === 6 || currentTask.executionSnapshot?.schemaVersion === 7) && Boolean(currentTask.executionSnapshot.material?.recipe))) && <p role="status" className="text-sm text-muted-foreground">Подготовка: {({ not_required: 'не требуется', running: 'выполняется', succeeded: 'завершена', failed: 'ошибка' } as Record<string, string>)[currentTask.preparationState ?? ''] ?? 'ожидание'}</p>}
      {!isRunning && currentTask.status !== 'pending' && currentTask.cleanupState && !['confirmed', 'not_needed'].includes(currentTask.cleanupState) && <div role="status" className="rounded-md border border-amber-500 p-3 text-sm">Очистка среды: {({ pending: 'выполняется', failed: 'ошибка', unknown: 'ожидает подтверждения' } as Record<string, string>)[currentTask.cleanupState] ?? currentTask.cleanupState}. {currentTask.cleanupReason ?? 'Удаление задачи временно недоступно.'} {currentTask.cleanupState === 'failed' && <Button type="button" variant="outline" onClick={() => void api.tasks.retryCleanup(currentTask.id).then(() => fetchTask(currentTask.id)).catch(() => setCleanupError('Не удалось повторить очистку'))}>Повторить очистку</Button>}</div>}
      {cleanupError && <p role="alert" className="text-sm text-destructive">{cleanupError}</p>}

      {currentTask.error && (
        <Card className="workspace-panel border-destructive">
          <CardContent className="pt-6">
            <p className="text-sm text-destructive">{currentTask.error}</p>
          </CardContent>
        </Card>
      )}

      {currentTask.artifacts.length > 0 && (
        <Card className="workspace-panel">
          <CardHeader>
            <CardTitle className="text-base">Артефакты</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1">
              {currentTask.artifacts.map((a, index) => (
                <li key={`${a.path}-${index}`} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-2 text-sm last:border-0">
                  <span className="min-w-0 break-all text-xs">{a.path}</span>
                  <a href={`/api/tasks/${encodeURIComponent(currentTask.id)}/artifacts/${index}`} className="inline-flex shrink-0 items-center gap-2 rounded-[6px] px-2 py-1 font-medium text-[#146C43] hover:bg-[#E8F8F0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" aria-label={`Скачать ${a.path}`}>
                    <Download className="h-4 w-4" /> Скачать <span className="font-normal text-muted-foreground">({(a.size / 1024).toFixed(1)} КБ)</span>
                  </a>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Card className="workspace-panel">
        <CardHeader>
          <CardTitle className="text-base">События</CardTitle>
        </CardHeader>
        <TaskEventList events={events} />
      </Card>
    </div>
  );
}
