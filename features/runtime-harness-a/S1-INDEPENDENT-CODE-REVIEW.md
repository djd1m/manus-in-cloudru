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
