# Independent actual failure review: r6 admitted identity guard

2026-10-18. **N2 NOT ACCEPTED. Existing one-POST authorization consumed; NO-GO for replacement under that binding.** Current owned cleanup and QA shutdown are independently confirmed. Literal zero E2B create requests is not proven by the available lifecycle projection; retain that uncertainty. Reviewer performed local source/receipt/process reads and explicit READ ONLY QA/main queries, with no mutation, task or provider operation. dz recall consulted.

## Exact actual result

Executed package47131823dd645f00d3ad4d7a3c90fe5954247794726b01bf3117a5820492cd6f, installed bindingbf6bcadb389a5eab44b2988ec56b6522cbe6e146f186fa08f43b3532f4a2ef93 and driverd2253788f605c0d44aa352660019ca4aa97f4491dee1be2f337dea7b200605b1 independently match their exact reviewed bytes.

Receipt `/tmp/manus-s5b-hermes-one-n2-admissions-r6-20261018/receipt.json` SHA **f228bc3ef529bf3870e5dd27491ce36faf34401c28e2b79986147cc9aa653327** independently reproduced. Status STOP_RETAINED_QA_ADMISSIONS, error AdmittedRuntimeIdentityMismatch; one taskAttempted, zero personal/preparation attempts. Known owned task **75447f99-929a-49f1-bb61-6c4fd1df6ef6**, accepted=false. Attempt was persisted at13:55:13.527Z, identity guard stopped at13:55:13.685Z, owned interrupt request returned200 and cleanup readback confirmed. This is a real admitted task, not a pre-POST failure.

Independent READ ONLY row: correct owner/purpose=user; status interrupted; createOutcome=not_started; cleanupState=not_needed; sandboxId=null; preparationState=not_required; cleanupAttemptCount0; events0/artifacts0. startedAt/completedAt null do not change the admitted/interrupted outcome. Current QA totals21tasks/5checks/6receipts, zero receipts for this task, zero open receipts, spend3search/3fetch. Main remains enabled revision s5a-main-v1 caps100/100 with zero receipts/spend/open receipts. Receipt final conservation reports old tasks/checks/receipts/settings/FM/migrations unchanged and only the known owned new task; reviewer independently verified current counts and spends, not a full post-failure hidden-payload comparison.

Fresh lsof shows no listeners on3234/4234. Fresh group capture/transition checks against retained owned identity show empty API8386/UI8408 groups. Receipt's owned UI/API shutdown CONFIRMED is independently corroborated. No owned SID exists to query or remove; not_needed is the actual cleanup state, not a fabricated sandbox404.

## Guard defect and limits of diagnosis

Driver lines615–624 compares snapshot.material.harnessId to Hermes setting.defaultHarnessId and compares asset via JSON.stringify. Independent selected-field query confirms snapshot harness ID equals current RuntimePreference.harnessId but does not equal the null runtime default. Snapshot asset and configured qualified asset are recursively equal with Node isDeepStrictEqual, while JSON.stringify differs. Thus serialization key order creates a false mismatch; the default-harness comparison also rejects this selected material.

Do not infer that preference fallback necessarily executed merely because IDs match. Product createSelectedTaskInTransaction resolves explicit runtime/harnessRevisionId selection to the user's owned harness/revision; only non-explicit selection takes RuntimePreference.harnessId. A repair should independently bind the actual selected UI revision to its owned harness/revision before POST and verify snapshot material against that expected selection. Blindly substituting preference.harnessId is insufficient. Asset comparison must ignore object key order while rejecting missing/extra keys, type/value changes and array reordering.

This result does not establish that actual runtime/web/witness behavior would have passed. The observer stopped before it collected N2 evidence. No completed paid search/fetch receipts or report/audit/wrapper witness were obtained.

## No-create/no-spend claims

Zero task-owned TinyFish receipts and unchanged settled3/3 spend are independently established. Do not expand that into unmeasured FM billing or external-account assertions.

The product records not_started/not_needed with no SID, and no unresolved lifecycle state is retained. This supports no retained created sandbox requiring cleanup. It does **not** independently establish zero E2B create HTTP attempts: sandbox-manager.ts lines338/348 invokes lifecycle.notCreated after a definitive create rejection, and task-repository.ts maps that to not_started/not_needed. The same projection can therefore follow an attempted-but-definitively-rejected create. The API schedules execution with setImmediate immediately after admission, so the rapid observer stop alone is not proof execution never began. Literal create-request count remains UNKNOWN without bounded dispatch/control evidence. No external E2B audit was queried by reviewer.

## Replacement decision and prerequisites

The accepted r6 contract expressly authorized one POST, cumulative user-attempt ceiling14, no replacement after failure/unknown and no personal/preparation attempt. That POST has been consumed regardless of unchanged spend. Autonomous continuation authorizes diagnosis and repair preparation; it does not by itself turn this admitted task into an unused allowance or make another task free. A successful additional research task can use the remaining1search/1fetch allowance and is not a guaranteed no-paid operation. No replacement GO is granted here, especially while the literal no-create premise remains unproven.

Any future admission needs a separately recorded authorization/contract decision that explicitly supersedes the one-POST/no-replacement scope, preserves this failed attempt and raises cumulative user attempts from14to15. Do not silently reuse r6 or erase/reset its receipt. If the new decision depends on zero E2B create requests, first close that exact evidence gap; otherwise state and accept its actual bounded scope without claiming zero.

Before considering such a new binding: repair/test the observer's selected-harness and semantic-asset checks offline on this actual sanitized shape; include wrong-owner/revision/harness and asset missing/extra/type/array-change negatives; independently review exact new operational source; capture a new explicitly observed21-task safe baseline with linkage to the immutable old20-task archive and this failed task; preserve5checks/6receipts/spend3/3 and original historical continuity limitations. Define new total ceilings honestly (one further task would produce22tasks and cumulative user15; success alone8receipts/spend4/4). QA services are stopped, so any future startup also needs its own reviewed binding and fresh ownership/conservation/readiness checks. Earlier startup PIDs cannot be reused.

A future task still needs all original actual witness, native result, ledger, audit/UI/report and cleanup gates. Any unresolved create/cleanup/ownership uncertainty means NO-GO; no waived guard, hidden retry, replacement personal check or rebased historical success is justified by this failure.
