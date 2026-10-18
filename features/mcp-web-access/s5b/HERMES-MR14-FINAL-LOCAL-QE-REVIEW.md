# Independent final local QE — Hermes MR14

2026-10-18, GPT-6 Astra. **GO for source/local QE on exact MR14 `7a5687be412f64070dbfe68889ed82a5e9dd7915`. F2 full native CLI remains UNVERIFIED; no production activation, paid/native Hermes N2 or release GO.** Reviewer inspected source and root-produced completed logs; did not execute tests, change product files or perform live operations.

Worktree `/tmp/cloudru-manus-s5b-hermes-final-review` HEAD independently matches final commit. Initial audit found only generated next-env.d.ts route reference changed from.next to.next-e2e. Root restored that exact tracked file; repeat `git status --short` is empty and `git diff --exit-code HEAD` succeeds. Relevant product/test blobs match HEAD. Pinned fixtures independently reproduce Git blob b1cbbb39f09b3f668192de17473efd18117db78a and84c6c0c6729fe69ec9c488c793226f5cc1730c7f. No tracked generated drift remains at review completion.

## Actual evidence

All logs use prefix `/tmp/manus-s5b-hermes-final-`:

| Log | Observed outcome |
| --- | --- |
| typecheck.log | Completed clean; root exit0 |
| focused-sandbox.log | 5 files,81PASS |
| sandbox.log | 29 files,350PASS |
| api.log | 28 files passed/16DB suites skipped;300PASS/98skipped |
| db.log | Canonical16 file runs,98PASS,0skipped/failed; independently summed |
| mcp.log | Two Vitest runs,19+16=35PASS |
| web.log | 8 files,36PASS |
| build.log | Full build completed; root exit0 |
| mcp-browser.log | 2PASS,2.4m |
| hermes-browser.log | 3PASS,35.9s |

Dedicated DB gate executes the98 cases skipped by the API unit invocation, including web-capability-db19 and existing real Hermes admission cases. Root binds isolated synthetic schema s5b_hermes_final_20261018; no live credential/env contents were read by reviewer. Counts overlap between focused/full suites and must not be added as distinct coverage. API-unit log includes missing-table diagnostic output before synthetic schema setup; its tests pass, and the later separate canonical realDB result is the database evidence.

## Scope and causal coverage

HERMES-T1 is now both source-reviewed and covered by executed tests: qualified current Hermes asset/material/host setup, only old configDigest mutated, zero factory.create/host.call; fresh current counterpart reaches runner and task_complete. No missing-qualification confound remains.

HERMES-T2/F1 is covered by the existing manager suite invoking the pinned checker with manager-generated argv/config and a foreign-server discrimination control. Actual unchanged pinned filter/discovery function ASTs execute; old prefixed selector selects none, corrected configured key selects only manus_web. Unrelated connection/registration dependencies are stubbed, so this proves source selection, not full native startup/transport.

F3 retains strict managed config, source/PATH/offline/validation behavior and other-runtime regressions. F4 executes real PostgreSQL old stored+host Hermesv1 refusal with otherwise valid authority, zero new spend/transport/history mutation, current positive dispatch, and actual admission current-digest capture. Codexv2/Claude/OpenCode digests remain stable. F5 explicitly retains malformed stdout failure after a later result; parser semantics are not relaxed.

Only the intended web-enabled Hermes selector and Hermes-only digest change in product source. No new runtime image, provider/credential/API/schema, wildcard/all, parser bypass or readiness seeding. Earlier independent source report remains applicable: HERMES-MR14-FINAL-SOURCE-REVIEW.md.

## Remaining boundary

**F2 remains UNVERIFIED.** Neither extracted pinned functions nor the actual API/DB/maintained-server browser fixture runs the real full Hermes CLI against deterministic fake model/host with observed structured stdout. The corrected selector's full-CLI handshake/callback/terminal behavior—and whether the historical invalid stdout cause disappears—still requires the separately reviewed keyless qualification bound to these returned bytes. Do not infer native success or identify discarded historical stdout from these local passes.

Existing3N1 and Codex/OpenCodeN2 remain retained. No new paid task is justified until F2, product/source review and the separate bounded Hermes-only operations package close. Platform's earlier push_forbidden occurrence remains recovered delivery history, not a source failure or a test result. Final local QE does not authorize merge/publication/activation by itself.
