import type { TaskEvent } from '@/types/api';
import { EVENT_TYPE_LABELS, STATUS_LABELS } from '@/types/api';
import type { TaskStatus } from '@/types/api';
import { cn } from '@/lib/utils';
import { MessageSquare, Wrench, CheckCircle2, AlertCircle, FileText, Bot, Package } from 'lucide-react';
import { MarkdownRenderer } from './markdown-renderer';
import { CopyButton } from './copy-button';

const EVENT_ICONS: Record<string, React.ReactNode> = {
  agent_message: <MessageSquare className="h-4 w-4" />,
  tool_call: <Wrench className="h-4 w-4" />,
  tool_result: <CheckCircle2 className="h-4 w-4" />,
  subagent_spawn: <Bot className="h-4 w-4" />,
  file_created: <FileText className="h-4 w-4" />,
  error: <AlertCircle className="h-4 w-4" />,
  task_complete: <CheckCircle2 className="h-4 w-4" />,
  artifacts_ready: <Package className="h-4 w-4" />,
};

const MARKDOWN_EVENT_TYPES = new Set(['task_complete', 'agent_message']);

interface TaskEventItemProps {
  event: TaskEvent;
}

function formatEventMessage(event: TaskEvent): string {
  const { type, data } = event;

  if (type === 'status_changed' || type === 'task_state') {
    const status = data.status;
    return typeof status === 'string' && status in STATUS_LABELS
      ? STATUS_LABELS[status as TaskStatus]
      : 'Статус обновлён';
  }

  if (type === 'artifacts_ready') {
    const files = Array.isArray(data.files) ? data.files : [];
    const names = files.filter((file): file is { path: string } => typeof file === 'object' && file !== null && typeof file.path === 'string').map((file) => file.path);
    return names.length ? names.join(', ') : 'Файлы готовы к скачиванию';
  }

  if (type === 'task_complete') {
    const result = data.result as string | undefined;
    return result ? result : 'Задача завершена';
  }

  if (type === 'tool_call') {
    const tool = data.tool as string | undefined;
    const input = data.input;
    if (tool) {
      const inputStr = typeof input === 'object' && input !== null ? JSON.stringify(input) : '';
      return inputStr ? `${tool}: ${inputStr}` : tool;
    }
  }

  if (type === 'agent_message') {
    return (data.text as string) ?? '';
  }

  if (type === 'tool_result' && typeof data.output === 'string') return data.output;

  return (data.message as string) ?? (data.content as string) ?? JSON.stringify(data);
}

function sourceLinks(event: TaskEvent): string[] {
  if (event.type !== 'tool_result') return [];
  const maxResultBytes = 65_536;
  const output = event.data.output;
  const urls = new Set<string>();
  const add = (candidate: unknown) => {
    if (typeof candidate !== 'string' || new TextEncoder().encode(candidate).length > 2048) return;
    try { const url = new URL(candidate); if (url.protocol === 'https:') urls.add(url.toString()); }
    catch { /* Ignore malformed provider metadata. */ }
  };
  if (Array.isArray(event.data.sources)) event.data.sources.slice(0, 10).forEach(add);
  const inspect = (value: unknown, depth = 0): void => {
    if (depth > 6 || !value || typeof value !== 'object') return;
    if (Array.isArray(value)) { value.slice(0, 10).forEach((item) => inspect(item, depth + 1)); return; }
    const row = value as Record<string, unknown>;
    for (const candidate of [row.url, row.final_url]) add(candidate);
    if (typeof row.text === 'string' && row.text.startsWith('{')) {
      try { inspect(JSON.parse(row.text), depth + 1); } catch { /* Ordinary tool text. */ }
    }
    if (typeof row.result === 'string') {
      if (row.result.length <= maxResultBytes && new TextEncoder().encode(row.result).length <= maxResultBytes) {
        try { inspect(JSON.parse(row.result), depth + 1); } catch { /* Ordinary tool result. */ }
      }
    } else if (row.result) inspect(row.result, depth + 1);
    if (row.results) inspect(row.results, depth + 1);
    if (row.content) inspect(row.content, depth + 1);
  };
  if (typeof output === 'string') {
    try { inspect(JSON.parse(output)); } catch { /* Ordinary or truncated tool output. */ }
  }
  return [...urls].slice(0, 10);
}

export function TaskEventItem({ event }: TaskEventItemProps) {
  const time = new Date(event.timestamp).toLocaleTimeString('ru-RU');
  const isError = event.type === 'error' || (event.type === 'tool_result' && event.data.toolError === true);
  const isComplete = event.type === 'task_complete';
  const hasResult = isComplete && Boolean(event.data.result);
  const isMarkdown = MARKDOWN_EVENT_TYPES.has(event.type);
  const message = formatEventMessage(event);
  const sources = sourceLinks(event);

  return (
    <div className={cn(
      'flex gap-3 rounded-md p-3',
      isError ? 'bg-destructive/10' : isComplete ? 'bg-green-500/10' : 'bg-muted/50',
    )}>
      <div className={cn(
        'mt-0.5 shrink-0',
        isError ? 'text-destructive' : isComplete ? 'text-green-600' : 'text-muted-foreground',
      )}>
        {isError ? <AlertCircle className="h-4 w-4" /> : EVENT_ICONS[event.type] ?? <MessageSquare className="h-4 w-4" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium">{EVENT_TYPE_LABELS[event.type] ?? event.type}</span>
          <time className="text-xs text-muted-foreground">{time}</time>
        </div>
        {isMarkdown ? (
          <div className="relative mt-1 text-sm">
            {hasResult && <CopyButton text={message} className="absolute right-0 top-0" />}
            <MarkdownRenderer content={message} />
          </div>
        ) : (
          <p className="mt-1 whitespace-pre-wrap break-words text-sm">{message}</p>
        )}
        {sources.length > 0 && <div className="mt-2 space-y-1 text-xs"><span>Источники:</span>{sources.map((url) =>
          <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="block break-all underline">{url}</a>)}</div>}
      </div>
    </div>
  );
}
