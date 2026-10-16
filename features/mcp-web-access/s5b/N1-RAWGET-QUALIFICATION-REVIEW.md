# Independent N1 raw-GET qualification evidence review

**SCOPED GO: use the qualified same-SID GET/constructor observer mechanism in a separately reviewed bounded task observer.** No material inconsistency found. This is not native N1/N2, FM/model or paid-admission acceptance. No resource/network/provider/model call or test was executed by this reviewer. Only this report was written; AGENTS/code-critic and memory recall applied.

## Exact artifact verification

Public `docs/evidence/s5b-n1-rawget-qualification.json` and private `/tmp/manus-s5b-n1-rawget/receipt.json` independently hash to `6f0956028c603a1dfbaf22b37e5d0d928581abf8d77b51acba7bc59e28af82e4`, so the public copy is exact. Script remains the reviewed `61f06e7ceed3f251e9988a8c0802f81385627d92729334f2e96426fc16653f34`; execution binding is go=true with that hash and the accepted selector/asset/SDK bindings. The watchdog reports normal exit0 in0.98seconds, consistent with the shorter recorded probe interval.

Receipt status KEYLESS_RAWGET_CONSTRUCTOR_OBSERVER_PASS identifies one known owned sandbox iyq6isjlfpjjxv0soo7hg. It records the same running SID/template/run metadata, an envd token present, successful read of the unique marker through the second local SDK handle, and a successful fixed same-PID/start-tick/non-zombie/sleep-executable observation. endAtUnchanged=true corresponds to the reviewed code's exact before/after comparison; only the before endAt is persisted, so the after value is verified by the scripted assertion, not independently reconstructible from two stored timestamps.

Cleanup records SDK kill completed, DELETE404, GET404, cleanupConfirmed=true and unresolvedCreateOutcome=false. No raw GET response, token, credential value or derived token hash appears in the receipt. Stored identifiers, PID, timestamps and artifact/source hashes are appropriate to the scoped evidence.

## Source-backed interpretation

The exact E2B2.46.1 dist98c6496482446078959f4bc781ccccf31bcba8dd8ba38c75b827d709f0837bcb was inspected in the prior independent pre-review. Its constructor makes local objects/transports, with no connect/create control request. Explicit loopback sandboxUrl takes precedence over response domain; the owned SID is sent in routing headers. getInfo strips the token, while this deployed raw GET actually supplied it for this running sandbox.

Thus this run demonstrates a second usable local handle to the same guest, without creating another sandbox or calling lifecycle connect/setTimeout, with unchanged observed endAt. The observed hold was deliberately launched by the original operational handle; it was not a native model-created command. No Docker access, new image/template/VM, provider operation or FM call was involved.

## Conditions for future task use

Adapt identity checks to the actual app-owned task: validate retained QA user/task ownership, task.sandboxId, selected runtime/template and the real creation metadata supported by that source. Do not copy the probe-only s5b_n1_run_id requirement into app observation or invent an equivalent field. Keep exact pinned SDK/endpoint binding, running-state/remaining-time checks, token-in-memory-only discipline and no connect fallback. Missing token or conflicting ownership fails closed.

Observe the native-created marker and actual hold using the applicable command/PID/start identity; do not substitute this synthetic sleep qualification for a future native agent hold. Respect min(marker120second ceiling, actual task deadline), preserve that deadline, then use actual UI interrupt and prove terminal state/revocation/owned GET404 under the runbook. Runtime-specific metadata and process identity still need source-grounded checks in the final observer.

This mechanism removes reliance on OpenCode emitting a tool-start event for an ongoing command. It does not establish that OpenCode (or Codex/Hermes) has performed a successful cancellation, nor that TASK-9 audit/catalogue evidence is accepted. Those source/ops gates remain separate and paid admissions remain closed. Existing failed attempts/receipts are retained.
