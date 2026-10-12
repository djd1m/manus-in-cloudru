import { createHash } from 'node:crypto';
import yauzl from 'yauzl';
import { createRequire } from 'node:module';
import type { HarnessSourceManifest } from '@manusru/shared';

export class SourceInputError extends Error { constructor(message: string, public status = 422, public retryAfterSeconds?: number) { super(message); } }
export interface SourceFile { path: string; bytes: Buffer; executable?: boolean }
export interface InspectedSource { files: SourceFile[]; bundle: Buffer; contentDigest: string; manifest: HarnessSourceManifest }
const MAX_FILE = 256 * 1024;
const MAX_EXPANDED = 25 * 1024 * 1024;
const MAX_BUNDLE = 35 * 1024 * 1024;
const textDecoder = new TextDecoder('utf-8', { fatal: true });
const crc32 = createRequire(import.meta.url)('buffer-crc32') as { unsigned(buffer: Buffer): number };
const pathCollator = new Intl.Collator('und', { sensitivity: 'base', usage: 'search' });
const samePath = (a: string, b: string) => pathCollator.compare(a.normalize('NFC'), b.normalize('NFC')) === 0;
function hasAncestor(path: string, ancestor: string) {
  const parts = path.split('/');
  return parts.slice(1).some((_, index) => samePath(parts.slice(0, index + 1).join('/'), ancestor));
}
function addDirectoryPaths(path: string, isDirectory: boolean, seen: string[]) {
  const parts = path.split('/');
  const end = isDirectory ? parts.length : parts.length - 1;
  for (let i = 1; i <= end; i++) {
    const directory = parts.slice(0, i).join('/');
    if (seen.some((existing) => existing !== directory && samePath(existing, directory))) throw new SourceInputError('Повторяющийся путь каталога');
    if (!seen.includes(directory)) seen.push(directory);
  }
}

export function validSourcePath(path: string) {
  if (!path || Buffer.byteLength(path, 'utf8') > 512 || path.startsWith('/') || /^[a-zA-Z]:/.test(path) || /[\\\u0000-\u001f\u007f]/u.test(path)
    || path.split('/').some((s) => !s || s === '.' || s === '..')) throw new SourceInputError('Недопустимый путь в источнике');
  return path;
}
function assertText(bytes: Buffer) {
  try { const value = textDecoder.decode(bytes); if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value)) throw new Error(); }
  catch { throw new SourceInputError('Источник содержит бинарный файл или неверный UTF-8'); }
}
function instructionNeedsPreparation(file: SourceFile, allPaths: string[]) {
  // Normalize only the inspection view; stored source bytes remain untouched.
  const body = file.bytes.toString('utf8').replace(/^\uFEFF/u, '').replace(/\r\n?/g, '\n');
  if (body.startsWith('---\n')) {
    const end = body.indexOf('\n---\n', 4);
    if (end < 0 || end > 8192) return true;
    const metadata = body.slice(4, end).split('\n');
    // Recognize only plain descriptive scalars. Nested YAML, tags, aliases and
    // dependency declarations stay as bytes but cannot become runnable sources.
    if (metadata.some((line) => line.trim() && !/^(name|description):\s*[^!&*{}\[\]]{0,500}$/.test(line))) return true;
  }
  const references = body.match(/(?:^|[\s`(])references\/[A-Za-z0-9_.\/-]+/gm) ?? [];
  if ((body.match(/references\//gi) ?? []).length !== references.length) return true;
  return references.some((match) => {
    const relative = match.trim().replace(/^[`(]/, '').replace(/[.,;:)\`]+$/, '');
    const parent = file.path.includes('/') ? file.path.slice(0, file.path.lastIndexOf('/') + 1) : '';
    return !allPaths.some((path) => samePath(path, parent + relative));
  });
}
function classify(files: SourceFile[], originals: string[], root: string | null): HarnessSourceManifest {
  const candidates = files.filter((f) => !/(^|\/)references\//i.test(f.path) && (/\.md$/i.test(f.path) || /\.txt$/i.test(f.path))).map((f) => f.path);
  const composition = { instructions: 0, references: 0, scripts: 0, hooks: 0, mcp: 0, unknown: 0 };
  let unsafe = false;
  for (const file of files) {
    const p = file.path.toLowerCase();
    if (p.includes('/hooks/') || p.startsWith('hooks/')) { composition.hooks++; unsafe = true; }
    else if (p.includes('mcp') || p.endsWith('mcp.json')) { composition.mcp++; unsafe = true; }
    else if (/\.(sh|js|mjs|cjs|ts|py|exe|bat|ps1)$/i.test(p) || p.includes('/scripts/')) { composition.scripts++; unsafe = true; }
    else if (/(^|\/)(package\.json|plugin\.json|\.claude-plugin|requirements\.txt|dockerfile|makefile|\.gitmodules)$/i.test(p)) { composition.unknown++; unsafe = true; }
    else if (/\.(md|markdown|txt|csv|tsv)$/i.test(p) && (p.startsWith('references/') || p.includes('/references/'))) composition.references++;
    else if (/\.(md|markdown|txt)$/i.test(p)) { composition.instructions++; if (instructionNeedsPreparation(file, files.map((f) => f.path))) unsafe = true; }
    else { composition.unknown++; unsafe = true; }
    if (file.executable) unsafe = true;
    if (file.bytes.toString('utf8').includes('version https://git-lfs.github.com/spec/v1')) unsafe = true;
  }
  const entries = candidates.filter((p) => /(^|\/)SKILL\.md$/i.test(p));
  const selected = entries.length ? entries : candidates;
  return { format: files.length === 1 && files[0].path === 'SKILL.md' ? 'skill' : files.length === 1 ? 'markdown' : 'archive',
    eligibility: !unsafe && selected.length ? 'passive' : 'preparation_required',
    reason: unsafe ? 'Содержит исполняемые, конфигурационные или неизвестные компоненты; требуется подготовка' : selected.length ? null : 'Не найдена инструкция Markdown',
    entries: selected, candidates: selected, root, originalPaths: originals, fileCount: files.length, composition };
}
export function inspectSourceFiles(input: SourceFile[], options: { selectedDirectory?: string; stripRoot?: boolean } = {}): InspectedSource {
  if (!input.length || input.length > 200) throw new SourceInputError('Недопустимое число файлов');
  const originals = input.map((f) => validSourcePath(f.path));
  const seen = new Set<string>(); const seenPaths: string[] = []; let total = 0;
  for (const file of input) {
    const key = file.path.normalize('NFC').toLocaleLowerCase('en-US');
    if (seen.has(key) || seenPaths.some((path) => samePath(path, file.path))) throw new SourceInputError('Повторяющийся путь в источнике');
    seen.add(key); seenPaths.push(file.path); total += file.bytes.length;
    if (file.bytes.length > MAX_FILE || total > MAX_EXPANDED) throw new SourceInputError('Файл или распакованный источник слишком велик', 413);
    assertText(file.bytes);
  }
  const directories: string[] = [];
  for (const path of originals) {
    addDirectoryPaths(path, false, directories);
    const parts = path.split('/');
    for (let i = 1; i < parts.length; i++) if (seenPaths.some((file) => samePath(file, parts.slice(0, i).join('/')))) throw new SourceInputError('Конфликт файла и каталога');
  }
  const roots = new Set(originals.map((p) => p.split('/')[0]));
  const root = options.stripRoot !== false && roots.size === 1 && originals.every((p) => p.includes('/')) ? [...roots][0] : null;
  const stripped = input.map((f) => ({ path: root ? f.path.slice(root.length + 1) : f.path, bytes: f.bytes, executable: f.executable }));
  const sub = options.selectedDirectory ? validSourcePath(options.selectedDirectory) : null;
  const files = sub ? stripped.filter((f) => f.path.startsWith(sub + '/')).map((f) => ({ ...f, path: f.path.slice(sub.length + 1) })) : stripped;
  if (!files.length) throw new SourceInputError('Указанный каталог не содержит файлов');
  files.forEach((f) => validSourcePath(f.path));
  files.sort((a, b) => Buffer.compare(Buffer.from(a.path), Buffer.from(b.path)));
  // Canonical digest: SHA-256 of sorted UTF-8 path length (UInt32BE), path bytes,
  // file length (UInt32BE), exact file bytes. ZIP container is not retained; its
  // transport digest plus exact extracted bytes preserve provenance without a duplicate blob.
  const digest = createHash('sha256');
  for (const f of files) {
    const path = Buffer.from(f.path); const lengths = Buffer.alloc(8);
    lengths.writeUInt32BE(path.length, 0); lengths.writeUInt32BE(f.bytes.length, 4);
    digest.update(lengths.subarray(0, 4)).update(path).update(lengths.subarray(4)).update(f.bytes);
  }
  const bundle = Buffer.from(JSON.stringify({ schemaVersion: 1, files: files.map((f) => ({ path: f.path, contentBase64: f.bytes.toString('base64') })) }), 'utf8');
  if (bundle.length > MAX_BUNDLE) throw new SourceInputError('Нормализованный источник слишком велик', 413);
  return { files, bundle, contentDigest: digest.digest('hex'), manifest: classify(files, originals, root) };
}
export function decodeSourceBundle(bundle: Buffer, expectedDigest: string): InspectedSource {
  if (bundle.length > MAX_BUNDLE) throw new SourceInputError('Повреждённый источник');
  let value: unknown;
  try { value = JSON.parse(textDecoder.decode(bundle)); } catch { throw new SourceInputError('Повреждённый источник'); }
  if (!value || typeof value !== 'object' || (value as {schemaVersion?: unknown}).schemaVersion !== 1 || !Array.isArray((value as {files?: unknown}).files)) throw new SourceInputError('Повреждённый источник');
  const files = (value as {files: Array<{path: unknown; contentBase64: unknown}>}).files.map((f) => {
    if (typeof f.path !== 'string' || typeof f.contentBase64 !== 'string' || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(f.contentBase64)) throw new SourceInputError('Повреждённый источник');
    return { path: f.path, bytes: Buffer.from(f.contentBase64, 'base64') };
  });
  const inspected = inspectSourceFiles(files, { stripRoot: false });
  if (inspected.contentDigest !== expectedDigest) throw new SourceInputError('Контрольная сумма источника не совпала');
  return inspected;
}
export async function inspectHarnessArchive(archive: Buffer, selectedDirectory?: string): Promise<InspectedSource> {
  if (archive.length > 10 * 1024 * 1024) throw new SourceInputError('Архив слишком велик', 413);
  const zip = await new Promise<yauzl.ZipFile>((resolve, reject) => yauzl.fromBuffer(archive, { lazyEntries: true, validateEntrySizes: true, decodeStrings: true, strictFileNames: true }, (error: Error | null, value: yauzl.ZipFile | undefined) => error ? reject(new SourceInputError('Некорректный ZIP-архив')) : resolve(value!)));
  return new Promise((resolve, reject) => {
    const files: SourceFile[] = []; const paths: Array<{ path: string; directory: boolean }> = []; const directories: string[] = []; let entries = 0; let expanded = 0; let finished = false;
    const fail = (e: Error) => { if (finished) return; finished = true; zip.close(); reject(e instanceof SourceInputError ? e : new SourceInputError('Некорректный ZIP-архив')); };
    zip.on('error', fail);
    zip.on('end', () => { if (finished) return; try { finished = true; resolve(inspectSourceFiles(files, { selectedDirectory })); } catch (e) { reject(e); } });
    zip.on('entry', (entry) => {
      if (++entries > 200) return fail(new SourceInputError('Слишком много записей в архиве', 413));
      const directory = entry.fileName.endsWith('/');
      const path = directory ? entry.fileName.slice(0, -1) : entry.fileName;
      try {
        validSourcePath(path);
        if (paths.some((existing) => samePath(existing.path, path))) throw new SourceInputError('Повторяющийся путь в архиве');
        if (paths.some((existing) => (!existing.directory && hasAncestor(path, existing.path)) || (!directory && hasAncestor(existing.path, path)))) throw new SourceInputError('Конфликт файла и каталога');
        addDirectoryPaths(path, directory, directories);
        paths.push({ path, directory });
        if ((entry.generalPurposeBitFlag & 1) || ![0, 8].includes(entry.compressionMethod)) throw new SourceInputError('Шифрование или сжатие архива не поддерживается');
        if (entry.extraFields.some((field: { id: number }) => field.id === 0x756e)) throw new SourceInputError('Ссылки и специальные файлы запрещены');
        const mode = (entry.externalFileAttributes >>> 16) & 0o170000;
        if (mode && mode !== 0o100000 && mode !== 0o040000) throw new SourceInputError('Специальные файлы запрещены');
        if ((directory && mode === 0o100000) || (!directory && mode === 0o040000)) throw new SourceInputError('Конфликт типа записи архива');
        if (directory) { zip.readEntry(); return; }
        if (entry.uncompressedSize > MAX_FILE || expanded + entry.uncompressedSize > MAX_EXPANDED) throw new SourceInputError('Файл в архиве слишком велик', 413);
      } catch (e) { fail(e as Error); return; }
      zip.openReadStream(entry, (error, stream) => {
        if (error || !stream) return fail(error ?? new Error('ZIP stream unavailable'));
        const chunks: Buffer[] = []; let size = 0;
        stream.on('data', (chunk: Buffer) => { size += chunk.length; expanded += chunk.length; if (size > MAX_FILE || expanded > MAX_EXPANDED) { stream.destroy(); fail(new SourceInputError('Файл в архиве слишком велик', 413)); } else chunks.push(chunk); });
        stream.on('error', fail);
        stream.on('end', () => { if (finished) return; const bytes = Buffer.concat(chunks); if (crc32.unsigned(bytes) !== entry.crc32) return fail(new SourceInputError('Контрольная сумма ZIP не совпала')); files.push({ path, bytes, executable: Boolean((entry.externalFileAttributes >>> 16) & 0o111) }); zip.readEntry(); });
      });
    });
    zip.readEntry();
  });
}
