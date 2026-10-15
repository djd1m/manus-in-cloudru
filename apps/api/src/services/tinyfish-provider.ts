import { isIP } from 'node:net';
import type { WebToolInput } from '@manusru/shared';

export class WebInputError extends Error { constructor(public readonly category: string,
  public readonly retryAfterMs?: number) { super(category); } }
const bytes = (s: string) => Buffer.byteLength(s, 'utf8');
// Relay adds version, 48-byte nonce, UUID, field names and newline around this
// result. Keep a deterministic margin below its 262144-byte encoded frame cap.
const NORMALIZED_RESPONSE_CAP = 262144 - 256;
const clip = (s: string, cap: number) => {
  const originalBytes = bytes(s);
  if (originalBytes <= cap) return { text: s, truncated: false, originalBytes };
  let out = ''; let size = 0;
  for (const c of s) { const next = bytes(c); if (size + next > cap) break; out += c; size += next; }
  return { text: out, truncated: true, originalBytes };
};
const boundedUrl = (value: unknown) => {
  if (typeof value !== 'string') return { url: null, originalBytes: undefined };
  const size = bytes(value);
  return { url: size <= 2048 ? value : null, originalBytes: size > 2048 ? size : undefined };
};
const objectRow = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new WebInputError('provider_invalid');
  return value as Record<string, unknown>;
};
const requiredNullable = (row: Record<string, unknown>, field: string) =>
  Object.hasOwn(row, field) && (row[field] === null || typeof row[field] === 'string');
const canonicalReturnedUrl = (value: unknown): string => {
  if (typeof value !== 'string' || bytes(value) > 2048) throw new WebInputError('provider_invalid');
  let url: URL;
  try { url = new URL(value); } catch { throw new WebInputError('provider_invalid'); }
  if (url.protocol !== 'https:') throw new WebInputError('provider_invalid');
  url.hash = '';
  return url.toString();
};

function fitResponse<T extends { results: Record<string, unknown>[] }>(result: T,
  originals: Array<Record<string, number>>, fields: string[]): T {
  for (let index = result.results.length - 1; index >= 0 && bytes(JSON.stringify(result)) > NORMALIZED_RESPONSE_CAP; index--) {
    const row = result.results[index]!;
    for (const field of fields) {
      if (bytes(JSON.stringify(result)) <= NORMALIZED_RESPONSE_CAP) break;
      const current = row[field];
      if (typeof current !== 'string' || current.length === 0) continue;
      const codepoints = Array.from(current);
      const existing = Array.isArray(row.truncation) ? row.truncation as Array<{ field: string; reason: string; originalBytes: number }> : [];
      const base = existing.filter((item) => item.field !== field);
      const originalBytes = originals[index]?.[field] ?? bytes(current);
      const setLength = (length: number) => {
        row[field] = codepoints.slice(0, length).join(''); row.truncated = true;
        row.reason = 'response_limit'; row.originalBytes = originalBytes;
        row.truncation = [...base, { field, reason: 'response_limit', originalBytes }];
      };
      let low = 0; let high = codepoints.length;
      while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        setLength(middle);
        if (bytes(JSON.stringify(result)) <= NORMALIZED_RESPONSE_CAP) low = middle;
        else high = middle - 1;
      }
      setLength(low);
    }
  }
  if (bytes(JSON.stringify(result)) > NORMALIZED_RESPONSE_CAP) throw new WebInputError('provider_oversize');
  return result;
}

export function canonicalWebInput(raw: unknown): WebToolInput {
  const encoded = JSON.stringify(raw);
  if (!encoded || bytes(encoded) > 8192) throw new WebInputError('arguments_too_large');
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new WebInputError('invalid_arguments');
  const value = raw as Record<string, unknown>;
  if (value.tool === 'search') {
    if (Object.keys(value).sort().join(',') !== 'query,tool' || typeof value.query !== 'string') throw new WebInputError('invalid_arguments');
    const query = value.query.trim();
    if (!query || bytes(query) > 2000) throw new WebInputError('invalid_query');
    return { tool: 'search', query };
  }
  if (value.tool !== 'fetch_content' || Object.keys(value).sort().join(',') !== 'tool,urls' || !Array.isArray(value.urls)
    || value.urls.length < 1 || value.urls.length > 3) throw new WebInputError('invalid_arguments');
  const urls = value.urls.map((item) => {
    if (typeof item !== 'string' || bytes(item) > 2048) throw new WebInputError('invalid_url');
    let url: URL;
    try { url = new URL(item); } catch { throw new WebInputError('invalid_url'); }
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !host.includes('.') || isIP(host)
      || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')
      || host.endsWith('.test') || host.endsWith('.invalid') || host.endsWith('.example')) throw new WebInputError('invalid_url');
    url.hash = '';
    if (bytes(url.toString()) > 2048) throw new WebInputError('invalid_url');
    return url.toString();
  });
  return { tool: 'fetch_content', urls: [...new Set(urls)] };
}

async function readComplete(response: Response, signal: AbortSignal) {
  const declared = Number(response.headers.get('content-length'));
  if (declared > 1_048_576) throw new WebInputError('provider_oversize');
  const reader = response.body?.getReader();
  if (!reader) throw new WebInputError('provider_empty');
  const chunks: Uint8Array[] = [];
  let total = 0;
  let complete = false;
  let onAbort!: () => void;
  const aborted = new Promise<never>((_, reject) => {
    onAbort = () => reject(new WebInputError('provider_timeout'));
    signal.addEventListener('abort', onAbort, { once: true });
  });
  try {
    for (;;) {
      if (signal.aborted) throw new WebInputError('provider_timeout');
      const next = await Promise.race([reader.read(), aborted]);
      if (next.done) { complete = true; break; }
      total += next.value.byteLength;
      if (total > 1_048_576) { void reader.cancel().catch(() => {}); throw new WebInputError('provider_oversize'); }
      chunks.push(next.value);
    }
  } finally {
    signal.removeEventListener('abort', onAbort);
    if (!complete) void reader.cancel().catch(() => {});
  }
  if (signal.aborted) throw new WebInputError('provider_timeout');
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown; }
  catch { throw new WebInputError('provider_invalid'); }
}

export function createTinyFishProvider(apiKey: string, transport: typeof fetch = fetch) {
  return async (input: WebToolInput, deadlineAt: number, cancel?: AbortSignal) => {
    const remaining = Math.min(30_000, deadlineAt - Date.now());
    if (remaining <= 1000) throw new WebInputError('deadline_exhausted');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), remaining);
    const abort = () => controller.abort();
    if (cancel?.aborted) controller.abort();
    cancel?.addEventListener('abort', abort, { once: true });
    const started = Date.now();
    let response: Response | undefined;
    let completeBody = false;
    try {
      if (controller.signal.aborted) throw new WebInputError('provider_timeout');
      const search = input.tool === 'search';
      const url = search ? `https://api.search.tinyfish.ai/?query=${encodeURIComponent(input.query)}&page=1`
        : 'https://api.fetch.tinyfish.ai/';
      response = await transport(url, { method: search ? 'GET' : 'POST', headers: {
        'X-API-Key': apiKey, ...(search ? {} : { 'Content-Type': 'application/json' }) },
      ...(search ? {} : { body: JSON.stringify({ urls: input.urls, format: 'markdown', include_html_head: false,
        links: false, image_links: false, per_url_timeout_ms: Math.min(10000, Math.max(1, remaining - 1000)), ttl: 0 }) }),
      redirect: 'error', signal: controller.signal });
      if (!response.ok) {
        const seconds = Number(response.headers.get('retry-after'));
        const retryAfterMs = [429, 503].includes(response.status) && Number.isInteger(seconds) && seconds > 0 && seconds <= 300
          ? seconds * 1000 : undefined;
        throw new WebInputError(`provider_${[401, 403, 429, 503].includes(response.status) ? response.status : 'error'}`, retryAfterMs);
      }
      const body = await readComplete(response, controller.signal);
      completeBody = true;
      const retrievedAt = new Date().toISOString();
      const latencyMs = Date.now() - started;
      if (!body || typeof body !== 'object') throw new WebInputError('provider_invalid');
      if (search) {
        const searchBody = objectRow(body);
        if (typeof searchBody.query !== 'string' || typeof searchBody.total_results !== 'number'
          || !Number.isFinite(searchBody.total_results)
          || (searchBody.page !== undefined && (typeof searchBody.page !== 'number' || !Number.isFinite(searchBody.page)))
          || !Array.isArray(searchBody.results)) throw new WebInputError('provider_invalid');
        const entries = searchBody.results;
        entries.forEach((entry) => {
          const row = objectRow(entry);
          if (typeof row.url !== 'string' || typeof row.position !== 'number' || !Number.isFinite(row.position)
            || typeof row.site_name !== 'string' || typeof row.title !== 'string' || typeof row.snippet !== 'string')
            throw new WebInputError('provider_invalid');
        });
        const originals: Array<Record<string, number>> = [];
        const result = { retrievedAt, latencyMs, query: searchBody.query, totalResults: searchBody.total_results,
          page: searchBody.page ?? 0, results: entries.slice(0, 10).map((entry) => {
          const e = objectRow(entry);
          originals.push({ title: typeof e.title === 'string' ? bytes(e.title) : 0,
            snippet: typeof e.snippet === 'string' ? bytes(e.snippet) : 0,
            site_name: typeof e.site_name === 'string' ? bytes(e.site_name) : 0 });
          const url = boundedUrl(e.url);
          const title = typeof e.title === 'string' ? clip(e.title, 512) : null;
          const snippet = typeof e.snippet === 'string' ? clip(e.snippet, 2048) : null;
          const siteName = clip(e.site_name as string, 512);
          const truncation = [
            ...(url.originalBytes ? [{ field: 'url', reason: 'field_limit', originalBytes: url.originalBytes }] : []),
            ...(title?.truncated ? [{ field: 'title', reason: 'field_limit', originalBytes: title.originalBytes }] : []),
            ...(snippet?.truncated ? [{ field: 'snippet', reason: 'field_limit', originalBytes: snippet.originalBytes }] : []),
            ...(siteName.truncated ? [{ field: 'site_name', reason: 'field_limit', originalBytes: siteName.originalBytes }] : []),
          ];
          return { url: url.url, position: e.position, site_name: siteName.text,
            title: title?.text ?? null, snippet: snippet?.text ?? null,
            truncated: truncation.length > 0, ...(truncation.length ? { truncation } : {}) };
        }) };
        return fitResponse(result, originals, ['snippet', 'title', 'site_name']);
      }
      const e = body as Record<string, unknown>;
      if (!Array.isArray(e.results) || !Array.isArray(e.errors)) throw new WebInputError('provider_invalid');
      if (e.results.length + e.errors.length !== input.urls.length) throw new WebInputError('provider_invalid');
      const seen = new Set<string>();
      let aggregate = 0;
      const originals: Array<Record<string, number>> = [];
      const results = Array.isArray(e.results) ? e.results.slice(0, input.urls.length).map((item: unknown) => {
        const row = objectRow(item);
        const canonical = canonicalReturnedUrl(row.url);
        if (!input.urls.includes(canonical) || seen.has(canonical) || row.format !== 'markdown'
          || !requiredNullable(row, 'text') || !['final_url', 'title', 'description', 'language', 'author', 'published_date']
            .every((field) => requiredNullable(row, field)))
          throw new WebInputError('provider_invalid');
        seen.add(canonical);
        const source = boundedUrl(row.url);
        const finalUrl = boundedUrl(row.final_url);
        const metadataFields = ['title', 'description', 'language', 'author', 'published_date'] as const;
        const metadataCaps = [512, 2048, 64, 256, 64] as const;
        const metadata = Object.fromEntries(metadataFields.map((field, i) => [field,
          typeof row[field] === 'string' ? clip(row[field], metadataCaps[i]!).text : null]));
        const original = typeof row.text === 'string' ? row.text : null;
        originals.push({ text: original === null ? 0 : bytes(original) });
        const bounded = original === null ? null : clip(original, Math.min(65536, 196608 - aggregate));
        aggregate += bounded ? bytes(bounded.text) : 0;
        const truncation = [
          ...(source.originalBytes ? [{ field: 'url', reason: 'field_limit', originalBytes: source.originalBytes }] : []),
          ...(finalUrl.originalBytes ? [{ field: 'final_url', reason: 'field_limit', originalBytes: finalUrl.originalBytes }] : []),
          ...metadataFields.flatMap((field, i) => typeof row[field] === 'string' && bytes(row[field]) > metadataCaps[i]!
            ? [{ field, reason: 'field_limit', originalBytes: bytes(row[field]) }] : []),
          ...(bounded?.truncated ? [{ field: 'text', reason: 'per_url_limit', originalBytes: bounded.originalBytes }] : []),
        ];
        return { url: source.url, final_url: finalUrl.url, ...metadata,
          text: bounded?.text ?? null, truncated: truncation.length > 0,
          ...(truncation.length ? { reason: bounded?.truncated ? 'per_url_limit' : 'field_limit',
            originalBytes: bounded?.truncated ? bounded.originalBytes : undefined, truncation } : {}), retrievedAt };
      }) : [];
      const errors = e.errors.slice(0, 3).map((item: unknown) => {
        const row = objectRow(item);
        if (typeof row.error !== 'string') throw new WebInputError('provider_invalid');
        const canonical = canonicalReturnedUrl(row.url);
        const requestIndex = input.urls.indexOf(canonical);
        if (requestIndex < 0 || seen.has(canonical)) throw new WebInputError('provider_invalid');
        seen.add(canonical);
        return { category: 'provider_url_error', url: input.urls[requestIndex], requestIndex };
      });
      if (seen.size !== input.urls.length) throw new WebInputError('provider_invalid');
      const result = { retrievedAt, latencyMs, results, errors };
      return fitResponse(result, originals, ['text']);
    } catch (error) {
      if (error instanceof WebInputError) throw error;
      throw new WebInputError(controller.signal.aborted ? 'provider_timeout' : 'provider_transport');
    } finally {
      if (!completeBody) {
        controller.abort();
        if (response?.body && !response.body.locked) {
          const cancelBody = response.body.cancel().catch(() => {});
          let timerId: ReturnType<typeof setTimeout> | undefined;
          await Promise.race([cancelBody, new Promise<void>((resolve) => { timerId = setTimeout(resolve, 1000); })]);
          if (timerId) clearTimeout(timerId);
        }
      }
      clearTimeout(timer); cancel?.removeEventListener('abort', abort);
    }
  };
}
