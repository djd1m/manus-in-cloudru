# S5b final SPARC-GOAP implementation plan

2026-10-16; planner GPT-6 Astra, sole product/packaging coder corporate Autopilot GPT-6 Sol. Root reports actual ideation gate PASS at corrected revision `ddce0559346d449032470ff81933d23b0d95536231a70f8d9ff5a101bc715792`, all eight origin conditions verified. This plan claims no implemented feature/native acceptance. Root binds the exact published planning seed separately before dispatch.

Inputs read: 00_complexity_assessment.md; 01_requirements.md (including separate operator/account-disabled V2 controls); 02_research.md; 03_adr/001-reuse-owned-loopback-relay.md; 03_adr/002-qualify-locked-hermes-client.md; all five qcsd review reports; 04_domain_model.md; 05_architecture.md; AGENTS.md; code-impl; feature-adr Step6/code-goal-planner; actual check-plan-completeness.mjs; /tmp/manus-s5b-hermes-packaging-facts.md.

## Goal state and SPARC specification

Current: accepted Claude managed web, three accepted offline native runtimes, Claude-only web eligibility/capture/host/reserve, existing maintained server/SDK relay/ledger. Hermes observed Python3.14.8 lacks mcp/httpx2; final template digest unknown; fresh root lock receipt confirms regular uv.lock exists but exceeds1MiB inspection cap, so lock contents/hash remain unknown. Test coverage percentage is unmeasured and no invented percentage is targeted.

Goal: all three additional actual native clients expose exactly search/fetch_content through the existing owned relay, maintain authority/credentials/limits and optional-offline behavior, emit truthful results/errors/IDs, produce cited downloads and terminate with404. Code-local completion and root native acceptance are distinct milestones. No new requiresWeb contract/API/UI, VM, per-task installation, public gateway, billing, DB model or generic framework. Preserve Next.js/Fastify/Prisma and original Manus components.

SPARC pseudocode: resolve selection/readiness → project availability → optional capture of current supported user binding → secretless preparation → create owned relay and narrow managed config → final effective guard → FM dispatch → native callback/fresh relay UUID → canonicalize → authoritative DB reserve → fixed provider dispatch → settle immutable receipt → revoke/cleanup. Never drop a stale bound capability to continue offline. Native JSON-RPC ID is not relay UUID.

## Tasks

### TASK-1 — Contracts and coherent admission (ADR-001, S5B-FR-1, S5B-FR-4, S5B-NFR-3; A1, A3)

SPARC architecture/refinement; Autopilot; depends only on exact seed; estimate2–3h. Extend current V5/V6/V7 user snapshot schemas using existing strict TaskWebBindingSchema, retaining historical no-web decoding and non-user refusal. Reuse runtime-configs.ts observed assets/configuration; do not create a parallel runtime registry or edit frozen accepted configs to seed readiness. Extend existing web-policy/runtime-admission/tasks/web-budget and manager consumers coherently; runtime-specific digest stays in existing mcp-relay policy path. Avoid permissive runtime checks.

Files: `packages/shared/src/{codex,opencode,hermes}-execution-contracts.ts`, existing `packages/shared/src/index.ts` only if export wiring required; `apps/api/src/services/{web-policy,runtime-admission,web-budget}.ts`, `apps/api/src/routes/tasks.ts`, existing manager extraction. Extend `apps/api/src/__tests__/web-capability-db.test.ts`, `web-budget-db.test.ts`, `hermes-runtime-db.test.ts`, `personal-runtime-availability.test.ts` and shared existing contract test fixtures.

Tests: `preserves offline launch across unavailable web policies` covers V1–V13 for four runtimes×explicit/default, V2a operator disabled/account enabled and V2b inverse independently; zero web binding/relay/receipt/provider on optional unavailability. `rejects web authority for non-user runtime snapshots`; `enforces web authority across runtime snapshots`; `rejects stale Hermes asset web authority`. Valid positive controls must reach the affected seams. Success: availability/capture/launch agree, historical no-web never gains capability; current owner/purpose/generation/asset/config/account policy enforced. Risk: inconsistent new snapshot consumer grants authority; reviewer traces every consumer.

### TASK-2 — Owned transport and native config integration (ADR-001, S5B-FR-2, S5B-FR-3, S5B-FR-8, S5B-NFR-1; A2)

SPARC architecture/refinement; Autopilot; depends TASK-1 interfaces; estimate3–4h. Extend `packages/sandbox/src/mcp-relay.ts` result with actual owned HTTP URL while retaining Claude configPath/cleanup. Add focused `packages/sandbox/src/managed-web-profile.ts`, with sole new public export `applyManagedWebProfile`, for bounded native managed configuration serialization using existing parsers/guard helpers. This module receives runtime/owned endpoint/binding, never provider secret. Keep existing guards authoritative; no copied parser/protocol implementation or new stdio bridge.

Modify `packages/sandbox/src/{codex,opencode,hermes}-profile-guard.ts`, `{codex,opencode,hermes}-runtime-adapter.ts`, `harness-preparation.ts` and bounded in-place calls in `sandbox-manager.ts`. Codex required live connection/exact enabled_tools/native search disabled; OpenCode remote/oauth false/exact generated permissions/native web denial; Hermes exact mcp-manus_web toolset/two includes/no resources/prompts. Run final effective-layer guard AFTER injection BEFORE FM-bearing native dispatch. Retain ordinary shell init/PATH/source/reference bytes; Hermes citation guidance reaches existing managed prompt. No new orchestration methods in large manager.

Tests in existing `packages/sandbox/src/__tests__/sandbox-manager.test.ts`, `hermes-manager.test.ts`, each runtime profile-guard/runtime-adapter test and `harness-preparation.test.ts`: `rejects unmanaged MCP before native dispatch`, `rejects changed managed configuration before FM delivery`, `admits only the managed Hermes MCP toolset`, `preserves native source instructions and ordinary init with managed web`, `keeps provider credentials out of native web configuration`. Mutation inputs: each supported real layer, changed endpoint, widened allowlist, enabled native web; exact valid config positive control. Distinct FM/provider sentinels inspected in guest files/env/relay/events/artifacts. Success: no pre-FM escape or broad MCP/plugin permission; Claude unchanged.

### TASK-3 — Lifecycle, protocol and durable accounting (ADR-001, S5B-FR-5, S5B-FR-6, S5B-NFR-2, S5B-NFR-4; A4, A5)

SPARC refinement; Autopilot; depends TASK-1/2; estimate2–3h. Reuse existing server, host capability, URL normalizer and atomic transaction; modify only confirmed integration defects. No new ledger/retry wrapper. Preserve global4/task2, fixed20search/30URL task hardcaps,30s/task remainder, traffic limits and zero automatic host HTTP retries. Fake provider transport is permitted; fake reservation transaction is not atomicity evidence.

Extend `packages/sandbox/src/__tests__/{web-mcp-server,mcp-relay,sandbox-manager}.test.ts`, `apps/api/src/__tests__/{web-budget-db,web-capability-db,web-capability-races-db,tinyfish-provider}.test.ts`. Tests: `shares caps across native runtimes and replay`; `shares last account unit across native runtimes`; `deduplicates relay UUID and refuses conflicts`; `retains charges across generation and restart`; `accounts native reexecution as fresh relay callbacks`; `rejects nonstandard port before web reservation`; `revokes native web on cancellation deadline and relay loss`.

A4 oracle: mixed Codex/OpenCode/Hermes race on final search then URL unit gives exactly1 receipt/dispatch; per-runtime concurrent same UUID/same args1, changed args conflict0, fresh UUID after cap0; failed/unknown/reconciliation/generation/rotation/deletion preserve spend. Same native JSON-RPC ID may reexecute callback with fresh UUID and reserve twice if allowance remains. A5: cancel/deadline/lost relay/late SDK handle cause revoke/cleanup and no late success; sustained progress/oversized frames cannot extend absolute bounds. Server SDK tests never certify actual native replay/fallback.

### TASK-4 — Minimal UI and API-backed regressions (ADR-001, S5B-FR-1, S5B-FR-2, S5B-FR-8, S5B-NFR-4)

SPARC refinement; Autopilot; depends TASK-1 interfaces, integrated assertions after TASK-2/3; estimate1–2h. Change only existing Claude-only available wording in `apps/web/src/components/task-create-dialog.tsx` to neutral “доступен”. Preserve existing event/artifact renderer unless real new native envelopes require a bounded mapping correction in adapters. Missing IDs remain absent/unpaired; tool errors readable, never success text.

Extend `apps/web/src/components/{task-create-dialog-personal,task-event-item}.test.tsx` and `e2e/mcp-web.spec.ts`: `reports web availability for the selected native runtime`; `renders native web errors and absent IDs honestly`; `keeps native web availability capture and launch consistent`. Execute requirements'6positive selection/default,3offline, missing/stale readiness, Hermes prerequisite, race/stale-bound UI cases with API-backed deterministic fixtures and authoritative waits; actual native downloads remain TASK-8. Preserve draft on refusal/reload, keyboard reachability, source links and downloads.

No mandatory-web feature. Existing strict JSON import preview/confirm unknown field rejects; task/recipe/source parsers strip extras without semantics. Extend `apps/api/src/__tests__/{harness-http-db,harness-route-validation,harness-library,harness-source}.test.ts`: `preserves unsupported web metadata validation semantics` (appropriate cases in each file). No global strictness refactor or prompt scanning.

### TASK-5 — Source-only reproducible Hermes packaging (ADR-002, S5B-FR-7, S5B-NFR-3; A6)

SPARC architecture/refinement; Autopilot; independent of TASK-1/2; estimate1–2h once parent metadata is supplied. Author `scripts/runtime-images/Dockerfile.hermes-mcp` and `scripts/runtime-images/build-hermes-mcp-template.mjs`, adapted from actual historical pipeline facts rather than generic e2b Dockerfile. New helper is an explicit operator entrypoint, no new product API/export. Source-only work can proceed with fail-closed required build inputs; no guessed lock contents, registry digest or successful build.

Pin minimal additive approach on current qualified lineage: original ready OCI digest exists but final accepted template is patched. If Docker FROM uses pre-patch OCI, the helper MUST reapply accepted exact launcher/configurator/helper/rg/runtime-marker/PATH patch; do not label pre-patch image final-qualified. If existing final template supports a reproducible additive layer, preserve its patches in place. Fresh root project metadata declares MCP extra members httpx2/mcp/starlette and Python>=3.11,<3.15; actual lock contents/hash remain unqualified. Parent lock/project metadata must match and include compatible MCP extra before locked `uv sync --locked --no-dev --extra mcp` with existing Python/no-download/corporate build secret semantics. No unlocked resolution, per-task pip, hidden overlay, source/version upgrade or new VM. Full rebuild is not automatic fallback: report inability and root revisits recipe before build.

Add `scripts/runtime-images/hermes-mcp-packaging.test.mjs`: `refuses unqualified Hermes MCP packaging inputs` checks missing/mismatched lock metadata/immutable parent and patch contract refusal; `preserves qualified Hermes patch lineage in additive recipe` checks effective generated build inputs and required copied patch identities. These tests do not prove native package installation. `refuses unqualified Hermes web while preserving offline launch` in `apps/api/src/__tests__/hermes-runtime-db.test.ts` covers A6 with changed observed asset and current offline readiness. Success: reviewed reproducible source with explicit missing operational inputs, rollback untouched.

### TASK-6 — Exact-source local gate (ADR-001, ADR-002, S5B-NFR-1, S5B-NFR-4)

SPARC completion; Autopilot runs tests, independent Astra reviews returned SHA/tree; depends TASK-1–5 source; estimate2h plus fixes. Run existing `npm run test:api`, `test:sandbox`, `test:mcp`, `test:web`, `test:db`, `build`, `typecheck`, default `test:e2e`, explicit `test:e2e:preparation`, `test:e2e:personal:local`, `test:e2e:codex`, `test:e2e:opencode`, `test:e2e:hermes`, `test:e2e:mcp`, and new `node --test scripts/runtime-images/hermes-mcp-packaging.test.mjs`. Root package.json is canonical command source. No root .gitlab-ci.yml currently exists; inspect returned repo CI if supplied, do not invent CI parity. Required DB tests must execute with real PostgreSQL via scripts/test-db.mjs and RUN_DB_TESTS=1; skipped-required count fails completion. Missing local infrastructure is explicit incomplete validation, not pass.

Reviewer uses code-critic on exact final source, checks all snapshot consumers and all amendment tests, causal failures/positive controls, no provider-secret leak and unchanged owner/encrypted-key protections. Run amendment/discrimination checks only after tests exist. Build/static recipe tests do not execute image build, model or provider. Success: reviewable source and honest complete local results; no claim native acceptance.

### TASK-7 — Root-only Hermes operational prerequisite (ADR-002, S5B-FR-7, S5B-NFR-3; A6)

SPARC completion; root/operator, independent evidence review; depends reviewed TASK-5 source; can run alongside TASK-1–4/6, but must finish before Hermes native acceptance. Read actual parent uv.lock with a justified finite size bound and hash/parse it. Fresh root docs/evidence/s5b-hermes-lock-prerequisite.json confirms the regular lock exists but exceeded1MiB cap (not parsed/hash unknown), parsed project extra declares httpx2/mcp/starlette and Python>=3.11,<3.15; launcher/configurator/four selected MCP hashes match, cleanup404, zero model/provider calls. Do not label the lock absent. Verify compatible locked extra under Python3.14.8; then admit one concretely bounded additive build/import/patch on existing VM with reviewed recipe, secrets retained in existing build mechanism. This plan itself provides no resource call or new operation allowance; root binds actual resource/deadline before operation.

Preserve existing qualified final patch: template1waf6l4nk5uafh51opiy/build87bfee52-5e86-4300-ad57-00cdf45cdd36; original ready OCI digest822b38cec7277f27f9f22e8a28a40ad4cc97643df0711cb5be76fb1a1b2151c0 is pre-patch only. Record new immutable OCI if used, final template/build, observed CLI/launcher/configurator/helper, package/import versions and rollback. No full-rootfs attestation; original final digest remains null. If lock/parent cannot qualify, stop this operational branch and report prerequisite; portable adapter coding continues. Any full rebuild alternative needs root's concrete decision, not an unlocked fallback.

### TASK-8 — Bounded actual native acceptance and delivery (ADR-001, ADR-002, S5B-FR-1, S5B-FR-2, S5B-FR-6, S5B-FR-7, S5B-FR-8, S5B-NFR-3, S5B-NFR-4; A5, A6)

SPARC completion; root operates, independent Astra accepts; depends TASK-6 and TASK-7 for Hermes. Read retained QA account s5a-qa-tinyfish-20261015 receipts and current readiness before admission; add at most3search/3URL allowance, no reset/refund/new identity. Six total new app tasks (cancel then positive each runtime), at most3 genuinely required personal checks, no implicit preparation admission. Per-task caps20/30 unchanged. Every failed/unknown/extra callback consumes ceiling; stop without replacement.

Execute N1–N3 exactly as requirements: actual guest marker within120s then cancel while executing; positive actual initialize/list2tools, host validation error on https://example.org:444/ before reservation,1search/1valid fetch, cited browser-downloaded artifact. Observer600s/admission bounded by earlier captured task deadline; no restart. Actual event IDs only, absent counted unpaired; record terminal and direct404 each sandbox. Host error not invoked means missing native evidence, not permission for replacement paid task. Native retry/fallback not induced remains unproven; generic SDK tests do not substitute. Root records each receipt and no all-three completion until all succeed plus Claude regression.

After tested behavior: root reconciles existing runtime-harness-a/claude/runtime OpenSpec scenarios, feature evidence and code; `npm run docs:check` on final source; record evidence only after tests, freeze source during docsrecord. Root alone publishes/activates. Canonical doc locations are existing paths discovered at delivery, not an Autopilot license to write accepted receipts.

### TASK-9 — Bounded same-task protocol observation (ADR-001, S5B-FR-2, S5B-FR-8, S5B-NFR-2, S5B-NFR-4; N2/N3)

Acceptance gap discovered before paid admissions: current native events/relay do not preserve initialize/list responses. Root selected independent Astra existing-server observation design; no requirement relaxation. Autopilot GPT-6 Sol codes; independent GPT-6 Astra reviews; no model/provider operation during coding. Depends TASK-3; TASK-6 final verification and TASK-8 admissions also depend on this source/qualification.

Reuse packages/sandbox/assets/web-mcp-server.ts and existing artifact collection/download. Isolate bounded response observer in packages/sandbox/assets/mcp-protocol-audit.ts with export createMcpProtocolAudit if needed; no new service/API/UI/provider/DB/envvar or large-manager orchestration. Observe only actual completed JSON initialize/tools-list responses, preserving HTTP callbacks/overloads/return/backpressure. Record method, bounded actual request ID, status and successful response; do not copy request params/clientInfo, headers/auth/nonce/env/tools-call/provider data or error payloads that may echo inputs.

Create owned private guest directory and exclusive no-follow0600 bounded evidence; no arbitrary user path or preexisting overwrite. Async bounded I/O/queue;16KiB response/16 records/256KiB per process. Abort, invalid JSON/IDs, truncation, overflow or write error makes evidence unusable, without changing MCP replies. Positive task copies original evidence into existing artifact output and browser downloads/validates actual initialize+tools-list exactly search/fetch_content/no cursor. Server evidence plus native runtime calls is protocol observation, not client byte-consumption/full-rootfs or malicious same-UID attestation. Native IDs remain optional/unpaired.

Focused tests in packages/sandbox/src/__tests__/mcp-protocol-audit.test.ts and existing web-mcp-server.test.ts: actual initialize/list and unchanged calls; split writes/overloads/callbacks/backpressure; aborted/error/oversized/flood/nonmatching IDs; preexisting/symlink refusal; request/provider/secret exclusion and finite failure. Run relevant sandbox/MCP, types/build and local MCP browser gate on final source. Requalify the changed host-injected asset keyless using existing ready Hermes image, no new image/template/VM. Ops driver and all paid admissions remain GO-false until accepted source and observation artifact route exist.

TASK-9 repair clarification after independent AUDIT-1/2/3 findings: evidence is a single immutable **first-completed-handshake** witness, not a whole-process protocol log. Keep pending/missing/unusable until an ordered successful initialize with tools capability and exact tools/list complete; any observed pre-seal/queued failure poisons publication. Close the observation window explicitly, atomically publish once only after bounded async writes succeed, and perform no later audit writes. Future unobserved reinitialize/replay/fallback is explicitly unproven. Audit failure never exits the server or changes current/later MCP calls. Reader validates exact scope/version and stable copied bytes. This retains N2 historical handshake proof without promising perpetual filesystem audit health. Preserve all response overloads including end(callback), and reject missing/non-object tools capability. Add causal pre-seal write-failure/post-seal immutability/continued-call and actual-adapter controls. Independent repair PLAN-GO recorded in PROTOCOL-AUDIT-REPAIR-PLAN-REVIEW.md.

## Dependency order, parallel groups and checkpoints

DAG: exact seed→TASK-1→TASK-2→TASK-3; TASK-1→TASK-4; seed→TASK-5→TASK-7; TASK-3→TASK-9; TASK-1/2/3/4/5/9→TASK-6; TASK-6/7→TASK-8. No cycle. Packaging source and portable implementation are independent; missing observed lock never blocks TASK-1–4.

Group1: Autopilot sole coder TASK-1 and TASK-5, independently reviewable (no local coder/substitution). Group2: TASK-2 and TASK-4 UI work after interfaces; root may perform authorized TASK-7 separately. Group3: TASK-3 integration and TASK-6 whole-source review. Group4: TASK-8 root native operations/delivery. Parallel groups denote safe work ownership; no extra model/subagent/resource invocation is implicitly authorized.

Checkpoints: C1 contracts/admission negative matrices pass; C2 generated native config/guards/source/PATH regressions pass; C3 real DB and local UI gates pass on exact SHA; C4 Hermes lock/build/import/observations genuinely qualify; C5 bounded all-native evidence plus docs reconciliation before publication. Scope is L integration; final explicit target inventory includes ancillary tests/packaging beyond initial rough28-file estimate, without adding another domain/service. Reassess if implementation introduces architectural scope rather than test coverage.

## Risk assessment and requirement coverage

| Risk / requirements | Task mitigation and observable stop condition |
| --- | --- |
| Authority/config drift; S5B-FR-1, S5B-FR-3, S5B-FR-4, S5B-NFR-1, S5B-NFR-3 | TASK-1/2 real consumer/guard tests; zero FM/provider on refusal; no current/historical conflation |
| Protocol/error/source regressions; S5B-FR-2, S5B-FR-8 | TASK-2/4/8 actual native evidence, no synthetic pairing, selected bytes unchanged |
| Spend/lifecycle race; S5B-FR-5, S5B-FR-6, S5B-NFR-2 | TASK-3/8 row lock/immutable receipts, late handle cleanup, absolute budgets, no refund |
| Packaging unknown; S5B-FR-7 | TASK-5/7 observed actual lock/patch pre-native gate, offline unavailable projection, rollback retained |
| Mock/skip mistaken as completion; S5B-NFR-4 | TASK-6 executed DB/local suite counts and independent exact-source review; TASK-8 actual native separate |

## Amendments

AM-1 (Q-S5B-1): Preserve ordinary offline availability and refuse stale bound capability, including independent operator/account-disabled controls. Confirmation: V1–V13 current snapshot/actual launch agrees → test `preserves offline launch across unavailable web policies` in `apps/api/src/__tests__/web-capability-db.test.ts` (fails if reverted).
AM-2 (Q-S5B-2): Neutral existing task-create available copy. Confirmation: selected/default native runtime never falsely names Claude → test `reports web availability for the selected native runtime` in `apps/web/src/components/task-create-dialog-personal.test.tsx` (fails if reverted).
AM-3 (C-RISK-1): Final effective per-native guard after injection before FM. Confirmation: real supported-layer endpoint/tool mutation refuses → test `rejects changed managed configuration before FM delivery` in `packages/sandbox/src/__tests__/sandbox-manager.test.ts` (fails if reverted).
AM-4 (C-RISK-2): Bind client/asset prerequisite and retain bounded QA ledger. Confirmation: unqualified asset cannot grant web, offline remains → test `refuses unqualified Hermes web while preserving offline launch` in `apps/api/src/__tests__/hermes-runtime-db.test.ts` (fails if reverted); actual build/native/budget observations TASK-7/8 remain required.
AM-5 (C-RISK-3): Separate native protocol ID from fresh relay UUID. Confirmation: same native ID callback reexecution receives fresh accounted UUIDs → test `accounts native reexecution as fresh relay callbacks` in `packages/sandbox/src/__tests__/web-mcp-server.test.ts` (fails if reverted).
AM-6 (S5B-T-01): Finite native error/cancel/ID evidence and local failure split. Confirmation: controlled public nonstandard port errors before DB/provider → test `rejects nonstandard port before web reservation` in `apps/api/src/__tests__/web-capability-db.test.ts` (fails if reverted); native observation TASK-8 cannot be inferred from this test.
AM-7 (S5B-T-02): Finite default/offline/readiness/history UI matrix; no new mandatory metadata. Confirmation: actual API-backed selection and visible reason agree → test `keeps native web availability capture and launch consistent` in `e2e/mcp-web.spec.ts` (fails if reverted).
AM-8 (S5B-T-03): Executed real-DB mixed-runtime last-unit race/replay history. Confirmation: one last-unit receipt/dispatch across runtimes → test `shares last account unit across native runtimes` in `apps/api/src/__tests__/web-budget-db.test.ts` (fails if reverted).
AM-9 (root scope clarification): Unknown metadata has no accepted mandatory-web semantics; preserve strict rejection versus actual stripping. Confirmation: extra field cannot become admission requirement → test `preserves unsupported web metadata validation semantics` in `apps/api/src/__tests__/harness-route-validation.test.ts` (fails if reverted).

## Gate record and handoff

K1 real source census found no new-name collision (installed dz scanner returned NOT-ESTABLISHED for this layout); K2 actual script exited0 PASS with a prefixed-requirement warning, independently supplemented by12/12 exact requirement task-heading coverage. Commands/counts/limits are recorded in NAME-CHECK.md; tests named above are planned, not implemented. AUTOPILOT-BRIEF.md is the bounded coding handoff. Exact seed/publication and actual operational budget remain root responsibilities.

## 2026-10-17 TASK-8/9 acceptance amendment
 after actual Codex error-only task

The historical TASK-8 invalid-port-then-paid **same-task per-runtime** sequence above is superseded for the bounded retained QA run. Actual Codex emitted managed `fetch_content` on the invalid public port but received native approval-policy-never refusal, with zero new spend and no proven host invocation; it finished without valid search/fetch. Preserve that task as native approval-refusal evidence only, not host URL-rejection or N2 success; do not retry it as the same attempt. See the [dated event correction](CODEX-ERROR-PATH-EVIDENCE-CORRECTION-REVIEW.md).

Run six further user tasks under one separate reviewed package: Codex valid-positive → Codex web-bound cancel → OpenCode valid-positive → OpenCode web-bound cancel → Hermes web-bound cancel → Hermes valid-positive. All cancellations must be admitted while the retained account still has remaining search and fetch allowance; an unexpected cancellation callback/charge stops the sequence. Each valid-positive task must independently satisfy revised N2 in `01_requirements.md`; use a valid-only prompt without intentionally poisoning its first call. Same-task native handshake audit is captured early and operator-copied exactly into an audit artifact while that task executes, with source/copied/UI-downloaded bytes equal. The model alone writes the separate cited research report. Do not require a model-executed long quoted Python audit-copy command or claim that an operator copy was model work.

Current observed baseline is11tasks/5checks/2provider receipts, spend1/1. New ceiling is6 remaining user admissions /10 cumulative,4 cumulative personal checks,0 preparations and only+3search/+3fetched URLs under caps4/4. Full success totals17tasks/5checks/8receipts/spend4/4; early failure follows actual ledger, no refund or replacement. N1 live foreground/UI/terminal/404 proof, N3 honest IDs, authorization/ledger tests, Claude regression and separate independent review remain required. The old audit server source, first-completed-handshake limitation and product-code implementation are unchanged. A new source/QE manifest binding is required after this documentation change; old closed local review applies to pre-amendment document bytes only.


## 2026-10-17 TASK-10–13 — native Codex approval repair after actual failed QA

Observed trigger: a valid native Codex task on candidate6ae called both managed MCP tools with correct argument shapes, but Codex returned `MCP tool call requires approval, but approval policy is never` and created zero new provider receipts. The old TASK-8/9 code and local gates remain historical; this is a newly discovered product issue, not proof that TinyFish or the model failed. [Independent Astra plan](CODEX-MCP-APPROVAL-FIX-PLAN-REVIEW.md) is conditional PLAN-GO for an exact per-tool override, with no paid/native GO yet.

- **TASK-10 pinned approval resolution:** inspect exact Codex0.162.1 config schema and effective decision path for per-tool `approval_mode=approve` under global `approval_policy=never`, including managed requirement precedence. Record source/executable identity and the limitation of parser-only proof. No version/image upgrade or generic MCP SDK substitution.
- **TASK-11 implementation via new corporate Autopilot GPT-6 Sol task:** modify only the Codex managed profile to set `approval_mode=approve` on exact owned `search` and `fetch_content`; update the final semantic guard for that exact shape and reject foreign/widened/missing/changed config; bump **Codex-only** `webMcpConfigDigest` input to refuse old captured web authority. Other runtime digests and global no-prompt policy remain unchanged. No new DB/API route/envvar/service.
- **TASK-12 causal tests:** exact valid TOML roundtrip and owned two-tool positive; altered/removed mode, third/wildcard tool, server default override, foreign sibling, project-layer injection, wrong endpoint and stale Codex digest negatives before FM/provider; offline/personal validation stays web-free. Run existing focused and full canonical type/API/sandbox/web/DB/browser gates. Those tests establish code controls only; real pinned Codex tool dispatch remains TASK-13.
- **TASK-13 independent acceptance:** Astra checks returned exact product bytes and all previous QE conditions under refreshed manifest, root integrates only Autopilot code. Run a newly reviewed bounded retained-QA Codex E2B task with its own native two-tool handshake, actual host callbacks/search+validfetch receipts, model-authored cited report, operator-copied same-task audit bytes, UI downloads, task terminal and sandbox404. Preserve all earlier attempts/account spend. Do not publish S5b until Codex/OpenCode/Hermes native slices, cancellations, fleet review and docs drift all close.

K1: no new command, module or export is introduced by the minimal repair; inspect names again if scope expands. K2 plan-completeness is rerun on these actual amended bytes before dispatch. Autopilot coder and Astra planner/reviewer are different models; the normal QA/history ledger and old NO-GO evidence remain immutable. Any additional personal/user attempts require a reviewed cumulative operations ceiling, not a reset or automatic retry.

## 2026-10-17 TASK-14 — retained native heartbeat continuation

Codex TASK-13 native positive **passed** on candidate ab53de3: real managed search/fetch, model-authored cited report and UI download, same-task audit byte equality, completed terminal and owned GET404. Subsequent Codex N1 attempt failed its cross-channel `/proc` observer; failure-path interruption/cleanup passed, but UI cancellation criterion did not. Baseline is14tasks/5checks/4receipts/spend2/2; cumulative personal4/user7/preparation0. The source and local QE stay closed; native all-runtime and release gates stay open.

Implement **only an operational QA script** under a separate private GO=false package, with the reviewed fixed foreground heartbeat and two same-marker owned-handle reads from the dated N1 requirement. Offline tests must reject static/replayed, malformed/partial/oversized, token/writer-changed and late markers while accepting strictly increasing sequence/time. Freeze script hashes, obtain independent Astra source review, then bind root GO for one serial retained run. Do not change product code, add a personal/preparation check, reset account, build a new asset or use TinyFish for research.

Run exactly five remaining user tasks in order: OpenCode positive → Codex cancellation → OpenCode cancellation → Hermes cancellation → Hermes positive. Each admission rechecks source, old rows/SIDs, current three readiness checks, same QA account and remaining allowance. Stop on any failed/unknown task, unexpected cancellation charge or cleanup. At success, total19tasks/5checks/8receipts/spend4/4 and all3 N2/all3 N1 can be independently reviewed. Only then reconcile OpenSpec/code/scenarios, record docs evidence, publish and activate versioned main with rollback/readback checks. Historical plans/counters above describe earlier proposed ceilings, not extra authorization.

## 2026-10-17 TASK-15 — Codex N1 provenance repair and four-task continuation

The reviewed heartbeat package's first driver stopped before admission on unsafe ambient host TLS; its zero-admission receipt and confirmed shutdown are retained, while finalConservation was unobserved. An independently reviewed strict-TLS resume then passed OpenCode N2 and attempted Codex N1. The latter's native Base64 differed by one diagnostic-string character from the expected writer; the exact-token gate never read the marker, the task completed, and failure cleanup removed the sandbox. Final conservation passed. Current16tasks/5checks/6completed receipts/spend3/3, personal4/user9/preparation0. Codex and OpenCode N2 are passed slices; all3N1 and Hermes N2 remain open.

Ops Sol prepares **only a separate GO=false operational QA provenance repair** with structural/AST or equally narrow fixed-position comparison that accepts the observed diagnostic-string difference and rejects every code/path/timing/predicate/import/other-literal mutation. Offline replay against sanitized existing event data and mutation negatives precede independent Astra exact-byte review. Preserve two-read heartbeat, actual UI2s, terminal/no-late-completion, relay/GET404 and existing N2 report/audit checks. No product code, asset, image, provider cap or personal/preparation changes.

After frozen repair review, one new retained package may admit exactly four users in order Codex cancel → OpenCode cancel → Hermes cancel → Hermes positive. Cumulative user ceiling13, full20tasks/5checks/8receipts/spend4/4, only+1search/+1fetch unit under existing4/4. Recheck all16old rows/events/artifacts/receipts/settings/FM/migrations/main, current readiness, oldSID404, owned process/ports and strictTLS before startup/admission. Each cancellation stays web-bound while spent3/4 and must be zero charge. Fail/unknown stops without replacement. All-runtime QA, independent fleet review, integrated tests/docsrecord and publication/main cutover stay separate gates. Older counters above are historical.

## 2026-10-18 TASK-16 — Hermes CLI discovery repair via Autopilot

Exact four-task QA proved N1 cancellation for Codex/OpenCode/Hermes with zero web spend; Hermes valid N2 failed `TaskLocalAuditCaptureDeadline`, with pending audit, terminal-only native tool catalog, no managed calls/receipts and latched invalid native record. Driver stopped at30 polls/~25s and interrupted the task before its300s product deadline. Final conservation passed:20tasks/5checks/6receipts/spend3/3; cumulative personal4/user13/preparation0. These are not Hermes N2 success or a reason to spend the remaining unit blindly.

The pinned source-filter mismatch is now established from official Hermes commit818c13b/blob b1cbbb39: `--toolsets ...mcp-manus_web` cannot select configured server key `manus_web`. Dispatch a **new corporate Autopilot GPT-6 Sol** task from exact ab53de3 seed using the independent `HERMES-MCP-CLI-FILTER-AUTOPILOT-BRIEF.md`; root does not author product code. Change only web-enabled Hermes CLI selector and Hermes-only web config digest unless causal tests require a separately reviewed scope expansion. F1 pinned filter/discovery red/green; F2 full CLI with owned MCP/fake model and structured stdout; F3 exact guard/offline/PATH controls; F4 real PostgreSQL stale/new digest and no transport on stale; F5 malformed stdout stays fatal. Preserve all prior N1/N2 outcomes and18 earlier QE conditions. If F2 cannot run locally, report unverified and separately qualify keylessly before paid Hermes N2.

Operational QA owner separately corrects audit polling count/cadence under the original120s/product deadline, with pending→complete and pending-only offline tests, then independently reviews a fresh Hermes-only GO-false package. Conditional one additional user would make cumulative14/full21tasks/5checks/8receipts/spend4/4, using only1search+1fetched URL; no new personal/preparation. This is a planning ceiling, not live admission GO. After exact returned source, root reruns canonical local/QE tests, new Hermes native acceptance, fleet review, OpenSpec drift/docsrecord, publication and versioned main activation.

EXPECTED_CODE_TARGETS:
- packages/shared/src/codex-execution-contracts.ts
- packages/shared/src/opencode-execution-contracts.ts
- packages/shared/src/hermes-execution-contracts.ts
- packages/shared/src/index.ts
- apps/api/src/services/web-policy.ts
- apps/api/src/services/runtime-admission.ts
- apps/api/src/services/web-budget.ts
- apps/api/src/routes/tasks.ts
- packages/sandbox/src/mcp-relay.ts
- packages/sandbox/src/managed-web-profile.ts
- packages/sandbox/src/sandbox-manager.ts
- packages/sandbox/src/codex-profile-guard.ts
- packages/sandbox/src/opencode-profile-guard.ts
- packages/sandbox/src/hermes-profile-guard.ts
- packages/sandbox/src/codex-runtime-adapter.ts
- packages/sandbox/src/opencode-runtime-adapter.ts
- packages/sandbox/src/hermes-runtime-adapter.ts
- packages/sandbox/src/harness-preparation.ts
- apps/web/src/components/task-create-dialog.tsx
- scripts/runtime-images/Dockerfile.hermes-mcp
- scripts/runtime-images/build-hermes-mcp-template.mjs
- scripts/runtime-images/hermes-mcp-packaging.test.mjs
- apps/api/src/__tests__/web-capability-db.test.ts
- apps/api/src/__tests__/web-budget-db.test.ts
- apps/api/src/__tests__/web-capability-races-db.test.ts
- apps/api/src/__tests__/hermes-runtime-db.test.ts
- apps/api/src/__tests__/personal-runtime-availability.test.ts
- apps/api/src/__tests__/tinyfish-provider.test.ts
- apps/api/src/__tests__/harness-http-db.test.ts
- apps/api/src/__tests__/harness-route-validation.test.ts
- apps/api/src/__tests__/harness-library.test.ts
- apps/api/src/__tests__/harness-source.test.ts
- packages/sandbox/src/__tests__/sandbox-manager.test.ts
- packages/sandbox/src/__tests__/hermes-manager.test.ts
- packages/sandbox/src/__tests__/codex-profile-guard.test.ts
- packages/sandbox/src/__tests__/opencode-profile-guard.test.ts
- packages/sandbox/src/__tests__/hermes-profile-guard.test.ts
- packages/sandbox/src/__tests__/codex-runtime-adapter.test.ts
- packages/sandbox/src/__tests__/opencode-runtime-adapter.test.ts
- packages/sandbox/src/__tests__/hermes-runtime-adapter.test.ts
- packages/sandbox/src/__tests__/hermes-cli-mcp-filter.test.ts
- packages/sandbox/src/__tests__/harness-preparation.test.ts
- packages/sandbox/src/__tests__/web-mcp-server.test.ts
- packages/sandbox/src/__tests__/mcp-relay.test.ts
- apps/web/src/components/task-create-dialog-personal.test.tsx
- apps/web/src/components/task-event-item.test.tsx
- e2e/mcp-web.spec.ts
- packages/sandbox/assets/web-mcp-server.ts
- packages/sandbox/src/deadline.ts
- apps/api/src/services/runtime-configs.ts
- scripts/test-db.mjs
- playwright.config.ts

- packages/sandbox/assets/mcp-protocol-audit.ts
- packages/sandbox/src/__tests__/mcp-protocol-audit.test.ts

### TASK-16 dated F2 pre-admission checkpoint — 2026-10-18

- [x] Independently reviewed [attempt5 RED + attempt6 GREEN cross-run composite](HERMES-COMPOSITE-VERIFIER-REVIEW.md), with immutable receipts/package pins and differential main-turn/title fixture invariance. Historical overall FAILs, `sameSandbox=false` and `sameSandboxPairedPass=false` remain unchanged.
- [x] Independently reviewed [offline/source product-wrapper bridge](HERMES-WRAPPER-BRIDGE-INDEPENDENT-REVIEW.md) for argv/profile/env/PATH/stdout/refusals. `productLauncherExecuted=false`; local signal exit semantics are INCONCLUSIVE.
- [x] Adopted only the [F2 pre-admission composed prerequisite](HERMES-PREPAID-F2-CONTRACT-ADOPTION-DECISION.md). It permits consideration of a separately reviewed one-task package, not its execution.
- [ ] Bind and independently review actual same-task guest product-wrapper witness, final one-task package and audit deadline integration; freshly verify20/5/6/spend3/3, caps4/4, source/build/asset/readiness/old404, then separately approve owned startup and admission.
- [ ] One valid-only Hermes N2, at most one POST without retry; success-only21tasks/5checks/8receipts/spend4/4, cumulative user14. Require exact task-local audit, managed search/fetch, model-authored cited report, authenticated UI downloads, terminal success and owned404. Then independent fleet/docs/release gates remain.

### 2026-10-18 TASK-8/9 S5B-ERR evidence correction

The [sanitized read-only event projection](CODEX-ERROR-PATH-EVIDENCE-CORRECTION-REVIEW.md) identifies the old Codex invalid-port call's result as native approval-policy-never refusal, not host `invalid_arguments`. Preserve that failed task and zero ledger delta; do not count it as live host URL rejection or N2. Local host-validation and Hermes keyless fake-host scopes remain separate; live Codex/OpenCode host error and error recovery are open. No new task or allowance is allocated to correct this evidence classification.
