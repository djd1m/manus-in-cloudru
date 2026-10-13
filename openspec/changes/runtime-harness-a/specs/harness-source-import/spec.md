# Harness source import — S2

Status2026-10-12: product9b552cf with test-only follow-up f4385bd integrated locally through dc87de8. Fresh complete browser15/15 PASS on final f4385bd; verification baseline is recorded by the existing test-running script. This contract scopes passive Claude imports; it does not activate recipes/native plugins/other runtimes/MCP.

## AC-801 — Owned preview and confirmation
Authenticated users can preview catalogue, uploaded SKILL.md/ZIP and supported public Git sources. Preview/source/confirm/replacement are owner-scoped. Confirmation pins the expected content digest and explicit eligible entries, is idempotent for the same confirmation, and rejects stale target name/revision or conflicting retry. Unconfirmed preview expires after30minutes; maximum5 live previews per owner is atomically enforced. Expired unreferenced source bytes may be reclaimed, while revision-referenced sources remain.

Scenario: another owner cannot read/confirm a preview; a sixth concurrent live preview is refused; exact confirmed retry does not create a duplicate revision, including after preview expiry.

## AC-802 — Bounded source preservation and eligibility
Archive inspection preserves raw file/reference bytes and canonical digest while rejecting traversal, symlinks, raw backslashes, path aliases/collisions, CRC/truncation, oversized files/aggregate/entry counts. Inspection normalizes BOM/line endings only for classification. Executable/native/config/dependency or unresolved-reference content requires preparation; it is retained as source but cannot become a task/default in S2. Import does not execute source scripts.

Scenario: a passive SKILL with sibling reference retains both exact byte arrays; executable metadata in LF/CRLF/BOM forms remains preparation-required; hostile ZIP is rejected before revision/CLI creation.

## AC-803 — Bounded public Git transport
Supported public GitHub/GitLab URLs resolve default branch, supported branch/tag or full commit to one commit before archive fetch. Network requests validate all DNS answers, pin the allowed address to a new TLS-verified socket with original Host/SNI, revalidate redirects and enforce common request/byte/deadline budgets. Private/special destinations, unsupported/ambiguous references and excess bounds fail closed. No private repository credentials or clone hooks.

Scenario: ref movement after resolution cannot change the fetched commit; rebinding/mixed private DNS is rejected before connection; real TLS fixture validates socket/deadline/oversize cleanup. Live public transport receipts establish only their stated endpoints/outcomes, not all repositories.

## AC-804 — Immutable task/source binding
A passive imported selection produces snapshotv2 containing owner-validated source ID/content digest/selected entries/revision/model. Source bytes are verified before sandbox allocation. Name/overlay edits preserve source binding/entries; source replacement creates a new revision, while existing tasks retain their original snapshot/source. Foreign/missing/corrupt/stale sources fail before allocation. Default/task override does not change account model or default preference.

Scenario: a task made before overlay edit/replacement still loads its original source; corrupted or foreign source never starts a sandbox.

## AC-805 — Compact recoverable UI
The import dialog supports source→compact preview→explicit save with technical details collapsed. Reload restores owned pending/confirmed preview; lost confirm response recovers saved name/entry without duplicate writes. Close/back or later responses cannot replace a new preview. The exact card's “Использовать в задаче” link selects its revision only for the task. Upload errors permit retry. Executable sources are visibly preparation-required and unavailable in task/default selectors.

Scenario: back during confirm permits a new preview; old completion cannot close or change it; reload/task text/default remain correct. Desktop/mobile visual observations are scoped screenshots, not universal accessibility certification.

## AC-806 — Actual source consumption and artifact
The sandbox receives the selected immutable source tree under a server-selected task root; Claude context points at selected entries without flattening sibling references into an overlay. Source paths are validated at staging. Existing artifact persistence/download/cleanup remains in force.

Scenario: task prompt contains no marker; imported SKILL instructs exact byte-copy of sibling reference to artifact; live Claude/M2.5 download equals reference and sandbox is absent afterward. The explicit-copy fixture passed on attempt2; attempt1 one-byte mismatch remains recorded, not concealed.

## AC-807 — Legacy/manual compatibility
Manual S1 and historical tasks remain readable/runnable under their existing contracts. Source import must not require every task to have source metadata, mutate manual/default selection, or mislabel demo as live. Existing task/error/cancellation/artifact checks remain regression gates. The new browser test settles its own demo task so later tests retain exact pending/released assertions.

Scenario: full fresh browser suite includes original workspace/manual cases and import cases without leftover demo runners; historical/manual snapshot behavior remains available.

## S3 current-source extension
S2-only restrictions above describe import admission without preparation. Accepted [S3](../harness-preparation/spec.md) adds explicit checked recipe eligibility while preserving source classification and unchanged passive/manual paths; import itself still never executes code. S3 source/live QA is accepted but main is activated with recorded health/browser smoke. No universal native/plugin/runtime availability follows from this extension.

## Accepted S4a extension
[Personal Claude runtime](../personal-runtime/spec.md) now adds enabled/latest-check readiness, preserved default/task override semantics and snapshotv4 around existing v1–v3 source/recipe material. Earlier scenarios describe their original slice; they do not bypass the new gate for newly authorized tasks after S4a activation. S4a source/live QA is accepted, main activated after backup/migration and health/browser smoke. Other3 adapters, S5 and B/C remain future.
