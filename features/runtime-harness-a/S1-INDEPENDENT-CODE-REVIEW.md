# Independent S1 code review

Reviewed uncommitted remote snapshot `c3005ec3-59f8-52f9-a7e4-cb65b7530d6b` applied over `09671534` in `/tmp/cloudru-manus-s1-review`: tracked diff plus all untracked additions (36 changed paths). Read code-critic, approved S1 brief and prior review resolution; recalled project memory. **NO-GO for acceptance of this snapshot.** Findings below are static source traces; reviewer ran no tests and changed no product code. Later remote fixes need delta review.

## God-object growth (BLOCKING)

**G1 — New test surface added to an over-limit module.** `apps/api/src/__tests__/task-endpoints.test.ts:59–70` adds a new parameterized selection test to an existing module now 805 lines. Code-critic Section A explicitly applies its ≥700-line rule to any file, and supplies no test-file exemption. Move the new selection endpoint coverage to a focused module (or split this suite); existing assertions modified in place are not the issue.

## Security violations (BLOCKING / HIGH)

No new cross-owner access or credential disclosure found. All new routes use existing authentication; library mutations and selection serialize on the owned user row; revision lookup checks ownership/current/nondeleted identity. No extra secrecy guarantee against deliberately activated native code is imposed.

## Architectural concerns (HIGH / MEDIUM)

**F1 / HIGH — Production route dependency does not match handler contract.** `apps/api/src/app.ts:116` registers `{ harnessLibrary, runtimeStatus }`; `apps/api/src/routes/harness-library.ts:9,24–45` accepts and dereferences `opts.library`. Every library/preferences read/write therefore fails with an undefined dependency in the real app. Settings cannot load/create a harness and composer never acquires its mandatory library. `as never` suppresses the useful type check. Supply the correctly named typed dependency and exercise a request through actual app registration, not just the service in isolation.

## Anti-pattern violations

No separate finding beyond the unchecked dependency boundary in F1.

## Type / contract issues

**F2 / MEDIUM — Template text is promoted to verified immutable identity without evidence.** `apps/api/src/services/harness-selection.ts:27–31` sets `templateIdentityKind='immutable'` and `imageDigest` solely by matching a `sha256` suffix in the configured E2B template string. No resolver or verified operator metadata establishes that the E2B reference identifies that immutable image. Task detail then hides the unpinned warning. This contradicts the S1 contract to leave unobserved identity unknown and never infer verification from alias text. Until verified identity is supplied, keep the reference honestly classified as alias; this does not require implementing the later runtime registry now.

## Edge-case sweep

**F3 / HIGH — Conflict recovery silently rebases stale edits onto the newest revision.** `apps/web/src/components/runtime-settings-a.tsx:23–28` reads `expectedRevisionId` from the current library each time Save is pressed. If two tabs edit revision N, tab B saves N+1; tab A receives 409, calls `load()`, but preserves its old textarea. The next Save now submits B's N+1 revision ID with A's stale content and overwrites B's changes without explicit reconciliation. Changing defaults while an editor is open also refreshes the library beneath the draft. Capture the edited revision with the draft and keep it on conflict; require explicit reload/reconciliation before resubmission. Test this two-tab conflict at the component/API boundary.

**F4 / MEDIUM — Stale task selection has no in-place recovery.** `apps/web/src/components/task-create-dialog.tsx:36–45,58–65` loads the library only at mount; a 409 only sets an error. Editing/deleting the chosen harness or changing defaults elsewhere leaves every explicit picker option/version stale. Retrying sends the same rejected choice; a failed initial list request likewise never retries. The only recovery is navigating/reloading and losing the typed task. Refresh library on an explicit retry/stale response, preserve task text, and require the user to choose again where needed. Test initial-load failure and concurrent harness edit while composing.

Base initialization and service-level edit/delete/submit interleavings are correctly serialized by the user-row transaction in the reviewed code. Old tasks permit null snapshots. New submitted tasks embed their instruction text and captured reference; later edits cannot mutate that JSON. Large-history retrieval remains unbounded, but no arbitrary scale requirement is introduced as a finding here.

## Test quality

Real PostgreSQL tests are present and included by `scripts/test-db.mjs`; their conditional skip is expected outside the DB suite. They cover service ownership, base initialization and revision races. The new web test calls the picker directly and does not exercise settings conflict recovery or HTTP registration. The browser scenario would expose F1 if actually run; it was explicitly unexecuted in remote evidence. Add focused regression coverage with F1/F3/F4 fixes rather than treating service tests as proof of the real route/UI boundary.

## Process / done-ness gaps

The supplied OpenSpec note honestly says acceptance remains open and DB/migration/browser checks have not passed remotely. Root owns final tests, current-head independent review and fresh live receipt. No new pass claim is made here.

S1 conformance: owned manual library/defaults, selection transaction, immutable instruction snapshot, model preservation, Claude context handoff and task-detail display are implemented in code; real route wiring and conflict recovery diverge as above. Actual image identity remains an intentionally limited S1 alias contract, but F2 overstates it. Imports, recipes and other runtimes are explicitly pending and are not defects in this slice.

## Production safety

Migration is additive; historical tasks retain nullable snapshots. No destructive schema change found. Later S3 cleanup reconciliation and keyless execution are outside this diff and not considered implemented by it.

## Suggestions only (LOW)

None.

## Open questions for the parent

None needed for the findings above.

## Skipped checks (transparency)

Per code-critic, no tests/lint/typecheck/browser/live commands were run, and no product files were edited. No deployed Cloud.ru/E2B readiness was inferred from mocks, existing images or historical diagnostics. No architecture/vision or degradations artifact was available; approved S1 brief and explicit alias/trusted-source exceptions govern this review. CI collection beyond the supplied package/test-db selectors was not verified; no CI configuration was present at the inspected `.github` path. Existing task runner durability and swallowed cleanup behavior were not raised as new S1 defects because this diff preserves them and S3 owns their approved changes.

## Superseding fix-delta review — snapshot 96d89f96

Reviewed full snapshot `96d89f96-f521-505d-ad13-78353fca1e14` over the same `09671534` base using `/tmp/cloudru-manus-s1-fixed.patch` (38 remote paths), current files and patch-to-patch comparison. **Scoped code-review PASS for S1: G1 and F1–F4 are resolved; no additional actionable defect found in the fixes.** This supersedes the previous snapshot's NO-GO. It does not establish test passes, live readiness or feature acceptance.

- **G1 closed:** selection HTTP cases moved to `harness-route-validation.test.ts`. The old large endpoint suite now only receives in-place assertion changes, which the skill permits.
- **F1 closed:** actual app registration supplies typed `library: harnessLibrary`, without the suppressing cast. New `harness-http-db.test.ts` exercises registered app CRUD/preferences with the real DB and is included in `scripts/test-db.mjs`.
- **F2 closed:** S1 always records alias identity and null unverified digest; a sha256-looking selector gets the same honest treatment in a regression test.
- **F3 closed:** editor captures revision and original name with the draft. Background library refreshes no longer replace these expected values. A 409 retains the draft and disables save; replacing it requires the explicit “Загрузить актуальную версию и заменить черновик” action. Backend compares both revision and original name while holding the owner lock. Name-only updates no longer manufacture instruction revisions, and stale-name writes are tested. The new browser scenario covers two-tab instruction conflict, retained draft, disabled save and explicit reload.
- **F4 closed:** initial list failure offers retry; a stale submission refreshes the library while retaining task text, clears rejected selection and requires a fresh choice or explicit current-default action before the submit button enables. Browser regression covers initial list failure and stale revision recovery.

Fix-delta sweep also checked request/client `expectedName` agreement, owner lock retained across rename, fresh task snapshots after name-only edit, deleted item handling during explicit editor reload, focused test collection and captured-reference execution. No new auth boundary, provider change, automatic fallback or additional runtime claim introduced by the fixes.

Root owns final DB/browser/typecheck/build/docs validation and fresh actual Claude instruction/artifact/cleanup receipt on the accepted head. Reviewer ran no tests and changed no product code. Current review workspace also showed `apps/web/next-env.d.ts` and `docs/evidence/workspace-mobile.png` changes outside the remote patch, consistent with concurrent host validation; those generated artifacts are excluded from this code verdict and must be handled by root. S2+ and later recipe/native-runtime gates remain open.

## Final commit delta review — 7b42229

Verified clean review worktree HEAD `7b42229daf591151f21d2ae24b8804db0813acce`. Reconstructed the prior reviewed 96d89f96 file contents in memory from its patch/base and compared them with final source, including newly added fixture changes. **Final scoped S1 code-review PASS.** G1/F1–F4 remain closed; no additional actionable finding in this delta.

Delete now carries `expectedName` consistently from settings/client through route validation to the owner-locked transaction. A concurrent rename yields conflict instead of deleting the renamed identity, and the real DB test asserts the harness survives. CORS adds PATCH to the existing allowed methods without expanding origins or bypassing authentication; actual-app preflight coverage checks the configured origin. Settings now distinguishes unknown runtime status and partial fetch failure, exposes retry and leaves draft text/revision/name tokens untouched during refresh. The browser test checks retry preserves both draft fields. Fixture pending-count polling waits for the controlled demo runner to be ready before release; its endpoint lives in the E2E fixture, not production app registration.

No runtime selection/execution, snapshot generation, credential injection, terminal-result or artifact path changed relative to 96d89f96. Root reports 15 live checks on that prior snapshot; this review does not relabel them as executed on final commit. Final DB/browser/typecheck results and evidence provenance remain root's acceptance responsibility. The code verdict supports carrying unchanged-runtime evidence with an explicit final-delta assessment, not inventing a final-commit live run. Reviewer performed source review only: no tests, service starts or product edits.
