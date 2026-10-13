# Harness preparation — accepted S3 scope

2026-10-13: root accepted Autopilot final9dcf43057a121764335fbce69223ecc9ed66d1ca (product971b4558), integrated through main7c7502f. Local required tests/builds and bounded live QA passed. Main S3 is activated after verified offline database backup and migration; docs/evidence/s3-main-activation.json records health and browser smoke. Bounded live E2B acceptance remains separately scoped QA evidence.

## AC-038 — Recipe revisions and eligibility
Owned recipes use ordered steps/cwd/timeout and immutable revisions. Name/overlay edits preserve executable fingerprint; command/source/operator asset/model changes stale preparation. Foreign/current-revision conflicts refuse before execution. Only current successful preparation with confirmed cleanup grants recipe eligibility; syntax success alone does not. Live L6 retained readiness on name/overlay change and refused stale task/default with409.

## AC-039 — Keyless observed-asset/profile boundary
Validation/preparation starts without FM/control/shared-provider credentials. Operator-observed build/tag/status and guest asset checks precede user code; unknown/mismatched identity refuses. Same managed profile reaches agent stage; only agent command receives FM. Protected provider/profile/loader settings are checked, including native Claude settings.env. Image digest is not attested: tag TOCTOU/ABA and operator lifecycle trust remain accepted limitations. User-approved startup code may access its own FM authority after agent launch; this is not arbitrary-code safety certification.

## AC-040 — Actual ordered preparation and handoff
One Bash session preserves cwd/export/PATH; nonzero exit prevents later steps; helper logs/handoff are bounded and timeout remains enforced even if output closes. Managed workspace preflight rejects symlinks, repairs allowed root-owned directories and rechecks access. Actual npm install/dependency CLI ran keylessly; a fresh task reran preparation and invoked bare qa-wrapper with no observed environment repair. Exact48-byte artifact, including final newline, was downloaded.

## AC-041 — Deadline, cancellation and cleanup
Task budget spans startup/preparation/CLI; cleanup has bounded separate attempts. Cancellation during creation/preparation/asset probe prevents subsequent code, and late known sandbox IDs remain recorded/cleaned. Definitive create rejection differs from unknown transport outcome. Cleanup status is independent of task result; errors never become removal-confirmed. Live nonzero, cancel and timeout cases ended with owned sandbox404.

## AC-042 — Durable ownership/admission/recovery
Owner predicates protect validation/source/actions. Unresolved cleanup holds admission and blocks deletion for new lifecycle records, including terminal results. Recovery handles pending execution and terminal known cleanup without replay, retains IDs and backoff, and cannot erase a valid artifact. Race/unknown-create/backoff paths are realDB/SDK evidence, not forced live infrastructure failures. Historical lifecycle exceptions do not apply to new tasks.

## AC-043 — A validation UI and real API flow
Save visible recipe before validation; dirty/conflicting edits retain draft. Reload/poll/cancel/status/late cleanup remain visible; slow settings loads cannot overwrite current user intent. Default choice remains separate. Route-fixture browser tests cover UI states; mandatory test:e2e:preparation enables S3_E2E=1 and exercises actual app/DB with keyless fixture, zero skipped. Separate real E2B/FM QA establishes live boundaries.

## AC-044 — Fresh task execution and compatibility
Validated recipe is rerun once in a different task sandbox, source/snapshotv3 stays pinned and original manual/passive contracts remain supported. Artifact persistence/download and terminal failure semantics remain. Live L2/L3 passed on final product971b4558 with exact48bytes/no environment repair/cleanup404. L1 and L4–L6 were measured on ef389d4; subsequent product delta only restored task launcher environment after SDK login, with unchanged validation/state/helper bytes. Final9dcf fixture-only follow-up was independently reviewed.

Full A remains unfinished: Codex/OpenCode/Hermes personal/runtime adapters, S5 external MCP and B/C screens are future work; Claude personal checks are separately accepted in S4a. The accepted npm profile does not prove arbitrary package hosts/native formats or private/IPv6 isolation. Earlier failed attempts remain evidence, not overwritten by this acceptance. See docs/evidence/runtime-harness-s3-validation.md for lineage and activation evidence.

## Accepted S4a extension
[Personal Claude runtime](../personal-runtime/spec.md) now adds enabled/latest-check readiness, preserved default/task override semantics and snapshotv4 around existing v1–v3 source/recipe material. Earlier scenarios describe their original slice; they do not bypass the new gate for newly authorized tasks after S4a activation. S4a source/live QA is accepted, main activated after backup/migration and health/browser smoke. Other3 adapters, S5 and B/C remain future.
