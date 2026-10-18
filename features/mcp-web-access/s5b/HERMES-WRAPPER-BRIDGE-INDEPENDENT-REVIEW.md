# Independent exact-byte review: offline Hermes wrapper bridge

2026-10-18. Astra. **Scoped GO for the offline/source-equivalence bridge as a component of the proposed pre-admission composition.** No overall F2, actual guest-wrapper, signal-lifecycle, paid N2, startup or resource GO. Contract amendment and final N2 package/witness review remain separate.

Independently matched supplied hashes and read wrapper/configurator, positive/refusal tests and product-argv test. Independently reran wrapper-test.py and product-argv-test.mjs: both exit0. Output explicitly retains signal exit semantics INCONCLUSIVE and guest wrapper unexecuted. These tests run local deterministic subprocesses only, with a private temporary profile and dummy credential; no E2B/DB/FM/TinyFish or product edits. dz recall consulted.

| File | Verified SHA256 |
|---|---|
| run-agent.py | e86cdb82058c69052589f39473de05af06b0e853cf3c6cedb1880d6c4206babb |
| configure.py | c5df83e768f5e22b3685f8ceeef13af649ea05ff88fda5f8abf92ead7310640c |
| wrapper-test.py | 5a6df9efe3853777ea58b3faccf3b079a60adcc8563dd758677dfcc9b6403f75 |
| product-argv-test.mjs | c81f564e05b93c64e56ea7edf1b85bc1aa20e46f5d7d419894c0876befaf0784 |
| package.json | 5472c42a0f05b8e00beaaea45cf84310d217d039c04241abc72f42806e1bf75a |
| binding.json | e0ed9a4a47ae5aad8e7a15979da9ba61a181d942876fc67e0fab08110cb06a13 |

## Proven scope

Exact copied wrapper source executes explicit Hermes runtime selection, accepts the matching existing synthetic profile, overlays conflicting inherited HERMES_HOME from runtime-env, resolves a private fake hermes through PATH, forwards exact chat/oneshot/stream-json/bare-key argv and passes fake CLI stdout byte-for-byte. Runtime-marker fallback executes the same main branch with only the marker-file read stubbed; it does not read the real guest marker.

Negative cases actually reject unknown runtime, changed profile model identity, symlinked target, missing executable and absent profile whose unmodified configurator rejects the fake local FM base. Fixed generic error output and no fake child-result file are asserted. This is not a successful production profile-guard test for local fake credentials; the real guard remains a separately tested security boundary.

Product test invokes the actual compiled hermesArgv, with adapter source/compiled hashes checked (93ef696d…/ca6ee355…), and verifies wrapper command tail, bare selector and flags, ephemeral instruction and PATH forwarding. It reads the source-managed MCP map to confirm two includes/resources=false/prompts=false and final guard invocation. This is function execution plus source assertions, not a complete generated-profile runtime integration test. Exact observed console-script identity agrees between attempts5/6. No test claims that guest wrapper PATH actually resolved it.

## Limitations that must remain in the contract

- Signal test observes the fake child receive TERM but accepts either nominal143 or fixed-error exit1, so process-group/exit semantics are INCONCLUSIVE. Exit0 for the test suite does not change that classification. It is not evidence of guest cancellation or exact signal forwarding/cleanup success.
- Workstation Python and private executable differ from guest /usr/bin/python3 and the installed Hermes console-script/interpreter topology. Runtime fallback is stubbed. Product prompt contents, real FM credential route, actual profile guard and guest stdout/error/lifecycle are not exercised.
- Direct keyless evidence retains productLauncherExecuted=false. Actual guest wrapper execution remains pending the real N2 task-owned witness, with the same-namespace /proc/dispatch limitations identified in HERMES-N2-WRAPPER-WITNESS-PRE-REVIEW.md.
- Product-argv test statically imports the compiled module before its internal hash assertions. For this review I independently checked that module hash before execution. Final operational package must verify every executable dependency before import/launch; this test is evidence, not a safe arbitrary-code loader or deployment gate.

No material blocker for the narrow bridge claim. Combine it only with the separately reviewed composite selector result and approved amended wording, preserving both historical failed runs, sameSandbox=false and no full product-launch F2 claim. Missing or drifted runtime/profile/source/asset/credential identities still block paid consideration. The final one-task package must not use this local signal result to claim lifecycle coverage; require actual owned terminal/404 and reviewed wrapper execution witness.

Only this review note written; accepted requirements/OpenSpec, product and operational package unchanged.
