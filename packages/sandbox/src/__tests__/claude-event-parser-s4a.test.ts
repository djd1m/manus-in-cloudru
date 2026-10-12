import { describe, expect, it } from 'vitest';
import fixture from './fixtures/claude-s4a-derived.json';
import { parseClaudeStreamJson } from '../claude-event-parser.js';

describe('derived native Claude event shapes', () => {
  it('correlates nested tool results and bounds string and block output', () => {
    expect(parseClaudeStreamJson(JSON.stringify(fixture.recoveredTool))).toMatchObject([
      { type: 'tool_result', data: { toolUseId: 'id-5', isError: true } },
    ]);
    expect(parseClaudeStreamJson(JSON.stringify(fixture.nestedBlocks))).toMatchObject([
      { type: 'tool_result', data: { toolUseId: 'id-3', output: 'ok' } },
    ]);
    const huge = { ...fixture.nestedBlocks, message: { content: [{ type: 'tool_result', tool_use_id: 'id-3', content: 'x'.repeat(20_000) }] } };
    expect(String(parseClaudeStreamJson(JSON.stringify(huge))[0]?.data.output).length).toBeLessThanOrEqual(10_000);
  });
  it('treats is_error as fatal even if subtype says success', () => {
    expect(parseClaudeStreamJson(JSON.stringify(fixture.fatalTerminal))[0]?.type).toBe('error');
    expect(parseClaudeStreamJson(JSON.stringify(fixture.successfulTerminal))[0]?.type).toBe('task_complete');
  });
  it('bounds terminal and streamed native text before persisting or broadcasting', () => {
    const huge = 'x'.repeat(30_000);
    for (const event of [
      { type: 'result', subtype: 'success', result: huge, is_error: false },
      { type: 'result', result: huge, is_error: true, subtype: 'success' },
      { type: 'content_block_start', content_block: { type: 'text', text: huge } },
      { type: 'content_block_delta', delta: { type: 'text_delta', text: huge } },
      { type: 'error', message: huge },
    ]) {
      const parsed = parseClaudeStreamJson(JSON.stringify(event));
      expect(parsed).toHaveLength(1);
      expect(JSON.stringify(parsed[0]?.data).length).toBeLessThan(10_200);
    }
  });
  it('rejects unknown, error-like, missing-flag and malformed terminal envelopes', () => {
    for (const envelope of [
      { type: 'result', subtype: 'unknown_future', is_error: false, result: 'done' },
      { type: 'result', subtype: 'error_during_execution', is_error: false, result: 'done' },
      { type: 'result', subtype: 'success', result: 'done' },
      { type: 'result', subtype: 'success', is_error: false, result: { text: 'done' } },
    ]) expect(parseClaudeStreamJson(JSON.stringify(envelope))[0]?.type).toBe('error');
  });
});
