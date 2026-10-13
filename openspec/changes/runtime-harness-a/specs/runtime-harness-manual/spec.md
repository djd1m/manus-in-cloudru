# Runtime harness manual — S1 tested behavior

This contract covers Autopilot commit `7b42229` integrated as `8ff8c93`, with independent Astra final-delta review PASS and local DB/browser/type checks. The dedicated live UI receipt proves manual Claude/M2.5 instruction-to-artifact behavior on the preceding runtime-equivalent snapshot `96d89f96`. Final deletion/CORS/retry/test changes received separate review and tests. The broader runtime-harness-a spec remains proposed.

## AC-701 — Owned manual library and revisions
Authenticated users can list/create/edit/delete their own manual text harnesses. Initial access creates one persisted owned base under serialized concurrent initialization. Instruction edits create a revision; rename-only edits preserve it. Writes compare captured revision and original name, preventing stale editor overwrite. A default harness cannot be deleted until another default is selected. Foreign edit/delete/default operations fail without returning source content.

Scenario: two tabs edit the same entry. The first saves; the second receives a conflict, retains its draft and cannot silently rebase it. The explicit reload action replaces the draft with the current entry. Concurrent edit/edit and submit/delete outcomes follow the owner-row transaction; a submitted snapshot is unchanged thereafter.

## AC-702 — Saved default and task-only selection
Saved default references harness identity/current revision; task override references explicit Claude + current revision and optional preference version. A null/half pair or unavailable runtime is rejected. Foreign/stale/deleted revision or wrong preference version is rejected. A task-only choice leaves saved default and FM model unchanged. Omitted selection resolves the user's valid default.

Scenario: choose a different manual harness for one task, submit, then reload settings. Saved default and selected FM model remain unchanged; the task stores its chosen revision. Selection of Codex/OpenCode/Hermes is not available in this S1 API.

## AC-703 — Immutable task instructions and honest environment identity
New tasks store an immutable snapshot of selected instructions, harness name/revision/digest, model identifier and captured configured template reference. Existing historical null snapshots remain readable. S1 records template identity as alias, with unknown runtime version and null unverified image digest, including sha256-looking selectors. A config/reference mismatch is rejected before sandbox creation. Snapshot hash is not proof that an external template alias cannot retarget.

Scenario: after submitting a task, edit or rename its harness. Task detail and actual context retain submitted instructions/name. The UI shows that environment version is not pinned; no immutable image or reproducible recipe claim follows from S1.

## AC-704 — A UI persistence and conflict recovery
Settings and task composer use the same server library/defaults. Saved manual library survives reload. Initial library load failure offers retry; stale task selection refreshes choices while retaining typed task text and requires a fresh valid choice/current-default action. Desktop/browser tests cover conflict handling; the overall application responsive test remains separate.

Scenario: another tab changes the selected revision while the task is being composed. Submit refuses stale selection; after refresh the user's task text remains, and submitting requires an explicit refreshed choice. Future B/C are design/reference layouts only; S1 adds no production layout switch or separate per-layout storage.

## AC-705 — Selected context and existing task outcome contracts
Claude context receives exactly the submitted manual instructions as user content alongside managed task/artifact rules. Existing success, nonzero exit, missing result, cancellation, ownership and persisted artifact-download behavior remains enforced. Mock/API/browser regression proves local paths; only the final dedicated live receipt can establish actual S1 FM instruction-to-artifact execution and cleanup.

Scenario: task executes with selected instructions; terminal status and artifact persistence/download retain their existing semantics. A failed CLI cannot become success. Fresh live custom-instruction output and confirmed cleanup passed in `docs/evidence/runtime-harness-s1-live-ui.json`, with the exact tested snapshot and scope recorded there.

## Explicit remaining scope
S1 alone did not implement imports or preparation. S2 source imports are now accepted; S3 selected Claude recipes/keyless validation are accepted in source/live QA with main activated with recorded health/browser smoke. Claude personal checks are separately accepted in S4a; other production runtime integration, external MCP and B/C remain future. Native CLI probe success for four images is separate evidence and does not enable those runtimes in this application. Name/overlay persistence alone does not grant S3 recipe eligibility. No credentials or paid-tier behavior were added.

## S3 extension and deployment distinction
Accepted [S3 recipe preparation](../harness-preparation/spec.md) extends the source contract with explicit keyless checks and fresh task preparation while preserving S1 manual/default/snapshot semantics. Historical S1 alias metadata remains honest; S3 operator-observed identity is not image attestation. S3 was subsequently activated with its recorded health/browser smoke. Claude personal readiness is separately accepted in S4a with recorded main activation; remaining adapters/S5/B-C remain future.

## Accepted S4a extension
[Personal Claude runtime](../personal-runtime/spec.md) now adds enabled/latest-check readiness, preserved default/task override semantics and snapshotv4 around existing v1–v3 source/recipe material. Earlier scenarios describe their original slice; they do not bypass the new gate for newly authorized tasks after S4a activation. S4a source/live QA is accepted, main activated after backup/migration and health/browser smoke. Other3 adapters, S5 and B/C remain future.
