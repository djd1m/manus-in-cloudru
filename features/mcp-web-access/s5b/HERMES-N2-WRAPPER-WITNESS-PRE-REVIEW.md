# Pre-review: actual Hermes N2 wrapper witness

2026-10-18, independent Astra. **Conditionally suitable design; no live/startup/admission GO.** Final implementation, tests, source/budget binding and independent exact-byte review are still required. Read MR14 hermes-runtime-adapter.ts, sandbox-manager.ts, pinned run-agent.py and image Dockerfile. No DB/E2B/model/provider calls or product edits. dz recall consulted.

## What the source permits proving

hermesArgv writes a shell runner that execs env→/usr/bin/python3→/opt/e2b-agent/run-agent.py chat with the exact bare-key toolsets, oneshot and stream-json flags. Manager writes/chmods the runner, checks cancellation/profile/PATH, then commands.run(runner) within the original deadline (sandbox-manager.ts447–480). Wrapper validates the existing profile/runtime env and Popen forwards argv to hermes with start_new_session=True, then waits.

One bounded guest inspector can observe the wrapper and its direct native child within **its own** /proc namespace. A stable exact wrapper→CLI parent chain plus pinned on-disk scripts and manager task/SID/dispatch binding is meaningful actual-execution evidence under the trusted guest threat model. It is not the earlier invalid cross-channel native PID versus SDK PID comparison. Do not compare these PIDs to IDs emitted by native tools or SDK background handles.

Critical image detail: /usr/local/bin/hermes is a symlink to /opt/hermes/.venv/bin/hermes. The Python console-entry script executes under an interpreter; /proc/child/exe is normally Python, not the hermes script. Validate the pinned console-entry bytes/shebang, resolved interpreter and actual NUL-delimited argv shape. Check wrapper's /usr/bin/python3 resolution separately. A matcher requiring /proc/exe to equal the CLI script would create another false refusal.

Wrapper's direct child must have PPID=wrapperPID and, from start_new_session=True, child SID=PGID=childPID. Wrapper's own SID/PGID need not equal its PID; require only the expected parent relation and distinct child session/group. Do not assume a shell or env remains as an intervening parent after exec. If installed entrypoint introduces another topology, stop and reconcile it against exact source rather than accepting arbitrary ancestor chains.

## Safe observation contract

- Before and after the inspection, host verifies the same uniquely owned task, same actual sandbox identity, executing state and unchanged start/deadline/account/source selection. Use the already-qualified owned handle, never connect/create/renew or extend lifetime. Configured dispatch intent alone is not an observed manager launch; the process chain supplies the actual runtime observation, bound to the task's exclusive sandbox and known dispatch path.
- Read only bounded /proc numeric entries. Use exact NUL argv parsing; never regex-match arbitrary substring containing run-agent.py or hermes. Require exactly one matching wrapper and one exact direct CLI child. Do not inspect environ. Do not return prompt argument contents, raw cmdline, credentials or arbitrary exception text. Public executable hashes and fixed booleans/error enums are enough.
- For each candidate, read stat startticks/PPID/SID/PGID/state, then bounded cmdline/exe/public script identities, then stat again. Parse stat robustly around parenthesized comm. Reject disappearance, zombie, exec transition, PID reuse/starttick change, reparenting, mismatch or ambiguity. A second sample after a short bounded interval must preserve identity and parent topology. Stable observations are not an atomic proof against a malicious same-UID process or root; explicitly retain that limit.
- Inspect pinned regular public wrapper/console-script/interpreter identity with symlink resolution rules matching the image, ownership/mode checks and bounded reads. On-disk hashes plus argv cannot cryptographically prove those exact bytes were loaded at process birth; root-owned immutable deployment and source binding are the accepted assumption. Do not claim hostile-guest attestation.
- Prefer two samples inside one bounded SDK command to avoid cross-channel identity assumptions and extra handle churn. Declare scan-entry, per-file/aggregate-byte, output-size and sample-time caps, failclosed on excess. Inspector must not spawn/kill/ptrace native tasks, copy process memory, modify profiles or fabricate markers.

## Deadlines, fast exit and SDK lifetime

Tie witness acquisition to original admission/product deadline and the existing observer absolute cutoff. Give the inspection its own finite count and per-command remaining-time budget, explicitly included in the final package's total SDK/control accounting; do not silently consume or expand AP-1's audit81-handle limit. One command with two short samples is preferable; bounded retry while the same task is still executing may be allowed only if explicitly counted and cannot create a replacement task.

The actual N2 may exit before either/both samples. Then the witness is UNOBSERVED/INCONCLUSIVE, not negative proof that wrapper was bypassed, and not permission to resubmit/restart/extend the task. Capture early alongside audit acquisition, with explicit concurrency bounds and no competing high-volume polling. If command times out, do not accept a late result; reconcile the observer process under owned cleanup without treating logical SDK timeout as physical cancellation. Preserve existing owned API/UI observers on unresolved task/SID cleanup and require final direct404.

## Minimum offline negative tests

1. Valid pinned wrapper with interpreter/console-script child and two stable samples; symlink-resolved executable accepted only under the exact image rules.
2. Direct CLI alone, decoy argv containing wrapper text, wrong selector/format/oneshot, wrong entry script/interpreter, missing wrapper or unrelated parent all fail.
3. Duplicate wrappers/children, reparenting, wrong child session/group, PID reuse, changed startticks/exec between reads, zombie/disappearing/fast-completed child all fail or report explicit inconclusive; never select the first candidate arbitrarily.
4. Malformed/truncated NUL cmdline/stat, comm containing spaces/parentheses, permission denial, symlink/script drift, scan/byte/time caps and post-cutoff result all failclosed with safe enums.
5. Sentinel prompt/key/URL/env strings placed in mocked proc inputs never reach stdout/receipt/error logs. No environ reads; only known public file hashes emitted.
6. Host task/SID/source/deadline/state drift between observations rejects evidence; wrong/expired handle cannot renew/connect/create. SDK delay/timeout cannot extend deadline or launch later work; no extra POST/check/provider call.
7. Integrate with exact final paid driver: witness missing cannot pass product-wrapper acceptance, audit/poll budgets remain fixed, UI/report/native/ledger/cleanup criteria remain independent and mandatory.

Blockers before execution: no frozen inspector or tests yet; precise finite scan/time/SDK accounting not yet fixed; actual image entrypoint/interpreter shape must be bound; dispatch/task ownership evidence must be defined without falsely claiming absent manager telemetry. These are package completion gates, not a reason for another exploratory E2B. The design does not grant live GO or weaken N2 requirements.
