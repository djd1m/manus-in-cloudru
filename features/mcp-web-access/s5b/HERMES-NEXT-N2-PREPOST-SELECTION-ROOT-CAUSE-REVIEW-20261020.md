# Independent pre-POST selection refusal review

2026-10-20. **GO to prepare a narrow Autopilot adapter repair and isolated regression diagnostic; no live retry/admission/browser/provider GO.** Independent Astra local source review after dz recall. No DB/control/browser/provider/E2B operations. Product TaskCreateDialog/TaskExecutionPicker bytes independently compare equal between the reviewed MR19 checkout and the actual qualified QA candidate.

## Evidence and inference

Root reports actual known28 v2 EXACT28/28, followed by one direct reviewed admission invocation returning ExactRuntimeHarnessSelectionRequired with taskAttempted0, preflight REFUSED/intentState NOT_CREATED, absent admission intent/receipt, and exact retained22/5/8/spend4/4 projection. Root also reports5 Next additions (3files/2dirs) classified by verifyTaskNavigationCache with original/login conserved. These operational observations were supplied by root, not independently re-observed here.

**Confirmed source defect:** MR19 operator-io-v1.mjs navigateAndSelect calls page.goto('/tasks') then immediately `select.locator('option').evaluateAll(...)`. It filters that single snapshot for value prefix `hermes:` and exact label `Hermes · Базовый`, and refuses unless count is one. There is no wait for the select, library or runtime options.

TaskCreateDialog initially has library=null and personalStates=[]; its mount effect independently starts harnesses and `/api/runtime-settings` requests. TaskExecutionPicker renders a loading paragraph while library is absent, or a no-ready-runtime paragraph while no runtime is ready; neither contains a select. When populated, only ready runtimes and harnessEligibleForRuntime entries become options. `page.goto` completion is not readiness of these post-mount asynchronous React states.

Installed Playwright coreBundle confirms evaluateAll delegates to frame $$eval and `_evalOnSelectorAll`, which uses queryArrayInMainWorld and evaluates the resulting array. It has no element/actionability or expected-option retry; an empty current array is legitimate. Therefore a supported transient product state causes the adapter to falsely reject a valid ready selection. The exact component label matches the adapter; no source label mismatch was found.

**Actual-run localization limit:** the supplied failure does not retain option cardinality or initial GET completion states. Early enumeration is a strong source-backed explanation, not proof that it was the sole actual cause. Failed/delayed harness/runtime GETs, a UI response with Hermes not ready, harness preparation ineligibility, or multiple matching entries can also produce this same refusal. DB readiness finding one Базовый harness does not itself prove the later browser responses/DOM. Do not describe an observed zero-option snapshot unless such evidence exists.

## Minimal fix

Repair only the operator's navigation synchronization, through Autopilot Sol. After goto, use an explicit bounded locator/predicate wait for an **attached exact Hermes/Базовый option**, followed by a fresh option snapshot and the unchanged exactly-one/value-prefix/nonempty-revision checks. Native option visibility is not the right readiness predicate; wait for attachment/content, then select via the real select element and verify its selected value before returning the revision. Multiple matching options must fail, not select the first. Preserve all subsequent server-side harness identity, readiness, second safe observation, navigation evidence and known28 freshness checks before intent/POST.

Bound waiting by the reviewed UI timeout and the available overall/pre-admission freshness budget. No arbitrary sleep, networkidle workaround, retries of navigation/API calls, longer known28 freshness, option injection, default fallback or hardcoded revision. A persistent missing/not-ready/ineligible option must time out/refuse before any intent/click. Record only safe stage/reason/count/loading-state metadata, never prompt, response bodies, session/token, account IDs or option values. A timeout must distinguish waiting exhaustion from duplicate/malformed selection without changing acceptance.

## Minimal no-provider diagnostic plan

1. Use the real TaskCreateDialog/TaskExecutionPicker in an isolated browser fixture/test build with mock transport, synthetic owner/library/runtime data and no real backend. Keep it outside default e2e collection, with explicit local server identity, blocked external HTTP/WS/service workers, and every mutation rejected. Never click submit. This is a test plan, not permission to launch against retained QA.
2. Delay the harness and runtime-settings responses independently with explicit test-controlled gates. Demonstrate the old single-snapshot adapter sees no exact option while either prerequisite is pending. Release responses, then prove the repaired selection waits and returns the exact synthetic revision. Exercise both response orders, including library-ready/another-runtime-ready while Hermes is still absent.
3. Negative cases: permanently missing Hermes, failed load, ineligible harness, duplicate exact options and malformed revision must refuse within the bound with zero task POSTs, zero admission intents and zero provider/DB operations. Exercise the actual selector helper/adapter seam rather than a fake locator that always returns success. Keep existing downstream stale-revision/prestate guards tested.
4. Preserve trace and safe per-stage counters from synthetic fixtures. Passing this diagnostic proves synchronization behavior, not real authentication/readiness or live N2 acceptance.

## Cache and invocation state must remain honest

The current source's verifyCurrentArtifacts calls strict verifyLoginCache, which requires exactly the original seven login additions. After the reported legitimate /tasks navigation, it will reject a repeat before selection. verifyTaskNavigationCache separately supports bounded `/tasks` additions while preserving original/login bytes; its classification is not already a startup waiver.

Retain original build/login manifests and all five observed additions. Prepare a **new independently reviewed metadata-only navigation supplement/version** for this pre-POST stop, preserving original/login checks and the existing bounded route/type/mode/size restrictions. Do not delete cache, rebuild/rebase the accepted baseline, silently adopt arbitrary files or append tasks rows into the exact-seven login supplement. Any adapter/source change required to consume that supplement must be separately reviewed with drift/unknown-path rejection. The cache verifier intentionally does not claim independent approval of new route bodies; preserve that limitation.

The original known28 receipt and pre-POST refusal remain historical. A later attempt needs a new explicit execution decision addressing consumed known28 readbacks, stale freshness and current cache/source state; absence of a task POST is not automatic permission to rerun the readback or admission.

Separately, the reported `/tmp` CLI exit0/no-op is consistent with the entry guard comparing lexical `path.resolve(process.argv[1])` with canonical `fileURLToPath(import.meta.url)`. That path mismatch is distinct from the selector refusal. Future launch design must use an exact reviewed canonical executable path or a reviewed launcher; do not treat a no-output exit0 as acceptance or repeatedly switch entry surfaces.
