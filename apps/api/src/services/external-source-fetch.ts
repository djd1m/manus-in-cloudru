import https from 'node:https';
import dns from 'node:dns/promises';
import ipaddr from 'ipaddr.js';
import { SourceInputError } from './harness-archive.js';

type Address = { address: string; family: 4 | 6 };
export interface SourceTransportDeps {
  resolve: (hostname: string) => Promise<Address[]>;
  connect: (url: URL, address: Address, deadline: number, maxBytes: number) => Promise<{ status: number; headers: Record<string, string | string[] | undefined>; body: Buffer }>;
}
const v4Forbidden = ['0.0.0.0/8','10.0.0.0/8','100.64.0.0/10','127.0.0.0/8','169.254.0.0/16','172.16.0.0/12','192.0.0.0/24','192.0.2.0/24','192.168.0.0/16','198.18.0.0/15','198.51.100.0/24','203.0.113.0/24','224.0.0.0/4','240.0.0.0/4'].map((v) => ipaddr.parseCIDR(v));
const v6Forbidden = ['::/128','::1/128','::ffff:0:0/96','64:ff9b:1::/48','100::/64','2001::/32','2001:2::/48','2001:10::/28','2001:20::/28','2001:db8::/32','2002::/16','3fff::/20','fc00::/7','fe80::/10','ff00::/8'].map((v) => ipaddr.parseCIDR(v));
const globalV6 = ipaddr.parseCIDR('2000::/3');
export function assertPublicAddresses(addresses: Address[]) {
  if (!addresses.length) throw new SourceInputError('Публичный адрес источника недоступен');
  for (const { address, family } of addresses) {
    if (!ipaddr.isValid(address)) throw new SourceInputError('Недопустимый адрес источника');
    const ip = ipaddr.parse(address);
    if (ip.kind() !== `ipv${family}` || ip.range() !== 'unicast' || (family === 6 && !ip.match(globalV6)) || (family === 4 ? v4Forbidden : v6Forbidden).some((cidr) => ip.match(cidr))) throw new SourceInputError('Адрес источника недоступен');
  }
}
const defaultDeps: SourceTransportDeps = {
  resolve: async (host) => (await dns.lookup(host, { all: true, verbatim: true })) as Address[],
  connect: connectPinnedHttps,
};
export function connectPinnedHttps(url: URL, pinned: Address, deadline: number, maxBytes: number, agent?: https.Agent): ReturnType<SourceTransportDeps['connect']> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []; let size = 0;
    const timer = setTimeout(() => req.destroy(new SourceInputError('Время загрузки источника истекло')), Math.max(1, deadline - Date.now()));
    const req = https.request(url, { method: 'GET', headers: { Accept: 'application/json, application/zip, */*', 'Accept-Encoding': 'identity', 'User-Agent': 'ManusRU-source-import/1' },
      lookup: (_host, options, cb) => {
        if (options.all) cb(null, [{ address: pinned.address, family: pinned.family }]);
        else cb(null, pinned.address, pinned.family);
      },
      // Every DNS validation must create its own socket. A shared keep-alive
      // agent could reuse a socket connected to an older, different address.
      timeout: Math.max(1, deadline - Date.now()), maxHeaderSize: 16 * 1024,
      agent: false, ca: agent?.options.ca }, (res) => {
      res.on('data', (chunk: Buffer) => { size += chunk.length; if (size > maxBytes) req.destroy(new SourceInputError('Источник слишком велик', 413)); else chunks.push(chunk); });
      res.on('error', reject);
      res.on('end', () => { clearTimeout(timer); resolve({ status: res.statusCode ?? 502, headers: res.headers, body: Buffer.concat(chunks) }); });
    });
    req.on('timeout', () => req.destroy(new SourceInputError('Время загрузки источника истекло', 422)));
    req.on('error', (error) => { clearTimeout(timer); reject(error); }); req.end();
  });
}
export class ExternalSourceFetch {
  private readonly deadline = Date.now() + 30_000;
  private requests = 0; private redirects = 0; private bytes = 0; private metadataBytes = 0;
  constructor(private readonly allowedHosts: ReadonlySet<string>, private readonly deps: SourceTransportDeps = defaultDeps) {}
  private async bounded<T>(operation: Promise<T>): Promise<T> {
    const remaining = this.deadline - Date.now();
    if (remaining <= 0) throw new SourceInputError('Время загрузки источника истекло');
    let timer: ReturnType<typeof setTimeout> | undefined;
    try { return await Promise.race([operation, new Promise<T>((_, reject) => { timer = setTimeout(() => reject(new SourceInputError('Время загрузки источника истекло')), remaining); })]); }
    finally { clearTimeout(timer); }
  }
  async get(urlText: string, metadata: boolean): Promise<Buffer> {
    let current = urlText;
    while (true) {
      if (++this.requests > 8 || Date.now() >= this.deadline) throw new SourceInputError('Лимит загрузки источника исчерпан');
      if (current.length > 2048) throw new SourceInputError('Ссылка слишком длинная');
      let url: URL; try { url = new URL(current); } catch { throw new SourceInputError('Неверная ссылка'); }
      if (url.protocol !== 'https:' || (url.port && url.port !== '443') || url.username || url.password || url.hash || !this.allowedHosts.has(url.hostname.toLowerCase()) || ipaddr.isValid(url.hostname)) throw new SourceInputError('Поддерживаются только публичные HTTPS-источники');
      let addresses: Address[];
      try { addresses = await this.bounded(this.deps.resolve(url.hostname)); }
      catch (error) { if (error instanceof SourceInputError) throw error; throw new SourceInputError('Публичный источник недоступен'); }
      assertPublicAddresses(addresses);
      // The validated address is passed to the actual TLS socket lookup. HTTPS
      // still uses the URL hostname for SNI and certificate verification.
      const remainingBytes = Math.min(10 * 1024 * 1024 - this.bytes, metadata ? 256 * 1024 : Infinity, metadata ? 1024 * 1024 - this.metadataBytes : Infinity);
      if (remainingBytes <= 0) throw new SourceInputError('Источник слишком велик', 413);
      let result: Awaited<ReturnType<SourceTransportDeps['connect']>>;
      try { result = await this.bounded(this.deps.connect(url, addresses[0], this.deadline, remainingBytes)); }
      catch (error) { if (error instanceof SourceInputError) throw error; throw new SourceInputError('Не удалось безопасно загрузить источник'); }
      this.bytes += result.body.length; if (metadata) this.metadataBytes += result.body.length;
      if (this.bytes > 10 * 1024 * 1024 || (metadata && (result.body.length > 256 * 1024 || this.metadataBytes > 1024 * 1024))) throw new SourceInputError('Источник слишком велик', 413);
      if ([301,302,303,307,308].includes(result.status)) {
        if (++this.redirects > 3 || typeof result.headers.location !== 'string') throw new SourceInputError('Слишком много переадресаций');
        current = new URL(result.headers.location, url).toString(); continue;
      }
      if (result.status === 429) {
        const raw = result.headers['retry-after'];
        const seconds = typeof raw === 'string' && /^\d{1,3}$/.test(raw) ? Math.min(300, Math.max(1, Number(raw))) : undefined;
        throw new SourceInputError('Поставщик ограничил запросы. Повторите позже', 429, seconds);
      }
      if (result.status !== 200) throw new SourceInputError([401,403,404].includes(result.status) ? 'Публичный источник не найден или закрыт' : 'Не удалось загрузить публичный источник');
      return result.body;
    }
  }
}
