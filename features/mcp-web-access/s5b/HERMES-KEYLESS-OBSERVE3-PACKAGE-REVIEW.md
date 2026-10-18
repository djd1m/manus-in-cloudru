# Independent review: keyless request-journal revision 3

Date: 2026-10-18. Reviewer: independent Astra. **Scoped GO for root to prepare and execute exactly one third keyless diagnostic through watchdog3**, after explicit execution binding. No automatic fourth attempt; no paid/application admission or native acceptance GO. Direct CLI remains partial F2 because the product run-agent.py wrapper is not executed.

This review read source, diffs, manifests and existing offline-test receipts; it did not execute tests, a driver, sandbox, model or provider. `dz recall` was consulted. No product or operational package was changed.

## Exact reviewed bytes

Both new roots have mode0700; both execution receipts are absent. Package/binding GO and externalWatchdogConfirmed remain false; owned SID/PIDs are null. All 26 named local file hashes in the driver manifest matched independent SHA256 computation.

| File | SHA256 |
|---|---|
| observe3/qualify-full-cli.mjs | 461e721644ed76bad8a784bae931a37e6574ebc3c126798e5d2aa87019597634 |
| observe3/fake_model.py | 9636d1c7858abad030ccc9ed78c419f4d40303b537ba525bd368a2f5961bf382 |
| observe3/control-diagnostic.cjs | 6e416f9eed3717cfa0f2765140ee56bb561877a4bb49cbb0bda31f8d992e081a |
| observe3/package.json | e087705a31c62826d1bd6790e6d9daf67f2b8af23d87811dd757a911568d2cc4 |
| observe3/binding.json | 03adf7dd657727e50926c7984a0f5e9271fc85f771f39d1fee9eb18f50e31cbd |
| observe3/offline-tests.json | 81a7c92a473df1a0530952e83817f074be337cb4c91bd90cea73abbf294a5bba |
| observe3/REVIEW.md | 803a9f1ef740aa261272ef1688d5a8c27218a0d8025ce09d5280d371dbdc8d53 |
| watchdog3/watchdog.py | 2c39a0fb3c35ab19056cb093d2ec18dba2efde1ab33d7c7975bd2973004a9a9b |
| watchdog3/package.json | a7b54a7b11aeae8266ca2baf9c474fe1202e58d874ac2befc1a1e7fc99eec027 |

The first receipt hashes to3125ca2c6a4ecdb6e1cd77209cde79f126c72b39347210864dd3337dff17568f, matching the previous independent review. The second currently hashes to5dcaa639c43ac4914286e749b551510492be4ca72dd6049e1c6e7689317994ac. Both remain at their original paths; revision3 writes only its new receipt paths. The second historical hash was not recorded in this reviewer's earlier report, so byte preservation relative to that earlier instant is parent-attested rather than independently reconstructed. Neither failed historical run is relabelled successful.

## Journal and fail-closed behavior

fake_model.py separates total HTTP observations (saturated at17) from requests entering decide (existing≤6 request guard). begin_http records at most16 ordinal events. Only closed method/path-class/stage enums, booleans and static rejection codes are serialized. Query presence is a boolean; query contents and raw paths never enter the journal. Unknown exception text is reduced to UnexpectedFixtureError. First failure remains latched, and a bounded laterFailureCodes list now preserves subsequent failures.

The POST acceptance condition remains exact `/v1/chat/completions`. GET, unsupported methods, query-bearing POST, trailing slash, encoded alternative and wrong endpoint remain rejected. No model request schema or state-machine acceptance was widened. Journal overflow marks failure; the host also refuses overflow, malformed item shapes, inconsistent counts and invalid enums. Overflow does not promise immediate TCP shutdown: it prevents qualification and bounds retained observations, while existing execution deadlines still bound the process.

control-diagnostic.cjs reconstructs the safe journal with an explicit property allowlist instead of copying raw guest objects. The driver passes this sanitized record into commonViolations. Safe accepted=false observations are persisted before the guard; failure is retained and rethrown. The unchanged sequential old/new awaits prevent green execution when old control fails. Unknown raw fields, request/header/body/prompt/key/base64/URL text are not copied into the receipt.

## Offline evidence and limits

Read the actual fake-model-diagnostic-test.py and control-diagnostic.test.cjs assertions. The local HTTP test sends GET models-with-query followed by a correct chat POST with wrong model; it asserts ordinal order, both stage transitions, decisionEntered, totalHTTP2 versus decide1, first UnexpectedEndpoint and later RequestModelMismatch. This is a synthetic reproduction of the masking mechanism, not a claim about attempt2's unknown ordering or secondary error.

Tests also cover a valid exact chat POST, rejected route variants and methods,17-request journal overflow, sentinel non-disclosure, unknown codes/shapes, host refusal and pre-acceptance snapshots. The recorded offline receipt reports PASS; this reviewer inspected the tests but did not rerun them. Driver order/cleanup checks are static checks, and the small simulated green-suppression test is not a live full-CLI test. The unchanged source sequence supplies the corresponding causal control-flow check.

## Resource and cleanup invariants

Compared revision2 executable changes: driver changes only the fixed root and passing the safe record to the stricter common guard; watchdog changes only its two fixed roots. Guest harness/profile, output decoder, stdout oracle, relay lifetime, late-create and qualification logic remain unchanged. Pinned product7a5687, Hermes commit818c13b, selected asset/build, compiled relay/server/parser/SDK bindings and old/new selector strings remain fixed.

One create promise; TTL120s; host180s; work min(create+100s, host−30s); two serial CLI controls≤30s; six fake-model decisions/control; bounded streams; no public or external guest egress. Relay retains the shared work cutoff and separate12s startup wait. Existing owned-port closure, revoke, late-create cleanup, SDK kill/DELETE/GET404 and UNKNOWN handling are retained.

Watchdog remains an external Python parent with deadline175s recorded before one hash-checked Node child, owned process group checks, finite TERM/KILL reserve, strict TLS and minimal child environment. Driver and package hashes plus explicit GO/watchdog bindings are checked; existing receipts prohibit replay. Child exit0 is not qualification or independent cleanup proof. Root must independently read back the owned SID and preserve UNKNOWN if creation/cleanup cannot be established.

## Decision boundary

The third attempt is justified by a specific remaining observability defect: attempt2's first-error latch concealed the later failure despite evidence that a correct chat POST entered decide. Revision3 repairs that gap without pretending the endpoint cause is already known or relaxing acceptance. Root must bind the exact reviewed driver/package to watchdog3 and keep the two older failure receipts. Any further attempt requires analysis and a new bounded review; this GO does not authorize it.

Retained paid QA remains20tasks/5checks/6completed receipts, spend3/3 with caps4/4. All accepted N1 and Codex/OpenCode N2 evidence is preserved; Hermes N2 is not accepted. This keyless direct-CLI experiment neither consumes the remaining paid pair nor closes wrapper-equivalent F2 or release acceptance.
