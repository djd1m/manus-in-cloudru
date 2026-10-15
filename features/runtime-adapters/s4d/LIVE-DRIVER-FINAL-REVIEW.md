# S4d final operational review — scoped GO for root authorization

Read the complete corrected driver, binding guard, launch verifier, no-ID audit, command audit, provision/build/start script, factory-readback script, completed binding and review package. Reviewed the native tool-binding addendum. All seven reviewed script hashes match `/tmp/manus-s4d-live-driver-review-package.json`. Bound product source is `2ceedf059cab09156962e959cee8807183fa74ac`; helper is `08be25b26c0fa5deccdb9cbcd5b6caee1f0f516b131934eded1b7781487868fe`.

No remaining concrete blocker identified within the approved bounded operational scope. L1–L6 are closed as described below. This approves the reviewed operational design for root's separate authorization; it is not a command to execute, extra-admission approval, or Hermes live acceptance. `DRIVER_REVIEW_COMPLETE=false`, `driverGo=false` and `launchEvidenceReviewed=false` remain deliberate stops for root to resolve after this review.

## Closed findings

- **L1, actual launch binding:** the provisioner captures the owned spawn arguments, minimal child environment, PID/start identity, exact env-file identity and final build manifest at launch. The verifier compares the private receipt and current build/env binding before key loading, while the driver independently checks listener PID/cwd. Next's process-title replacement is a narrowly recorded web-only exception backed by its original owned spawn arguments and process-start identity; it is not treated as evidence that argv still exposes the env path. The driver performs fresh anonymous API health/login checks and factory-policy interception before reading the approved FM key.
- **L2, cumulative accounting:** fresh-owner task/preparation baselines are explicit. Cleanup reconciles both persisted rowsets, records both acknowledgement gaps and authoritative cumulative totals, rereads final counts and fails a breached cap. Each new admission still has its preceding cumulative cap check; a failed/lost acknowledgement stops dependent admissions. Later supplements must use the reconciled totals, not acknowledged-only counters.
- **L3, explicit environment repair:** the command audit now rejects explicit export/unset/env directives and the relevant terminal context assignments, including the reported `unset TERMINAL_CWD` case. Unsupported wrapper invocation shapes fail the scoped evidence audit. This is an audit of observed wrapper/context evidence, not a claim of universal shell isolation.
- **L4, false readback propagation:** false retained predicates set a failing receipt state; the main path explicitly requires all retained checks to pass before further admission. Finally runs retained readback again, preserves original failure details and cannot turn false readback into PASS.
- **L5, exact binding:** personal, selected and cancellation snapshots are checked for V7/Hermes/M2.5/context196608/purpose/no-web/native-default output, full bound asset and the intended personal-check ID. Selected retained readback compares preparation validation ID, fingerprint and revision to the successful owned preparation, plus source/digest/entries and saved defaults.
- **L6, late resources:** the bounded cleanup loop rereads owned rows, includes newly observed SIDs on every pass, performs cleanup/direct-404 verification and then rereads durable lifecycle state. Unknown create outcomes and unconfirmed/late IDs remain blockers. Cleanup exceptions fail the receipt; no cleanup is expanded beyond the fresh owner/baseline.

## Launch evidence inspected without disclosing private data

Read only selected fields of the private launch receipt and build manifest. Verified booleans: receipt mode is 0600; receipt is READY; source/helper identities match the public binding and manifest; the private env identity field is present; minimal child environment is recorded; public build-manifest hash matches; both recorded PIDs and spawn env arguments match the binding; process-start identities are present. The manifest covers 651 files across API/shared/sandbox/DB dist and the isolated Next build. The web-only process-title exception is recorded; API has no such exception.

No private env file or approved FM key was read by this reviewer. No secret-derived digest or private receipt contents are reproduced here. Current-process/filesystem/environment comparisons and anonymous HTTP checks are enforced by the reviewed verifier/driver at execution; this source review did not execute them. The running service readiness is root/ops evidence, not a reviewer-generated live result.

## Native evidence and scope

Completed bindings use actual Hermes fields: `terminal.command`, optional terminal `workdir`, `read_file.path`, and `skill_view.name` with optional linked-file `file_path`. The primary pinned file-tool schema addendum resolves the former read-file-path uncertainty. These are expected pinned-source facts; observed CLI provenance remains literal unknown/date, not a fresh guest release/source attestation.

The no-ID evidence approach is unchanged and acceptable: actual inputs, selected-only directive/reference result content, bare-wrapper observation, unique wrapper signal and content-dependent downloaded proof remain separate facts. Missing IDs stay unpaired; no name/order/adjacency join is introduced. Explicit wrapper workdir equal to the validated directory is accepted and labelled; it is not described as proof of inherited cwd. Support-skill presence is not claimed as semantic consumption of every support file.

The staged personal probe retains exact48-byte matching. The selected private reference/download remains exact51 bytes, with immutable source and preparation binding. Native-written cancellation marker observation precedes UI interruption, durable cleanup and direct404. No additional success probe, automatic admission retry, model-output cap, provider diagnostic, main-owner mutation or TinyFish allocation is introduced.

## Execution boundary

The reviewed allowance remains at most three cumulative application FM admissions and one cumulative keyless preparation, with failed admissions counted. Root must make the separate execution decision and preserve all failure receipts. Flipping only the deliberate reviewed/root GO switches is expected; substantive driver/binding changes require corresponding review. Root's final acceptance still depends on actual receipts and confirmed cleanup; this document grants no live PASS.

Reviewer actions were read-only source/metadata inspection and writing this report. No script/test execution, credential/private-env reads, network/provider calls, service operations or product edits. Memory recall completed before this conclusion.
