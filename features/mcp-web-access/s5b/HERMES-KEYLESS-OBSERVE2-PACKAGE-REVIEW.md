# Independent keyless full-CLI observability revision2 review

2026-10-18, GPT-6 Astra. **SCOPED GO for root's single bounded second keyless direct-CLI attempt through watchdog2, after binding the reviewed bytes and actual watchdog invocation. No automatic retry thereafter, paid/app admission, complete product-launch F2 or release GO.** The second resource is justified by a concrete repaired diagnostic gap, not by an assumed product fix. No tests, process, DB/API, sandbox, model/provider or external operation executed by reviewer; local file/source/hash inspection and this report only.

## Frozen identities and preserved first attempt

Package roots `/tmp/manus-s5b-hermes-fullcli-observe2` and `/tmp/manus-s5b-hermes-fullcli-watchdog2` independently observed0700. Both execution GO flagsfalse; driver externalWatchdogConfirmed=false; SID/PIDsnull; both new live receipts absent. Original driver9f3cfc… and original receipt remain at their prior paths; receipt still records FAIL_CONTROL_INCONCLUSIVE and cleanup404. Its current SHA256 is3125ca2c6a4ecdb6e1cd77209cde79f126c72b39347210864dd3337dff17568f. The original failure is not rewritten with fabricated newly available diagnostics.

| Revision2 artifact | SHA256 |
| --- | --- |
| qualify-full-cli.mjs | cc1f24d08d4f7bf12f593b474178dfe116d32fc838ebfef62f5c434db6cb66c6 |
| control-diagnostic.cjs | acd502a8422326c629f8ed0c7ffa4baadecfd84c7854947e7814f12f5c8f02b8 |
| guest-output.cjs | ca004bacb742e6a2baca5f9c4a1bb64e506ecb6d172fc6f264f1e3901c9b84a5 |
| fake_model.py | 0cb03b481488ff29b18ad9e3978d5aa270f61db7aa0478f4272323e439aa0d84 |
| package.json | 93be9a39f140fc5a86de2d535e1f9eb000ed7134a42f16d0577334f1451dbb3b |
| binding.json | 53cddc158805b60d62a88271d177ef8fdcdc90e24c000f30f9c1a3eb9238a225 |
| offline-tests.json | 460b3c578c8072b6829d5b840b7d4a54f48b3f81ccaaba80a10df8373230a079 |
| REVIEW.md | ba4b1eefb763370c0a21234c756a7b62e58b6ca4268874992e052eb2f0466207 |
| watchdog2/watchdog.py | 02cfaccdbd6844fbfb879ac94337aa23953ca9b4f0fe8a9bc9712646754f8829 |
| watchdog2/package.json | bbe59098355d906ae18597685b8d33ec69758daaa60b77310e4d78f164f53032 |

Actual hashes match supplied and cross-package references. Driver productSourceCommit7a5687, Hermes digest91452d6d…, compiled/source hash maps, selector/asset and all limits equal the first reviewed package. Guest harness/metadata/audit discovery, stdout parser oracle, qualification oracle, late-create, binding contract and corrected relay-lifetime helper bytes are unchanged. Watchdog source diff changes only its package/driver-root paths; it binds revision2 driver and package hashes.

## Observability repair is causal and fail-closed

runControl now creates/pushes/saves a bounded controlRecord before audit discovery/guest execution; accepted=false and audit=not_observed. Stage is saved at guest_command, guest_json, decode, classify, common_guard, audit_readback and control_specific. observeGuest persists safe returned fields before decode; observeStreams persists parser/model/host counters before the common guard. Common/specific violation lists are fixed constants and saved **before** failure. Catch calls markFailure, keeps accepted=false, saves and rethrows. Only after both unchanged specific predicates pass does accepted become true.

The previous generic guard's meaning is preserved by exported commonViolations; it additionally refuses malformed timeout/overflow flags explicitly. Specific old/new expectations retain zero old managed catalog/callbacks and incomplete audit versus exact green two callbacks/complete audit/structured terminal. A failed old run throws through main after cleanup; sequential `await runControl(old); await runControl(new)` never begins green. In-progress records do not satisfy the unchanged qualification oracle requiring two accepted controls plus known create/cleanup404.

Fake-model protocol/body-key set/state transitions/response shapes are unchanged. fixed_failure_code keeps only static codes from the existing closed FixtureError set, otherwise UnexpectedFixtureError; first failure is retained. GET and unsupported methods get fixed endpoint/method codes. This does not accept previously rejected request shapes or expose arbitrary exception.args/message. Source-schema analysis correctly says runtime provider/client serialization could add fields but no actual first-run request was captured; no speculative permissiveness is introduced.

## Sanitized output and tests

Serializer constructs fields explicitly, never spreads guest result/model/native payload. Numbers are finite safe integers in bounded ranges or null with fixed shape-failure names; booleans are validated or null; controls/stages/status/parser terminal are enums; error/fixture codes and native tool names are closed allowlists. Foreign tool names become counts, not strings. Raw prompt/headers/body/Base64/key/URL/arbitrary exception text are not persisted. Audit summary remains bounded state/count/hash of nonsecret audit evidence; raw streams stay memory-only and every actual stdout record still reaches the unchanged production parser. Decoder semantics are unchanged after extraction into guest-output.cjs.

Read actual control-diagnostic.test.cjs: it calls the exported helpers used by driver, verifies accepted=false first snapshot, positive old/new controls, every common refusal branch, static fixture categories, malformed counts/stage/scope/timeout/overflow, old/new specific failures, decoder/classifier failure stages and arbitrary-error fallback. Sentinel appears in raw prompt/header/key/Base64/URL-bearing fields and is asserted absent from all recorded snapshots. The sequencing test is a simplified simulation and driver-order checks are static; neither is represented as an actual E2B run. The live control-flow ordering was separately inspected.

fake-model-diagnostic-test.py exercises actual loopback HTTP handler with synthetic POST unknown-field, GET and PUT, asserting fixed code/sentinel non-disclosure; other tests retain prior state-machine/streaming/profile/cleanup cases. Frozen receipts report PASS; reviewer did not run them. They establish observability and known synthetic shapes, not the deleted first run's actual request or future real CLI compatibility.

## Unchanged resource and cleanup boundaries

Exactly one create promise in this revision; same guestTTL120s, host180s/work100s/cleanup reserve30s; old/new sequential≤30s controls;6fake-model requests/control/12total; raw streams≤256KiB each; deny-all external guest egress/publicfalse; zero app or real FM/TinyFish/provider calls. New modules are hash-checked before dynamic import. Corrected relay uses shared workCutoff with independent12s startup wait; no recurrence of the lifetime bug. Owned relay port closure/revoke, late-known create cleanup, SDK kill/DELETE/directGET404 and unknown-outcome rejection remain intact.

Watchdog2 remains a separate Python process with deadline before fixed Node child launch,175s total/TERM around171s then bounded KILL of only direct live PGID==PID. Minimal strict-TLS env and no raw streams/credentials forwarded. Its exit0 remains process completion only, child404 remains a claim, and readbackRequired=true requires root independent owned-control cleanup verification. No normal-exit or timeout path fabricates404. Root must invoke through watchdog2 after enabling its package/env GO and matching driver GO/watchdog binding; do not invoke Node directly under a merely asserted watchdog flag.

## Why one second keyless attempt is justified, and its stopping boundary

First resource proved selected image/source/workspace and returned a guest-control result, but discarded exactly the fields needed to identify a failed common predicate. Offline pinned-source/schema analysis did not identify a concrete unsupported request, and exact CLI is unavailable locally. Revision2 fixes that gap without changing model protocol or product, so one fresh instrumented keyless attempt can supply diagnostic information unavailable from the deleted sandbox. It must remain an independently reviewed new attempt with the original failure retained—not a blind rerun of the same unobservable code.

If old control fails again, stop after its sanitized evidence and cleanup; no green, third attempt, broader model protocol, extra sandbox or paid task is implicitly permitted. Unknown create/cleanup blocks qualification and requires root reconciliation without replacement. Any actually observed request incompatibility gets offline source-grounded reproduction before another plan. A successful red/green is still direct-CLI evidence: productLauncherExecuted=false and HERMES-DIRECT-CLI-SOURCE-EQUIVALENCE-BRIDGE-PLAN.md limitations remain. No complete product F2 or paid Hermes N2 inference from a future diagnostic status alone.

No material blocking issue found in this exact observability/watchdog revision. Root may bind the stated single second keyless operation; existing3N1/Codex/OpenCodeN2, QA20/5/6/spend3/3 and app admission ceiling remain unaffected by this review. Actual outcome needs independent assessment afterward.
