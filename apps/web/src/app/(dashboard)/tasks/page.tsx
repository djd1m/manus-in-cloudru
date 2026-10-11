'use client';

import { useEffect } from 'react';
import { ListTodo } from 'lucide-react';
import { useTaskStore } from '@/stores/task-store';
import { TaskCard } from '@/components/task-card';
import { TaskCreateDialog } from '@/components/task-create-dialog';
import { Skeleton } from '@/components/ui/skeleton';

export default function TasksPage() {
  const { tasks, isLoadingList, error, fetchTasks } = useTaskStore();

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Рабочее пространство</p>
        <h1 className="text-3xl font-semibold tracking-tight">С чего начнём?</h1>
        <p className="text-muted-foreground">Опишите задачу. Агент выполнит её в отдельной среде, а ход работы появится здесь.</p>
      </div>
      <TaskCreateDialog />

      <section aria-labelledby="task-history-title" className="space-y-4">
        <div className="flex items-center justify-between"><h2 id="task-history-title" className="text-lg font-semibold">История задач</h2><span className="text-sm text-muted-foreground">{tasks.length}</span></div>
        {error && <div role="alert" className="workspace-card p-4 text-sm text-destructive">{error} <button type="button" className="ml-2 underline" onClick={() => void fetchTasks()}>Повторить</button></div>}

      {isLoadingList ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <ListTodo className="h-12 w-12 text-muted-foreground/50" />
          <h2 className="mt-4 text-lg font-medium">Нет задач</h2>
          <p className="mt-2 text-sm text-muted-foreground">Ваши задачи появятся здесь после запуска.</p>
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
        </div>
      )}
      </section>
    </div>
  );
}
