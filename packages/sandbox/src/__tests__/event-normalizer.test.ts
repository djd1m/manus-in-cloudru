import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { normalizeEvent, truncateOutput } from '../event-normalizer.js';
import type { RawAgentEvent } from '@manusru/shared';

// ── truncateOutput ────────────────────────────────────────────────────────────

describe('truncateOutput', () => {
  it('returns the string unchanged when within maxLength', () => {
    const input = 'hello world';
    expect(truncateOutput(input, 20)).toBe(input);
  });

  it('returns the string unchanged when exactly at maxLength', () => {
    const input = 'abc';
    expect(truncateOutput(input, 3)).toBe(input);
  });

  it('truncates and appends suffix when input exceeds maxLength', () => {
    // suffix = '... [truncated]' (15 chars)
    // maxLength = 20, cutAt = 20 - 15 = 5
    // input first 5 chars = 'abcde', result = 'abcde... [truncated]'
    const input = 'abcdefghijklmnopqrstuvwxyz'; // 26 chars > 20
    const result = truncateOutput(input, 20);

    expect(result).toBe('abcde... [truncated]');
    expect(result.length).toBe(20);
  });

  it('total length of truncated result equals maxLength when suffix fits', () => {
    const suffix = '... [truncated]'; // 15 chars
    const maxLength = 30;
    const input = 'x'.repeat(50); // 50 chars > 30

    const result = truncateOutput(input, maxLength);

    // cutAt = 30 - 15 = 15; result = 'x'.repeat(15) + suffix = 30 chars
    expect(result.length).toBe(maxLength);
    expect(result.endsWith(suffix)).toBe(true);
  });

  it('handles empty string', () => {
    expect(truncateOutput('', 10)).toBe('');
  });
});

// ── normalizeEvent ────────────────────────────────────────────────────────────

describe('normalizeEvent', () => {
  // Freeze time so timestamp assertions are deterministic
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const NOW = new Date('2026-01-01T00:00:00.000Z').getTime();

  it('maps assistant_message → agent_message with text from content field', () => {
    const raw: RawAgentEvent = { type: 'assistant_message', content: 'Привет!' };
    const event = normalizeEvent(raw);

    expect(event.type).toBe('agent_message');
    expect(event.data).toEqual({ text: 'Привет!' });
    expect(event.timestamp).toBe(NOW);
  });

  it('returns empty text when assistant_message has no content field', () => {
    const raw: RawAgentEvent = { type: 'assistant_message' };
    const event = normalizeEvent(raw);

    expect(event.type).toBe('agent_message');
    expect(event.data).toEqual({ text: '' });
  });

  it('maps tool_use → tool_call with tool name and input', () => {
    const raw: RawAgentEvent = { type: 'tool_use', name: 'Bash', input: { command: 'ls' } };
    const event = normalizeEvent(raw);

    expect(event.type).toBe('tool_call');
    expect(event.data).toEqual({ tool: 'Bash', input: { command: 'ls' } });
    expect(event.timestamp).toBe(NOW);
  });

  it('maps tool_use → tool_call with undefined input when missing', () => {
    const raw: RawAgentEvent = { type: 'tool_use', name: 'Read' };
    const event = normalizeEvent(raw);

    expect(event.type).toBe('tool_call');
    expect(event.data).toMatchObject({ tool: 'Read' });
  });

  it('maps tool_result → tool_result with output', () => {
    const raw: RawAgentEvent = { type: 'tool_result', output: 'file contents here' };
    const event = normalizeEvent(raw);

    expect(event.type).toBe('tool_result');
    expect(event.data).toEqual({ output: 'file contents here' });
    expect(event.timestamp).toBe(NOW);
  });

  it('truncates tool_result output at 10000 chars', () => {
    const longOutput = 'a'.repeat(10_001);
    const raw: RawAgentEvent = { type: 'tool_result', output: longOutput };
    const event = normalizeEvent(raw);

    expect(event.type).toBe('tool_result');
    const output = event.data['output'] as string;
    expect(output.length).toBeLessThanOrEqual(10_000);
    expect(output.endsWith('... [truncated]')).toBe(true);
  });

  it('does not truncate tool_result output exactly at 10000 chars', () => {
    const exactOutput = 'b'.repeat(10_000);
    const raw: RawAgentEvent = { type: 'tool_result', output: exactOutput };
    const event = normalizeEvent(raw);

    const output = event.data['output'] as string;
    expect(output).toBe(exactOutput);
    expect(output.length).toBe(10_000);
  });

  it('maps subagent_start → subagent_spawn with agent name', () => {
    const raw: RawAgentEvent = { type: 'subagent_start', agentName: 'researcher' };
    const event = normalizeEvent(raw);

    expect(event.type).toBe('subagent_spawn');
    expect(event.data).toEqual({ name: 'researcher' });
    expect(event.timestamp).toBe(NOW);
  });

  it('maps file_write with /artifacts/ path → file_created', () => {
    const raw: RawAgentEvent = {
      type: 'file_write',
      path: '/artifacts/report.md',
      size: 1234,
    };
    const event = normalizeEvent(raw);

    expect(event.type).toBe('file_created');
    expect(event.data).toEqual({ path: '/artifacts/report.md', size: 1234 });
    expect(event.timestamp).toBe(NOW);
  });

  it('maps file_write outside /artifacts/ → unknown', () => {
    const raw: RawAgentEvent = { type: 'file_write', path: '/workspace/temp.txt', size: 42 };
    const event = normalizeEvent(raw);

    expect(event.type).toBe('unknown');
    expect(event.data).toMatchObject({ type: 'file_write', path: '/workspace/temp.txt' });
  });

  it('maps file_write with path not starting with /artifacts/ → unknown (partial prefix)', () => {
    const raw: RawAgentEvent = { type: 'file_write', path: '/tmp/artifacts/file.txt', size: 10 };
    const event = normalizeEvent(raw);

    expect(event.type).toBe('unknown');
  });

  it('maps session_end → task_complete with empty data', () => {
    const raw: RawAgentEvent = { type: 'session_end' };
    const event = normalizeEvent(raw);

    expect(event.type).toBe('task_complete');
    expect(event.data).toEqual({});
    expect(event.timestamp).toBe(NOW);
  });

  it('maps error → error with message and code', () => {
    const raw: RawAgentEvent = {
      type: 'error',
      error: 'Something went wrong',
      code: 'STREAM_ERROR',
    };
    const event = normalizeEvent(raw);

    expect(event.type).toBe('error');
    expect(event.data).toEqual({ message: 'Something went wrong', code: 'STREAM_ERROR' });
    expect(event.timestamp).toBe(NOW);
  });

  it('maps error → error with empty strings when fields missing', () => {
    const raw: RawAgentEvent = { type: 'error' };
    const event = normalizeEvent(raw);

    expect(event.type).toBe('error');
    expect(event.data).toEqual({ message: '', code: '' });
  });

  it('maps unknown event type → unknown with raw data', () => {
    const raw: RawAgentEvent = { type: 'some_future_event', payload: 'xyz' };
    const event = normalizeEvent(raw);

    expect(event.type).toBe('unknown');
    expect(event.data).toMatchObject({ type: 'some_future_event', payload: 'xyz' });
    expect(event.timestamp).toBe(NOW);
  });

  it('always sets a numeric timestamp', () => {
    const raw: RawAgentEvent = { type: 'session_end' };
    const event = normalizeEvent(raw);

    expect(typeof event.timestamp).toBe('number');
  });
});
