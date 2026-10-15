import { describe, expect, it } from 'vitest';
import { newOpenCodeStreamState, parseOpenCodeStreamJson } from '../opencode-event-parser.js';

// Derived reconstruction from sanitized runtime-native-event-shapes.json; not raw captured JSONL.
const tool = (callID: string, exit: number) => JSON.stringify({ type: 'tool_use', sessionID: 'session', part: {
  id: `part-${callID}`, messageID: 'message', sessionID: 'session', type: 'tool', tool: 'bash', callID,
  state: { status: 'completed', input: { command: 'printf evidence', workdir: '/workspace' },
    output: 'evidence', metadata: { exit } },
} });
const finish = (reason: string) => JSON.stringify({ type: 'step_finish', part: { type: 'step-finish', reason } });

describe('OpenCode native event contract', () => {
  it('correlates real callID, retains native IDs and accepts recovered tool exit before final stop', () => {
    const state = newOpenCodeStreamState();
    const first = parseOpenCodeStreamJson(tool('call-1', 17), state);
    expect(first).toMatchObject([{ type: 'tool_call', data: { id: 'call-1', partId: 'part-call-1' } },
      { type: 'tool_result', data: { toolUseId: 'call-1', exitCode: 17, toolError: true } }]);
    expect(parseOpenCodeStreamJson(tool('call-1', 17), state)).toEqual([]);
    expect(parseOpenCodeStreamJson(finish('tool-calls'), state)).toEqual([]);
    expect(state.terminal).toBeNull();
    expect(parseOpenCodeStreamJson(tool('call-2', 0), state)[1]?.data).toMatchObject({ toolUseId: 'call-2', toolError: false });
    expect(parseOpenCodeStreamJson(JSON.stringify({ type: 'text', part: { type: 'text', text: 'done' } }), state)[0]).toMatchObject({ type: 'agent_message', data: { text: 'done' } });
    expect(parseOpenCodeStreamJson(finish('stop'), state)[0]?.type).toBe('task_complete');
    expect(state.terminal).toBe('completed');
  });
  it('reports bounded native tool error text when no tool output exists without changing recovery', () => {
    const state = newOpenCodeStreamState();
    const failed = JSON.stringify({ type: 'tool_use', part: { type: 'tool', tool: 'bash', callID: 'call-error',
      state: { status: 'error', error: 'Permission denied: /workspace/qa-opencode', input: { command: 'ls' } } } });
    expect(parseOpenCodeStreamJson(failed, state)[1]?.data).toMatchObject({ toolUseId: 'call-error',
      output: 'Permission denied: /workspace/qa-opencode', toolError: true });
    expect(state.terminal).toBeNull();
    const malformed = JSON.stringify({ type: 'tool_use', part: { type: 'tool', tool: 'bash', callID: 'call-object',
      state: { status: 'error', error: { message: 'private-provider-body' } } } });
    const result = parseOpenCodeStreamJson(malformed, state)[1];
    expect(result?.data.output).toBe('null');
    expect(JSON.stringify(result)).not.toContain('private-provider-body');
    const long = JSON.stringify({ type: 'tool_use', part: { type: 'tool', tool: 'bash', callID: 'call-long',
      state: { status: 'error', error: 'x'.repeat(12000) } } });
    expect(String(parseOpenCodeStreamJson(long, state)[1]?.data.output)).toHaveLength(10_000);
    expect(parseOpenCodeStreamJson(finish('stop'), state)[0]?.type).toBe('task_complete');
  });
  it('lets a later top error defeat a stop and rejects unknown terminal reasons', () => {
    const state = newOpenCodeStreamState();
    parseOpenCodeStreamJson(finish('stop'), state);
    expect(parseOpenCodeStreamJson(JSON.stringify({ type: 'error', error: { message: 'failed' } }), state)[0]?.type).toBe('error');
    expect(state.terminal).toBe('failed');
    const unknown = newOpenCodeStreamState();
    expect(parseOpenCodeStreamJson(finish('length'), unknown)[0]?.type).toBe('error');
    expect(unknown.terminal).toBe('failed');
  });
  it('projects only bounded native APIError diagnostics from a nested error', () => {
    const state = newOpenCodeStreamState();
    const events = parseOpenCodeStreamJson(JSON.stringify({ type: 'error', error: {
      name: 'APIError', message: 'less useful', data: { message: 'Model unavailable', statusCode: 429,
        isRetryable: true, headers: { authorization: 'secret-header' }, responseBody: 'private-provider-body' },
    } }), state);
    expect(events).toMatchObject([{ type: 'error', data: { code: 'AGENT_ERROR', message: 'Model unavailable',
      nativeErrorName: 'APIError', statusCode: 429, isRetryable: true } }]);
    expect(JSON.stringify(events)).not.toMatch(/secret-header|private-provider-body|headers|responseBody/);
    expect(state.terminal).toBe('failed');
  });
  it('keeps native name and legacy message fallbacks while rejecting malformed diagnostic fields', () => {
    const invalid = parseOpenCodeStreamJson(JSON.stringify({ type: 'error', error: {
      name: 'ConfigInvalidError', data: { message: 'Invalid config', statusCode: 700, isRetryable: 'yes',
        responseBody: 'private-config-body' },
    } }), newOpenCodeStreamState());
    expect(invalid[0]?.data).toMatchObject({ code: 'AGENT_ERROR', message: 'Invalid config', nativeErrorName: 'ConfigInvalidError' });
    expect(invalid[0]?.data).not.toHaveProperty('statusCode');
    expect(invalid[0]?.data).not.toHaveProperty('isRetryable');
    expect(JSON.stringify(invalid)).not.toContain('private-config-body');
    expect(parseOpenCodeStreamJson(JSON.stringify({ type: 'error', error: { message: 'legacy' } }), newOpenCodeStreamState())[0]?.data.message)
      .toBe('legacy');
    expect(parseOpenCodeStreamJson(JSON.stringify({ type: 'error', message: 'top-level' }), newOpenCodeStreamState())[0]?.data.message)
      .toBe('top-level');
    expect(parseOpenCodeStreamJson(JSON.stringify({ type: 'error', error: { name: 'ModelError' } }), newOpenCodeStreamState())[0]?.data.message)
      .toBe('ModelError');
    const malformed = parseOpenCodeStreamJson(JSON.stringify({ type: 'error', error: {
      name: 'N'.repeat(400), message: { secret: 'provider-body' }, data: { message: 'm'.repeat(12000), statusCode: 99 },
    } }), newOpenCodeStreamState());
    expect(String(malformed[0]?.data.message)).toHaveLength(10_000);
    expect(String(malformed[0]?.data.nativeErrorName)).toHaveLength(256);
    expect(malformed[0]?.data).not.toHaveProperty('statusCode');
    expect(JSON.stringify(malformed)).not.toContain('provider-body');
  });
  it('bounds native frames and call cardinality', () => {
    const state = newOpenCodeStreamState();
    expect(parseOpenCodeStreamJson('x'.repeat(262145), state)[0]?.data.code).toBe('AGENT_EVENT_LIMIT');
    expect(state.terminal).toBe('failed');
    const invalid = newOpenCodeStreamState();
    expect(parseOpenCodeStreamJson('{bad', invalid)[0]?.data.code).toBe('AGENT_EVENT_INVALID');
    expect(invalid.terminal).toBe('failed');
  });
});
