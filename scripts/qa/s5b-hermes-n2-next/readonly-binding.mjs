import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, open, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CHECKOUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const REFERENCE = 'b7565a247fadf1c99d9434e09958f3d9860fc7bcbce0b9874d713004bbf5132a';
const MANIFEST = '63112b3a984c6ec5fb03836f6ca7c4a6427fcd7625d0525966e1db36b698b3f9';
const COLLECTOR = 'd0ce41aa8ad345f4c3e5a50f8186d01548fe4ec826dffc10015e0134d7caca8b';
const PROJECTION = '5612b46fc524da8422b608b462832d56d4ab94f43fa9dc2f6260cd3f85934810';
const HEX = /^[0-9a-f]{64}$/;
const ID = /^[a-zA-Z0-9_-]{1,128}$/;
const exact = (x, keys) => x && typeof x === 'object' && !Array.isArray(x) &&
  Object.keys(x).length === keys.length && keys.every((key) => Object.hasOwn(x, key));
const outside = (root, candidate) => {
  const relative = path.relative(root, candidate);
  return relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative);
};

export function checkTarget(raw, target) {
  if (!exact(target, ['host', 'port', 'database', 'schema']) || target.host !== '127.0.0.1' ||
      target.port !== 55433 ||
      !['manusru_e2e', 'manusru'].includes(target.database) ||
      (target.database === 'manusru_e2e' ? target.schema !== 's5a_liveqa_20261015' : target.schema !== 'public')) return false;
  try {
    const url = new URL(raw);
    if (!['postgresql:', 'postgres:'].includes(url.protocol) || url.hostname !== target.host ||
        url.port !== String(target.port) || decodeURIComponent(url.pathname) !== `/${target.database}` ||
        url.hash || !url.username || !url.password) return false;
    const schemas = url.searchParams.getAll('schema');
    if (url.searchParams.size !== schemas.length || schemas.length > 1) return false;
    return target.database === 'manusru_e2e'
      ? schemas.length === 1 && schemas[0] === target.schema
      : schemas.length === 0 || schemas[0] === 'public';
  } catch { return false; }
}

export async function checkExternalFile(ref) {
  if (!exact(ref, ['path', 'sha256']) || typeof ref.path !== 'string' ||
      !path.isAbsolute(ref.path) || ref.path.length > 1024 || !HEX.test(ref.sha256)) return false;
  try {
    const canonical = await realpath(ref.path);
    const checkout = await realpath(CHECKOUT);
    if (!outside(checkout, canonical)) return false;
    const parent = await lstat(path.dirname(ref.path));
    const leaf = await lstat(ref.path);
    if (!parent.isDirectory() || parent.uid !== process.getuid() || (parent.mode & 0o077) !== 0 ||
        !leaf.isFile() || leaf.isSymbolicLink()) return false;
    const handle = await open(ref.path, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      const stat = await handle.stat();
      if (!stat.isFile() || stat.uid !== process.getuid() || (stat.mode & 0o077) !== 0 ||
          stat.size > 4 * 1024 * 1024) return false;
      return createHash('sha256').update(await handle.readFile()).digest('hex') === ref.sha256;
    } finally { await handle.close(); }
  } catch { return false; }
}

// Static gate only. No helper import, Prisma constructor or DB operation exists here.
export function checkReadonlyShape(binding, urls, go) {
  return go === '1' && exact(binding, ['version', 'go', 'readOnlyGo', 'reviewed', 'ownerId', 'accountId', 'reviewedAccountId', 'targets', 'files']) &&
    binding.version === 1 && binding.go === false && binding.readOnlyGo === true && binding.reviewed === true &&
    typeof binding.ownerId === 'string' && ID.test(binding.ownerId) &&
    typeof binding.accountId === 'string' && ID.test(binding.accountId) &&
    binding.reviewedAccountId === binding.accountId &&
    exact(binding.targets, ['qa', 'main']) &&
    exact(binding.files, ['source', 'collector', 'projection', 'reference', 'manifest', 'review']) &&
    Object.values(binding.files).every((ref) => exact(ref, ['path', 'sha256']) &&
      typeof ref.path === 'string' && path.isAbsolute(ref.path) && ref.path.length <= 1024 && HEX.test(ref.sha256)) &&
    binding.files.reference?.sha256 === REFERENCE && binding.files.manifest?.sha256 === MANIFEST &&
    binding.files.collector?.sha256 === COLLECTOR && binding.files.projection?.sha256 === PROJECTION &&
    checkTarget(urls?.qa, binding.targets.qa) && checkTarget(urls?.main, binding.targets.main);
}

export async function checkReadonlyBinding(binding, urls, go) {
  if (!checkReadonlyShape(binding, urls, go)) return false;
  for (const ref of Object.values(binding.files)) if (!await checkExternalFile(ref)) return false;
  return true;
}

// Exact-byte comparison only; the independently reviewed projection supplies semantics.
// A future DB adapter must pin expectedSha to REFERENCE through checkReadonlyShape.
export function sameSafeProjection(first, second, reference, expectedSha) {
  if (!HEX.test(expectedSha) || ![first, second, reference].every((x) =>
    x instanceof Uint8Array && x.byteLength > 0 && x.byteLength <= 4 * 1024 * 1024)) return false;
  const bytes = [first, second, reference].map((x) => Buffer.from(x));
  return bytes.every((x) => createHash('sha256').update(x).digest('hex') === expectedSha) &&
    bytes[0].equals(bytes[1]) && bytes[0].equals(bytes[2]);
}
