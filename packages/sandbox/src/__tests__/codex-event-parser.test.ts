import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { newCodexStreamState, parseCodexStreamJson } from '../codex-event-parser.js';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/codex-s4b-derived.json', import.meta.url), 'utf8')) as {
  provenance: string; success: object[]; failure: object[];
};
describe('Codex native event parser (reconstructed synthetic shape)', () => {
  it('maps native MCP calls and errors using only emitted IDs', () => {
    const state = newCodexStreamState();
    const start = { type: 'item.started', item: { type: 'mcp_tool_call', id: 'native-7', server: 'manus_web', tool: 'search',
      arguments: { query: 'fixture' } } };
    const done = { type: 'item.completed', item: { ...start.item, status: 'completed',
      result: { content: [{ text: JSON.stringify({ results: [{ url: 'https://example.org/' }] }) }] } } };
    expect(parseCodexStreamJson(JSON.stringify(start), state)[0]?.data).toMatchObject({ id: 'native-7', tool: 'mcp__manus_web__search' });
    expect(parseCodexStreamJson(JSON.stringify(done), state)[0]?.data).toMatchObject({ toolUseId: 'native-7', toolError: false });
    const noId = { type: 'item.completed', item: { type: 'mcp_tool_call', server: 'manus_web', tool: 'fetch_content',
      status: 'failed', error: { message: 'invalid_arguments' } } };
    expect(parseCodexStreamJson(JSON.stringify(noId), state)[0]?.data).toMatchObject({ toolUseId: null, unpaired: true, toolError: true });
  });
  it('keeps native IDs, recovered command result, diagnostic and terminal success', () => {
    expect(fixture.provenance).toContain('Reconstructed synthetic');
    const state = newCodexStreamState();
    const events = fixture.success.flatMap((record) => parseCodexStreamJson(JSON.stringify(record), state));
    expect(events.filter((event) => event.type === 'tool_call').map((event) => event.data.id)).toEqual(['command-17', 'command-0']);
    expect(events.filter((event) => event.type === 'tool_result').map((event) => [event.data.toolUseId, event.data.exitCode])).toEqual([['command-17', 17], ['command-0', 0]]);
    expect(events.find((event) => event.type === 'console_output')?.data.text).toContain('startup');
    expect(events.at(-1)?.type).toBe('task_complete');
    expect(state.terminal).toBe('completed');
  });
  it('deduplicates repeated item phases by item ID', () => {
    const state = newCodexStreamState();
    const start = JSON.stringify(fixture.success[2]);
    const complete = JSON.stringify(fixture.success[3]);
    expect(parseCodexStreamJson(start, state)).toHaveLength(1);
    expect(parseCodexStreamJson(start, state)).toHaveLength(0);
    expect(parseCodexStreamJson(complete, state)).toHaveLength(1);
    expect(parseCodexStreamJson(complete, state)).toHaveLength(0);
  });
  it('treats top-level error as diagnostic, turn.failed as terminal', () => {
    const state = newCodexStreamState();
    const events = fixture.failure.flatMap((record) => parseCodexStreamJson(JSON.stringify(record), state));
    expect(events.map((event) => event.type)).toEqual(['console_output', 'error']);
    expect(state.terminal).toBe('failed');
  });
  it('ignores malformed lines and fails an oversized native record', () => {
    const state = newCodexStreamState();
    expect(parseCodexStreamJson('{', state)).toEqual([]);
    expect(parseCodexStreamJson('x'.repeat(262145), state)[0]?.data.code).toBe('AGENT_EVENT_LIMIT');
    expect(state.terminal).toBe('failed');
  });
});
