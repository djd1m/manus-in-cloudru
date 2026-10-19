import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, chmod, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { BASE, checkBinding, checkPolicy, evaluate, marker } from './core.mjs';

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const fixture = () => ({
  startup: { owned: true, apiUiReceipt: true, exactBuild: true },
  readiness: { owner: true, current: true, hermesQualified: true, webAvailable: true, exactAsset: true, exactModel: true, exactAuthority: true },
  policy: { sameAccount: true, beforeAccountId: 'qa-account', afterAccountId: 'qa-account', oldRevision: 'qa-old', newRevision: 'qa-new', oldSearchCap: 4, oldFetchCap: 4, newSearchCap: 5, newFetchCap: 5, beforeSearchSpent: 4, beforeFetchSpent: 4, afterSearchSpent: 4, afterFetchSpent: 4, oldHistoryUnchanged: true },
  policyApproval: { separatelyReviewed: true, sameAccount: true },
  absence: { active: 0, open: 0, foreignOwner: false, current: true, unknownCreate: false, unknownCleanup: false, unknownOrphan: false },
  intent: { persisted: true, identity: 'owned-task-1', maxPosts: 1 },
  post: { count: 1, ownedIdentity: 'owned-task-1', retried: false },
  witness: { available: true, sameTask: true, frozenPredicatesPassed: true },
  native: { initialized: true, exactTwoTools: true, auditSameTask: true, auditOriginalCopyEqual: true },
  provider: { search: 1, fetch: 1, settledReceipts: 2, extraUnits: 0, actualResults: true },
  report: { modelAuthored: true, citedReturnedSource: true },
  ui: { authenticatedOwner: true, taskDetail: true, sourceLink: true, sourceNavigation: true, reportDownloadEqual: true, auditDownloadEqual: true },
  terminal: { success: true, ownedSandbox404: true },
  cleanup: { owned: true, known: true },
  conservation: { oldTasksUnchanged: true, oldEventsUnchanged: true, oldArtifactsUnchanged: true, oldReceiptsUnchanged: true, oldChecksUnchanged: true, policyOnlyApprovedDelta: true, actualCounts: true }
});

test('one complete synthetic task follows every gate', () => {
  const result = evaluate(fixture());
  assert.equal(result.accepted, true);
  assert.equal(result.markers.length, 36);
  assert.ok(result.markers.every((item) => ['START', 'PASS'].includes(item.result)));
});

for (const [name, mutate, failedStage] of [
  ['wrong policy delta', (x) => { x.policy.newSearchCap = 6; }, 'policy'],
  ['unreviewed policy transition', (x) => { x.policyApproval.separatelyReviewed = false; }, 'policy'],
  ['foreign account', (x) => { x.policy.sameAccount = false; }, 'policy'],
  ['account identity mismatch', (x) => { x.policy.afterAccountId = 'other-account'; }, 'policy'],
  ['stale readiness', (x) => { x.readiness.current = false; }, 'readiness'],
  ['foreign owner', (x) => { x.absence.foreignOwner = true; }, 'absence'],
  ['unknown orphan state', (x) => { x.absence.unknownOrphan = true; }, 'absence'],
  ['extra POST', (x) => { x.post.count = 2; }, 'post'],
  ['response loss cannot resend', (x) => { x.post.retried = true; }, 'post'],
  ['extra provider unit', (x) => { x.provider.extraUnits = 1; }, 'provider'],
  ['witness unavailable', (x) => { x.witness.available = false; }, 'witness'],
  ['UI source missing', (x) => { x.ui.sourceNavigation = false; }, 'uiNavigation'],
  ['UI audit missing', (x) => { x.ui.auditDownloadEqual = false; }, 'uiAudit'],
  ['cleanup unknown', (x) => { x.cleanup.known = false; }, 'cleanup'],
  ['historical rows changed', (x) => { x.conservation.oldEventsUnchanged = false; }, 'conservation']
]) test(name, () => {
  const x = fixture(); mutate(x);
  const result = evaluate(x);
  assert.equal(result.accepted, false);
  assert.deepEqual(result.markers.at(-1), marker(failedStage, 'FAIL'));
});

test('markers do not copy raw argv, env, prompts or provider payloads', () => {
  const secret = 'DO_NOT_PRINT_abc123';
  const x = fixture();
  x.ui.sourceNavigation = false;
  x.ui.argv = secret; x.ui.env = secret; x.ui.prompt = secret; x.ui.headers = secret;
  x.provider.payload = secret;
  assert.equal(JSON.stringify(evaluate(x)).includes(secret), false);
  assert.deepEqual(marker(secret, secret), { stage: 'binding', result: 'FAIL' });
});

test('private bytes, SHA, exact base and reviewed identities are required', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'n2-offline-'));
  await chmod(root, 0o700);
  try {
    const names = ['source', 'build', 'image', 'asset', 'witness', 'package'];
    const artifacts = {};
    for (const name of names) {
      const file = path.join(root, `${name}.bin`);
      const bytes = Buffer.from(`reviewed-${name}`);
      await writeFile(file, bytes, { mode: 0o600 });
      artifacts[name] = { path: file, sha256: hash(bytes) };
    }
    const reviewed = Object.fromEntries([...names, 'stable22', 'startup', 'readiness', 'policyTransition', 'absence', 'admission'].map((x) => [x, true]));
    const binding = {
      version: 1, go: false, privateRoot: root, artifacts, reviewed,
      stable22: { referenceManifestSha256: '63112b3a984c6ec5fb03836f6ca7c4a6427fcd7625d0525966e1db36b698b3f9', projectionSha256: 'b7565a247fadf1c99d9434e09958f3d9860fc7bcbce0b9874d713004bbf5132a', tasks: 22, checks: 5, receipts: 8, userAttempts: 15, searchSpent: 4, fetchSpent: 4 },
      policy: fixture().policy
    };
    assert.equal(checkPolicy(binding.policy), true);
    assert.equal(await checkBinding(binding), true);
    assert.equal(await checkBinding(binding, { admissionBase: 'wrong-base' }), false);
    binding.artifacts.source.sha256 = '0'.repeat(64);
    assert.equal(await checkBinding(binding), false);
    binding.artifacts.source.sha256 = hash('reviewed-source');
    binding.reviewed.witness = false;
    assert.equal(await checkBinding(binding), false);
    binding.reviewed.witness = true;
    binding.go = true;
    assert.equal(await checkBinding(binding), false);
  } finally { await rm(root, { recursive: true, force: true }); }
});
