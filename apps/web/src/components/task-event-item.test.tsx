import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { TaskEventItem } from './task-event-item';

describe('web source rendering', () => {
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
