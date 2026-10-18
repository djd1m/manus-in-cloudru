# Independent Hermes Autopilot exported-patch source review

2026-10-18, GPT-6 Astra. **NO-GO for treating this snapshot as completed Hermes repair/source-QE; return two bounded test corrections to Autopilot. The two product edits themselves are narrowly correct by source inspection, with no confirmed privilege-widening defect.** Applying exact bytes into an isolated review workspace for tests is distinct from accepted main integration/publication; this reviewer applied nothing and ran no tests/live operations.

Corporate task122267fe-9206-4975-8182-82f8c1932f56, coder GPT-6 Sol; root reports applied planning=false/validation=false and platform stop push_forbidden. There is no delivered MR/head commit for these bytes. Review artifact `/tmp/manus-s5b-hermes-autopilot-diff.patch` independently hashes `dc5bc109cdf412dd1ba1ab4664e84c7e6c5d25328cd9995bc199640d2ee0518e`; exact clean seed checkout HEAD `1f4b317f8ca80963db8597892030cc6217d0b289` confirmed. Root reports git apply --check PASS. Snapshotd23a9c16 provenance is a platform receipt, not a Git commit; any eventual delivered SHA must be reconciled to this patch and follow-up before reuse of review.

Read complete eight-file patch, seed implementation/fixtures, independent Hermes brief and pinned filter facts. No source patch, checkout mutation, provider/model/E2B call or resource admission performed; only this report written.

## God-object growth (BLOCKING)
No concern: two in-place product changes, focused existing tests.
## Security violations (BLOCKING / HIGH)
No confirmed widening. Hermes web-only argv changes terminal,file,skills,mcp-manus_web to terminal,file,skills,manus_web; offline argv remains exactly unchanged. Registered native toolset/event names and managed config key remain unchanged. No all/*, foreign server, native-web enablement, added credential, provider endpoint, API/schema, image, launcher or parser change. The existing exact final config guard remains authoritative; added guard tests reject foreign server and prompts=true.
## Architectural concerns (HIGH / MEDIUM)
Hermes-only webMcpConfigDigest changes to v2/cli-server-key; Codex's approvedv2 and Claude/OpenCodev1 remain explicitly asserted. Existing admission→manager→reserve consumers call the same digest helper, so old captured Hermes bindings refuse and current captures use new policy. Image/offline adapter/parser identity is not artificially churned; no new readiness seed/check is introduced. The changed web semantic is bound by the web digest rather than transplanted into old snapshots.
## Anti-pattern violations
No new product mechanism. Additional tests reuse canonical manager/guard/realDB paths; no duplicated runtime registry or approval bypass.

## Material test findings

**HERMES-T1 — MEDIUM: manager stale-digest negative is confounded by missing MCP qualification.** New test `packages/sandbox/src/__tests__/hermes-manager.test.ts`, added at hunk `@@ -78` (new test around79–92), builds stale snapshot directly from fixture(). Its `asset` at seed12–16 lacks webMcpClientQualification. Initial SandboxManager binding check at155–158 rejects either stale digest **or unqualified Hermes asset** with the same Web capability binding unavailable error. Thus deleting the manager current-digest check still makes this test pass for an unrelated reason. The existing web-positive test explicitly adds qualification; the new stale test does not. Its zero sandbox.commands assertion also does not directly establish zero factory.create calls because fixture's factory is not spied.

Correction: use otherwise identical qualified owned web-positive fixture, change only configDigest to exact historicalv1, assert zero factory.create and zero host.call; retain a matching-current-digest positive reaching native runner. This is a bounded test repair, not a demonstrated product digest bypass.

**HERMES-T2 — MEDIUM: required F1 actual pinned filter/discovery regression is absent.** No new hermes-cli-mcp-filter.test.ts, pinned fixture or actual pinned function invocation is present in the eight-file snapshot. Runtime test checks emitted argv regex and string replacement only. Those assertions protect text but cannot establish the pinned CLI configured-key selection/alias-discovery behavior required by F1. Root's earlier standalone offline proof is useful diagnosis; it is not a delivered candidate test tied to generated argv/config. Add an executable keyless red/green test using the exact pinned unmodified filter plus actual name-filter/alias path, immutable upstream provenance and generated candidate selector/config; old prefix excludes owned server, bare key includes only owned key and excludes a configured foreign key. Do not substitute source substring assertions or duplicate the filter in test code.

## F1–F5 coverage, without invented passes

| Gate | Inspection result |
| --- | --- |
| F1 pinned causal selection | Missing; HERMES-T2. Literal selector patch is consistent with independently verified pinned source but test is not delivered. |
| F2 full CLI/maintained MCP/fake model/stdout | No test/receipt in snapshot. Explicitly UNVERIFIED. Brief permits separately reviewed keyless qualification if exact runtime unavailable; do not pretend source/string/manager mocks close this gate. Paid Hermes N2 remains NO-GO. |
| F3 security/offline/PATH | Existing positive manager source/PATH and guard tests retained; argv new test asserts removing only managed selector reproduces exact offline bytes. Foreign/prompts negatives added; no relaxed guards. Actual execution still required. |
| F4 realDB stale/new authority | Existing causal Codex test parameterized to Hermes. Qualified webSnapshot supplies valid Hermes asset; old digest matches stored+host while current policy differs; valid owner/bundle/generation/deadline/account/sparequota retained; zero new receipt/transport/spend and historical row equality, current-v2 one-dispatch positive remain. Existing hermes-runtime-db actual admission loop asserts current digest for explicit/default Hermes. Manager seam needs HERMES-T1 correction. |
| F5 stdout | New parser regression proves malformed record latches failed state after later result; product parser unchanged. This preserves strictness but does not prove corrected full CLI emits only structured stdout. Exact historical invalid line remains unknown; no blanket tolerance introduced. |

## Unrelated changes and readiness

Removing Hermes from Codex's old “other runtimes keepv1” loop is justified because Hermes now intentionally becomesv2. New Hermes runtime test still asserts Codexv2, Claudev1 and OpenCodev1 exactly, so that removal is not hidden regression weakening. Remaining six changed test files concern the narrow selector/digest/security/stdout contracts. No unrelated product path changed.

Only web digest changes; requirePersonalReady's existing asset/model/credential/source identity behavior remains unchanged. Existing offline personal checks are not inherently stale solely because this web selector digest changes. Old captured Hermes web snapshots must fail under new digest as intended; do not force new checks by editing image/operator identity or seed success.

## Platform and completion boundaries

push_forbidden prevents a Git delivery/MR, but does not show a product-code defect or a failed test. Conversely exported patch plus apply-check does not establish build/test PASS or delivery. Preserve platform failure evidence separately from HERMES-T1/T2. Root may return the exact reviewed snapshot and two test findings through normal corporate Autopilot flow; no local coder substitution, commit fabrication or lost prior changes.

Required follow-up: qualified single-dimension manager test, pinned causal F1 test/provenance, honest F2 availability statement/evidence. Preserve the narrow product selector/digest edits and strict parser. Then root applies/imports only exact Autopilot bytes into an isolated reviewed seed, obtains final diff/SHA or explicitly retained snapshot provenance, runs full relevant local gates including real PostgreSQL, and refreshes existing QE lineage. No counts from priorab53 apply to changed tests automatically.

No new paid task justified by this source review. Full-CLI fake-model/host qualification and structured stdout must close before a separately reviewed Hermes-only N2 continuation. Existing3N1 and Codex/OpenCodeN2 remain accepted; failed Hermes task/history/spend remains unchanged.
