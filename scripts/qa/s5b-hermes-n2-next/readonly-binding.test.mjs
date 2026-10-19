import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, writeFile, chmod, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { checkExternalFile, checkReadonlyShape, checkTarget, sameSafeProjection } from './readonly-binding.mjs';

const hash = (data) => createHash('sha256').update(data).digest('hex');
const checkout = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const qa = { host: '127.0.0.1', port: 55433, database: 'manusru_e2e', schema: 's5a_liveqa_20261015' };
const main = { host: '127.0.0.1', port: 55433, database: 'manusru', schema: 'public' };
const urls = {
  qa: 'postgresql://user:synthetic@127.0.0.1:55433/manusru_e2e?schema=s5a_liveqa_20261015',
  main: 'postgresql://user:synthetic@127.0.0.1:55433/manusru'
};
const ref = (sha256 = 'a'.repeat(64)) => ({ path: '/private/operator/file.cjs', sha256 });
const shape = () => ({
  version: 1, go: false, readOnlyGo: true, reviewed: true,
  ownerId: 'owner-id', accountId: 'retained-qa', reviewedAccountId: 'retained-qa',
  targets: { qa: { ...qa }, main: { ...main } },
  files: {
    source: ref(),
    collector: ref('d0ce41aa8ad345f4c3e5a50f8186d01548fe4ec826dffc10015e0134d7caca8b'),
    projection: ref('5612b46fc524da8422b608b462832d56d4ab94f43fa9dc2f6260cd3f85934810'),
    reference: ref('b7565a247fadf1c99d9434e09958f3d9860fc7bcbce0b9874d713004bbf5132a'),
    manifest: ref('63112b3a984c6ec5fb03836f6ca7c4a6427fcd7625d0525966e1db36b698b3f9'),
    review: ref()
  }
});

test('exact QA/main DB targets and separate read-only GO are required', () => {
  assert.equal(checkReadonlyShape(shape(), urls, '1'), true);
  assert.equal(checkReadonlyShape(shape(), urls, undefined), false);
  for (const mutate of [
    (x) => { x.readOnlyGo = false; },
    (x) => { x.go = true; },
    (x) => { x.reviewed = false; },
    (x) => { x.reviewedAccountId = 'foreign'; },
    (x) => { x.files.reference.sha256 = '0'.repeat(64); },
    (x) => { x.files.collector.sha256 = ''; },
    (x) => { x.targets.qa.database = 'manusru'; }
  ]) {
    const candidate = shape(); mutate(candidate);
    assert.equal(checkReadonlyShape(candidate, urls, '1'), false);
  }
  assert.equal(checkTarget(urls.qa.replace('manusru_e2e', 'foreign'), qa), false);
  assert.equal(checkTarget(urls.qa.replace('55433', '55432'), { ...qa, port: 55432 }), false);
  assert.equal(checkTarget(urls.qa.replace('s5a_liveqa_20261015', 'public'), qa), false);
  assert.equal(checkTarget(`${urls.qa}&schema=s5a_liveqa_20261015`, qa), false);
  assert.equal(checkTarget(`${urls.main}?schema=public`, main), true);
  assert.equal(checkTarget(`${urls.main}?schema=other`, main), false);
  assert.equal(checkTarget(urls.main.replace('127.0.0.1', 'example.invalid'), main), false);
  assert.equal(checkTarget(urls.qa.replace('user:synthetic@', 'user@'), qa), false);
  assert.equal(checkReadonlyShape(shape(), { ...urls, qa: urls.qa.replace('user:synthetic@', 'user@') }, '1'), false);
});

test('external helper bytes must be private, owned, outside checkout and hash matched', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'n2-readonly-'));
  await chmod(root, 0o700);
  const file = path.join(root, 'collector.cjs');
  const bytes = Buffer.from('synthetic collector, never imported');
  await writeFile(file, bytes, { mode: 0o600 });
  try {
    assert.equal(await checkExternalFile({ path: file, sha256: hash(bytes) }), true);
    assert.equal(await checkExternalFile({ path: file, sha256: '0'.repeat(64) }), false);
    await chmod(file, 0o644);
    assert.equal(await checkExternalFile({ path: file, sha256: hash(bytes) }), false);
    await chmod(file, 0o600);
    const link = path.join(root, 'link.cjs');
    await symlink(file, link);
    assert.equal(await checkExternalFile({ path: link, sha256: hash(bytes) }), false);
    const alias = path.join(root, 'alias');
    await symlink(root, alias, 'dir');
    assert.equal(await checkExternalFile({ path: path.join(alias, 'collector.cjs'), sha256: hash(bytes) }), false);
    const inside = await mkdtemp(path.join(checkout, 'n2-readonly-inside-'));
    try {
      await chmod(inside, 0o700);
      const insideFile = path.join(inside, 'collector.cjs');
      await writeFile(insideFile, bytes, { mode: 0o600 });
      assert.equal(await checkExternalFile({ path: insideFile, sha256: hash(bytes) }), false);
    } finally { await rm(inside, { recursive: true, force: true }); }
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('default CLI refusal is fixed and redacts private URL input', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'n2-readonly-cli-'));
  await chmod(root, 0o700);
  try {
    const bindingPath = path.join(root, 'binding.json');
    await writeFile(bindingPath, JSON.stringify(shape()), { mode: 0o600 });
    const secret = 'DO_NOT_PRINT_SYNTHETIC';
    const result = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), 'readonly-check.mjs'), bindingPath], {
      env: { ...process.env, S5B_HERMES_N2_QA_DATABASE_URL: `${urls.qa}&secret=${secret}`, S5B_HERMES_N2_MAIN_DATABASE_URL: urls.main },
      encoding: 'utf8'
    });
    assert.equal(result.status, 1);
    assert.deepEqual(JSON.parse(result.stdout), { accepted: false, dbConnected: false, localFilesMatch: false });
    assert.equal(`${result.stdout}${result.stderr}`.includes(secret), false);
    const withGo = spawnSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), 'readonly-check.mjs'), bindingPath], {
      env: { ...process.env, S5B_HERMES_N2_READONLY_GO: '1', S5B_HERMES_N2_QA_DATABASE_URL: urls.qa, S5B_HERMES_N2_MAIN_DATABASE_URL: urls.main },
      encoding: 'utf8'
    });
    assert.equal(withGo.status, 1);
    assert.deepEqual(JSON.parse(withGo.stdout), { accepted: false, dbConnected: false, localFilesMatch: false });
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('two safe projections must preserve exact accepted bytes', () => {
  const accepted = Buffer.from(JSON.stringify({ tasks: 22, checks: 5, receipts: 8, spent: [4, 4], active: 0, open: 0, oldEventMetadata: 'retained' }));
  const acceptedHash = hash(accepted);
  assert.equal(sameSafeProjection(accepted, Buffer.from(accepted), accepted, acceptedHash), true);
  for (const changed of [
    { spent: [5, 4] }, { oldEventMetadata: 'changed' }, { active: 1 }, { open: 1 }
  ]) {
    const altered = Buffer.from(JSON.stringify({ ...JSON.parse(accepted.toString()), ...changed }));
    assert.equal(sameSafeProjection(accepted, altered, accepted, acceptedHash), false);
  }
  assert.equal(sameSafeProjection(accepted, accepted, accepted, '0'.repeat(64)), false);
});
