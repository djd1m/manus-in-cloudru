'use client';

import { useState } from 'react';
import type { TaskEvent } from '@/types/api';
import { ChevronRight, Terminal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

interface ConsoleOutputItemProps {
  events: TaskEvent[];
}

export function ConsoleOutputItem({ events }: ConsoleOutputItemProps) {
  const [open, setOpen] = useState(false);

  if (events.length === 0) return null;

  const lines = events.map((e) => (e.data.text as string) ?? '');
  const time = new Date(events[0].timestamp).toLocaleTimeString('ru-RU');

  return (
    <div className="rounded-md bg-muted/50">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 p-3 text-left"
      >
        <Terminal className="h-4 w-4 shrink-0 text-muted-foreground" />
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium">Вывод консоли</span>
          <Badge variant="secondary" className="text-xs">
            {events.length} {events.length === 1 ? 'строка' : events.length < 5 ? 'строки' : 'строк'}
          </Badge>
          <time className="text-xs text-muted-foreground">{time}</time>
        </div>
        <ChevronRight
          className={cn(
            'ml-auto h-4 w-4 shrink-0 text-muted-foreground transition-transform',
            open && 'rotate-90',
          )}
        />
      </button>
      {open && (
        <pre className="mx-3 mb-3 max-h-80 overflow-auto rounded bg-black p-3 font-mono text-xs leading-relaxed text-green-400">
          {lines.join('\n')}
        </pre>
      )}
    </div>
  );
}
