import { describe, it, expect } from 'vitest';
import { parseClaudeStreamJson } from '../claude-event-parser.js';

// ── Helpers ─────────────────────────────────────────────────────────────────

function ndjson(payload: Record<string, unknown>): string {
  return JSON.stringify(payload);
}

// ═════════════════════════════════════════════════════════════════════════════
// Tests
// ═════════════════════════════════════════════════════════════════════════════

describe('parseClaudeStreamJson', () => {
  // ── tool_result / tool_output ─────────────────────────────────────────────

  describe('tool_result', () => {
    it('parses tool_result with string output', () => {
      const line = ndjson({ type: 'tool_result', output: 'file created' });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      expect(events[0]!.type).toBe('tool_result');
      expect(events[0]!.data['output']).toBe('file created');
    });

    it('parses tool_result with string content field', () => {
      const line = ndjson({ type: 'tool_result', content: 'search results here' });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      expect(events[0]!.type).toBe('tool_result');
      expect(events[0]!.data['output']).toBe('search results here');
    });

    it('parses tool_result with content as array of text blocks (MCP format)', () => {
      const line = ndjson({
        type: 'tool_result',
        content: [
          { type: 'text', text: 'Found 3 apartments on cian.ru' },
          { type: 'text', text: 'Prices range from 50k to 120k' },
        ],
      });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      expect(events[0]!.type).toBe('tool_result');
      expect(events[0]!.data['output']).toBe(
        'Found 3 apartments on cian.ru\nPrices range from 50k to 120k',
      );
    });

    it('parses tool_result with mixed block types in content array', () => {
      const line = ndjson({
        type: 'tool_result',
        content: [
          { type: 'text', text: 'Screenshot taken' },
          { type: 'image', source: { data: 'base64...' } },
        ],
      });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      const output = events[0]!.data['output'] as string;
      expect(output).toContain('Screenshot taken');
      // Non-text block should be JSON-stringified
      expect(output).toContain('"type":"image"');
    });

    it('parses tool_result with empty content array', () => {
      const line = ndjson({ type: 'tool_result', content: [] });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      expect(events[0]!.data['output']).toBe('');
    });

    it('parses tool_output alias same as tool_result', () => {
      const line = ndjson({ type: 'tool_output', output: 'done' });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      expect(events[0]!.type).toBe('tool_result');
      expect(events[0]!.data['output']).toBe('done');
    });

    it('handles tool_result with object content (non-array, non-string)', () => {
      const line = ndjson({ type: 'tool_result', content: { key: 'value' } });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      expect(events[0]!.data['output']).toBe('{"key":"value"}');
    });

    it('truncates tool_result output longer than 10000 chars', () => {
      const longOutput = 'x'.repeat(15_000);
      const line = ndjson({ type: 'tool_result', output: longOutput });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      const output = events[0]!.data['output'] as string;
      expect(output.length).toBeLessThan(15_000);
      expect(output).toContain('[truncated]');
    });

    it('keeps fetch-only source URLs before truncating a long native tool result', () => {
      const source = 'https://example.org/fetch-only';
      const result = JSON.stringify({ results: [{ url: source, text: 'x'.repeat(20_000) }] });
      const line = ndjson({ type: 'user', message: { content: [{ type: 'tool_result',
        tool_use_id: 'web-fetch-1', content: [{ type: 'text', text: result }] }] } });
      const event = parseClaudeStreamJson(line)[0]!;
      expect((event.data.output as string).length).toBeLessThanOrEqual(10_000);
      expect(event.data.sources).toEqual([source]);
    });
  });

  // ── result event ──────────────────────────────────────────────────────────

  describe('result event', () => {
    it('parses result event with result text', () => {
      const line = ndjson({ type: 'result', subtype: 'success', is_error: false, result: 'Task completed successfully.' });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      expect(events[0]!.type).toBe('task_complete');
      expect(events[0]!.data['result']).toBe('Task completed successfully.');
    });

    it('parses result event with empty result', () => {
      const line = ndjson({ type: 'result', subtype: 'success', is_error: false, result: '' });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      expect(events[0]!.type).toBe('task_complete');
      expect(events[0]!.data['result']).toBe('');
    });

    it('rejects a malformed non-string terminal result', () => {
      const line = ndjson({ type: 'result', subtype: 'success', is_error: false, result: { text: 'done' } });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      expect(events[0]!.type).toBe('error');
    });
  });

  // ── content_block_start ───────────────────────────────────────────────────

  describe('content_block_start', () => {
    it('emits tool_call for tool_use block', () => {
      const line = ndjson({
        type: 'content_block_start',
        content_block: { type: 'tool_use', name: 'Bash', input: { command: 'ls' } },
      });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      expect(events[0]!.type).toBe('tool_call');
      expect(events[0]!.data['tool']).toBe('Bash');
    });

    it('emits agent_message for text block with content', () => {
      const line = ndjson({
        type: 'content_block_start',
        content_block: { type: 'text', text: 'Thinking...' },
      });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      expect(events[0]!.type).toBe('agent_message');
      expect(events[0]!.data['text']).toBe('Thinking...');
    });

    it('skips text block with empty text', () => {
      const line = ndjson({
        type: 'content_block_start',
        content_block: { type: 'text', text: '' },
      });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(0);
    });
  });

  // ── content_block_delta ───────────────────────────────────────────────────

  describe('content_block_delta', () => {
    it('emits agent_message for text_delta', () => {
      const line = ndjson({
        type: 'content_block_delta',
        delta: { type: 'text_delta', text: 'hello' },
      });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      expect(events[0]!.type).toBe('agent_message');
      expect(events[0]!.data['text']).toBe('hello');
    });

    it('skips non-text_delta types', () => {
      const line = ndjson({
        type: 'content_block_delta',
        delta: { type: 'input_json_delta', partial_json: '{"key":' },
      });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(0);
    });
  });

  // ── error event ───────────────────────────────────────────────────────────

  describe('error event', () => {
    it('parses error event with error field', () => {
      const line = ndjson({ type: 'error', error: 'Rate limit exceeded' });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      expect(events[0]!.type).toBe('error');
      expect(events[0]!.data['message']).toBe('Rate limit exceeded');
    });

    it('parses error event with message field', () => {
      const line = ndjson({ type: 'error', message: 'Timeout' });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      expect(events[0]!.data['message']).toBe('Timeout');
    });

    it('uses default message when no error/message field', () => {
      const line = ndjson({ type: 'error' });
      const events = parseClaudeStreamJson(line);

      expect(events).toHaveLength(1);
      expect(events[0]!.data['message']).toBe('Unknown error');
    });

    it('includes error code', () => {
      const line = ndjson({ type: 'error', error: 'fail', code: 'RATE_LIMIT' });
      const events = parseClaudeStreamJson(line);

      expect(events[0]!.data['code']).toBe('RATE_LIMIT');
    });
  });

  // ── Unknown / skipped events ──────────────────────────────────────────────

  describe('unknown and skipped events', () => {
    it('returns empty array for unknown event types', () => {
      const line = ndjson({ type: 'system', data: {} });
      expect(parseClaudeStreamJson(line)).toHaveLength(0);
    });

    it('returns empty array for content_block_stop', () => {
      const line = ndjson({ type: 'content_block_stop' });
      expect(parseClaudeStreamJson(line)).toHaveLength(0);
    });

    it('returns empty array for message_start', () => {
      const line = ndjson({ type: 'message_start' });
      expect(parseClaudeStreamJson(line)).toHaveLength(0);
    });
  });

  // ── Edge cases ────────────────────────────────────────────────────────────

  describe('edge cases', () => {
    it('strips ANSI escape sequences before parsing', () => {
      const raw = '\x1b[32m' + ndjson({ type: 'result', subtype: 'success', is_error: false, result: 'done' }) + '\x1b[0m';
      const events = parseClaudeStreamJson(raw);

      expect(events).toHaveLength(1);
      expect(events[0]!.type).toBe('task_complete');
    });

    it('returns empty array for malformed JSON', () => {
      expect(parseClaudeStreamJson('{not valid json')).toHaveLength(0);
    });

    it('returns empty array for empty string', () => {
      expect(parseClaudeStreamJson('')).toHaveLength(0);
    });

    it('returns empty array for whitespace-only string', () => {
      expect(parseClaudeStreamJson('   \n  ')).toHaveLength(0);
    });

    it('returns empty array for non-JSON text', () => {
      expect(parseClaudeStreamJson('some debug log line')).toHaveLength(0);
    });

    it('every event has a numeric timestamp', () => {
      const line = ndjson({
        type: 'assistant',
        message: { content: [{ type: 'text', text: 'hi' }] },
      });
      const events = parseClaudeStreamJson(line);

      for (const event of events) {
        expect(typeof event.timestamp).toBe('number');
        expect(event.timestamp).toBeGreaterThan(0);
      }
    });
  });
});
