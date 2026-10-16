# Independent foreground cancellation continuation source review

**Startup SCOPED GO; driver NO-GO pending two narrow receipt corrections below.** Exact frozen startup `2eb88e2b70efa7a314b1e9f75d5a00809f7750d49d719e5858bdcf82cfded418`; driver `7e8fc825a52f8e257e55d9211aac729884dbdfe5404d1a918d4a4e1fd6386a2a`. Hashes recomputed, binding matches, both flags false/source/PIDs null. Complete diff against prior recovery plus affected full observer/admission/cleanup/conservation context was read. No script/service/test/DB/network/cloud/model/provider execution; only this report was written. AGENTS/code-critic and memory recall applied.

## Required narrow corrections

1. **MEDIUM — false native-pair claim in the new foreground oracle.** markerCommandObserved sets markerNativePairClaim=true whenever the started call has an ID, but the new acceptance path explicitly requires the matching result to be absent. It then persists that flag in the marker step. An ID-bearing started call is not an observed call/result pair. Keep markerNativeIdPresent as observed, and set the pair claim false (or remove it); preserve the separate result-absence evidence. Do not synthesize IDs or weaken the no-completed-result predicate.

2. **MEDIUM — unbounded diagnostic class on non-exit error path.** The foregroundObserver callback persists error?.name directly when runFixedHoldObserver throws a non-CommandExitError. The request required fixed-class-only diagnostics, while safeHoldObserverDiagnostic correctly allowlists the successful/exit-error projection. Route the thrown-error path through a fixed allowlist/fallback too; do not persist arbitrary name/message/stack. Exact pinned SDK dependency does not make every rejection necessarily one of its known classes. No secret exposure was observed because no execution occurred.

No further substantive delta defect found. Neither finding calls for new product code, resources or framework. Rehash and focused re-review of these corrections is sufficient before driver GO.

## Foreground causal behavior

MAKE_MARKER now uses its own Python PID/start ticks, exclusive0600 pending marker, fsync/close then publication before sleeping300 in the same process. No detached child/Popen/background shell is introduced by this command. Marker observer verifies same owned marker/PID/start ticks, nonterminal process state and Python executable, with safe stage/errno/boolean diagnostics. It avoids asserting the cause of the earlier vanished/unreadable child.

Native provenance checks require the same task's expected terminal tool input containing unique marker/token and time.sleep300. Codex/Hermes require a started event; OpenCode permits absent started emission and reports that absence, relying on independent same-task owned marker/live-process observation under the explicitly trusted diagnostic scope. Result absence means absence in observed events, not proof no client ever produced an unexported result. When a result corresponding to the detected call is observed before interrupt, the case fails. The package does not claim malicious same-UID attestation or exact native pairing for unpaired events.

CommandExitError is normalized from the exact SDK class; bounded JSON diagnostics and byte counts are retained, not raw stdout/stderr. throughOwnedHandle now records the safe observation before subsequent GET identity/deadline checks, including failure, and preserves the no-connect rawGET route. The post-operation GET still checks same SID/start/endAt. The non-exit error projection is the exception addressed above.

UI navigation precedes live process sampling. The final same-task executing/native-result checks and actual UI request dispatch are bounded by2seconds from before the proc sample and the earlier120second/product cutoff. Terminal interrupted, cleanupconfirmed, direct404 and2second no-late-completion observation remain required. Source-pinned manager→relay.stop→host.revoke is labeled a reviewed path, with capabilityRevocationDirectlyObserved=false; sandbox absence is separate observed evidence. No direct revoke callback is fabricated. Manager/relay source hashes were rechecked.

## Startup, history and budgets

Startup verifies the three immutable previous attempts, their admission totals, confirmed owned group shutdown, prior sandbox404 and fresh historical SID404. It binds accepted6ae source and existing9Ggu Next build, reuses private env with strictTLS and correct QA precedence, does no rebuild/migration/seed and starts only new owned API/UI groups. Current baseline is8tasks/5checks, including failed Hermes and failed Codex cancellation, with exact old receipt1/1 spend and same account/revision caps4/4. Original/history/settings/defaults/FM/migrations/main checks and all-schema reconciliation exclusions remain, followed by post-start readback.

All personal-check dispatch code is removed. Current readiness for Codex/OpenCode/Hermes is read without new checks or enabling mutations. Six local user attempts plus the prior failed cancellation produce the explicit cumulative7 ceiling; personal4/preparation0 remain. Attempt records precede POST, uncertain admissions reconcile without retry, and provider allowance remains only+3search/+3URL. Serial remaining tasks and unchanged task-local N2/audit/browser/provider assertions retain fail-stop semantics.

Final conservation requires all4settings unchanged, zero local personal attempts/checks, preserved8task/5check baseline and only owned new rows. Full success expects14tasks/5checks/8receipts/spend4/4; early-stop receipts/charges remain and can correctly fail acceptance rather than be erased. Owned cleanup and retaining API on unresolved task cleanup remain inherited. Previous failures are not relabelled accepted.

This verdict is static source readiness only. Exact script execution, actual foreground native lifetime, UI cancellation and remaining paid native slices remain unproved. Root may bind/start the independently accepted startup stage, but should not enable this driver until its two diagnostic/evidence fields are corrected and re-reviewed.
