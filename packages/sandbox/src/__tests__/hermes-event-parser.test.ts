import { describe, expect, it } from 'vitest';
import { newHermesStreamState, parseHermesStreamJson } from '../hermes-event-parser.js';

describe('Hermes stream-json', () => {
  it('keeps absent IDs unpaired and permits recovered tool errors before a genuine result', () => {
    const state = newHermesStreamState();
    const parse = (value: object) => parseHermesStreamJson(JSON.stringify(value), state);
    expect(parse({ type: 'tool_use', name: 'terminal', input: { command: 'false' } })[0]?.data.id).toBeNull();
    expect(parse({ type: 'tool_result', name: 'terminal', output: JSON.stringify({ exit_code: 17, output: 'failed' }), is_error: true })[0]?.data)
      .toMatchObject({ toolUseId: null, unpaired: true, toolError: true, exitCode: 17 });
    expect(parse({ type: 'tool_use', name: 'terminal', tool_call_id: 'real-1', input: {} })[0]?.data.id).toBe('real-1');
    expect(parse({ type: 'tool_result', name: 'terminal', tool_call_id: 'real-1', output: '{}', is_error: false })[0]?.data.toolUseId).toBe('real-1');
    expect(parse({ type: 'result', exit_code: 0, text: 'done' })[0]?.type).toBe('task_complete');
    expect(state.terminal).toBe('completed');
  });

  it('rejects missing, failed and repeated terminal results', () => {
    const absent = newHermesStreamState();
    parseHermesStreamJson(JSON.stringify({ type: 'text', text: 'answer' }), absent);
    expect(absent.terminal).toBeNull();
    const failed = newHermesStreamState();
    expect(parseHermesStreamJson(JSON.stringify({ type: 'result', exit_code: 1, error: 'failed' }), failed)[0]?.type).toBe('error');
    expect(failed.terminal).toBe('failed');
    const repeated = newHermesStreamState();
    parseHermesStreamJson(JSON.stringify({ type: 'result', exit_code: 0 }), repeated);
    expect(parseHermesStreamJson(JSON.stringify({ type: 'result', exit_code: 0 }), repeated)[0]?.type).toBe('error');
  });

  it('bounds an encoded frame and nested output', () => {
    const state = newHermesStreamState();
    expect(parseHermesStreamJson('x'.repeat(262145), state)[0]?.type).toBe('error');
    expect(state.terminal).toBe('failed');
    const result = parseHermesStreamJson(JSON.stringify({ type: 'tool_result', name: 'terminal', output: '{invalid' }), newHermesStreamState());
    expect(result[0]?.data).toMatchObject({ toolUseId: null, output: '{invalid' });
  });
  it('latches malformed native stdout before a later successful result', () => {
    const state = newHermesStreamState();
    expect(parseHermesStreamJson('not JSON', state)[0]?.data.code).toBe('AGENT_EVENT_INVALID');
    expect(state.terminal).toBe('failed');
    expect(parseHermesStreamJson(JSON.stringify({ type: 'result', exit_code: 0, text: 'done' }), state)[0]?.type).toBe('error');
    expect(state.terminal).toBe('failed');
  });
  it('preserves a long Unicode final result inside the admitted native frame', () => {
    const resultText = 'отчёт🙂'.repeat(4000);
    const state = newHermesStreamState();
    const events = parseHermesStreamJson(JSON.stringify({ type: 'result', exit_code: 0, text: resultText }), state);
    expect(events[0]?.data.result).toBe(resultText);
    expect(state.terminal).toBe('completed');
  });
});
