import type { SandboxEvent, SandboxEventType } from '@manusru/shared';

/**
 * Strip ANSI escape sequences from a string.
 */
function stripAnsi(str: string): string {
  return str.replace(/\x1b\[[0-9;]*[a-zA-Z]|\x1b\][^\x07]*\x07|\x1b\[[\?]?[0-9;]*[a-zA-Z]/g, '');
}

/**
 * Parse a single NDJSON line from Claude CLI `--output-format stream-json`
 * into zero or more SandboxEvent objects.
 *
 * Claude CLI stream-json event types:
 *   assistant    → agent_message (full message with content blocks)
 *   content_block_start → tool_call (tool_use blocks) or agent_message (text)
 *   content_block_delta → agent_message (text deltas)
 *   tool_result / tool_output → tool_result
 *   subagent     → subagent_spawn
 *   result       → task_complete (with result text)
 *   error        → error
 *   system, content_block_stop, message_start, message_delta, message_stop → skipped
 */
export function parseClaudeStreamJson(rawLine: string): SandboxEvent[] {
  const line = stripAnsi(rawLine).trim();
  if (!line || !line.startsWith('{')) return [];

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(line) as Record<string, unknown>;
  } catch {
    return [];
  }

  const timestamp = Date.now();
  const events: SandboxEvent[] = [];

  switch (parsed['type']) {
    case 'assistant': {
      const message = parsed['message'] as Record<string, unknown> | undefined;
      const content = message?.['content'];
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block?.type === 'text' && block.text) {
            events.push(makeEvent('agent_message', { text: boundedOutput(block.text) }, timestamp));
          } else if (block?.type === 'tool_use') {
            events.push(makeEvent('tool_call', { id: block.id ?? null, tool: block.name ?? '', input: block.input ?? {} }, timestamp));
          }
        }
      }
      break;
    }

    case 'content_block_start': {
      const block = parsed['content_block'] as Record<string, unknown> | undefined;
      if (block?.['type'] === 'tool_use') {
        events.push(makeEvent('tool_call', { id: block['id'] ?? null, tool: block['name'] ?? '', input: block['input'] ?? {} }, timestamp));
      } else if (block?.['type'] === 'text' && block['text']) {
        events.push(makeEvent('agent_message', { text: boundedOutput(block['text']) }, timestamp));
      }
      break;
    }

    case 'content_block_delta': {
      const delta = parsed['delta'] as Record<string, unknown> | undefined;
      if (delta?.['type'] === 'text_delta' && delta['text']) {
        events.push(makeEvent('agent_message', { text: boundedOutput(delta['text']) }, timestamp));
      }
      break;
    }

    case 'user': {
      const message = parsed['message'] as Record<string, unknown> | undefined;
      const content = message?.['content'];
      if (Array.isArray(content)) {
        for (const block of content) {
          if (block?.type !== 'tool_result') continue;
          const output = block.content ?? parsed['tool_use_result'] ?? '';
          events.push(makeEvent('tool_result', {
            toolUseId: block.tool_use_id ?? null,
            output: boundedOutput(output),
            sources: sourceUrls(output),
            isError: block.is_error === true,
          }, timestamp));
        }
      }
      break;
    }

    case 'tool_result':
    case 'tool_output': {
      const output = parsed['output'] ?? parsed['content'] ?? '';
      events.push(makeEvent('tool_result', { toolUseId: parsed['tool_use_id'] ?? null,
        output: boundedOutput(output), sources: sourceUrls(output) }, timestamp));
      break;
    }

    case 'subagent': {
      const subtype = parsed['subtype'] ?? parsed['event'];
      if (subtype === 'start') {
        events.push(makeEvent('subagent_spawn', {
          name: (parsed['name'] ?? parsed['agentName'] ?? 'subagent') as string,
        }, timestamp));
      }
      break;
    }

    case 'result': {
      const result = typeof parsed['result'] === 'string' ? boundedOutput(parsed['result']) : '';
      if (parsed['subtype'] === 'success' && parsed['is_error'] === false && typeof parsed['result'] === 'string') {
        events.push(makeEvent('task_complete', { result }, timestamp));
      } else {
        events.push(makeEvent('error', { message: result || 'Agent terminal result was not a verified success',
          code: parsed['is_error'] === true ? 'AGENT_ERROR' : 'AGENT_TERMINAL_UNVERIFIED' }, timestamp));
      }
      break;
    }

    case 'error': {
      const message = boundedOutput(parsed['error'] ?? parsed['message'] ?? 'Unknown error');
      const code = (parsed['code'] ?? 'AGENT_ERROR') as string;
      events.push(makeEvent('error', { message, code }, timestamp));
      break;
    }

    // Skip: system, content_block_stop, message_start, message_delta, message_stop
    default:
      break;
  }

  return events;
}

function makeEvent(type: SandboxEventType, data: Record<string, unknown>, timestamp: number): SandboxEvent {
  return { type, data, timestamp };
}

function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 15) + '... [truncated]';
}

function boundedOutput(value: unknown): string {
  if (Array.isArray(value)) return truncate(value.slice(0, 32).map((block) => {
    if (block && typeof block === 'object' && 'text' in block) return String(block.text);
    return typeof block === 'string' ? block : JSON.stringify(block);
  }).join('\n'), 10_000);
  return truncate(typeof value === 'string' ? value : JSON.stringify(value) ?? '', 10_000);
}

function sourceUrls(value: unknown): string[] {
  const urls = new Set<string>();
  const inspect = (candidate: unknown, depth: number): void => {
    if (depth > 6 || urls.size >= 10) return;
    if (typeof candidate === 'string') {
      if (candidate.length > 300_000 || !candidate.trimStart().startsWith('{')) return;
      try { inspect(JSON.parse(candidate), depth + 1); } catch { /* Ordinary tool text. */ }
      return;
    }
    if (Array.isArray(candidate)) { candidate.slice(0, 10).forEach((item) => inspect(item, depth + 1)); return; }
    if (!candidate || typeof candidate !== 'object') return;
    const row = candidate as Record<string, unknown>;
    for (const source of [row.url, row.final_url]) {
      if (typeof source !== 'string' || Buffer.byteLength(source, 'utf8') > 2048) continue;
      try { const url = new URL(source); if (url.protocol === 'https:') urls.add(url.toString()); }
      catch { /* Ignore malformed source metadata. */ }
    }
    if (row.results) inspect(row.results, depth + 1);
    if (row.content) inspect(row.content, depth + 1);
    if (row.text) inspect(row.text, depth + 1);
  };
  inspect(value, 0);
  return [...urls].slice(0, 10);
}
