import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { constants } from 'node:fs';
import { lstat, open, readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sameSafeProjection } from './readonly-binding.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CHECKOUT = path.resolve(HERE, '../../..');
const CANDIDATE = '413552ee3ed6e6ba51668d6c83e59fa360438fee';
const REFERENCE = 'b7565a247fadf1c99d9434e09958f3d9860fc7bcbce0b9874d713004bbf5132a';
const PREVIEW = 'dab1489b77173250f5bc9621d9cad44c2f882b4972d08af4a08ca731b2854f41';
const MANIFEST = '8ab38bcf514ed8091b615b03a46d3870bcbe5f50b9ba8e4c90038fd3acc3b985';
const CANDIDATE_MANIFEST = 'baf57bcc672118f5fe79ce6f4d46258a668407715c61114c1f543a7f105d697d';
const TREE = '54ad2ff68b10e027bf754ce7a292a41bb46965dd';
const OLD_SOURCE = '7a5687be412f64070dbfe68889ed82a5e9dd7915';
const SOURCE = Object.freeze({
  collector: 'd0ce41aa8ad345f4c3e5a50f8186d01548fe4ec826dffc10015e0134d7caca8b',
  projection: '5612b46fc524da8422b608b462832d56d4ab94f43fa9dc2f6260cd3f85934810',
  evaluator: '975f5b046ee1465a8f2f9082b967ef873bb9a5f607882b37b69b13bcc44bcb96',
  dbTarget: '57f4611bdc66dc31aede922fe24aa7fa7254e4cf07d3eff8536c9bbfae328ebc',
  dependencyTree: '8ff63482fd1637f82eeebc3e6d149cd9db299146080e64aa264090d9002eeab7'
});
const BINDING_MODULE = 'e87b69b895805d738d3332d814993dd50d9587d8eebeca1542bfaecfc5ef8b95';
const CLI_MODULE = '611cf23852c1a4dc2a02c3871ab30d10e2c6b50ca651f19fd8f531a28c823b17';
const QA = Object.freeze({ host: '127.0.0.1', port: 55433, database: 'manusru_e2e', schema: 's5a_liveqa_20261015' });
const MAIN = Object.freeze({ host: '127.0.0.1', port: 55433, database: 'manusru', schema: 'public' });
const HEX = /^[a-f0-9]{64}$/;
const GIT40 = /^[a-f0-9]{40}$/;
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const fail = (name) => { throw Object.assign(new Error(name), { name }); };
const keys = (x, names) => x && typeof x === 'object' && !Array.isArray(x) &&
  JSON.stringify(Object.keys(x).sort()) === JSON.stringify([...names].sort());
const outside = (root, file) => { const rel = path.relative(root, file); return rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel); };
const ref = (x) => keys(x, ['path', 'sha256']) && typeof x.path === 'string' &&
  path.isAbsolute(x.path) && x.path.length <= 1024 && HEX.test(x.sha256);

// V2 permits the reviewed local PostgreSQL passwordless role. V1 keeps its
// separate password-required contract in readonly-binding.mjs.
export function checkV2Target(raw, target) {
  if (typeof raw !== 'string' || raw.length > 2048 || raw.includes('#')) return false;
  try {
    const authority = raw.match(/^(?:postgresql|postgres):\/\/([^/?#]+)(?:[/?#]|$)/)?.[1];
    const credentials = authority?.match(/^([A-Za-z_][A-Za-z0-9_.-]{0,127})(?::([A-Za-z0-9._~-]{1,256}))?@127\.0\.0\.1:55433$/);
    if (!credentials) return false;
    const url = new URL(raw);
    if (!['postgresql:', 'postgres:'].includes(url.protocol) ||
        url.username !== credentials[1] || url.password !== (credentials[2] ?? '') ||
        url.hostname !== target.host || url.port !== String(target.port) ||
        url.pathname !== `/${target.database}` || url.hash) return false;
    const schemas = url.searchParams.getAll('schema');
    if (url.searchParams.size !== schemas.length || schemas.length > 1) return false;
    return target.database === 'manusru_e2e'
      ? schemas.length === 1 && schemas[0] === target.schema
      : schemas.length === 0 || schemas[0] === target.schema;
  } catch { return false; }
}

// A separate, versioned execution binding. Its SHA is supplied through a separate exact GO gate.
export function checkV2Shape(B, urls, go, reviewedBindingSha, reviewedReviewSha) {
  if (go !== '1' || !HEX.test(reviewedBindingSha ?? '') || !HEX.test(reviewedReviewSha ?? '') ||
      !keys(B, ['version', 'admissionGo', 'adapterSha256', 'candidateCommit', 'candidateRoot', 'candidateTree',
        'oldSourceCommit', 'newTaskId', 'newSandboxId', 'newPolicyRevision', 'files', 'receiptPath']) ||
      B.version !== 2 || B.admissionGo !== false || !HEX.test(B.adapterSha256) ||
      B.candidateCommit !== CANDIDATE ||
      !GIT40.test(B.candidateTree) || B.candidateTree !== TREE ||
      !GIT40.test(B.oldSourceCommit) || B.oldSourceCommit !== OLD_SOURCE ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(B.newTaskId) ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(B.newSandboxId) ||
      !/^[a-zA-Z0-9_.-]{1,128}$/.test(B.newPolicyRevision) ||
      typeof B.candidateRoot !== 'string' || !path.isAbsolute(B.candidateRoot) ||
      B.candidateRoot.length > 1024 || typeof B.receiptPath !== 'string' ||
      !path.isAbsolute(B.receiptPath) || B.receiptPath.length > 1024 ||
      !keys(B.files, ['reference', 'manifest', 'review', 'candidate', 'buildManifest',
        'full21', 'full21Manifest', 'r8']) || !Object.values(B.files).every(ref) ||
      B.files.reference.sha256 !== REFERENCE || B.files.manifest.sha256 !== MANIFEST ||
      B.files.candidate.sha256 !== CANDIDATE_MANIFEST ||
      B.files.review.sha256 !== reviewedReviewSha ||
      !checkV2Target(urls?.qa, QA) || !checkV2Target(urls?.main, MAIN)) return false;
  return true;
}

export async function exactPrivate(refValue, max = 4 * 1024 * 1024) {
  if (!ref(refValue)) fail('PrivateFileIdentity');
  try {
    const parentPath = path.dirname(refValue.path);
    const parent = await lstat(parentPath);
    const leaf = await lstat(refValue.path);
    const canonicalParent = await realpath(parentPath);
    const checkout = await realpath(CHECKOUT);
    if (!outside(checkout, canonicalParent) || !parent.isDirectory() || parent.isSymbolicLink() ||
        parent.uid !== process.getuid() || (parent.mode & 0o077) !== 0 ||
        !leaf.isFile() || leaf.isSymbolicLink()) fail('PrivateFileIdentity');
    const handle = await open(refValue.path, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      const stat = await handle.stat();
      if (!stat.isFile() || stat.uid !== process.getuid() || (stat.mode & 0o777) !== 0o600 ||
          stat.size < 2 || stat.size > max || stat.ino !== leaf.ino || stat.dev !== leaf.dev)
        fail('PrivateFileIdentity');
      const bytes = await handle.readFile();
      if (bytes.length !== stat.size || sha(bytes) !== refValue.sha256) fail('PrivateFileChanged');
      return bytes;
    } finally { await handle.close(); }
  } catch (error) {
    if (error?.name === 'PrivateFileIdentity' || error?.name === 'PrivateFileChanged') throw error;
    fail('PrivateFileIdentity');
  }
}

export function deriveReference(bytes, manifest, B) {
  if (!Buffer.isBuffer(bytes) || sha(bytes) !== REFERENCE ||
      manifest?.schemaVersion !== 'retained-qa-stable22-reference/1' ||
      manifest?.projectionSha256 !== REFERENCE || manifest?.projectionBytes !== bytes.length ||
      manifest?.projectionSchemaVersion !== 'retained-qa-safe-full22/1') fail('ReferenceMismatch');
  const old = JSON.parse(bytes.toString('utf8'));
  const owners = new Set(old.tasks?.map((x) => x.ownerId));
  const accounts = new Set(old.receipts?.map((x) => x.accountId));
  if (old.schemaVersion !== 'retained-qa-safe-full22/1' || old.tasks?.length !== 22 ||
      old.checks?.length !== 5 || old.receipts?.length !== 8 || old.schemaReceiptCount !== 8 ||
      owners.size !== 1 || accounts.size !== 1 || ![...owners][0] || ![...accounts][0] ||
      old.account?.id !== [...accounts][0] || old.account?.searchCap !== 4 ||
      old.account?.fetchCap !== 4 || old.account?.enabled !== true ||
      old.account?.revision === B.newPolicyRevision ||
      old.receipts.reduce((n, x) => n + x.searchUnits, 0) !== 4 ||
      old.receipts.reduce((n, x) => n + x.fetchUnits, 0) !== 4 ||
      !old.active || Object.values(old.active).some((x) => x !== 0) ||
      old.main?.openReceipts !== 0) fail('ReferenceShape');
  return { projection: old, ownerId: [...owners][0], accountId: [...accounts][0] };
}

export function inspectObservation(safe, referenceBytes, identity, expectedSha = REFERENCE) {
  if (!sameSafeProjection(safe?.bytes, safe?.bytes, referenceBytes, expectedSha) ||
      safe.sha256 !== expectedSha) fail('CurrentProjectionDrift');
  const current = safe.projection;
  if (current.account?.id !== identity.accountId || current.account?.searchCap !== 4 ||
      current.account?.fetchCap !== 4 || current.account?.enabled !== true ||
      current.receipts.reduce((n, x) => n + x.searchUnits, 0) !== 4 ||
      current.receipts.reduce((n, x) => n + x.fetchUnits, 0) !== 4 ||
      Object.values(current.active ?? {}).some((x) => x !== 0) ||
      current.main?.openReceipts !== 0) fail('PolicyOrActiveMismatch');
  return { tasks: current.tasks.length, checks: current.checks.length,
    receipts: current.receipts.length, searchSpent: 4, fetchSpent: 4,
    active: 0, openReceipts: 0 };
}

export function previewPolicy(old, newRevision, stable, expectedSha = PREVIEW) {
  if (!old?.account || typeof stable !== 'function' ||
      !/^[a-zA-Z0-9_.-]{1,128}$/.test(newRevision ?? '') ||
      newRevision === old.account.revision || old.account.searchCap !== 4 ||
      old.account.fetchCap !== 4) fail('PolicyPreviewMismatch');
  const next = { ...old, account: { ...old.account, revision: newRevision, searchCap: 5, fetchCap: 5 } };
  const digest = sha(Buffer.from(JSON.stringify(stable(next))));
  if (digest !== expectedSha) fail('PolicyPreviewMismatch');
  return digest;
}

// Runs in the collector's existing RepeatableRead transaction, after its three
// setup statements and before its first application SELECT.
export function withDatabaseIdentity(client, expected) {
  if (!client || typeof client.$transaction !== 'function') fail('DatabaseClientMissing');
  return { $transaction: (query, options) => client.$transaction(async (tx) => {
    const setup = ['SET TRANSACTION READ ONLY', "SET LOCAL statement_timeout = '15000ms'",
      "SET LOCAL idle_in_transaction_session_timeout = '20000ms'"];
    let position = 0;
    const guarded = new Proxy(tx, { get(target, property, receiver) {
      if (property === '$executeRawUnsafe') return async (sql, ...params) => {
        if (position >= setup.length || sql !== setup[position] || params.length)
          fail('ReadOnlyTransactionOrder');
        const result = await target.$executeRawUnsafe(sql);
        position++;
        if (position === setup.length) {
          const rows = await target.$queryRawUnsafe('SELECT current_database() AS database, current_schema() AS schema');
          if (!Array.isArray(rows) || rows.length !== 1 || rows[0]?.database !== expected.database ||
              rows[0]?.schema !== expected.schema) fail('DatabaseIdentityMismatch');
        }
        return result;
      };
      return Reflect.get(target, property, receiver);
    } });
    const result = await query(guarded);
    if (position !== setup.length) fail('ReadOnlyTransactionOrder');
    return result;
  }, options) };
}

export async function observeTwice({ qaClient, mainClient, collector, projection, referenceBytes, identity,
  pause = () => new Promise((resolve) => setTimeout(resolve, 1500)), now = () => new Date(),
  inspect = inspectObservation }) {
  const observation = async () => {
    const qa = await collector.collectQa(withDatabaseIdentity(qaClient, QA),
      { ownerId: identity.ownerId, accountId: identity.accountId, now: now() });
    const main = await collector.collectMain(withDatabaseIdentity(mainClient, MAIN));
    const safe = projection.project(qa, main);
    const counts = inspect(safe, referenceBytes, identity);
    return { safe, counts, at: now().toISOString() };
  };
  const first = await observation();
  await pause();
  const second = await observation();
  if (!first.safe.bytes.equals(second.safe.bytes)) fail('ObservationChanged');
  return { first, second, transactions: 4 };
}

export function validateCandidateManifest(manifest, B) {
  if (manifest.schemaVersion !== 's5b-hermes-next-source/1' ||
      manifest.sourceCommit !== CANDIDATE || manifest.sourceTree !== B.candidateTree ||
      manifest.candidateRoot !== B.candidateRoot || !manifest.sourceFiles ||
      typeof manifest.sourceFiles !== 'object' || !Object.keys(manifest.sourceFiles).length ||
      !manifest.moduleDependencyHashes || typeof manifest.moduleDependencyHashes !== 'object' ||
      !Object.keys(manifest.moduleDependencyHashes).length ||
      !manifest.dependencyTree || !Number.isSafeInteger(manifest.dependencyTree.files) ||
      !Number.isSafeInteger(manifest.dependencyTree.entries) ||
      !Number.isSafeInteger(manifest.dependencyTree.bytes) ||
      !HEX.test(manifest.dependencyTree.sha256 ?? '') ||
      !HEX.test(manifest.buildManifestSha256 ?? '') ||
      manifest.buildManifestSha256 !== B.files.buildManifest.sha256 ||
      manifest.syntheticBuildEnvNoProviderKeys !== true) fail('CandidateBindingMismatch');
  return manifest;
}

async function verifyCandidate(B) {
  const manifest = validateCandidateManifest(
    JSON.parse((await exactPrivate(B.files.candidate)).toString('utf8')), B);
  await exactPrivate(B.files.buildManifest);
  const root = await realpath(B.candidateRoot);
  const checkout = await realpath(CHECKOUT);
  const rootStat = await lstat(B.candidateRoot);
  if (!outside(checkout, root) || !rootStat.isDirectory() || rootStat.isSymbolicLink() ||
      rootStat.uid !== process.getuid()) fail('CandidateRootMismatch');
  const head = execFileSync('/usr/bin/git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8', timeout: 3000 }).trim();
  const tree = execFileSync('/usr/bin/git', ['-C', root, 'rev-parse', 'HEAD^{tree}'], { encoding: 'utf8', timeout: 3000 }).trim();
  if (head !== CANDIDATE || tree !== B.candidateTree) fail('CandidateSourceChanged');
  const entries = Object.entries(manifest.sourceFiles);
  if (entries.length > 256) fail('CandidateFileBound');
  let fileBytes = 0;
  for (const [name, digest] of entries) {
    if (!/^(apps|packages|e2b-template)\/[A-Za-z0-9/_.-]+$/.test(name) ||
        name.split('/').includes('..') || !HEX.test(digest)) fail('CandidateFileName');
    const file = path.join(root, name);
    const stat = await lstat(file);
    fileBytes += stat.size;
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 16 * 1024 * 1024 ||
        fileBytes > 128 * 1024 * 1024 || outside(root, await realpath(file)) ||
        sha(await readFile(file)) !== digest) fail('CandidateFileChanged');
  }
  const modules = Object.entries(manifest.moduleDependencyHashes);
  if (modules.length > 256) fail('CandidateFileBound');
  for (const [name, digest] of modules) {
    if (!/^[A-Za-z0-9][A-Za-z0-9/_.@-]*$/.test(name) || name.split('/').includes('..') ||
        !HEX.test(digest)) fail('CandidateFileName');
    const pathname = path.join(root, name);
    const stat = await lstat(pathname);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 16 * 1024 * 1024 ||
        outside(root, await realpath(pathname)) || sha(await readFile(pathname)) !== digest)
      fail('CandidateFileChanged');
  }
  const { dependencyTree } = createRequire(import.meta.url)('./dependency-tree.cjs');
  if (JSON.stringify(dependencyTree(root)) !== JSON.stringify(manifest.dependencyTree))
    fail('CandidateDependencyTreeChanged');
  return { root, tree, fileCount: entries.length };
}

async function verifyReceiptPath(output) {
  if (typeof output !== 'string' || !path.isAbsolute(output) || output.length > 1024) fail('ReceiptPathInvalid');
  const parent = await lstat(path.dirname(output));
  const checkout = await realpath(CHECKOUT);
  const canonicalParent = await realpath(path.dirname(output));
  if (!parent.isDirectory() || parent.uid !== process.getuid() || (parent.mode & 0o077) !== 0 ||
      !outside(checkout, canonicalParent)) fail('ReceiptPathInvalid');
  try { await lstat(output); fail('ReceiptPathInvalid'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}

export async function runV2(B, urls, { go, reviewedBindingSha, reviewedReviewSha, bindingBytes, prismaFactory } = {}) {
  if (!checkV2Shape(B, urls, go, reviewedBindingSha, reviewedReviewSha) ||
      !Buffer.isBuffer(bindingBytes) || sha(bindingBytes) !== reviewedBindingSha) fail('ReadOnlyGoRequired');
  if (sha(await readFile(path.join(HERE, 'readonly-v2.mjs'))) !== B.adapterSha256)
    fail('ReviewedAdapterChanged');
  if (sha(await readFile(path.join(HERE, 'readonly-binding.mjs'))) !== BINDING_MODULE ||
      sha(await readFile(path.join(HERE, 'readonly-v2-check.mjs'))) !== CLI_MODULE)
    fail('ReviewedHelperChanged');
  for (const [name, digest] of Object.entries(SOURCE)) {
    const file = path.join(HERE, name === 'projection' ? 'safe-projection.cjs' :
      name === 'evaluator' ? 'full22-eval.cjs' : name === 'dbTarget' ? 'db-target.cjs' :
      name === 'dependencyTree' ? 'dependency-tree.cjs' : 'collector.cjs');
    if (sha(await readFile(file)) !== digest) fail('ReviewedHelperChanged');
  }
  const referenceBytes = await exactPrivate(B.files.reference);
  const manifest = JSON.parse((await exactPrivate(B.files.manifest)).toString('utf8'));
  await exactPrivate(B.files.review);
  const identity = deriveReference(referenceBytes, manifest, B);
  if (!/^[a-zA-Z0-9_.-]{1,128}$/.test(identity.projection.account.revision ?? ''))
    fail('ReferenceShape');
  await verifyReceiptPath(B.receiptPath);
  const candidate = await verifyCandidate(B);
  const require = createRequire(import.meta.url);
  const collector = require('./collector.cjs');
  const projection = require('./safe-projection.cjs');
  const previewSha256 = previewPolicy(identity.projection, B.newPolicyRevision, projection.stable);
  const evaluator = require('./full22-eval.cjs');
  const dbTarget = require('./db-target.cjs');
  dbTarget.validateQaDbUrl(urls.qa);
  dbTarget.validateMainDbUrl(urls.main, 'manusru', 'public');
  const full21Bytes = await exactPrivate(B.files.full21);
  const full21Manifest = JSON.parse((await exactPrivate(B.files.full21Manifest)).toString('utf8'));
  const r8 = JSON.parse((await exactPrivate(B.files.r8)).toString('utf8'));
  const lineage = { sourceCommit: B.oldSourceCommit, newTaskId: B.newTaskId,
    newSandboxId: B.newSandboxId, qaAccountId: identity.accountId,
    full21ProjectionSha256: B.files.full21.sha256 };
  evaluator.evaluate(identity.projection, full21Bytes, full21Manifest, r8, lineage);
  if (manifest.sourceCommit !== B.oldSourceCommit)
    fail('ReferenceManifestMismatch');
  let qaClient, mainClient;
  try {
    const make = prismaFactory ?? ((root, url) => {
      const { PrismaClient } = createRequire(path.join(root, 'package.json'))('@prisma/client');
      return new PrismaClient({ datasources: { db: { url } } });
    });
    qaClient = make(candidate.root, urls.qa);
    mainClient = make(candidate.root, urls.main);
    const observed = await observeTwice({ qaClient, mainClient, collector, projection, referenceBytes, identity });
    return { status: 'READ_ONLY_STABLE22_MATCH', accepted: false, observedAt: [observed.first.at, observed.second.at],
      readOnlyTransactions: observed.transactions, dbWrites: 0, serviceStarts: 0, taskPosts: 0,
      providerCalls: 0, projectionSha256: REFERENCE, sourceCommit: CANDIDATE,
      sourceTree: candidate.tree, sourceFileCount: candidate.fileCount,
      helperSha256: SOURCE, counts: observed.first.counts,
      policyPreview: { sameAccount: true, oldRevision: identity.projection.account.revision,
        newRevision: B.newPolicyRevision, oldCaps: [4, 4], previewCaps: [5, 5], spent: [4, 4],
        projectionSha256: previewSha256, applied: false } };
  } finally { await Promise.allSettled([qaClient?.$disconnect(), mainClient?.$disconnect()]); }
}

export async function runCli(args = process.argv, env = process.env) {
  const startedAt = new Date().toISOString();
  let receipt = { status: 'READ_ONLY_REFUSED', accepted: false, reason: 'ReadOnlyGoRequired', startedAt };
  let output;
  try {
    if (env.S5B_HERMES_N2_READONLY_V2_GO !== '1' ||
        !HEX.test(env.S5B_HERMES_N2_REVIEWED_BINDING_SHA256 ?? '') ||
        !HEX.test(env.S5B_HERMES_N2_INDEPENDENT_REVIEW_SHA256 ?? '') ||
        args.length !== 3) fail('ReadOnlyGoRequired');
    const bindingRef = { path: args[2], sha256: env.S5B_HERMES_N2_REVIEWED_BINDING_SHA256 };
    const bindingBytes = await exactPrivate(bindingRef, 32768);
    const B = JSON.parse(bindingBytes.toString('utf8'));
    output = B.receiptPath;
    receipt = await runV2(B, { qa: env.S5B_HERMES_N2_QA_DATABASE_URL,
      main: env.S5B_HERMES_N2_MAIN_DATABASE_URL }, { go: env.S5B_HERMES_N2_READONLY_V2_GO,
      reviewedBindingSha: bindingRef.sha256,
      reviewedReviewSha: env.S5B_HERMES_N2_INDEPENDENT_REVIEW_SHA256, bindingBytes });
  } catch (error) {
    const known = new Set(['ReadOnlyGoRequired', 'PrivateFileIdentity', 'PrivateFileChanged',
      'ReviewedHelperChanged', 'ReviewedAdapterChanged', 'ReferenceMismatch', 'ReferenceShape', 'CandidateBindingMismatch',
      'CandidateRootMismatch', 'CandidateSourceChanged', 'CandidateFileBound', 'CandidateFileName',
      'CandidateFileChanged', 'CandidateDependencyTreeChanged', 'ReceiptPathInvalid',
      'CurrentProjectionDrift', 'PolicyOrActiveMismatch', 'PolicyPreviewMismatch', 'ObservationChanged',
      'ReferenceManifestMismatch']);
    receipt = { status: 'READ_ONLY_REFUSED', accepted: false, startedAt,
      reason: known.has(error?.name) ? error.name : 'ReadOnlyObservationUnknown' };
    process.exitCode = 1;
  }
  if (output) {
    try {
      await verifyReceiptPath(output);
      await writeFile(output, JSON.stringify(receipt) + '\n', { mode: 0o600, flag: 'wx' });
    } catch { process.exitCode = 1; receipt = { status: 'READ_ONLY_REFUSED', accepted: false,
      startedAt, reason: 'ReceiptWriteFailed' }; }
  }
  process.stdout.write(JSON.stringify(receipt) + '\n');
}
