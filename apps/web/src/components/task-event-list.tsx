'use client';

import { useEffect, useRef, useMemo } from 'react';
import type { TaskEvent } from '@/types/api';
import { TaskEventItem } from '@/components/task-event-item';
import { ConsoleOutputItem } from '@/components/console-output-item';

interface TaskEventListProps {
  events: TaskEvent[];
}

type EventRun =
  | { kind: 'console'; events: TaskEvent[] }
  | { kind: 'event'; event: TaskEvent };

/**
 * Partition events into "runs": contiguous console_output events are grouped
 * into a single ConsoleOutputItem, everything else renders as TaskEventItem.
 */
function partitionEvents(events: TaskEvent[]): EventRun[] {
  const runs: EventRun[] = [];
  let consoleBuffer: TaskEvent[] = [];

  function flushConsole() {
    if (consoleBuffer.length > 0) {
      runs.push({ kind: 'console', events: consoleBuffer });
      consoleBuffer = [];
    }
  }

  for (const event of events) {
    if (event.type === 'console_output') {
      consoleBuffer.push(event);
    } else {
      flushConsole();
      runs.push({ kind: 'event', event });
    }
  }
  flushConsole();

  return runs;
}

export function TaskEventList({ events }: TaskEventListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldFollowRef = useRef(true);

  useEffect(() => {
    const container = containerRef.current;
    if (container && shouldFollowRef.current) container.scrollTop = container.scrollHeight;
  }, [events.length]);

  const runs = useMemo(() => partitionEvents(events), [events]);

  if (events.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
        Ожидание событий...
      </div>
    );
  }

  return (
    <div ref={containerRef} className="max-h-[500px] overflow-y-auto" role="log" aria-label="События задачи" tabIndex={0} onScroll={(event) => {
      const element = event.currentTarget;
      shouldFollowRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 48;
    }}>
      <div className="space-y-2 p-4">
        {runs.map((run, i) =>
          run.kind === 'console' ? (
            <ConsoleOutputItem key={`console-${run.events[0].timestamp}-${i}`} events={run.events} />
          ) : (
            <TaskEventItem key={`${run.event.timestamp}-${i}`} event={run.event} />
          ),
        )}
      </div>
    </div>
  );
}
