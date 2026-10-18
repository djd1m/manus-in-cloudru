import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { TaskEventItem } from './task-event-item';
import { newCodexStreamState, parseCodexStreamJson } from '../../../../packages/sandbox/src/codex-event-parser';
import { newOpenCodeStreamState, parseOpenCodeStreamJson } from '../../../../packages/sandbox/src/opencode-event-parser';
import { newHermesStreamState, parseHermesStreamJson } from '../../../../packages/sandbox/src/hermes-event-parser';

describe('web source rendering', () => {
  it('renders links and honest native IDs from actual Codex OpenCode and Hermes parser results', () => {
    const url = 'https://example.org/native-source';
    const payload = { content: [{ text: JSON.stringify({ results: [{ url }] }) }] };
    const codex = parseCodexStreamJson(JSON.stringify({ type: 'item.completed', item: { type: 'mcp_tool_call',
      id: 'codex-native-7', server: 'manus_web', tool: 'search', status: 'completed', result: payload } }), newCodexStreamState())[0]!;
    const opencode = parseOpenCodeStreamJson(JSON.stringify({ type: 'tool_use', part: { type: 'tool',
      tool: 'manus_web_search', callID: 'opencode-native-7', state: { status: 'completed', output: JSON.stringify(payload) } } }), newOpenCodeStreamState())[1]!;
    const hermes = parseHermesStreamJson(JSON.stringify({ type: 'tool_result', name: 'mcp-manus_web-search',
      tool_call_id: 'hermes-native-7', output: JSON.stringify(payload) }), newHermesStreamState())[0]!;
    for (const [event, id] of [[codex, 'codex-native-7'], [opencode, 'opencode-native-7'], [hermes, 'hermes-native-7']] as const) {
      expect(event.data.toolUseId).toBe(id);
      const html = renderToStaticMarkup(<TaskEventItem event={event} />);
      expect(html).toContain(`href="${url}"`);
      expect(html).toContain('Источники:');
    }
  });
  it('renders native web errors and absent IDs honestly', () => {
    const html = renderToStaticMarkup(<TaskEventItem event={{ type: 'tool_result', timestamp: Date.now(),
      data: { toolUseId: null, tool: 'mcp-manus_web', output: '{"error":"invalid_arguments"}',
        toolError: true, unpaired: true } }} />);
    expect(html).toContain('invalid_arguments');
    expect(html).toContain('bg-destructive/10');
    expect(html).not.toContain('undefined');
  });
  it('shows an unpaired Hermes result without inventing a call ID', () => {
    const html = renderToStaticMarkup(<TaskEventItem event={{ type: 'tool_result', timestamp: Date.now(),
      data: { toolUseId: null, tool: 'terminal', output: 'finished', unpaired: true } }} />);
    expect(html).toContain('finished');
    expect(html).not.toContain('undefined');
  });
  it('shows the source from structured metadata when long fetch output was truncated', () => {
    const html = renderToStaticMarkup(<TaskEventItem event={{ type: 'tool_result', timestamp: Date.now(),
      data: { output: '{"results":[{"text":"long page... [truncated]',
        sources: ['https://example.org/fetch-only'] } }} />);
    expect(html).toContain('Источники:');
    expect(html).toContain('href="https://example.org/fetch-only"');
  });
});
