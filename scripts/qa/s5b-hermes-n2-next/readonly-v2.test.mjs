import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, mkdtemp, chmod, writeFile, symlink, rename, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { checkV2Shape, deriveReference, inspectObservation, observeTwice, previewPolicy,
  exactPrivate, validateCandidateManifest, withDatabaseIdentity, runV2 } from './readonly-v2.mjs';

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const here = path.dirname(fileURLToPath(import.meta.url));
const hex = 'a'.repeat(64);
const files = Object.fromEntries(['reference', 'manifest', 'review', 'candidate',
  'buildManifest', 'full21', 'full21Manifest', 'r8'].map((name) => [name,
  { path: `/private/operator/${name}`, sha256: hex }]));
files.reference.sha256 = 'b7565a247fadf1c99d9434e09958f3d9860fc7bcbce0b9874d713004bbf5132a';
files.manifest.sha256 = '8ab38bcf514ed8091b615b03a46d3870bcbe5f50b9ba8e4c90038fd3acc3b985';
files.candidate.sha256 = 'baf57bcc672118f5fe79ce6f4d46258a668407715c61114c1f543a7f105d697d';
const binding = () => ({ version: 2, admissionGo: false, adapterSha256: hex,
  candidateCommit: '413552ee3ed6e6ba51668d6c83e59fa360438fee',
  candidateRoot: '/private/operator/candidate', candidateTree: '54ad2ff68b10e027bf754ce7a292a41bb46965dd',
  oldSourceCommit: '7a5687be412f64070dbfe68889ed82a5e9dd7915',
  newTaskId: 'task-1', newSandboxId: 'sandbox-1', newPolicyRevision: 'revision-5',
  receiptPath: '/private/operator/receipt.json', files: structuredClone(files) });
const urls = { qa: 'postgresql://u:p@127.0.0.1:55433/manusru_e2e?schema=s5a_liveqa_20261015',
  main: 'postgresql://u:p@127.0.0.1:55433/manusru?schema=public' };
const passwordlessUrls = { qa: 'postgresql://operator_qa@127.0.0.1:55433/manusru_e2e?schema=s5a_liveqa_20261015',
  main: 'postgresql://operator_main@127.0.0.1:55433/manusru?schema=public' };

test('all transferred reviewed helper bytes retain exact SHA-256', async () => {
  for (const [name, expected] of Object.entries({
    'full22-eval.cjs': '975f5b046ee1465a8f2f9082b967ef873bb9a5f607882b37b69b13bcc44bcb96',
    'db-target.cjs': '57f4611bdc66dc31aede922fe24aa7fa7254e4cf07d3eff8536c9bbfae328ebc',
    'dependency-tree.cjs': '8ff63482fd1637f82eeebc3e6d149cd9db299146080e64aa264090d9002eeab7'
  })) assert.equal(sha(await readFile(path.join(here, name))), expected);
});

test('v2 requires exact GO, candidate, DB targets and accepted reference/helper digests', () => {
  assert.equal(checkV2Shape(binding(), urls, '1', hex, hex), true);
  assert.equal(checkV2Shape(binding(), passwordlessUrls, '1', hex, hex), true);
  assert.equal(checkV2Shape(binding(), urls, undefined, hex, hex), false);
  assert.equal(checkV2Shape(binding(), urls, '1', '', hex), false);
  assert.equal(checkV2Shape(binding(), urls, '1', hex, ''), false);
  assert.equal(checkV2Shape(binding(), urls, '1', hex, 'b'.repeat(64)), false);
  for (const change of [
    (x) => { x.admissionGo = true; },
    (x) => { x.candidateCommit = hex; },
    (x) => { x.candidateTree = hex; },
    (x) => { x.oldSourceCommit = hex; },
    (x) => { x.files.reference.sha256 = hex; },
    (x) => { x.files.candidate.sha256 = hex; },
    (x) => { x.adapterSha256 = ''; }
  ]) { const B = binding(); change(B); assert.equal(checkV2Shape(B, urls, '1', hex, hex), false); }
  assert.equal(checkV2Shape(binding(), { ...urls, qa: urls.qa.replace('55433', '55434') }, '1', hex, hex), false);
  assert.equal(checkV2Shape(binding(), { ...urls, qa: urls.qa.replace('s5a_liveqa_20261015', 'public') }, '1', hex, hex), false);
  assert.equal(checkV2Shape(binding(), { ...urls, main: urls.main.replace('/manusru?', '/other?') }, '1', hex, hex), false);
  for (const wrongQa of [
    urls.qa.replace('127.0.0.1', 'localhost'),
    urls.qa.replace('127.0.0.1', '[::1]'),
    urls.qa.replace(':55433', ''),
    urls.qa.replace('postgresql:', 'https:'),
    `${urls.qa}&schema=s5a_liveqa_20261015`,
    `${urls.qa}&application_name=ambiguous`,
    urls.qa.replace('/manusru_e2e?', '/manusru?')
  ]) assert.equal(checkV2Shape(binding(), { ...urls, qa: wrongQa }, '1', hex, hex), false);
  for (const wrongQa of [
    passwordlessUrls.qa.replace('operator_qa@', '@'),
    passwordlessUrls.qa.replace('operator_qa@', 'operator_qa:@'),
    passwordlessUrls.qa.replace('operator_qa@', 'operator%5Fqa@'),
    passwordlessUrls.qa.replace('operator_qa@', 'operator_qa@evil@'),
    passwordlessUrls.qa.replace('127.0.0.1', 'localhost'),
    passwordlessUrls.qa.replace(':55433', ''),
    passwordlessUrls.qa.replace('/manusru_e2e?', '/foreign?'),
    passwordlessUrls.qa.replace('s5a_liveqa_20261015', 'public'),
    `${passwordlessUrls.qa}&schema=s5a_liveqa_20261015`,
    `${passwordlessUrls.qa}&host=foreign`,
    `${passwordlessUrls.qa}#fragment`,
    `${passwordlessUrls.qa}#`
  ]) assert.equal(checkV2Shape(binding(), { ...passwordlessUrls, qa: wrongQa }, '1', hex, hex), false);
  for (const wrongMain of [
    urls.main.replace('127.0.0.1', 'localhost'),
    urls.main.replace('127.0.0.1', '[::1]'),
    urls.main.replace(':55433', ''),
    `${urls.main}&schema=public`,
    `${urls.main}&sslmode=require`
  ]) assert.equal(checkV2Shape(binding(), { ...urls, main: wrongMain }, '1', hex, hex), false);
});

test('current projection rejects wrong reference, historical metadata, spend and active/open state', () => {
  const identity = { accountId: 'retained' };
  const projection = { account: { id: 'retained', enabled: true, searchCap: 4, fetchCap: 4 },
    receipts: [{ searchUnits: 4, fetchUnits: 4 }], active: { tasks: 0, harness: 0, openReceipts: 0 },
    main: { openReceipts: 0 }, tasks: Array(22), checks: Array(5) };
  const bytes = Buffer.from(JSON.stringify(projection));
  const safe = { bytes, sha256: sha(bytes), projection: { ...projection } };
  assert.equal(inspectObservation(safe, bytes, identity, sha(bytes)).searchSpent, 4);
  assert.throws(() => inspectObservation(safe, bytes, identity), { name: 'CurrentProjectionDrift' });
  for (const changed of [
    { account: { ...projection.account, id: 'foreign' } },
    { receipts: [{ searchUnits: 5, fetchUnits: 4 }] },
    { active: { ...projection.active, tasks: 1 } },
    { main: { openReceipts: 1 } }
  ]) assert.throws(() => inspectObservation({ ...safe, projection: { ...projection, ...changed } },
    bytes, identity, sha(bytes)), { name: 'PolicyOrActiveMismatch' });
  const changedBytes = Buffer.from(JSON.stringify({ ...projection, historicalEvent: 'changed' }));
  assert.throws(() => inspectObservation({ ...safe, bytes: changedBytes, sha256: sha(changedBytes) },
    bytes, identity, sha(bytes)), { name: 'CurrentProjectionDrift' });
  assert.throws(() => deriveReference(bytes, {}, binding()), { name: 'ReferenceMismatch' });
});

test('two observations use fake adapters and propagate query timeout without success', async () => {
  const calls = [];
  const collector = { collectQa: async (_, args) => { calls.push(['qa', args.ownerId, args.accountId]); return {}; },
    collectMain: async () => { calls.push(['main']); return {}; } };
  const bytes = Buffer.from('synthetic');
  const projection = { project: () => ({ bytes, sha256: sha(bytes), projection: {} }) };
  const identity = { ownerId: 'owner', accountId: 'retained' };
  const client = { $transaction: async () => {} };
  const result = await observeTwice({ qaClient: client, mainClient: client, collector, projection,
    referenceBytes: bytes, identity, pause: async () => {},
    inspect: () => ({ tasks: 22, checks: 5, receipts: 8, searchSpent: 4, fetchSpent: 4 }) });
  assert.equal(result.transactions, 4);
  assert.deepEqual(calls, [['qa', 'owner', 'retained'], ['main'], ['qa', 'owner', 'retained'], ['main']]);
  await assert.rejects(observeTwice({ qaClient: client, mainClient: client,
    collector: { ...collector, collectQa: async () => { throw new Error('timeout'); } },
    projection, referenceBytes: bytes, identity, pause: async () => {} }), /timeout/);
});

test('policy preview changes only revision and caps, with exact canonical hash', () => {
  const old = { tasks: [1, 2], receipts: [{ searchUnits: 4, fetchUnits: 4 }],
    account: { id: 'retained', revision: 'old', searchCap: 4, fetchCap: 4 } };
  const stable = (value) => Array.isArray(value) ? value.map(stable) : value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, stable(value[key])])) : value;
  const expected = sha(Buffer.from(JSON.stringify(stable({ ...old,
    account: { ...old.account, revision: 'new', searchCap: 5, fetchCap: 5 } }))));
  assert.equal(previewPolicy(old, 'new', stable, expected), expected);
  assert.equal(old.account.searchCap, 4);
  assert.throws(() => previewPolicy(old, 'new', stable), { name: 'PolicyPreviewMismatch' });
  assert.throws(() => previewPolicy(old, 'old', stable, expected), { name: 'PolicyPreviewMismatch' });
});

test('v2 CLI refuses without GO before any DB import and does not echo URL secrets', () => {
  const secret = 'SYNTHETIC_SECRET_NOT_FOR_OUTPUT';
  const result = spawnSync(process.execPath, [path.join(here, 'readonly-v2-check.mjs')], {
    env: { ...process.env, S5B_HERMES_N2_QA_DATABASE_URL: `postgresql://u:${secret}@127.0.0.1:55433/manusru_e2e`,
      S5B_HERMES_N2_READONLY_V2_GO: '' }, encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(JSON.parse(result.stdout).startedAt, /^\d{4}-\d\d-\d\dT/);
  assert.deepEqual({ ...JSON.parse(result.stdout), startedAt: undefined }, {
    status: 'READ_ONLY_REFUSED', accepted: false, reason: 'ReadOnlyGoRequired', startedAt: undefined });
  assert.equal(`${result.stdout}${result.stderr}`.includes(secret), false);
});

test('versioned candidate schema uses real Git40 IDs and dependencyTree fields', () => {
  const B = binding();
  const manifest = { schemaVersion: 's5b-hermes-next-source/1', candidateRoot: B.candidateRoot,
    sourceCommit: B.candidateCommit, sourceTree: B.candidateTree,
    sourceFiles: { 'apps/api/package.json': hex }, moduleDependencyHashes: { 'package-lock.json': hex },
    dependencyTree: { files: 1, entries: 1, bytes: 2, sha256: hex },
    buildManifestSha256: B.files.buildManifest.sha256, syntheticBuildEnvNoProviderKeys: true };
  assert.equal(validateCandidateManifest(manifest, B), manifest);
  for (const change of [
    { schemaVersion: 'wrong' }, { sourceTree: hex }, { moduleDependencyHashes: {} },
    { dependencyTree: undefined }, { buildManifestSha256: 'b'.repeat(64) },
    { syntheticBuildEnvNoProviderKeys: false }
  ]) assert.throws(() => validateCandidateManifest({ ...manifest, ...change }, B),
    { name: 'CandidateBindingMismatch' });
});

test('whole runV2 rejects wrong reviewed manifest before constructing any DB client', async () => {
  const B = binding();
  B.files.manifest.sha256 = '63112b3a984c6ec5fb03836f6ca7c4a6427fcd7625d0525966e1db36b698b3f9';
  const bindingBytes = Buffer.from(JSON.stringify(B));
  let constructors = 0;
  await assert.rejects(runV2(B, urls, { go: '1', reviewedBindingSha: sha(bindingBytes),
    reviewedReviewSha: hex, bindingBytes, prismaFactory: () => { constructors++; return {}; } }),
  { name: 'ReadOnlyGoRequired' });
  assert.equal(constructors, 0);
});

test('whole runV2 passes passwordless shape and stops at absent private fixture before DB construction', async () => {
  const B = binding();
  B.adapterSha256 = sha(await readFile(path.join(here, 'readonly-v2.mjs')));
  const bindingBytes = Buffer.from(JSON.stringify(B));
  let constructors = 0;
  await assert.rejects(runV2(B, passwordlessUrls, { go: '1', reviewedBindingSha: sha(bindingBytes),
    reviewedReviewSha: hex, bindingBytes, prismaFactory: () => { constructors++; return {}; } }),
  { name: 'PrivateFileIdentity' });
  assert.equal(constructors, 0);
});

test('private file reads use one bounded owned descriptor and refuse links or changed bytes', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'n2-v2-private-'));
  await chmod(root, 0o700);
  const pathname = path.join(root, 'reference.json');
  const bytes = Buffer.from('{"safe":true}');
  await writeFile(pathname, bytes, { mode: 0o600 });
  try {
    assert.deepEqual(await exactPrivate({ path: pathname, sha256: sha(bytes) }), bytes);
    await assert.rejects(exactPrivate({ path: pathname, sha256: hex }), { name: 'PrivateFileChanged' });
    await chmod(pathname, 0o644);
    await assert.rejects(exactPrivate({ path: pathname, sha256: sha(bytes) }), { name: 'PrivateFileIdentity' });
    await chmod(pathname, 0o600);
    const link = path.join(root, 'link.json');
    await symlink(pathname, link);
    await assert.rejects(exactPrivate({ path: link, sha256: sha(bytes) }), { name: 'PrivateFileIdentity' });
    const replacement = path.join(root, 'replacement.json');
    await writeFile(replacement, Buffer.from('{"safe":false}'), { mode: 0o600 });
    await rename(replacement, pathname);
    await assert.rejects(exactPrivate({ path: pathname, sha256: sha(bytes) }), { name: 'PrivateFileChanged' });
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('actual database identity is checked after READ ONLY setup and before collector SELECT', async () => {
  const { readOnlyTransaction } = createRequire(import.meta.url)('./collector.cjs');
  const calls = [];
  let actual = { database: 'manusru_e2e', schema: 's5a_liveqa_20261015' };
  const client = { $transaction: async (callback, options) => {
    calls.push(['transaction', options]);
    return callback({
      $executeRawUnsafe: async (sql) => { calls.push(['setup', sql]); },
      $queryRawUnsafe: async (sql) => { calls.push(['identity', sql]); return [actual]; },
      task: { findMany: async () => { calls.push(['select']); return []; },
        create: async () => { throw new Error('read-only transaction'); } }
    });
  } };
  const wrapped = withDatabaseIdentity(client, { database: 'manusru_e2e', schema: 's5a_liveqa_20261015' });
  await readOnlyTransaction(wrapped, (tx) => tx.task.findMany());
  assert.equal(calls[1][1], 'SET TRANSACTION READ ONLY');
  assert.equal(calls[4][0], 'identity');
  assert.equal(calls[5][0], 'select');
  calls.length = 0;
  actual = { database: 'foreign', schema: 's5a_liveqa_20261015' };
  await assert.rejects(readOnlyTransaction(wrapped, (tx) => tx.task.findMany()),
    { name: 'DatabaseIdentityMismatch' });
  assert.equal(calls.some((row) => row[0] === 'select'), false);
  actual = { database: 'manusru_e2e', schema: 'wrong' };
  await assert.rejects(readOnlyTransaction(wrapped, (tx) => tx.task.findMany()),
    { name: 'DatabaseIdentityMismatch' });
  actual = { database: 'manusru_e2e', schema: 's5a_liveqa_20261015' };
  await assert.rejects(readOnlyTransaction(wrapped, (tx) => tx.task.create()), /read-only transaction/);
});
