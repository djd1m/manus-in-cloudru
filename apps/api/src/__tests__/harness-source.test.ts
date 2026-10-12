import { describe, expect, it, vi } from 'vitest';
import { decodeSourceBundle, inspectSourceFiles, SourceInputError } from '../services/harness-archive.js';
import { ExternalSourceFetch, assertPublicAddresses, connectPinnedHttps } from '../services/external-source-fetch.js';
import yazl from 'yazl';
import { inspectHarnessArchive } from '../services/harness-archive.js';
import https from 'node:https';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

async function zip(files: Array<{ path: string; content: string }>) {
  const writer = new yazl.ZipFile();
  for (const file of files) writer.addBuffer(Buffer.from(file.content), file.path);
  writer.end();
  const chunks: Buffer[] = [];
  for await (const chunk of writer.outputStream) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

describe('source byte identity and path rules', () => {
  it('keeps instruction and sibling reference bytes and verifies canonical digest', () => {
    const source = inspectSourceFiles([
      { path: 'outer/SKILL.md', bytes: Buffer.from('Read references/notes.md\n') },
      { path: 'outer/references/notes.md', bytes: Buffer.from('fixture-marker-2\n') },
    ]);
    expect(source.files.map((f) => f.path)).toEqual(['SKILL.md','references/notes.md']);
    expect(source.manifest.eligibility).toBe('passive');
    expect(source.manifest.composition.references).toBe(1);
    expect(decodeSourceBundle(source.bundle, source.contentDigest).files[1].bytes.toString()).toBe('fixture-marker-2\n');
    expect(() => decodeSourceBundle(source.bundle, '0'.repeat(64))).toThrow(SourceInputError);
  });
  it.each(['../escape.md','/abs.md','a//b.md','a/./b.md','C:/x.md','a\\b.md','a\u0000b.md'])('rejects unsafe path %s', (path) => {
    expect(() => inspectSourceFiles([{ path, bytes: Buffer.from('x') }])).toThrow(SourceInputError);
  });
  it('rejects normalized and case-folded collisions', () => {
    expect(() => inspectSourceFiles([{ path: 'A.md', bytes: Buffer.from('x') }, { path: 'a.md', bytes: Buffer.from('y') }])).toThrow(SourceInputError);
    expect(() => inspectSourceFiles([{ path: 'e\u0301.md', bytes: Buffer.from('x') }, { path: 'é.md', bytes: Buffer.from('y') }])).toThrow(SourceInputError);
  });
  it('retains native executable/configuration text but requires preparation', () => {
    const source = inspectSourceFiles([{ path: 'SKILL.md', bytes: Buffer.from('read me') }, { path: 'hooks/pre.sh', bytes: Buffer.from('echo hi') }]);
    expect(source.manifest.eligibility).toBe('preparation_required');
    expect(decodeSourceBundle(source.bundle, source.contentDigest).files).toHaveLength(2);
  });
  it('reads a real ZIP stream, checks CRC and rejects a truncated central directory', async () => {
    const archive = await zip([{ path: 'outer/SKILL.md', content: 'Read references/a.md' }, { path: 'outer/references/a.md', content: 'marker' }]);
    const result = await inspectHarnessArchive(archive);
    expect(result.files.map((f) => f.path)).toEqual(['SKILL.md','references/a.md']);
    await expect(inspectHarnessArchive(archive.subarray(0, archive.length - 10))).rejects.toThrow();
    const stored = new yazl.ZipFile();
    stored.addBuffer(Buffer.from('marker'), 'SKILL.md', { compress: false });
    stored.end();
    const parts: Buffer[] = [];
    for await (const chunk of stored.outputStream) parts.push(chunk as Buffer);
    const corrupt = Buffer.concat(parts);
    const offset = corrupt.indexOf(Buffer.from('marker'));
    expect(offset).toBeGreaterThanOrEqual(0);
    corrupt[offset] ^= 1;
    await expect(inspectHarnessArchive(corrupt)).rejects.toThrow('Контрольная сумма ZIP');
  });
  it('rejects file-directory conflicts including empty directories and case aliases', async () => {
    for (const parent of ['a', 'A']) {
      const writer = new yazl.ZipFile();
      writer.addBuffer(Buffer.from('text'), 'a');
      writer.addEmptyDirectory(`${parent}/b`);
      writer.end();
      const chunks: Buffer[] = [];
      for await (const chunk of writer.outputStream) chunks.push(chunk as Buffer);
      await expect(inspectHarnessArchive(Buffer.concat(chunks))).rejects.toThrow('Конфликт файла и каталога');
    }
  });
  it('rejects case aliases between explicit and implicit ZIP directories', async () => {
    const writer = new yazl.ZipFile();
    writer.addEmptyDirectory('A');
    writer.addBuffer(Buffer.from('# fixture'), 'a/SKILL.md');
    writer.end();
    const chunks: Buffer[] = [];
    for await (const chunk of writer.outputStream) chunks.push(chunk as Buffer);
    await expect(inspectHarnessArchive(Buffer.concat(chunks))).rejects.toThrow('Повторяющийся путь');
    expect(() => inspectSourceFiles([
      { path: 'A/one.md', bytes: Buffer.from('# one') },
      { path: 'a/two.md', bytes: Buffer.from('# two') },
    ])).toThrow('Повторяющийся путь');
  });
  it('rejects raw backslashes before ZIP library can normalize the path', async () => {
    const archive = await zip([{ path: 'dir/SKILL.md', content: 'text' }]);
    const bad = Buffer.from(archive);
    const original = Buffer.from('dir/SKILL.md');
    let count = 0, offset = 0;
    while ((offset = bad.indexOf(original, offset)) >= 0) { bad[offset + 3] = 92; count++; offset += original.length; }
    expect(count).toBe(2);
    await expect(inspectHarnessArchive(bad)).rejects.toThrow();
  });
  it('rejects symlink mode and a central directory that lies about expanded size', async () => {
    const link = new yazl.ZipFile();
    link.addBuffer(Buffer.from('target'), 'references/link.md', { mode: 0o120777 });
    link.end();
    const linkParts: Buffer[] = [];
    for await (const chunk of link.outputStream) linkParts.push(chunk as Buffer);
    await expect(inspectHarnessArchive(Buffer.concat(linkParts))).rejects.toThrow('Специальные файлы');
    const wrongSize = Buffer.from(await zip([{ path: 'SKILL.md', content: 'this is text' }]));
    const central = wrongSize.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
    expect(central).toBeGreaterThanOrEqual(0);
    wrongSize.writeUInt32LE(1, central + 24);
    await expect(inspectHarnessArchive(wrongSize)).rejects.toThrow();
  });
  it('enforces archive entry and source size boundaries', async () => {
    await expect(inspectHarnessArchive(Buffer.alloc(10 * 1024 * 1024 + 1))).rejects.toMatchObject({ status: 413 });
    await expect(inspectHarnessArchive(await zip([{ path: 'SKILL.md', content: 'x'.repeat(256 * 1024 + 1) }]))).rejects.toMatchObject({ status: 413 });
    const entries = Array.from({ length: 201 }, (_, i) => ({ path: `references/${i}.txt`, content: 'x' }));
    await expect(inspectHarnessArchive(await zip(entries))).rejects.toMatchObject({ status: 413 });
    const writer = new yazl.ZipFile();
    for (let i = 0; i < 101; i++) writer.addBuffer(Buffer.alloc(256 * 1024, 65), `references/${i}.txt`);
    writer.end();
    const chunks: Buffer[] = [];
    for await (const chunk of writer.outputStream) chunks.push(chunk as Buffer);
    await expect(inspectHarnessArchive(Buffer.concat(chunks))).rejects.toMatchObject({ status: 413 });
    const accepted = new yazl.ZipFile();
    for (let i = 0; i < 100; i++) accepted.addBuffer(Buffer.alloc(256 * 1024, 65), `references/${i}.txt`);
    accepted.end();
    const acceptedParts: Buffer[] = [];
    for await (const chunk of accepted.outputStream) acceptedParts.push(chunk as Buffer);
    expect((await inspectHarnessArchive(Buffer.concat(acceptedParts))).files).toHaveLength(100);
    const maxEntries = new yazl.ZipFile();
    for (let i = 0; i < 199; i++) maxEntries.addEmptyDirectory(`d${i}`);
    maxEntries.addBuffer(Buffer.from('# skill'), 'SKILL.md');
    maxEntries.end();
    const maxEntryParts: Buffer[] = [];
    for await (const chunk of maxEntries.outputStream) maxEntryParts.push(chunk as Buffer);
    expect((await inspectHarnessArchive(Buffer.concat(maxEntryParts))).files).toHaveLength(1);
  });
  it('requires preparation for native metadata, unknown config and missing references', () => {
    const cases = [
      [{ path: 'SKILL.md', bytes: Buffer.from('---\nname: demo\nrequires:\n - python\n---\n# Demo') }],
      [{ path: 'SKILL.md', bytes: Buffer.from('---\r\nname: demo\r\nrequires: python\r\n---\r\n# Demo') }],
      [{ path: 'SKILL.md', bytes: Buffer.from('\uFEFF---\nname: demo\nrequires: python\n---\n# Demo') }],
      [{ path: 'SKILL.md', bytes: Buffer.from('Read references/missing.md') }],
      [{ path: 'SKILL.md', bytes: Buffer.from('# Demo') }, { path: 'references/settings.json', bytes: Buffer.from('{"mcpServers":{"x":{}}}') }],
    ];
    for (const files of cases) expect(inspectSourceFiles(files).manifest.eligibility).toBe('preparation_required');
  });
});

describe('bounded source transport', () => {
  it('uses a pinned socket while retaining original Host, SNI and verified TLS identity', async () => {
    const dir = mkdtempSync(join(tmpdir(), 's2-tls-'));
    const key = join(dir, 'key.pem'), cert = join(dir, 'cert.pem');
    try {
      const openssl = spawnSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '1', '-subj', '/CN=api.github.com', '-addext', 'subjectAltName=DNS:api.github.com'], { encoding: 'utf8' });
      expect(openssl.status, String(openssl.stderr)).toBe(0);
      let seenHost = '', seenSni = '';
      const clientPorts: number[] = [];
      let oversizedClosed!: () => void, delayedClosed!: () => void;
      const oversizedSocketClosed = new Promise<void>((resolve) => { oversizedClosed = resolve; });
      const delayedSocketClosed = new Promise<void>((resolve) => { delayedClosed = resolve; });
      const server = https.createServer({ key: readFileSync(key), cert: readFileSync(cert) }, (req, res) => {
        seenHost = req.headers.host ?? ''; seenSni = (req.socket as import('node:tls').TLSSocket).servername || '';
        clientPorts.push(req.socket.remotePort ?? -1);
        if (req.url === '/oversize') { req.socket.once('close', oversizedClosed); res.write(Buffer.alloc(2048, 65)); return; }
        if (req.url === '/delayed') { req.socket.once('close', delayedClosed); res.write('pending'); return; }
        res.write('ver'); res.end('ified');
      });
      await new Promise<void>((resolve) => server.listen(0, '0.0.0.0', resolve));
      const agent = new https.Agent({ ca: readFileSync(cert), keepAlive: true });
      try {
        const port = (server.address() as import('node:net').AddressInfo).port;
        const url = new URL(`https://api.github.com:${port}/test`);
        const result = await connectPinnedHttps(url, { address: '127.0.0.1', family: 4 }, Date.now() + 5000, 1024, agent);
        await connectPinnedHttps(url, { address: '127.0.0.1', family: 4 }, Date.now() + 5000, 1024, agent);
        expect(result.body.toString()).toBe('verified');
        expect(result.headers['content-length']).toBeUndefined();
        expect(seenHost).toBe(`api.github.com:${port}`);
        expect(seenSni).toBe('api.github.com');
        expect(clientPorts).toHaveLength(2);
        expect(clientPorts[0]).toBeGreaterThan(0);
        expect(clientPorts[1]).not.toBe(clientPorts[0]);
        await expect(connectPinnedHttps(new URL(`https://api.github.com:${port}/oversize`), { address: '127.0.0.1', family: 4 }, Date.now() + 5000, 1024, agent)).rejects.toMatchObject({ status: 413 });
        await oversizedSocketClosed;
        await expect(connectPinnedHttps(new URL(`https://api.github.com:${port}/delayed`), { address: '127.0.0.1', family: 4 }, Date.now() + 100, 1024, agent)).rejects.toThrow('Время загрузки');
        await delayedSocketClosed;
      } finally { agent.destroy(); server.close(); }
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
  it('rejects mixed public/private DNS answers before connecting', async () => {
    let connected = false;
    const transport = new ExternalSourceFetch(new Set(['api.github.com']), {
      resolve: async () => [{ address: '8.8.8.8', family: 4 }, { address: '127.0.0.1', family: 4 }],
      connect: async () => { connected = true; return { status: 200, headers: {}, body: Buffer.from('x') }; },
    });
    await expect(transport.get('https://api.github.com/repos/a/b', true)).rejects.toThrow(SourceInputError);
    expect(connected).toBe(false);
  });
  it('pins validated address for each redirect and rejects destination outside adapter hosts', async () => {
    const pinned: string[] = [];
    const transport = new ExternalSourceFetch(new Set(['api.github.com']), {
      resolve: async () => [{ address: '8.8.8.8', family: 4 }],
      connect: async (_url, address) => { pinned.push(address.address); return { status: 302, headers: { location: 'https://127.0.0.1/private' }, body: Buffer.alloc(0) }; },
    });
    await expect(transport.get('https://api.github.com/repos/a/b', true)).rejects.toThrow(SourceInputError);
    expect(pinned).toEqual(['8.8.8.8']);
  });
  it('recognizes IPv4 documentation and IPv6 mapped addresses as forbidden', () => {
    expect(() => assertPublicAddresses([{ address: '203.0.113.10', family: 4 }])).toThrow();
    expect(() => assertPublicAddresses([{ address: '::ffff:127.0.0.1', family: 6 }])).toThrow();
    expect(() => assertPublicAddresses([{ address: '169.254.169.254', family: 4 }])).toThrow();
  });
  it('shares metadata byte and request budgets across calls', async () => {
    let calls = 0;
    const transport = new ExternalSourceFetch(new Set(['api.github.com']), {
      resolve: async () => [{ address: '8.8.8.8', family: 4 }],
      connect: async () => { calls++; return { status: 200, headers: {}, body: Buffer.alloc(200 * 1024) }; },
    });
    for (let i = 0; i < 5; i++) await transport.get('https://api.github.com/a', true);
    await expect(transport.get('https://api.github.com/a', true)).rejects.toThrow(SourceInputError);
    expect(calls).toBe(6);
  });
  it('rejects DNS rebinding on a redirect before the second connection', async () => {
    let resolutions = 0, connections = 0;
    const transport = new ExternalSourceFetch(new Set(['api.github.com']), {
      resolve: async () => ++resolutions === 1 ? [{ address: '8.8.8.8', family: 4 }] : [{ address: '127.0.0.1', family: 4 }],
      connect: async () => { connections++; return { status: 302, headers: { location: '/next' }, body: Buffer.alloc(0) }; },
    });
    await expect(transport.get('https://api.github.com/start', true)).rejects.toThrow(SourceInputError);
    expect(connections).toBe(1);
  });
  it('enforces a common deadline across individually short requests', async () => {
    vi.useFakeTimers();
    try {
      const transport = new ExternalSourceFetch(new Set(['api.github.com']), {
        resolve: async () => [{ address: '8.8.8.8', family: 4 }],
        connect: async () => { await vi.advanceTimersByTimeAsync(10_100); return { status: 302, headers: { location: '/next' }, body: Buffer.alloc(0) }; },
      });
      await expect(transport.get('https://api.github.com/start', true)).rejects.toThrow(SourceInputError);
    } finally { vi.useRealTimers(); }
  });
  it('reports provider throttling with bounded retry-after', async () => {
    const transport = new ExternalSourceFetch(new Set(['api.github.com']), {
      resolve: async () => [{ address: '8.8.8.8', family: 4 }],
      connect: async () => ({ status: 429, headers: { 'retry-after': '999' }, body: Buffer.alloc(0) }),
    });
    await expect(transport.get('https://api.github.com/start', true)).rejects.toMatchObject({ status: 429, retryAfterSeconds: 300 });
  });
  it('bounds redirect loops and shared request count', async () => {
    let calls = 0;
    const transport = new ExternalSourceFetch(new Set(['api.github.com']), {
      resolve: async () => [{ address: '8.8.8.8', family: 4 }],
      connect: async () => { calls++; return { status: 302, headers: { location: '/same' }, body: Buffer.alloc(0) }; },
    });
    await expect(transport.get('https://api.github.com/same', true)).rejects.toThrow('Слишком много переадресаций');
    expect(calls).toBe(4);
  });
  it('accepts eight aggregate requests and refuses the ninth', async () => {
    let calls = 0;
    const transport = new ExternalSourceFetch(new Set(['api.github.com']), {
      resolve: async () => [{ address: '8.8.8.8', family: 4 }],
      connect: async () => { calls++; return { status: 200, headers: {}, body: Buffer.alloc(0) }; },
    });
    for (let i = 0; i < 8; i++) await transport.get('https://api.github.com/metadata', true);
    await expect(transport.get('https://api.github.com/archive', false)).rejects.toThrow('Лимит загрузки');
    expect(calls).toBe(8);
  });
  it('shares the ten MiB transport budget between metadata and archive', async () => {
    const metadataSize = 128 * 1024;
    const makeTransport = (extra: number) => new ExternalSourceFetch(new Set(['api.github.com']), {
      resolve: async () => [{ address: '8.8.8.8', family: 4 }],
      connect: async (url) => ({ status: 200, headers: {}, body: Buffer.alloc(url.pathname === '/metadata' ? metadataSize : 10 * 1024 * 1024 - metadataSize + extra) }),
    });
    const exact = makeTransport(0);
    await exact.get('https://api.github.com/metadata', true);
    expect((await exact.get('https://api.github.com/archive', false)).length).toBe(10 * 1024 * 1024 - metadataSize);
    await expect(exact.get('https://api.github.com/archive', false)).rejects.toMatchObject({ status: 413 });
    const over = makeTransport(1);
    await over.get('https://api.github.com/metadata', true);
    await expect(over.get('https://api.github.com/archive', false)).rejects.toMatchObject({ status: 413 });
  });
});
