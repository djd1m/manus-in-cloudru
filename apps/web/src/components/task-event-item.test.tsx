import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { TaskEventItem } from './task-event-item';
import { newCodexStreamState, parseCodexStreamJson } from '../../../../packages/sandbox/src/codex-event-parser';
import { newOpenCodeStreamState, parseOpenCodeStreamJson } from '../../../../packages/sandbox/src/opencode-event-parser';
import { newHermesStreamState, parseHermesStreamJson } from '../../../../packages/sandbox/src/hermes-event-parser';

const ianaUrl = 'https://www.iana.org/help/example-domains';
const anchors = (html: string) => html.match(/<a\b[^>]*>/g) ?? [];
const sourceAnchors = (output: unknown, sources?: string[]) => {
  const html = renderToStaticMarkup(<TaskEventItem event={{ type: 'tool_result', timestamp: Date.now(),
    data: { output: typeof output === 'string' ? output : JSON.stringify(output), sources } }} />);
  return anchors(html);
};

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

  it('renders one safe anchor from the nested Hermes managed fetch result', () => {
    const output = JSON.stringify({ result: JSON.stringify({ results: [{ url: ianaUrl, final_url: ianaUrl }] }) });
    expect(sourceAnchors(output)).toEqual([
      `<a href="${ianaUrl}" target="_blank" rel="noopener noreferrer" class="block break-all underline">`,
    ]);

    const hermes = parseHermesStreamJson(JSON.stringify({ type: 'tool_result', name: 'mcp-manus_web-fetch',
      tool_call_id: 'hermes-managed-fetch-7', output }), newHermesStreamState())[0]!;
    expect(hermes.data.output).toBe(output);
    expect(anchors(renderToStaticMarkup(<TaskEventItem event={hermes} />))).toEqual([
      `<a href="${ianaUrl}" target="_blank" rel="noopener noreferrer" class="block break-all underline">`,
    ]);
  });

  it('accepts direct results and structured object or array results', () => {
    for (const output of [
      { results: [{ url: ianaUrl }] },
      { result: { results: [{ final_url: ianaUrl }] } },
      { result: [{ url: ianaUrl }] },
    ]) {
      expect(sourceAnchors(output)).toHaveLength(1);
      expect(sourceAnchors(output)[0]).toContain(`href="${ianaUrl}"`);
    }
  });

  it('ignores malformed result JSON and URLs in ordinary prose', () => {
    expect(sourceAnchors({ result: '{invalid' })).toEqual([]);
    expect(sourceAnchors({ result: `Fetched ${ianaUrl}` })).toEqual([]);
    expect(sourceAnchors(`Fetched ${ianaUrl}`)).toEqual([]);
  });

  it('rejects unsafe and oversized metadata URLs', () => {
    const multibyte = `https://example.org/${'é'.repeat(1014)}`;
    const oversized = `https://example.org/${'é'.repeat(1015)}`;
    expect(new TextEncoder().encode(multibyte).length).toBeLessThanOrEqual(2048);
    expect(new TextEncoder().encode(oversized).length).toBeGreaterThan(2048);
    const anchors = sourceAnchors({ results: [
      { url: 'http://example.org' }, { url: 'javascript:alert(1)' },
      { url: 'data:text/plain,hello' }, { url: '//example.org/path' },
      { url: multibyte }, { url: oversized },
    ] });
    expect(anchors).toHaveLength(1);
    expect(anchors[0]).toContain(`href="${new URL(multibyte).toString()}"`);
  });

  it('caps distinct links at ten and deduplicates normalized metadata', () => {
    const anchors = sourceAnchors({ results: Array.from({ length: 12 }, (_, index) =>
      ({ url: `https://example.org/${index}` })) }, ['https://EXAMPLE.org:443/0']);
    expect(anchors).toHaveLength(10);
    expect(anchors.filter((anchor) => anchor.includes('href="https://example.org/0"'))).toHaveLength(1);
    expect(anchors.some((anchor) => anchor.includes('href="https://example.org/10"'))).toBe(false);
  });

  it('allows metadata at depth six and rejects deeper repeated result wrappers', () => {
    const wrap = (count: number) => Array.from({ length: count }).reduce<unknown>(
      (value) => ({ result: JSON.stringify(value) }), { url: ianaUrl });
    expect(sourceAnchors(wrap(6))).toHaveLength(1);
    expect(sourceAnchors(wrap(7))).toEqual([]);
  });

  it('skips result strings above the parse-size bound', () => {
    expect(sourceAnchors({ result: JSON.stringify({ url: ianaUrl, padding: 'x'.repeat(70_000) }) })).toEqual([]);
  });
});
