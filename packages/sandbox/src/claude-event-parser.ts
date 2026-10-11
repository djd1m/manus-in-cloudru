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
            events.push(makeEvent('agent_message', { text: block.text as string }, timestamp));
          } else if (block?.type === 'tool_use') {
            events.push(makeEvent('tool_call', { tool: block.name ?? '', input: block.input ?? {} }, timestamp));
          }
        }
      }
      break;
    }

    case 'content_block_start': {
      const block = parsed['content_block'] as Record<string, unknown> | undefined;
      if (block?.['type'] === 'tool_use') {
        events.push(makeEvent('tool_call', { tool: block['name'] ?? '', input: block['input'] ?? {} }, timestamp));
      } else if (block?.['type'] === 'text' && block['text']) {
        events.push(makeEvent('agent_message', { text: block['text'] as string }, timestamp));
      }
      break;
    }

    case 'content_block_delta': {
      const delta = parsed['delta'] as Record<string, unknown> | undefined;
      if (delta?.['type'] === 'text_delta' && delta['text']) {
        events.push(makeEvent('agent_message', { text: delta['text'] as string }, timestamp));
      }
      break;
    }

    case 'tool_result':
    case 'tool_output': {
      const output = parsed['output'] ?? parsed['content'] ?? '';
      let text: string;
      if (Array.isArray(output)) {
        // MCP tools return content as array of blocks: [{type:'text', text:'...'}]
        text = output
          .map((block: unknown) => {
            if (typeof block === 'object' && block !== null && 'text' in block) {
              return (block as { text: string }).text;
            }
            return JSON.stringify(block);
          })
          .join('\n');
      } else {
        text = typeof output === 'string' ? output : JSON.stringify(output);
      }
      events.push(makeEvent('tool_result', { output: truncate(text, 10_000) }, timestamp));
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
      const result = typeof parsed['result'] === 'string' ? parsed['result'] : '';
      if (parsed['is_error'] === true || parsed['subtype'] === 'error_during_execution') {
        events.push(makeEvent('error', { message: result || 'Agent reported failure', code: 'AGENT_ERROR' }, timestamp));
      } else {
        events.push(makeEvent('task_complete', { result }, timestamp));
      }
      break;
    }

    case 'error': {
      const message = (parsed['error'] ?? parsed['message'] ?? 'Unknown error') as string;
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
