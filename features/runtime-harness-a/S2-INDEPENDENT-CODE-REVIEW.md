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
