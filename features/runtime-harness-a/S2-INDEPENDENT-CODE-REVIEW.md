# Independent S2 code review — domain, application integration and UI

Snapshot `b683c721-2e1c-57de-9f47-a643ebe83f32`, uncommitted tracked/untracked 41-file patch over `8b7f5ddd`, inspected in `/tmp/cloudru-manus-s2-review`. Scope: owned preview/confirm, retention/expiry/replacement, task snapshots and consumption links, catalogue packaging, settings/import UI and associated tests. External transport/archive/staging security receives a separate independent review; this report does not imply those checks passed. Code-critic instructions applied; no tests or product edits by reviewer. **NO-GO for S2 acceptance of this snapshot.**

## God-object growth (BLOCKING)

No new oversized application/test module found in this reviewed slice.

## Security violations (BLOCKING / HIGH)

No demonstrated new owner/auth bypass in this slice. Import routes authenticate, strict confirm input excludes client source/owner/manifests, preview queries bind user, and confirm/replacement serialize on the owner row. Exact source bytes are immutable in DB; task source loading binds source owner to task owner and checks digest/eligibility. Transport/archive boundary conclusions belong to the separate security report.

## Architectural concerns (HIGH / MEDIUM)

**D1 / HIGH — “Use in task” discards the selected library item.** `apps/web/src/components/runtime-settings-a.tsx:77` renders the same `href="/tasks"` for every item. Neither composer nor task page receives a revision/selection from it. Click “Использовать в задаче” on imported set B while saved default is A, then submit: the composer sends omitted selection and the server runs A. This breaks the explicit source→task action and is a silent wrong-source execution, not a label issue. Pass the owned revision into an explicit task-only selection, retain server stale/ownership checks and leave defaults unchanged. Add a browser assertion on the resulting task snapshot after this exact click path.

## Anti-pattern violations

**D2 / MEDIUM — Cancelled async preview can restore abandoned state.** `apps/web/src/components/harness-import-dialog.tsx:32–37` clears the preview/ticket on Close/Escape, but an in-flight `run()` unconditionally writes them back on completion. Closing a slow URL/file preview and reopening the dialog later therefore exposes the abandoned source, and the URL again contains its preview ID. Multiple per-item dialog instances also share that ticket. Invalidate pending results by dialog/request generation and abort where supported; a closed operation must not mutate a new dialog session. The same lifecycle policy should cover delayed catalog/reload callbacks. Test close during delayed preview, then reopen/start another source.

## Type / contract issues

**D3 / MEDIUM — Confirmed-preview reload cannot recover the actual confirmed choices.** `apps/api/src/services/harness-import.ts:31–39,47–53` exposes only original proposedName and confirmedHarnessId; `apps/web/src/components/harness-import-dialog.tsx:25–30,39–43` ignores confirmedHarnessId and reconstructs a fresh confirm form from proposedName and default candidate. Repro: confirm with custom name or one of several entry files, lose the response/reload before ticket removal, then restore the preview. The service correctly rejects the reconstructed different payload with 409, but the UI offers “Добавить” again and has lost the successful choice. Expose/display the existing confirmation result on recovery (including revision/normalized choices where needed), refresh the library and avoid resubmitting invented defaults. Keep different-payload idempotency rejection intact. Test response-loss/reload for custom name and ambiguous entry.

## Edge-case sweep

**D4 / MEDIUM — Keyboard focus escapes on the source-to-preview transition.** `apps/web/src/components/harness-import-dialog.tsx:24,48–55,58–82` focuses the URL input only when `open` changes. Choosing a catalogue item or file unmounts the focused control when `preview` is set, without focusing the new preview. Focus falls to the document; the handmade Tab trap only handles events originating within the dialog, so Tab proceeds through the background page instead of the preview actions. The custom dialog also lacks the existing dialog component's modal/background handling. Use the existing dialog/focus mechanism or explicitly handle focus on each pane transition and modal background behavior. Test keyboard catalogue→preview→confirm/back and focus return, not only mouse clicks.

Service code handles concurrent same-payload confirms, replacement-vs-name/revision change and unsupported-source default selection explicitly. Old v1/null/manual snapshot paths remain present. Read-only previews contain provenance/counts/compatibility without editable composition CSVs. Expiry/source retention logic is present but lacks the boundary tests below.

## Test quality

**D5 / HIGH — Required persisted lifecycle/refusal tests are missing.** `apps/api/src/__tests__/harness-import-db.test.ts:17–47` contains two tests covering ownership, identical concurrent confirms, changed-name retry, overlay snapshot pinning, rename rejection and executable selection/default refusal. It does not exercise expiry (including idempotent confirmed retry after expiry), preview quota/reclamation with referenced-source retention, wrong digest/entry/no-write behavior, successful source replacement preserving overlay and old submitted task source, or corrupt/missing source failure before sandbox allocation. These are explicit S2 dispatch acceptance cases for new persistence/retention code, not speculative scale requests. Add focused real-DB tests plus the actual execute-task/source-loader boundary for failure-before-allocation. Existing browser catalogue/SKILL/ZIP tests do exercise registered API persistence, so this is not a claim that all tests are service-only. Browser coverage also does not currently exercise D1–D4 or the ordinary Git input path; add those relevant acceptance paths.

## Process / done-ness gaps

K2 evidence explicitly labels its result pre-code and notes implementation path/export changes. Root must refresh dispatch/diff gates and run final tests against returned fixed source; this report does not endorse the historical K2 line as a code check. The S2 live entry+sibling-reference/artifact/cleanup receipt remains an acceptance gate. A fake staging test alone cannot establish real CLI consumption.

Contract conformance: durable owned previews, immutable source rows, no confirmation refetch, metadata-only name/entry confirmation, v2 snapshot plus v1 compatibility, overlay-preserving edit/replacement and passive-source context bridge are represented in code. Explicit use-in-task and reload/cancel/keyboard recovery diverge as above. Further executable recipes/native runtimes remain deliberately out of scope.

## Production safety

Catalogue resolution is relative to module URL; API build copies catalogue into dist, and the existing Docker build invokes that package build. This is correctly wired at source level, but production-dist execution remains root's validation job. Migration is additive for existing manual revisions and snapshots. Runtime source loading occurs before sandbox creation and verifies bundle digest. No live-readiness claim is inferred from that source trace.

## Suggestions only (LOW)

None.

## Open questions for the parent

None required for the fixes above.

## Skipped checks (transparency)

No tests/lint/typecheck/browser/live execution was performed, per reviewer instructions. External DNS/HTTP/ZIP security and low-level sandbox staging checks are delegated to `/root/s2_source_security_review`; this report checked their application connections, not their full implementation. Existing S1 lifecycle limitations and later recipe/MCP/runtime work were not raised as S2 defects. Reviewer changed only this report in the main workspace.

## Fix-delta review — d10a80df

Reviewed snapshot `d10a80df-57d8-543b-bca7-74432f842de2` over the same `8b7f5ddd` base, `/tmp/cloudru-manus-s2-fixed.patch` plus changed files/new tests. **NO-GO remains, narrowed to D2 lifecycle completion and D5 remaining persistence coverage below.** No tests or product changes by reviewer; separate source-security review still applies.

- **D1 closed in code:** the action carries the chosen revision in the tasks URL; composer resolves it against the owned active eligible library and emits an explicit task-only selection. Missing/stale choice requires reselection. New browser scenario clicks the link, asserts resulting task snapshot and unchanged default.
- **D3 closed in code:** preview GET returns target binding, confirmed revision/display name and selected entries; recovery shows the existing result and refreshes the library instead of reconfirming reconstructed defaults. New lost-response test uses custom name plus ambiguous entry and checks both recovered values. Owner check remains before lookup disclosure.
- **D4 closed in code:** source/preview/confirmed pane changes explicitly focus an extant control; overlay and modal semantics were added, existing Tab loop retained. Browser assertions check preview/reload focus and close focus return.
- **D2 partly fixed:** `run()` and preview restoration now use generation tokens, so late preview results cannot restore a closed session. However `harness-import-dialog.tsx:45–51` `confirm()` still has unguarded success/error/finally callbacks, and the confirmed-result “Обновить библиотеку” action uses unguarded `.then(close)`. Repro: submit confirmation A, close while response is delayed, reopen and begin preview B, then release A. Its late callback calls `close()`, clears B's ticket/state and changes B's busy/error state. Persisted A should stay saved, but its delayed UI completion must not close a newer session. Capture generation for confirmation/refresh completion as for preview, preserve library refresh semantics, and add the close/reopen/delayed-confirm regression.
- **D5 partly fixed:** added real-DB expiry/no-write, same-confirm retry after expiry, wrong digest/entry refusal, name recovery, overlay preservation on replacement and expired-source reclamation; added corrupt-bundle execute-task refusal before sandbox allocation. Ordinary URL/tag browser flow now goes through injected external transport and real route/DB. Two bounded required cases remain: (a) max-five active preview admission, including concurrent creates crossing the boundary, no extra source rows on rejection and recovery after expiry; (b) a submitted **imported v2** task retains and actually loads its original bytes after source replacement, plus missing/foreign-source refusal through the actual repository. Current replacement test starts a manual v1 task, while the corrupt execute-task test substitutes `loadSelectedSource`; neither exercises the new repository's owner/digest lookup and old-source reference. Add focused real-DB repository coverage and keep allocation refusal asserted for source load failure.

New `confirmedDisplayName` schema/migration/client fields align, the normalization/idempotency contract remains stable, and test transport injection does not introduce a request-controlled network bypass. Current workspace also has host-generated next-env/screenshots outside the remote patch; they are excluded from this source verdict. Final runtime/import/cleanup evidence remains root's responsibility and must identify exact tested source.

## Final remote commit review — dc073f2

Verified clean review worktree at `dc073f256b33b5f1d819a66781c81b8690b54eaf`. Compared previous d10 patch contents against final source and inspected added DB/browser assertions. **One MEDIUM fix-delta issue remains; no clean acceptance verdict yet.** This is a bounded UI recovery fix, not a security escalation or architecture objection.

**D5 closed:** real-DB tests now concurrently submit six previews, assert exactly five persisted previews/sources and one 429, load old imported-v2 bytes through the real repository after source replacement, compare the new bytes independently, and exercise missing/digest-mismatch/foreign-source rejection through real repository plus executeTask before sandbox allocation. Earlier expiry/reclamation tests remain. These are meaningful checks of the named boundaries; root owns their actual final execution results.

**D2 close/reopen case closed, but D2b / MEDIUM introduced by fix:** `apps/web/src/components/harness-import-dialog.tsx:54–71,102` now guards confirmation/confirmed-refresh callbacks with generation tokens. However the enabled **Назад** button invalidates generation and clears preview without clearing `busy`. Press Add, then Back before confirmation resolves: source pane renders with `busy=true`; the old promise's guarded finally cannot reset it. Catalogue, file upload and URL submit remain disabled even after the response completes. Closing/reopening recovers, but normal in-dialog Back/retry is broken. Either disable Back during pending confirmation/refresh, or make its cancellation transition reset busy/error while invalidating old callbacks; test delayed confirm→Back and verify the source pane remains usable. Existing new browser coverage tests Close/reopen, which follows a different handler that already resets busy.

D1/D3/D4 remain closed. Catalogue callbacks and delayed focus return now also guard against an obsolete session; file input resets after selection so retrying the same file can fire again. Group-labelled library cards make selected-action browser assertions precise. No new domain/source-snapshot defect found in this final delta. Transport/archive changes are owned by the parallel security reviewer.

Preview metadata remains read-only, catalogue requires no typed metadata, URL uses one field and add is separate from activation. Always-visible digest/composition details may merit later presentation polish but are not a new acceptance blocker; no collapsed-details change is claimed implemented. Root's rejected optional polish instruction is not treated as delivered work.

No tests or product edits by reviewer. S2 live imported-entry/sibling-reference/artifact/cleanup proof and final test evidence remain separate from this source-review finding.

## Final small follow-up — 9b552cf

Verified clean review checkout at `9b552cf6677829e6ebd9e1e9c9885562022df695` and inspected the three-file delta from dc073f2. **Scoped domain/UI code-review PASS. D1–D5, including D2b, are closed.** No additional actionable UI regression found in this delta.

`backToSource()` now invalidates outstanding callbacks and clears preview, ticket, busy and error together. Its pane transition reuses the existing focus effect; old confirmation/refresh callbacks remain generation-guarded. The new delayed-confirm→Back browser case waits for the old response, asserts a new source is enabled and its preview/ticket survives, and checks saved default is unchanged.

Compact preview now shows name, nonzero composition counts and eligibility first. Source ref, resolved commit, digest and file paths remain available in the collapsed “Состав и версия” details. The summary participates in the modal Tab loop; no hidden interactive controls are added inside the details. Tests assert preview focus, details visibility and summary→Close keyboard wrap. This presentation change is now actually in the Autopilot follow-up commit, superseding the earlier note that polish was absent.

The remaining third file changes only TLS-test portability; its security assessment belongs to the parallel reviewer. No application persistence/runtime/credential execution path changed in this tiny follow-up. Reviewer ran no tests or services and edited no product code. Final test results, separate security-review verdict and fresh live source-entry/reference/artifact/cleanup evidence remain root's S2 acceptance gates; this PASS does not substitute for them.

## Full-suite fixture isolation follow-up

Root reported the final 9b552cf full browser run passes the import scenarios then fails four legacy pending-count assertions. Static inspection confirms a **MEDIUM test-isolation defect**: `e2e/runtime-harness-import.spec.ts:92–119` creates a demo task for the use-in-task snapshot/default check and ends without releasing it. `e2e/fixture-server.ts` retains its run-agent resolver in the shared pending Set until `/__e2e/release`. Subsequent tests see two pending tasks instead of one, fail before release and compound the leak.

Minimal approved correction direction for Autopilot: test-only change; capture the created task ID, preserve snapshot/default assertions, wait for exactly one pending task, release exactly one, await the owned task's terminal completed/artifact result and zero pending. Use bounded finally/fixture cleanup when post-create assertions fail so later tests do not inherit the resolver. Keep the exact pending/released count assertions and all application code unchanged. Rerun the complete browser suite with a fresh fixture process; an existing leaked process is not a valid clean verification baseline. No product/runtime defect is inferred from these cascading counts, and full-suite acceptance remains open until corrected tests pass.

## Final test-only cleanup — f4385bd

Verified HEAD `f4385bd58cb4e591d05347626fdacd6d0bda5ce1`; the diff from 9b552cf changes only the use-in-task E2E lifecycle. **Scoped domain/UI/test-delta review PASS; the fixture leak finding is closed.** Product code remains identical to reviewed 9b552cf.

The test captures the created task ID from its 201 response, retains chosen-revision and unchanged-default assertions, waits for exactly one pending runner, releases exactly one, awaits completed status and downloadable artifact, then asserts zero pending. A bounded finally path releases the fixture after a post-create assertion failure. Its greater-than-zero wait is cleanup readiness only; release still asserts exactly one, and the successful behavior path retains exact count checks. No product assertion was weakened to conceal the leak.

Root reports product-code API/sandbox/web/DB/typecheck/build and live/real Git transport evidence separately; reviewer did not rerun or independently certify those executions. Final full browser run on a fresh fixture is still root's acceptance gate. Preserve exact provenance: production code 9b552cf, final test-only head f4385bd, live attempt receipts including the earlier newline mismatch. Host-generated `apps/web/next-env.d.ts` is outside this committed delta and excluded from this verdict.
