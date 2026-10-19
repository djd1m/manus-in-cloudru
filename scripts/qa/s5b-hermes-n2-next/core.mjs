import { createHash } from 'node:crypto';
import { lstat, realpath, open } from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const BASE = '4db7c535696bb8c136e9f2ebc9071f57dcbaccdd';
const ARTIFACTS = ['source', 'build', 'image', 'asset', 'witness', 'package'];
const REVIEWS = [...ARTIFACTS, 'stable22', 'startup', 'readiness', 'policyTransition', 'absence', 'admission'];
const STAGES = ['binding', 'startup', 'readiness', 'policy', 'absence', 'intent', 'post', 'witness', 'native', 'provider', 'report', 'uiTask', 'uiSource', 'uiNavigation', 'uiReport', 'uiAudit', 'terminal', 'cleanup', 'conservation'];
const HEX = /^[0-9a-f]{64}$/;
const CHECKOUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const exact = (value, keys) => !!value && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
const digest = (data) => createHash('sha256').update(data).digest('hex');
const safeId = (value) => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,96}$/.test(value);

// Only enum markers leave this package. Never serialize an exception or input object.
export function marker(stage, result) {
  return { stage: STAGES.includes(stage) ? stage : 'binding', result: ['START', 'PASS', 'FAIL'].includes(result) ? result : 'FAIL' };
}

export function checkPolicy(policy) {
  return exact(policy, ['sameAccount', 'beforeAccountId', 'afterAccountId', 'oldRevision', 'newRevision', 'oldSearchCap', 'oldFetchCap', 'newSearchCap', 'newFetchCap', 'beforeSearchSpent', 'beforeFetchSpent', 'afterSearchSpent', 'afterFetchSpent', 'oldHistoryUnchanged']) &&
    policy.sameAccount === true && policy.oldHistoryUnchanged === true &&
    safeId(policy.beforeAccountId) && policy.afterAccountId === policy.beforeAccountId &&
    safeId(policy.oldRevision) && safeId(policy.newRevision) && policy.oldRevision !== policy.newRevision &&
    policy.oldSearchCap === 4 && policy.oldFetchCap === 4 &&
    policy.newSearchCap === 5 && policy.newFetchCap === 5 &&
    policy.beforeSearchSpent === 4 && policy.beforeFetchSpent === 4 &&
    policy.afterSearchSpent === 4 && policy.afterFetchSpent === 4;
}

export async function checkBinding(binding, { admissionBase = BASE } = {}) {
  if (admissionBase !== BASE || !exact(binding, ['version', 'go', 'privateRoot', 'artifacts', 'reviewed', 'stable22', 'policy']) ||
      binding.version !== 1 || binding.go !== false || !path.isAbsolute(binding.privateRoot) ||
      binding.privateRoot.length > 1024 || !exact(binding.artifacts, ARTIFACTS) ||
      !exact(binding.reviewed, REVIEWS) || !REVIEWS.every((key) => binding.reviewed[key] === true)) return false;
  if (!exact(binding.stable22, ['referenceManifestSha256', 'projectionSha256', 'tasks', 'checks', 'receipts', 'userAttempts', 'searchSpent', 'fetchSpent']) ||
      binding.stable22.referenceManifestSha256 !== '63112b3a984c6ec5fb03836f6ca7c4a6427fcd7625d0525966e1db36b698b3f9' ||
      binding.stable22.projectionSha256 !== 'b7565a247fadf1c99d9434e09958f3d9860fc7bcbce0b9874d713004bbf5132a' ||
      [binding.stable22.tasks, binding.stable22.checks, binding.stable22.receipts, binding.stable22.userAttempts, binding.stable22.searchSpent, binding.stable22.fetchSpent].join('/') !== '22/5/8/15/4/4' ||
      !checkPolicy(binding.policy)) return false;
  try {
    const root = await lstat(binding.privateRoot);
    const canonicalRoot = await realpath(binding.privateRoot);
    const canonicalCheckout = await realpath(CHECKOUT);
    const withinCheckout = path.relative(canonicalCheckout, canonicalRoot);
    if (!root.isDirectory() || root.isSymbolicLink() || root.uid !== process.getuid() ||
        (root.mode & 0o077) !== 0 ||
        (withinCheckout !== '..' && !withinCheckout.startsWith(`..${path.sep}`) && !path.isAbsolute(withinCheckout))) return false;
    for (const name of ARTIFACTS) {
      const file = binding.artifacts[name];
      if (!exact(file, ['path', 'sha256']) || !path.isAbsolute(file.path) || file.path.length > 1024 ||
          !HEX.test(file.sha256) || path.dirname(await realpath(file.path)) !== canonicalRoot) return false;
      const stat = await lstat(file.path);
      if (!stat.isFile() || stat.isSymbolicLink()) return false;
      const handle = await open(file.path, constants.O_RDONLY | constants.O_NOFOLLOW);
      try {
        const opened = await handle.stat();
        if (!opened.isFile() || opened.uid !== process.getuid() || opened.size > 1024 * 1024 ||
            (opened.mode & 0o077) !== 0 || digest(await handle.readFile()) !== file.sha256) return false;
      } finally { await handle.close(); }
    }
  } catch { return false; }
  return true;
}

// Pure review of bounded observations. A real adapter is intentionally absent.
// No observation can turn the offline CLI into an admission command.
export function evaluate(observation) {
  const marks = [];
  const gate = (stage, ok) => {
    marks.push(marker(stage, 'START'), marker(stage, ok ? 'PASS' : 'FAIL'));
    return ok;
  };
  if (!gate('startup', observation?.startup?.owned === true && observation.startup.apiUiReceipt === true && observation.startup.exactBuild === true)) return { accepted: false, markers: marks };
  if (!gate('readiness', observation?.readiness?.owner === true && observation.readiness.current === true && observation.readiness.hermesQualified === true && observation.readiness.webAvailable === true && observation.readiness.exactAsset === true && observation.readiness.exactModel === true && observation.readiness.exactAuthority === true)) return { accepted: false, markers: marks };
  if (!gate('policy', checkPolicy(observation?.policy) && observation?.policyApproval?.separatelyReviewed === true && observation.policyApproval.sameAccount === true)) return { accepted: false, markers: marks };
  if (!gate('absence', observation?.absence?.active === 0 && observation.absence.open === 0 && observation.absence.foreignOwner === false && observation.absence.current === true && observation.absence.unknownCreate === false && observation.absence.unknownCleanup === false && observation.absence.unknownOrphan === false)) return { accepted: false, markers: marks };
  if (!gate('intent', observation?.intent?.persisted === true && safeId(observation.intent.identity) && observation.intent.maxPosts === 1)) return { accepted: false, markers: marks };
  if (!gate('post', observation?.post?.count === 1 && observation.post.ownedIdentity === observation.intent.identity && observation.post.retried === false)) return { accepted: false, markers: marks };
  if (!gate('witness', observation?.witness?.available === true && observation.witness.sameTask === true && observation.witness.frozenPredicatesPassed === true)) return { accepted: false, markers: marks };
  if (!gate('native', observation?.native?.initialized === true && observation.native.exactTwoTools === true && observation.native.auditSameTask === true && observation.native.auditOriginalCopyEqual === true)) return { accepted: false, markers: marks };
  if (!gate('provider', observation?.provider?.search === 1 && observation.provider.fetch === 1 && observation.provider.settledReceipts === 2 && observation.provider.extraUnits === 0 && observation.provider.actualResults === true)) return { accepted: false, markers: marks };
  if (!gate('report', observation?.report?.modelAuthored === true && observation.report.citedReturnedSource === true)) return { accepted: false, markers: marks };
  if (!gate('uiTask', observation?.ui?.authenticatedOwner === true && observation.ui.taskDetail === true)) return { accepted: false, markers: marks };
  if (!gate('uiSource', observation?.ui?.sourceLink === true)) return { accepted: false, markers: marks };
  if (!gate('uiNavigation', observation?.ui?.sourceNavigation === true)) return { accepted: false, markers: marks };
  if (!gate('uiReport', observation?.ui?.reportDownloadEqual === true)) return { accepted: false, markers: marks };
  if (!gate('uiAudit', observation?.ui?.auditDownloadEqual === true)) return { accepted: false, markers: marks };
  if (!gate('terminal', observation?.terminal?.success === true && observation.terminal.ownedSandbox404 === true)) return { accepted: false, markers: marks };
  if (!gate('cleanup', observation?.cleanup?.owned === true && observation.cleanup.known === true)) return { accepted: false, markers: marks };
  const conserved = observation?.conservation?.oldTasksUnchanged === true && observation.conservation.oldEventsUnchanged === true && observation.conservation.oldArtifactsUnchanged === true && observation.conservation.oldReceiptsUnchanged === true && observation.conservation.oldChecksUnchanged === true && observation.conservation.policyOnlyApprovedDelta === true && observation.conservation.actualCounts === true;
  gate('conservation', conserved);
  return { accepted: conserved, markers: marks };
}
