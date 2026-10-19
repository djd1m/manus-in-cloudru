import { createHash, randomUUID } from 'node:crypto';
import { parseEnv } from 'node:util';
import { createRequire } from 'node:module';
import { readFile, open, lstat, realpath } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkV2Target, withDatabaseIdentity, exactPrivate } from './readonly-v2.mjs';

const require = createRequire(import.meta.url);
const { captureGroup, validateTransition } = require('./owned-process-identity.cjs');
const { project } = require('./safe-projection.cjs');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const CHECKOUT = path.resolve(HERE, '../../..');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const fail = (name) => { throw Object.assign(new Error(name), { name }); };
const HEX = /^[a-f0-9]{64}$/;
const PINS = Object.freeze({
  pre: 'b7565a247fadf1c99d9434e09958f3d9860fc7bcbce0b9874d713004bbf5132a',
  post: 'dab1489b77173250f5bc9621d9cad44c2f882b4972d08af4a08ca731b2854f41',
  source: 'baf57bcc672118f5fe79ce6f4d46258a668407715c61114c1f543a7f105d697d',
  build: 'a4cf343add52be82bbdd0d4f7731c81dc64150a8a59ed0d4c9bb51f3d66f6755',
  api: '0cee8eca37791a2a1c5b799c8bf3443fcd540e46acd5b56cc36c964d00b7dad4',
  workspace: 'c73d0e36de2a0de279351eee3e7c4c81080bc2f6f55678bfa4b66685a478098a',
  overlay: '43ff338eb1eb2e81180df967180816181ca3b78b0ab707399668f9dd4a6a86e2',
  descriptor: 'b7846bf65df8756f0e9d4f58197cd9c7b455a83c690e9744716bd447507d64af',
  process: '5e7ff31d17f7b4664dc2c05f560178d20e3772fbc2a6b8842a57f6fe966f59b0',
  collector: 'd0ce41aa8ad345f4c3e5a50f8186d01548fe4ec826dffc10015e0134d7caca8b',
  projection: '5612b46fc524da8422b608b462832d56d4ab94f43fa9dc2f6260cd3f85934810',
  evaluator: '975f5b046ee1465a8f2f9082b967ef873bb9a5f607882b37b69b13bcc44bcb96',
  dependency: '8ff63482fd1637f82eeebc3e6d149cd9db299146080e64aa264090d9002eeab7',
  v2: 'df489ce2e3ddcc3dfec1f5e8f173e20ef9f6f09da3a728608b57696e45d8989a',
  v2Binding: 'e87b69b895805d738d3332d814993dd50d9587d8eebeca1542bfaecfc5ef8b95'
});
const QA = Object.freeze({ host: '127.0.0.1', port: 55433, database: 'manusru_e2e', schema: 's5a_liveqa_20261015' });
const MAIN = Object.freeze({ host: '127.0.0.1', port: 55433, database: 'manusru', schema: 'public' });
const REVISION = 's5b-hermes-n2-one-20261020-v1';
const BUILD_ID = 'mFcDMiUOoeOt5eExOVCwD';
const exact = (x, names) => x && typeof x === 'object' && !Array.isArray(x) &&
  Object.keys(x).length === names.length && names.every((name) => Object.hasOwn(x, name));
const outside = (root, candidate) => { const r = path.relative(root, candidate); return r === '..' || r.startsWith(`..${path.sep}`) || path.isAbsolute(r); };

// Key bytes are intentionally not hashed or persisted. Unlike exactPrivate,
// this bounded read has no public digest: the provider key is an operator secret.
export async function readPrivateKey(pathname) {
  try {
  if (typeof pathname !== 'string' || !path.isAbsolute(pathname) || pathname.length > 1024) fail('ProviderKeyPathInvalid');
  const parentPath = path.dirname(pathname);
  const parent = await lstat(parentPath);
  const leaf = await lstat(pathname);
  const canonical = await realpath(parentPath);
  if (!outside(await realpath(CHECKOUT), canonical) || !parent.isDirectory() || parent.isSymbolicLink() ||
      parent.uid !== process.getuid() || (parent.mode & 0o077) !== 0 || !leaf.isFile() || leaf.isSymbolicLink()) fail('ProviderKeyIdentity');
  const fd = await open(pathname, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const st = await fd.stat();
    if (!st.isFile() || st.uid !== process.getuid() || (st.mode & 0o777) !== 0o600 ||
        st.size < 1 || st.size > 8192 || st.dev !== leaf.dev || st.ino !== leaf.ino) fail('ProviderKeyIdentity');
    const bytes = await fd.readFile();
    if (bytes.length !== st.size || !bytes.toString('utf8').trim()) fail('ProviderKeyBlank');
    return true;
  } finally { await fd.close(); }
  } catch(error) {
    if(['ProviderKeyPathInvalid','ProviderKeyIdentity','ProviderKeyBlank'].includes(error?.name)) throw error;
    fail('ProviderKeyIdentity');
  }
}

export function validateBinding(B) {
  if (!exact(B, ['version','go','candidateRoot','candidateCommit','candidateTree','oldSourceCommit','newTaskId','newSandboxId','packageSources','files','qaUrl','mainUrl','receiptPath','intentPath','apiLogPath','uiLogPath']) ||
      B.version !== 1 || typeof B.go !== 'boolean' ||
      B.candidateCommit !== '413552ee3ed6e6ba51668d6c83e59fa360438fee' ||
      B.candidateTree !== '54ad2ff68b10e027bf754ce7a292a41bb46965dd' ||
      B.oldSourceCommit !== '7a5687be412f64070dbfe68889ed82a5e9dd7915' ||
      !/^[A-Za-z0-9_-]{1,128}$/.test(B.newTaskId??'') ||
      !/^[A-Za-z0-9_-]{5,200}$/.test(B.newSandboxId??'') ||
      !exact(B.packageSources,['core','runtime','trees','cli']) ||
      !Object.values(B.packageSources).every((x)=>HEX.test(x)) ||
      !exact(B.files, ['source','build','api','workspace','overlay','pre','post','config','descriptor','review','referenceManifest','full21','full21Manifest','r8']) ||
      !Object.entries(PINS).filter(([k]) => ['pre','post','source','build','api','workspace','overlay','descriptor'].includes(k)).every(([k,v]) => B.files[k]?.sha256 === v) ||
      B.files.referenceManifest?.sha256 !== '8ab38bcf514ed8091b615b03a46d3870bcbe5f50b9ba8e4c90038fd3acc3b985' ||
      !Object.values(B.files).every((x) => exact(x,['path','sha256']) && path.isAbsolute(x.path) && HEX.test(x.sha256)) ||
      !checkV2Target(B.qaUrl, QA) || !checkV2Target(B.mainUrl, MAIN) ||
      ![B.candidateRoot,B.receiptPath,B.intentPath,B.apiLogPath,B.uiLogPath].every((x) => typeof x === 'string' && path.isAbsolute(x)) ||
      new Set([B.receiptPath,B.intentPath,B.apiLogPath,B.uiLogPath]).size !== 4) fail('StartupBindingInvalid');
  return B;
}

export async function loadInputs(B, reader = exactPrivate, helperReader = readFile) {
  validateBinding(B);
  for (const [name,digest] of [['owned-process-identity.cjs',PINS.process],
    ['collector.cjs',PINS.collector],['safe-projection.cjs',PINS.projection],
    ['full22-eval.cjs',PINS.evaluator],['dependency-tree.cjs',PINS.dependency],
    ['readonly-v2.mjs',PINS.v2],['readonly-binding.mjs',PINS.v2Binding]])
    if (sha(await helperReader(path.join(HERE,name))) !== digest) fail('ReviewedHelperChanged');
  const out = {};
  for (const [name, ref] of Object.entries(B.files))
    out[name] = await reader(ref, name === 'config' ? 65536 : 4 * 1024 * 1024);
  return out;
}

export async function checkConfig(bytes, accountId, assetPath, keyReader = readPrivateKey) {
  let env;
  try { env = parseEnv(bytes.toString('utf8')); } catch { fail('QaConfigInvalid'); }
  if (Object.keys(env).some((name)=>name.startsWith('DOTENV_CONFIG_') ||
      /^(NODE_OPTIONS|NODE_PATH|NODE_PRESERVE_SYMLINKS|NODE_PRESERVE_SYMLINKS_MAIN|NEXT_DIST_DIR|TINYFISH_API_KEY)$/.test(name) ||
      /^PRISMA_(QUERY_ENGINE_(BINARY|LIBRARY)|SCHEMA_ENGINE_BINARY|MIGRATION_ENGINE_BINARY|FMT_BINARY|CLIENT_ENGINE_TYPE)$/.test(name)))
    fail('QaConfigUnsafeOverride');
  if (env.PORT !== '4234' || env.HOST !== '127.0.0.1' ||
      env.API_URL !== 'http://127.0.0.1:4234' || env.WEB_ENABLED !== '1' ||
      env.WEB_SEARCH_CAP !== '5' || env.WEB_FETCH_CAP !== '5' ||
      env.WEB_POLICY_REVISION !== REVISION || env.WEB_PROVIDER_ACCOUNT_ID !== accountId ||
      !checkV2Target(env.DATABASE_URL, QA) || !env.E2B_API_KEY ||
      (env.SESSION_SECRET??'').length<32 || !/^[a-fA-F0-9]{64}$/.test(env.FM_ENCRYPTION_KEY??'') ||
      env.NODE_TLS_REJECT_UNAUTHORIZED!=='1' || env.SANDBOX_MODE!=='live' ||
      !env.TINYFISH_API_KEY_FILE || Object.hasOwn(env,'TINYFISH_API_KEY') ||
      env.HARNESS_HERMES_RUNTIME_ASSET_FILE !== assetPath) fail('QaConfigMismatch');
  await keyReader(env.TINYFISH_API_KEY_FILE);
  return { ...env, NODE_ENV: 'production', NODE_TLS_REJECT_UNAUTHORIZED: '1' };
}

export function publicUiEnv() {
  return Object.freeze({ NODE_ENV: 'production', NEXT_DIST_DIR: '.next-s5b-hermes-r9',
    API_URL: 'http://127.0.0.1:4234', NEXT_PUBLIC_API_WS_URL: 'ws://127.0.0.1:4234' });
}

export function compareProjection(safe, expectedBytes, expectedSha, phase = expectedSha === PINS.pre ? 'pre' : 'post') {
  if (!Buffer.isBuffer(expectedBytes) || sha(expectedBytes) !== expectedSha ||
      !Buffer.isBuffer(safe?.bytes) || safe.sha256 !== expectedSha ||
      sha(safe.bytes) !== expectedSha || !safe.bytes.equals(expectedBytes)) fail('SafeProjectionDrift');
  if (!['pre','post'].includes(phase)) fail('ProjectionPhaseInvalid');
  const p = safe.projection;
  if (p?.tasks?.length !== 22 || p.checks?.length !== 5 || p.receipts?.length !== 8 ||
      p.schemaReceiptCount !== 8 || p.account?.enabled !== true ||
      p.receipts.reduce((n,x)=>n+x.searchUnits,0) !== 4 ||
      p.receipts.reduce((n,x)=>n+x.fetchUnits,0) !== 4 ||
      !p.active || Object.values(p.active).some((x)=>x!==0) || p.main?.openReceipts !== 0 ||
      p.account?.searchCap !== (phase === 'pre' ? 4 : 5) ||
      p.account?.fetchCap !== (phase === 'pre' ? 4 : 5) ||
      (phase === 'post' && p.account.revision !== REVISION)) fail('ConservationDrift');
  return { projectionSha256: expectedSha, tasks: 22, checks: 5, receipts: 8,
    spent: [4,4], active: 0, openReceipts: 0,
    policyRevision: p.account.revision, caps: [p.account.searchCap,p.account.fetchCap] };
}

export async function collectSafe(db, identity, now = () => new Date()) {
  const collector = require('./collector.cjs');
  const qa = await collector.collectQa(withDatabaseIdentity(db.qa, QA),
    { ownerId: identity.ownerId, accountId: identity.accountId, now: now() });
  const main = await collector.collectMain(withDatabaseIdentity(db.main, MAIN));
  return project(qa, main);
}

export async function spawnOwned(kind, env, B, io, children, receipt) {
  const child = io.spawn(kind, env, B);
  if (child && typeof child.then === 'function') fail('AsyncSpawnForbidden');
  // The first action after spawn is to retain the actual handle and PID.
  const owned = { kind, child, pid: child?.pid ?? null, group: null };
  children.push(owned);
  receipt[`${kind}Pid`] = owned.pid;
  try {
    if (!Number.isSafeInteger(owned.pid) || owned.pid <= 1) fail('SpawnPidUnknown');
    owned.group = await io.captureGroup(owned.pid);
    if (owned.group?.leader?.pid !== owned.pid || owned.group.pgid !== owned.pid) fail('OwnedGroupInvalid');
  } finally { io.afterSpawn?.(child); }
  await io.persistReceipt(B.receiptPath, receipt);
  return owned;
}

export async function runStartupCore(B, io, pins) {
  const receipt = { schema: 's5b-hermes-n2-startup/1', go: false, accepted: false,
    status: 'REFUSED', startedAt: new Date().toISOString(), operationId: randomUUID(),
    policyObservation: 'UNKNOWN', ownedShutdown: 'NOT_STARTED', taskPosts: 0, providerCalls: 0 };
  const children = [];
  let intentPersisted = false;
  try {
    validateBinding(B);
    const inputs = await io.loadInputs(B);
    const pre = JSON.parse(inputs.pre);
    const post = JSON.parse(inputs.post);
    if (sha(inputs.pre) !== pins.pre || sha(inputs.post) !== pins.post ||
        pre.account?.id !== post.account?.id || !pre.account?.id ||
        JSON.stringify({ ...pre, account: { ...pre.account, revision: REVISION, searchCap: 5, fetchCap: 5 } }) !== JSON.stringify(post))
      fail('PolicyOverlayMismatch');
    receipt.lineage = await io.verifyLineage(B,inputs,pre);
    const qaEnv = await io.config(inputs.config, pre.account.id, B.files.descriptor.path);
    if (qaEnv.DATABASE_URL !== B.qaUrl) fail('QaConfigDatabaseBindingMismatch');
    qaEnv.DOTENV_CONFIG_PATH = B.files.config.path;
    receipt.artifacts = await io.verifyArtifacts(B, inputs, BUILD_ID);
    await io.preflightOutputs(B);
    const ports = await io.preflightPorts();
    if (JSON.stringify(ports) !== JSON.stringify({ qa4234: [], qa3234: [], main4210: 200, main3210: 200 }))
      fail('PortStateMismatch');
    const first = await io.observe({ accountId: pre.account.id, ownerId: pre.tasks[0]?.ownerId });
    receipt.pre = compareProjection(first, inputs.pre, pins.pre, 'pre');
    const finalPre = await io.observe({ accountId: pre.account.id, ownerId: pre.tasks[0]?.ownerId });
    compareProjection(finalPre, inputs.pre, pins.pre, 'pre');
    const lastPorts = await io.preflightPorts();
    if (JSON.stringify(lastPorts) !== JSON.stringify({ qa4234: [], qa3234: [], main4210: 200, main3210: 200 }))
      fail('PortStateChanged');
    await io.persistIntent(B.intentPath, { schema: receipt.schema, operationId: receipt.operationId,
      expectedPre: pins.pre, expectedPost: pins.post, startupOnly: true });
    intentPersisted = true;
    await io.persistReceipt(B.receiptPath, receipt);
    for (const kind of ['api','ui']) {
      if(kind==='ui') await io.verifyUiEnvSources(B);
      const owned = await spawnOwned(kind, kind === 'api' ? qaEnv : publicUiEnv(), B, io, children, receipt);
      receipt[`${kind}ListenerPids`] = await io.verifyHealth(kind, owned, B);
      await io.persistReceipt(B.receiptPath, receipt);
    }
    const actual = await io.observe({ accountId: pre.account.id, ownerId: pre.tasks[0]?.ownerId });
    receipt.policyObservation = {state:'NEW_POLICY_OBSERVED',
      ...compareProjection(actual, inputs.post, pins.post, 'post')};
    receipt.runtimeBuild = await io.verifyRuntimeBuild(B, inputs.build, BUILD_ID);
    if(children.some((owned)=>typeof owned.child?.unref!=='function'))fail('OwnedChildUnrefUnavailable');
    receipt.status = 'READY_FOR_INDEPENDENT_STARTUP_REVIEW';
    receipt.ownedGroups = Object.fromEntries(children.map((x)=>[x.kind,x.group]));
    await io.persistReceipt(B.receiptPath, receipt);
    for(const owned of children)owned.child.unref();
    return receipt;
  } catch (error) {
    receipt.status = intentPersisted ? 'STARTUP_FAILED' : 'REFUSED';
    receipt.reason = /^[A-Za-z][A-Za-z0-9]{0,100}$/.test(error?.name ?? '') ? error.name : 'StartupUnknown';
    if (intentPersisted) {
      try {
        const actual = await io.observePolicy();
        const account=actual?.projection?.account;
        receipt.policyObservation = {
          state: actual?.sha256 === pins.pre ? 'OLD_POLICY_OBSERVED' :
            actual?.sha256 === pins.post ? 'NEW_POLICY_OBSERVED' : 'DRIFT_OR_UNKNOWN',
          projectionSha256: /^[a-f0-9]{64}$/.test(actual?.sha256??'') ? actual.sha256 : null,
          account: account && typeof account==='object' ? {id:account.id,enabled:account.enabled,
            revision:account.revision,searchCap:account.searchCap,fetchCap:account.fetchCap} : null
        };
      } catch { receipt.policyObservation = 'UNKNOWN'; }
      const shutdown = [];
      for (const owned of [...children].reverse()) {
        try {
          if (!owned.group) { shutdown.push([owned.kind,'UNKNOWN_IDENTITY']); continue; }
          const current = await io.captureGroup(owned.pid, true);
          owned.group=validateTransition(owned.group,current,{allowLeaderAbsent:true});
          await io.stopOwned(owned, current);
          shutdown.push([owned.kind,'CONFIRMED']);
        } catch { shutdown.push([owned.kind,'UNKNOWN']); }
      }
      receipt.ownedShutdown = Object.fromEntries(shutdown);
      try { await io.persistReceipt(B.receiptPath, receipt); } catch { receipt.receiptPersistence = 'UNKNOWN'; }
    }
    return receipt;
  }
}

export { PINS, BUILD_ID, REVISION, captureGroup };

export const runStartup = (B, io) => {
  if (B?.go !== true) return Promise.resolve({schema:'s5b-hermes-n2-startup/1',
    accepted:false,status:'REFUSED',reason:'StartupGoFalse',policyObservation:'UNKNOWN',
    taskPosts:0,providerCalls:0});
  return runStartupCore(B, io, PINS);
};
