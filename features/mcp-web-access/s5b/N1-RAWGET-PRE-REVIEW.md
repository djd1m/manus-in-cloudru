# Independent N1 raw-GET observer pre-review

**SCOPED GO for one separately authorized keyless qualification; binding remains go=false.** Exact script `/tmp/manus-s5b-n1-rawget-probe.mjs` SHA-256 `61f06e7ceed3f251e9988a8c0802f81385627d92729334f2e96426fc16653f34` matches package/binding. No substantive defect found in the specified operational scope. No probe, resource/network/model/provider call or test was executed by this reviewer. Only this report was written; repository AGENTS/code-critic and memory recall applied.

## Exact SDK/source check

Actual Library E2B2.46.1 CJS dist hash was recomputed as `98c6496482446078959f4bc781ccccf31bcba8dd8ba38c75b827d709f0837bcb`. Its protected constructor initializes local connection config, transports and Filesystem/Commands/Pty/Git objects; it contains no create/connect/control request. The request operations occur when methods are later invoked. getInfo's projection omits envdAccessToken, explaining the raw GET requirement.

Both explicit apiUrl and sandboxUrl are checked as loopback HTTP URLs with no userinfo/path/query/hash. Constructor getSandboxUrl/getSandboxDirectUrl prefers explicit sandboxUrl over returned domain, so unvalidated detail.domain cannot redirect the handle away from the configured loopback endpoint. The known SID is supplied to SDK routing headers. No logger is passed. Constructor use is an internal pinned-SDK operational dependency, not a stable public API guarantee.

Correction to the earlier admission review: passing timeoutMs1000 to connect definitely submits a lifecycle timeout in a control POST; it was not established that the deployed server shortens an already-running sandbox. The prior shortening claim was too strong. This qualifier avoids that uncertainty by never invoking connect or a timeout-update API and comparing observed absolute endAt before/after. Exact deployed GET token availability remains unproved until the run; missing data fails closed without fallback.

## Ownership, token and marker

One create uses the qualified selector,90-second TTL, empty env, deny-all egress/no public traffic and random run metadata. Raw GET accepts only the retained owned SID, expected template, running state, matching run metadata, envdVersion, nonempty token and a sufficiently future endAt. The second GET checks original startedAt when present and exact unchanged endAt. This is selected server-observation identity, not full-image attestation.

GET body is streamed under64KiB and an8-second fetch signal; only safe booleans/IDs/PID/endAt are persisted. The complete detail and envd token remain in memory with no token hash or raw-body logging. Exceptions are recorded by class only. No config values, environment dump, FM key or provider key is exposed.

The original handle launches a fixed sleep300 and exclusively writes a unique0600 marker. The constructed handle reads that exact path, then runs fixed Python observation with shell-quoted generated arguments only. It checks marker identity, PID start ticks, non-zombie state and sleep executable; it does not accept arbitrary file/command input or read a secret path. The300-second child cannot outlive a confirmed sandbox deletion; creation TTL is90seconds.

## Limits and cleanup

Exactly one Sandbox.create exists; the second handle represents the same SID and creates no resource. No connect fallback/retry/install/build/template/provider/model operation appears. Host180seconds is cooperative; root owns the external watchdog. Guest outputs use post-return acceptance caps; no RSS/pre-buffer guarantee is claimed.

Known and late-owned handle paths retain idempotent cleanup through the original handle: SDK kill, direct DELETE and mandatory GET404. Missing404 overwrites PASS with FAIL_OWNED_CLEANUP_UNKNOWN. An unresolved create produces FAIL_UNKNOWN_CREATE_OUTCOME and no blind deletion. Marker or raw-detail failure is inside the same cleanup-protected try/finally. The root-owned watchdog/readback remains required for process interruption outside cooperative completion.

A successful future receipt qualifies the same-SID GET/constructor/file/process observer mechanism only. It does not establish a model-driven native hold, user interruption, OpenCode/Codex/Hermes N1 acceptance, capability revocation, TASK-9 protocol evidence or personal/FM readiness. Those remain separate bounded operations after their own source/ops gates.
