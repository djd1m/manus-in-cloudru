# S4c initial API/DB/UI review

Reviewed complete snapshot `28c3c988-dfcd-5da6-acfd-fdeedfbf7a8a`, applied to base `54c314153aad95b701f4da16190f285ffebb88cc` in `/tmp/cloudru-manus-s4c-review` (47 changed/new files). This is an in-progress Autopilot snapshot, not a delivered commit. Independent Astra static review; no tests, services, provider calls or product edits. Root/ops execute gates; runner/profile findings are in the separate review.

## Verdict

No demonstrated API ownership bypass, v6 dispatch-authority regression or cross-runtime default corruption found in the inspected delta. Agreed negative/race acceptance coverage remains incomplete (A1 below); do not claim full planned API/DB/UI acceptance from the current happy-path suites. One small diagnostic defect is nonblocking (A2).

## A1 — MEDIUM: planned OpenCode negative/race coverage is absent

`apps/api/src/__tests__/opencode-runtime-db.test.ts:50–76` contains one database scenario. It usefully verifies disabled/unchecked refusal, a separately labelled synthetic successful check, independent default-only edit, v6 launch and wrong output-budget refusal. `opencode-runtime-identity.test.ts` adds pure field/schema checks. Neither exercises an OpenCode check racing a settings/key/model change, superseded attempt settlement, source replacement/stale preparation or foreign-owner/internal-purpose refusal through the newly accepted runtime routes.

`e2e/opencode-runtime.spec.ts:7–127` covers check success, defaults, manual/source/recipe task artifacts, reload and cancellation. It never makes a failed OpenCode check/task or stale selection and never visits the foreign-owner boundary. Its recipe/default operations largely use API calls, so it does not prove the plan's visible failed-check/conflict/dirty-recipe recovery. The new picker test checks supplied props, not those async states. The existing shared implementations reduce risk, but old Claude/Codex tests cannot establish that each newly wired OpenCode branch reaches the same guards.

Required bounded completion of plan TASK-1/TASK-4/TASK-5: extend existing real-DB/API fixtures with OpenCode latest-check/key-or-model race and stale source/preparation refusal (assert no task/provider allocation), and exercise an authenticated foreign owner/internal validation task boundary. Add one causal OpenCode browser failure/stale-state recovery path preserving task text and runtime selection; no seeded ready row for browser acceptance, no401-or403 weakening. Reuse existing suites and real transaction/query code; no new test platform, paid calls or stronger lifecycle policy. This is a missing-proof finding, not an allegation that these untested cases currently bypass authorization.

## A2 — LOW, nonblocking: wrong runtime named on stale helper availability

`apps/api/src/routes/personal-runtime.ts:20–24` is now used for OpenCode but its fallback still says `Наблюдаемая сборка Claude недоступна`. With an otherwise valid OpenCode config whose helper digest is stale and config.reason null, the OpenCode panel tells the operator Claude is unavailable. It still correctly refuses launch. Prefer a runtime-neutral reason or the actual runtime label; a small direct availability fixture suffices. This inherited diagnostic was extended to the new runtime, not a newly discovered credential defect.

## Positive checks and boundaries

- Strict v6 has OpenCode literals, output32000 authority, separate user/probe material rules and no web field. Shared snapshot union, `executionMaterialOf` and `executionPlanOf` recognize v6. Old Codex identity stays readable; current readiness validates exact runtime descriptor/asset/model/context/metadata/check/settings/FM generation.
- Admission remains inside the owner lock and stores the v6 snapshot in the same transaction as task creation. New task credential rejection invalidates only captured current runtime authority. Web capture/host construction remains Claude-v4-only; OpenCode settings project unavailable web.
- OpenCode settings are lazily created disabled with no default/check. Existing default setter preserves per-runtime choice and separates global selection from default-only preference changes; source/recipe fingerprints now include explicit OpenCode adapter/parser/output policy. Recipe eligibility is selected per runtime in UI.
- New runtime-settings/check/recipe/selection enums are wired to actual existing handlers. Ordinary task ownership/purpose filtering is unchanged; no parallel validation model or DB migration is introduced. API asset observer uses full asset identity to select runtime and rejects ambiguous identical configurations.
- `scripts/test-db.mjs` includes `opencode-runtime-db.test.ts` in the serialized real-PostgreSQL list. Explicit browser script/config collects the new spec. This fixes collection scope but does not substitute for missing scenarios above.
- Browser fixture actually traverses API admission/preparation/manager routes and checks selected native skill staging; simulated native output/artifact writes remain fixtures, not proof of real OpenCode execution or semantic skill consumption. Root native acceptance remains separate.

Shared helper/profile/staging/parser/argv behavior and new dependency safety belong to the companion runner review. This report neither closes those findings nor asserts test PASS. Re-review the actual delivered delta and root results before acceptance; retain initial findings rather than rewriting this snapshot as final GO.
