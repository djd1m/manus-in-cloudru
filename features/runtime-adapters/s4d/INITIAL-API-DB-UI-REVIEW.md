# S4d initial API / DB / UI review

Exact candidate: `7c95a4b5b25609503d1ed11c577efec610fef975`; base: `2ac8523d48094f322b828c26a79c3ac95a12ff19`. Reviewed source in `/tmp/cloudru-manus-s4d-final-review`, using code-critic and the root requirements, architecture, plan, AUTOPILOT and REVIEW-CHECKLIST. Read the root `INITIAL-LOCAL-VALIDATION.json`. No tests or provider operations performed by this reviewer. This is not live acceptance.

Disposition: **changes required for local gates and missing planned evidence**. No new exploitable auth/ownership defect found in the assigned API/UI diff. Native profile/source/parser/helper correctness is separately reviewed and is not approved by this report.

## God-object growth (BLOCKING)

None in the assigned changed files. API app, routes, library/validation services and fixture server remain below the skill's 700-line threshold.

## Security violations (BLOCKING / HIGH)

None found in assigned scope. Hermes goes through authenticated existing routes and owner-locked `authorizeRuntimeLaunch` / `startPersonalCheck`. `requirePersonalReady` checks runtime, latest check, owner, internal task purpose, terminal completion, confirmed cleanup, settings version, FM generation/model and current snapshot/asset identity. Captured credentials leave the transaction only with the admitted task. Public task detail/artifact routes retain internal-purpose exclusion and owner checks; source loading retains source ownership/digest checks. Web capability creation and its host remain explicitly v4/Claude-only.

## Architectural concerns (HIGH / MEDIUM)

None identified in assigned scope; shared lifecycle, settings, preparation and source paths are reused without new services/tables.

## Anti-pattern violations

None added in assigned scope.

## Type / contract issues

No missing Hermes branch found in changed API runtime enums, configs, selection, preparation fingerprints/projections, v7 material extraction, task credential invalidation callback, or web settings/task/detail types. V7 is strict and rejects a web payload; v1–v6 decoder definitions remain unchanged. Existing old-Codex history tests remain applicable. The new v7 schema deliberately accepts only the current Hermes adapter/parser; a future identity bump will need a historical decoder update, but no prior deployed v7 identity exists in this candidate, so this is not a current defect.

## Edge-case sweep

- Default-only edits update runtime preference/default projections without changing settingsVersion/latestCheckId. New Hermes row is disabled/unchecked. Missing Hermes operator descriptor does not substitute the Claude descriptor in actual app construction.
- Explicit invalid Hermes selection reaches refusal; there is no retry/fallback to Claude. Per-runtime selection/config and recipe fingerprint use Hermes consistently.
- Source replacement and recipe edits change the fingerprint; old selected revisions are rejected. Runtime-default deletion protection queries all runtime rows, so it includes Hermes. Historic task source binding stays immutable through `executionMaterialOf`.
- FM key replacement/model change/delete-recreate use existing generation logic. Check settlement cannot restore a superseded latest pointer; disabling increments settingsVersion and clears it. Cleanup admission uses shared owner-wide queries.
- Task picker/settings/recipe editor include Hermes; stale submit refresh preserves the task draft. Personal-state action errors retain a reload recovery path. V7 detail rendering reads neutral material instead of a Claude execution plan. Unpaired tool output reaches the actual independent event component; it has no name/order-based pairing mechanism.

## Test quality

**F1 — MEDIUM: missing isolation guard runs the dedicated Hermes cases in the default browser gate.** `e2e/hermes-runtime.spec.ts:1–5`, `playwright.hermes.config.ts:4`, `package.json:44`. The command sets `S4D_HERMES_LOCAL=1`, but the new spec never checks it. Unlike Codex/OpenCode, all three Hermes scenarios therefore run under `npm run test:e2e` with the default 45-second timeout and shared fixture/rate-limit state, as confirmed by the root receipt. The dedicated config's 120-second timeout and suite isolation are bypassed. Add the existing sibling pattern's explicit-suite guard, then rerun default and dedicated gates. The observed default `POST /api/tasks` 429 is real; this source review does **not** prove the added Hermes traffic is its exclusive cause. Investigate the 429 if it persists after isolation rather than declaring it explained.

**F2 — MEDIUM: the HTTP validation regression still treats supported Hermes as unsupported.** `apps/api/src/__tests__/harness-route-validation.test.ts:15–20`. Its full Hermes selection expects 400 before mocked admission, whereas the newly valid schema correctly admits it and the mock returns 201. Root recorded exactly this failure (293 pass / 1 fail / 66 DB skips). Replace this obsolete fixture with an actually unsupported runtime and add/extend the positive native-runtime admission assertion to include Hermes. Do not restore product rejection merely to make the stale assertion pass.

**F3 — MEDIUM: explicit TASK-5 / NFR-2 acceptance coverage remains incomplete.** `apps/api/src/__tests__/hermes-runtime-db.test.ts:19,52–76` and `e2e/hermes-runtime.spec.ts:98–122,246–296`. The Hermes DB fixture makes Codex/OpenCode unavailable; its default test checks Hermes versus the initial Claude global preference, not preservation of four populated independent defaults. The three browser scenarios cover enable/check, current default/global override, source upload/download, direct-API recipe success, stale key/recheck, failed latest personal check and cancellation. They never exercise disabling/re-enabling Hermes through actual API-backed controls, nor Hermes recipe validation failure/reload recovery through the editor. These were explicitly required in AUTOPILOT/TASK-5; the happy direct-API recipe calls bypass the changed Hermes recipe-editor wiring. Add small focused extensions for those boundaries, preserving existing shared tests rather than duplicating the entire authority matrix. This is an evidence gap, not a claim that those flows are already proven broken.

Existing shared coverage credited (not requested again):

| Required boundary | Existing evidence inspected |
| --- | --- |
| FM replacement/model/delete-recreate generation; superseded/disabled settlement | `personal-runtime-validation-db.test.ts:39,55,81,101` |
| Concurrent default CAS and unchanged check authority | `runtime-settings-db.test.ts:22` |
| Source/recipe invalidation, current Hermes check and owner/private-purpose identity | Four new Hermes DB cases |
| Foreign/stale selection, edit/delete versus submission | `harness-selection.test.ts:38`; `harness-library.test.ts:21,46` |
| Internal probe and credential capture before later settings changes | `runtime-launch.test.ts:42,51,62`; existing route/WS tests |
| Unresolved cleanup admission and late identity | `harness-validation-db.test.ts`, existing personal validation tests |
| Historical prior Codex snapshot reads and launch revocation | `codex-runtime-db.test.ts:49`; `task-repository.test.ts:450` |
| Generic editor conflict/draft and panel disable behavior | Existing recipe editor/personal panel component tests and shared harness browser cases; these do not replace the explicitly requested API-backed Hermes disable/recipe-failure checks |

`test-db.mjs` correctly registers the new suite. Its four cases are not inherently too few; the issue is the narrow missing cross-runtime/default and API-backed UI boundaries above. Root's 66 actual DB passes are distinct from the 66 skips in the ordinary API run. Synthetic ready receipts in the DB tests are explicitly labelled authority reconstruction; browser readiness is obtained through actual check routes backed by synthetic sandbox fixtures, not live Hermes.

## Process / done-ness gaps

TASK-1 API registry/config/admission/identity wiring is implemented. TASK-5 compact UI wiring and DB runner registration are implemented, with F3 evidence gaps. TASK-6 is not complete: root's exact-source API and default-browser gates are FAIL. Independent source review does not turn those failures into passes. Requirements FR-1/FR-3/FR-9 and NFR-1 appear implemented in assigned source, subject to the native review; NFR-2 remains incomplete. TASK-2–4 native execution claims belong to the separate runtime review.

## Production safety

Shared helper bytes changed; descriptor/readiness refresh is still a root-owned prerequisite. No claim is made that old operator assets remain current. No new live/provider action was authorized or performed by this review.

## Suggestions only (LOW)

None promoted to findings. Minor fallback copy in `personal-runtime.ts` still calls an unavailable Hermes build “OpenCode”; it does not bypass availability or admission.

## Open questions for the parent

None requiring owner clarification. F1–F3 can be addressed by Autopilot under the existing scope.

## Skipped checks (transparency)

No test/lint/typecheck execution, provider calls, UI automation or live artifact/404 checks by this reviewer. Root receipt supplies the local execution results. Native parser/profile/helper/source implementation is delegated to the other independent review; API callers into it were traced here. Architecture vision/degradations files are absent. `dz recall` was run before conclusions; it confirmed the Autopilot-only coding and local-versus-live evidence boundaries.
