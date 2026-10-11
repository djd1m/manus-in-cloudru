'use client';

import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import type { TaskSummary } from '@/types/api';
import { TEMPLATE_LABELS } from '@/types/api';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TaskStatusBadge } from '@/components/task-status-badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useTaskStore } from '@/stores/task-store';

interface TaskCardProps {
  task: TaskSummary;
}

const ACTIVE_STATUSES = new Set(['pending', 'creating_sandbox', 'executing']);

export function TaskCard({ task }: TaskCardProps) {
  const deleteTask = useTaskStore((s) => s.deleteTask);
  const isDeletable = !ACTIVE_STATUSES.has(task.status);

  const date = new Date(task.createdAt).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Card className="workspace-card transition-colors hover:border-[#B5B5B5]">
        <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
          <div className="flex items-center gap-2">
            <TaskStatusBadge status={task.status} />
            {task.template && (
              <span className="text-xs text-muted-foreground">
                {TEMPLATE_LABELS[task.template]}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <time className="text-xs text-muted-foreground">{date}</time>
            {isDeletable && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    aria-label="Удалить задачу"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Удалить задачу?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Это действие нельзя отменить. Задача и все связанные данные будут удалены навсегда.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Отмена</AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={() => { void deleteTask(task.id).catch(() => {}); }}
                    >
                      Удалить
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <Link href={`/tasks/${task.id}`} className="block line-clamp-2 text-sm font-medium hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" aria-label={`Открыть задачу: ${task.text}`}>{task.text}</Link>
        </CardContent>
    </Card>
  );
}
