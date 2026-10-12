# S4a initial API/DB review

Snapshot `7b781bac-19da-527f-a8ee-fea5339c6e06`, applied over259483e in `/tmp/cloudru-manus-s4a-review`, tracked diff and untracked additions inspected. **NO-GO for acceptance.** API/DB/auth/generation/launch/internal-task scope; runner/parser and UI receive separate reviews. No tests, product edits or provider calls by reviewer.

## God-object growth (BLOCKING)

No new over-limit application module found. Existing large task endpoint suite changes its existing assertions rather than adding a new feature block there.

## Security violations (BLOCKING / HIGH)

**A1 / HIGH — Reading status resurrects a revoked personal PASS.** `apps/api/src/services/runtime-admission.ts` settlePersonalCheck (approximately107–124) unconditionally recomputes check.status from the original probe Task. Both GET runtime-settings and GET runtime-validations/:id call it (`routes/personal-runtime.ts:33–37,92–102`). After invalidateCurrentCredentialCheck records a precise current-key failure, a subsequent GET sees that old probe task still completed/cleanupconfirmed and changes failed back to succeeded. New launches become permitted without a fresh check; checkedAt also advances on every status read despite no new probe. Keep explicit invalidation authoritative, settle execution outcome only through allowed transitions, preserve genuine check time, and allow cleanup-only recovery without erasing authentication invalidation. Test invalidate→GET/poll→authorize remains refused, while a genuinely new successful attempt can recover.

**A2 / HIGH — Readiness has no current runtime configuration identity comparison.** `runtime-admission.ts:requirePersonalReady/startPersonalCheck/authorizeRuntimeLaunch`, `routes/personal-runtime.ts:status/dto`, and PersonalRuntimeValidation migration store/check generation, model and settingsVersion only. No check binds readiness to current operator asset/config fingerprint, parser/adapter version or model metadata version. Updating the operator asset revision/tag/CLI/helper or runtime metadata leaves the old check ready; authorizeRuntimeLaunch then attaches the new asset to a task using a PASS obtained on the old one. Checking that the new asset exists and matches its own template is not comparing it with the validated asset. Bind a canonical nonsecret identity to the check and compare it consistently for DTO/default/task authorization; the existing probe task snapshot can supply provenance if used safely. Test old PASS after each relevant config/version change refuses without a new provider call, while label/default-only changes retain it.

Owner/auth boundaries otherwise look connected: shared owner lock encloses current FM row/decryption/task creation; no network call occurs there. Normal list/detail/artifact/delete/interrupt/message/cleanup and WebSocket routes check internal purpose, while public task payload cannot reach trusted probe creation. Shared admission now checks both preparation and internal-check resources, including unresolved cleanup.

## Architectural concerns (HIGH / MEDIUM)

**A3 / MEDIUM — Credential replacement generation deviates from the approved contract.** `services/fm-settings.ts:35–45` decrypts the existing key and compares plaintext to preserve generation when a supplied key matches. The approved brief explicitly makes every supplied replacement rotate generation without key comparison; only an unchanged model-only request is a no-op. The DB test instead asserts this contrary behavior. Restore the agreed replacement semantics and test same supplied key rotates, no-key/same-model preserves, model change and delete/recreate rotate; retain existing encryption/AAD. This is contract drift, not a claim that the comparison itself leaks plaintext.

**A4 / MEDIUM — Historical/superseded check progress can stay pending forever.** settlePersonalCheck returns before updating the check when settings generation/version changes, runtime is disabled or latestCheckId moves. FM put/delete do not mark pending checks stale/cancelled. A check started under generation A that finishes after a key replacement can therefore have a completed/cleaned internal Task but its owned GET continues reporting pending indefinitely. Separate safe historical operation outcome from current readiness CAS: expose terminal/stale outcome without touching the newer latest pointer or restoring eligibility. Test key change/disable/recheck while a check is running, and ensure reload shows an honest terminal or stale result with actual cleanup.

## Anti-pattern violations

No separate additional finding. Avoid curing the state issues with another lifecycle runner; the chosen internal Task reuse remains sufficient.

## Type / contract issues

**A5 withdrawn as a blocking persistence finding after exact contract recheck.** `04_domain_model.md` limits the personal-validation DTO/result to digest/status/category and explicitly reuses internal Task artifacts/lifecycle. `05_architecture.md` does not prohibit retaining hidden internal task artifacts/events or require in-memory-only storage. The earlier review incorrectly promoted a planner coordination message into an accepted storage prohibition. Existing purpose-filtered routes and SDK credential redaction preserve the intended boundary; no new purpose-specific persistence policy is required by this review.

Nonblocking contract detail: the planned safe probe digest is absent from the current personal-validation DTO/result. Exact artifact bytes are already checked by the manager and retained behind internal-task access controls, so this is not a demonstrated readiness or owner-isolation defect. The coder may expose/store a derived safe digest/size in the intended DTO, or root may clarify that status-only suffices for this slice; it must not expose raw probe/provider content.

## Edge-case sweep

Exact latest-check CAS does protect B from A callbacks when IDs differ, but A1 shows the same current revoked check can still be revived. Cleanup-failed completed probe can legitimately become ready after a successful cleanup retry; distinguish that from credential invalidation instead of treating every failed row identically. Default changes currently update RuntimePreference.version and defaultHarnessId without changing readiness settingsVersion, as planned. Historical v1–v3 task visibility remains; canonical v4 plan handling is reviewed with the runner reviewer.

## Test quality

New real-DB launch tests meaningfully prove captured credential remains unchanged after a later settings write and owner transaction ends before network creation. Real-app negative tests cover unauthenticated access, purpose spoofing and foreign lookup; HTTP boundary fixtures are additional coverage, not substitutes. The readiness fixtures directly create successful checks without any asset identity, which hides A2; the invalidation test stops before the GET that triggers A1. Add the concrete regressions above and shared admission/default-preserves-PASS cases before claiming the required contract covered. The same-key generation test must stop certifying A3's divergent behavior.

## Process / done-ness gaps

Initial snapshot is still under Autopilot validation; this report does not assume final delivery was claimed. Runtime-admission combines the planned small services but remains a focused sub-700-line module; filename consolidation is not itself a defect. Refresh final target/gate evidence for actual names. Final DB/API/browser, mandatory S3 regression, runner/parser review and root real Claude check→task/artifact/cleanup remain required.

## Production safety

Additive generation migration preserves saved model/key and seeds unchecked settings. No provider request is triggered by migration. Application readiness after rollout must reflect actual successful personal checks and current asset identity, not seeded test rows. No additional runtimes, S5, image attestation, TTL or new service is demanded by this review.

## Suggestions only (LOW)

None.

## Skipped checks

No test/typecheck/build/browser/live commands; root owns execution. Runner/native parser and UI reviews are separate. Reviewer changed only this report in the main repository, outside the product checkout.


## Scope correction after root contract audit

A1–A4 remain the concrete findings. A5's storage-policy demand is withdrawn as explained above; missing safe proof metadata is a narrow nonblocking DTO alignment point, not a reason for a new persistence policy. Root reports two initial DB failures were test CORS/environment mismatch and six older S3 fixtures use a now-unknown placeholder model; these execution observations are root-owned and must be resolved without treating environment errors as product defects or weakening unknown-model refusal. No source/test changes by reviewer.
