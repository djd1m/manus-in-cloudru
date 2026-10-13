# S4b initial API/DB/shared-contract review

Reviewed exact snapshot `e0877ce8-8656-58af-81e8-e313916c80a5` over484801c in `/tmp/cloudru-manus-s4b-review`: tracked changes plus all untracked API/shared files and relevant tests. **NO-GO for acceptance pending the bounded findings below**, separate runner/UI reviews and root final tests/live gates. No source edits, tests, DB/provider calls by reviewer; project recall consulted.

## God-object growth (BLOCKING)

No new over-limit API/shared module found. Consolidating actual runtime-admission rather than creating every planned filename is not itself a defect.

## Security violations (BLOCKING / HIGH)

No demonstrated cross-owner credential/source leak found. Owner lock still wraps current credential/check capture and task creation; runtimeIdentityMatches selects Claude-v4 versus Codex-v5 schema and descriptor versions, exact latest attempt/generation/model/asset checks remain. Personal check lookup/cancel/cleanup derives runtime from owned stored check, and precise task failure invalidation receives snapshot runtimeId. Internal-task filtering and existing shared admission remain reused. These observations do not certify guest config/runner security, covered separately.

## Architectural concerns (HIGH / MEDIUM)

**B1 / HIGH — Preparation status/recovery projections mix runtimes and hide unresolved Codex work after edits.** `apps/api/src/services/harness-library.ts:70–75` selects the Claude summary's recent validation by harness/revision without checking expectedConfig.runtimeId; the Codex summary selects only the current Codex fingerprint. Start a Codex validation, change the nondefault source/recipe while it runs, then reload: the old operation may still require cancellation/cleanup and hold the shared owner slot, but Codex validationId is null because its fingerprint changed. The same operation can instead appear under the Claude summary. This breaks the required runtime-specific recovery contract and can direct the wrong card's cancel action at Codex. Resolve latest active/unresolved operation by owned harness **and runtime**, independently of current eligibility fingerprint; apply the same projection algorithm to both runtimes and map historical omitted runtime to Claude only. Test reload after edit plus cancelled/failed cleanup and a Claude/Codex pair with different latest outcomes.

**B2 / MEDIUM — Removing a recipe bypasses default-validity protection.** `harness-library.ts:106–121`, especially116, refuses default recipe changes only when `parsed` is nonnull. A native/preparation_required source can be an eligible Codex default because its recipe was validated; sending recipe:null creates a new current revision with the same nonpassive source but no recipe. The saved global/per-runtime default then silently becomes unlaunchable. The new all-runtime default guard must evaluate resulting eligibility, including recipe removal; reject this transition until the affected default is explicitly changed. Preserve legitimate removal for a passive source if it remains eligible. Add direct API/DB test; a disabled UI Save button is not the invariant.

**B3 / MEDIUM — Lazy Claude initialization can inherit the selected Codex default.** `services/runtime-admission.ts:36–40` creates a missing Claude setting with `preference.harnessId` without checking preference.runtimeId. Fresh-account direct API flow: enable/check Codex before requesting runtime-settings list, select its harness as global default, then first read/check Claude. The newly created Claude default is copied from Codex's global projection, despite the independent-per-runtime initialization contract. Initialize Claude's original default before switching away, or only derive it from the global projection when that projection is Claude; do not invent another runtime's default on read. Existing UI happens to initialize Claude first, but authenticated API ordering must obey the same domain invariant. Test Codex-first account sequence, not only the current test's Claude-first setup.

## Anti-pattern violations

No separate additional finding requiring another abstraction. B1 should share a small projection policy, not introduce new lifecycle state or a service bus.

## Type / contract issues

The v5 discriminated snapshot and neutral material correctly avoid placing a Claude-labelled inner plan in Codex. Source loader still binds actual task owner and digest, rejects unprepared nonpassive sources, and normalizes legacy material. Conditional material/recipe authority schema exists. Deferred operator helper-hash refresh is an accepted deployment gate, not a fabricated compatibility claim. Codex personal probe still uses the Claude-oriented words “Bash tool”; treat runtime-appropriate wording as a small planned alignment item verified by root native check, not a claimed guaranteed failure.

## Edge-case sweep

Default CAS writes preserve readiness settingsVersion/check IDs and update global projection only as requested. Delete/import replacement guards now inspect all runtime default references. B2 covers the remaining recipe-removal hole. Historical settlement/no revoked-PASS resurrection are preserved; account credential generation logic is unchanged. Missing Codex configuration has its own unavailable result and does not replace Claude config.

## Test quality

**B4 / HIGH — New cross-runtime recipe/authority paths lack the agreed negative evidence.** `apps/api/src/__tests__/codex-runtime-db.test.ts` has one substantial but happy/default-CAS test using seeded successful personal checks. It does not prove a Claude check cannot authorize enabled Codex, cross-runtime recipe validation refusal, owner/foreign-source denial for v5, failed-latest versus old PASS, or the active/stale cleanup projection in B1. `e2e/codex-runtime.spec.ts` covers one passive source task, not Codex recipe validation→default/task, default switching/override isolation, cancellation or failure recovery. Add focused real-DB negatives and an API-backed recipe/default/reload case using injected SDK; preserve in-file concurrency and shared DB-file serialization. Existing generic S4a tests do not exercise the new runtime dimension merely by remaining green. Root live recipe/source/cleanup acceptance is still required independently.

## Process / done-ness gaps

This snapshot is still under Autopilot validation; no final delivery claim is inferred. Actual exported names include runtimeConfig/runtimeDescriptors/SupportedRuntimeId and guardCodexProfile beyond/refining the planned census; refresh returned-name/target evidence before final acceptance. No source/fixture test result was fabricated here.

## Production safety

No migration/new table was introduced for per-runtime state; existing nullable defaults/composite keys are reused. Preserve independent runtime config semantics and actual observed helper identities during rollout. Root must update manifests only for genuine executable changes and retain Claude/S3 regressions. Missing later OpenCode/Hermes or MCP is not a defect in this bounded S4b slice.

## Suggestions only (LOW)

Runtime-appropriate personal-probe wording noted above; no extra UI wizard or platform work requested.

## Open questions for parent

None required to fix B1–B4.

## Skipped checks

No tests/build/typecheck/browser/live execution. Guest profile/gateway/parser/deadline security and detailed UI behavior belong to parallel independent reviewers. Reviewer changed only this report in the main feature directory.

## Automatic round2 delta — snapshot 1b34d3c1

Compared the API delta directly between e087 and `/tmp/cloudru-manus-s4b-round2-review`. Only harness-library's preparation projection changed in this API scope. **Existing repair plan remains valid; no pipeline restart needed.**

- **B1 partially addressed:** forRuntime now checks expectedConfig.runtimeId (historical missing value defaults Claude), fixing cross-runtime status mixing. However it requires currentRevision.id and, for preparation, current fingerprint. It still hides active/unresolved checks on an older revision/fingerprint after any source/recipe edit, and now does so for Claude as well as Codex. Even a harmless overlay edit creates a new revision and can hide an ongoing check. Repair must first surface unresolved owned harness+runtime work independent of current revision/fingerprint, then choose historical/current result for display; eligibility remains separately fingerprint-bound. Do not revert the added runtime filter.
- **B2 remains:** recipe:null still bypasses default protection for a preparation_required source.
- **B3 remains:** runtime-admission is byte-identical; Codex-first lazy Claude default inheritance still applies.
- **B4 remains:** Codex DB suite is byte-identical and lacks the named negative/recipe/recovery cases. UI/runner round2 coverage is assessed by their reviewers.

Root's next repair brief should target these remaining states against1b34d3c1 and preserve its correct runtime filter. No source edits or tests by reviewer; no new architecture/scope requested.
