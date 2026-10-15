import { describe, expect, test, vi } from 'vitest';
import { createServer } from 'node:http';
import { canonicalWebInput, createTinyFishProvider } from '../services/tinyfish-provider.js';

const deadline = () => Date.now() + 5000;
const searchResponse = (rows: Array<Record<string, unknown>>) => ({ query: 'fixture', total_results: rows.length, page: 1,
  results: rows.map((row, index) => ({ position: index + 1, site_name: 'Fixture', ...row })) });
const fetchRow = (url: string, text: string | null, overrides: Record<string, unknown> = {}) => ({
  url, final_url: url, title: null, description: null, language: null, author: null,
  published_date: null, format: 'markdown', text, ...overrides,
});
describe('fixed TinyFish provider boundary', () => {
  test('strict canonical input and public URL policy', () => {
    expect(canonicalWebInput({ tool: 'search', query: '  café  ' })).toEqual({ tool: 'search', query: 'café' });
    expect(canonicalWebInput({ tool: 'fetch_content', urls: ['https://example.com/#one', 'https://example.com/#two'] }))
      .toEqual({ tool: 'fetch_content', urls: ['https://example.com/'] });
    for (const url of ['http://example.com', 'https://127.0.0.1/', 'https://[::1]/', 'https://user@example.com/',
      'https://example.com:8443/', 'https://localhost/', 'https://service.internal/']) {
      expect(() => canonicalWebInput({ tool: 'fetch_content', urls: [url] })).toThrow();
    }
    expect(() => canonicalWebInput({ tool: 'search', query: 'q', fetch: true })).toThrow();
  });

  test('one fixed search request, complete result and bounded fields', async () => {
    const transport = vi.fn(async (_url: unknown, opts: RequestInit) => {
      expect(opts.method).toBe('GET'); expect(opts.redirect).toBe('error');
      expect((opts.headers as Record<string, string>)['X-API-Key']).toBe('synthetic');
      return Response.json(searchResponse([{ url: 'https://example.com/', title: 'x'.repeat(600), snippet: 'y'.repeat(3000) }]));
    });
    const result = await createTinyFishProvider('synthetic', transport as typeof fetch)({ tool: 'search', query: 'abc' }, deadline());
    expect(transport).toHaveBeenCalledTimes(1);
    expect(String(transport.mock.calls[0]![0])).toBe('https://api.search.tinyfish.ai/?query=abc&page=1');
    expect(result.results[0].truncated).toBe(true);
    expect('title' in result.results[0]! && result.results[0].title?.length).toBe(512);
    expect(result.results[0]).toMatchObject({ truncation: [
      { field: 'title', reason: 'field_limit', originalBytes: 600 },
      { field: 'snippet', reason: 'field_limit', originalBytes: 3000 },
    ] });
  });

  test('one fixed fetch call with nullable metadata and per URL errors', async () => {
    const transport = vi.fn(async (_url: unknown, opts: RequestInit) => {
      expect(JSON.parse(String(opts.body))).toMatchObject({ urls: ['https://example.com/'], format: 'markdown', ttl: 0 });
      return Response.json({ results: [fetchRow('https://example.com/', 'source')], errors: [] });
    });
    const result = await createTinyFishProvider('synthetic', transport as typeof fetch)(
      { tool: 'fetch_content', urls: ['https://example.com/'] }, deadline());
    expect(result.results[0]).toMatchObject({ text: 'source', truncated: false });
    expect(transport).toHaveBeenCalledTimes(1);
  });

  test('partial fetch errors retain the requested URL without provider descriptions', async () => {
    const urls = ['https://one.example.org/', 'https://two.example.org/'];
    const provider = createTinyFishProvider('synthetic', async () => Response.json({
      results: [fetchRow(urls[0]!, 'one')],
      errors: [{ url: urls[1], error: 'untrusted provider message' }],
    }));
    const result = await provider({ tool: 'fetch_content', urls }, deadline());
    if (!('errors' in result)) throw new Error('expected fetch result');
    expect(result.errors).toEqual([{ category: 'provider_url_error', url: urls[1], requestIndex: 1 }]);
    expect(JSON.stringify(result)).not.toContain('untrusted provider message');
  });

  test('fetch text clips on UTF-8 boundary and reports measured loss', async () => {
    const url = 'https://one.example.org/';
    const text = '🦆'.repeat(20_000);
    const provider = createTinyFishProvider('synthetic', async () => Response.json({
      results: [fetchRow(url, text)], errors: [],
    }));
    const result = await provider({ tool: 'fetch_content', urls: [url] }, deadline());
    expect(result.results[0]).toMatchObject({ truncated: true, reason: 'per_url_limit', originalBytes: 80_000 });
    if (!('text' in result.results[0]!)) throw new Error('expected fetch result');
    expect(Buffer.byteLength(result.results[0].text ?? '', 'utf8')).toBe(65_536);
  });

  test('shrinks escaped fetch text to the encoded whole-response limit', async () => {
    const urls = ['https://one.example.org/', 'https://two.example.org/', 'https://three.example.org/'];
    const provider = createTinyFishProvider('synthetic', async () => Response.json({
      results: urls.map((url) => fetchRow(url, '\\'.repeat(65_536))), errors: [],
    }));
    const result = await provider({ tool: 'fetch_content', urls }, deadline());
    const resultBytes = Buffer.byteLength(JSON.stringify(result), 'utf8');
    expect(resultBytes).toBeGreaterThan(261_000);
    expect(resultBytes).toBeLessThanOrEqual(262_144 - 256);
    const relayFrame = JSON.stringify({ version: 1, nonce: 'a'.repeat(48), id: 'a'.repeat(36), result }) + '\n';
    expect(Buffer.byteLength(relayFrame, 'utf8')).toBeLessThanOrEqual(262_144);
    expect(result.results).toHaveLength(3);
    expect(result.results.some((row) => row.truncated && 'reason' in row && row.reason === 'response_limit')).toBe(true);
  });

  test('search metadata too large for the encoded response fails before relay transport', async () => {
    const provider = createTinyFishProvider('synthetic', async () => Response.json({
      ...searchResponse([]), query: '\\'.repeat(150_000),
    }));
    await expect(provider({ tool: 'search', query: 'fixture' }, deadline()))
      .rejects.toMatchObject({ category: 'provider_oversize' });
  });

  test('validates nullable metadata and exact mixed fetch batch identity', async () => {
    const urls = ['https://a.example.org/', 'https://b.example.org/', 'https://c.example.org/'];
    const valid = createTinyFishProvider('synthetic', async () => Response.json({
      results: [fetchRow(urls[0]!, null, { final_url: null })],
      errors: [{ url: urls[1], error: 'untrusted' }, { url: urls[2], error: 'untrusted' }],
    }));
    const value = await valid({ tool: 'fetch_content', urls }, deadline());
    if (!('errors' in value)) throw new Error('expected fetch result');
    expect(value.results[0]).toMatchObject({ url: urls[0], text: null });
    expect(value.errors.map((row: { url: string }) => row.url)).toEqual(urls.slice(1));
    for (const body of [
      { results: [null], errors: [{ url: urls[1] }, { url: urls[2] }] },
      { results: [fetchRow(urls[0]!, 'a'), fetchRow(urls[0]!, 'duplicate')], errors: [{ url: urls[2], error: 'failed' }] },
      { results: [fetchRow(urls[0]!, 'a')], errors: [{ url: 'https://foreign.example.org/', error: 'failed' }, { url: urls[2], error: 'failed' }] },
      { results: [fetchRow(urls[0]!, 'a')], errors: [] },
      { results: [fetchRow(urls[0]!, null, { text: 42 })], errors: [{ url: urls[1], error: 'failed' }, { url: urls[2], error: 'failed' }] },
    ]) {
      const provider = createTinyFishProvider('synthetic', async () => Response.json(body));
      await expect(provider({ tool: 'fetch_content', urls }, deadline())).rejects.toMatchObject({ category: 'provider_invalid' });
    }
    const malformedSearch = createTinyFishProvider('synthetic', async () => Response.json(searchResponse([null as never])));
    await expect(malformedSearch({ tool: 'search', query: 'x' }, deadline())).rejects.toMatchObject({ category: 'provider_invalid' });
    const invalidNullableSearch = createTinyFishProvider('synthetic', async () => Response.json(searchResponse([
      { url: urls[0], title: null, snippet: null }])));
    await expect(invalidNullableSearch({ tool: 'search', query: 'x' }, deadline())).rejects.toMatchObject({ category: 'provider_invalid' });
  });

  test.each([429, 503, 200])('closes a rejected endless HTTP body for status %i', async (status) => {
    let closed!: () => void;
    const close = new Promise<void>((resolve) => { closed = resolve; });
    const server = createServer((_request, response) => {
      response.on('close', closed);
      response.writeHead(status, status === 200 ? { 'Content-Length': '1048577' } : {});
      response.write('open');
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('fixture port unavailable');
    const provider = createTinyFishProvider('synthetic', (_url, options) =>
      fetch(`http://127.0.0.1:${address.port}/`, options));
    try {
      await expect(provider({ tool: 'search', query: 'x' }, deadline())).rejects.toMatchObject({
        category: status === 200 ? 'provider_oversize' : `provider_${status}` });
      await expect(close).resolves.toBeUndefined();
    } finally { server.closeAllConnections(); await new Promise<void>((resolve) => server.close(() => resolve())); }
  });

  test('rejects truncated, oversized and stalled bodies without partial success', async () => {
    const truncated = createTinyFishProvider('synthetic', async () => new Response('{"results":[', { status: 200 }));
    await expect(truncated({ tool: 'search', query: 'x' }, deadline())).rejects.toMatchObject({ category: 'provider_invalid' });
    const tooLarge = createTinyFishProvider('synthetic', async () => new Response('x'.repeat(1_048_577), { status: 200 }));
    await expect(tooLarge({ tool: 'search', query: 'x' }, deadline())).rejects.toMatchObject({ category: 'provider_oversize' });
    const stalled = createTinyFishProvider('synthetic', async () => new Response(new ReadableStream({ start(controller) {
      controller.enqueue(new TextEncoder().encode('{"results":['));
    } }), { status: 200 }));
    await expect(stalled({ tool: 'search', query: 'x' }, Date.now() + 1050)).rejects.toMatchObject({ category: 'provider_timeout' });
  });

  test.each([401, 403, 429, 503])('sanitizes provider status %i', async (status) => {
    const provider = createTinyFishProvider('synthetic', async () => new Response('secret html', { status }));
    await expect(provider({ tool: 'search', query: 'x' }, deadline())).rejects.toMatchObject({ category: `provider_${status}` });
  });
});
