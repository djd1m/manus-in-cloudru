import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { inspectSourceFiles } from './harness-archive.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'catalog');
const entries = [
  { id: 'document', name: 'Структурированный документ', reference: 'references/checklist.md' },
  { id: 'review', name: 'Обзор кода', reference: 'references/review-checklist.md' },
] as const;
export async function catalogueSource(id: string) {
  const entry = entries.find((e) => e.id === id);
  if (!entry) return null;
  const files = await Promise.all(['SKILL.md', entry.reference].map(async (path) => ({ path, bytes: await readFile(join(root, id, path)) })));
  return { name: entry.name, source: inspectSourceFiles(files) };
}
export async function listHarnessCatalog() {
  return { items: await Promise.all(entries.map(async (e) => {
    const source = await catalogueSource(e.id);
    return { id: e.id, name: e.name, contentDigest: source!.source.contentDigest, manifest: source!.source.manifest };
  })) };
}
