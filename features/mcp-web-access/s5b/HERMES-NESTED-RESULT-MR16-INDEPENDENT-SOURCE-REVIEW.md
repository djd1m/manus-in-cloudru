# Independent MR16 browser regression source review

2026-10-18. **NO-GO for integration of exact `5e7d68bf7d3c8306d3af010c6674e9af10582d7e` until default-suite collection is corrected.** Independent Astra review, separate from Autopilot Sol. `dz recall` consulted. No code edits, test execution, browser startup, DB/provider/live operation or deployment by reviewer.

Reviewed clean isolated `/tmp/cloudru-manus-s5b-ui-browser-review`; direct parent `a907a31a27c2ef9356c10a87689260ec4f9e0d95`. Diff is exactly two new files: `e2e/hermes-source-browser.spec.ts` (+92) and `playwright.hermes-source-browser.config.ts` (+32). Whitespace diff check passes.

## Required correction

**HIGH — test collection violates the existing runner contract.** The new spec lives under the default config's `testDir: './e2e'` and matches Playwright's default spec discovery. Existing `playwright.config.ts` sets baseURL to `http://localhost:3212` and has no exclusion for this test; root `npm run test:e2e` invokes that config. The new spec hardcodes allowed origin `http://127.0.0.1:3297` (line7 and routing lines33–39). Under the standard suite, its initial relative `page.goto` resolves to localhost3212 and is aborted as external HTTP, before any source assertion. A green dedicated invocation cannot detect this regression. Keep the standalone spec out of default discovery, or otherwise make runner selection explicit without silently skipping the dedicated test. Verify default collection excludes it and dedicated collection includes it after the correction. This is a source-traced runner failure, not a reviewer-executed failing run.

## Plan conformance and meaningful assertions

The dedicated config does not import the standard dotenv/API/DB fixture config. It starts only loopback Next, uses a separate dist directory, disables telemetry and server reuse, and pins API/WS destinations to loopback. No provider client, database setup, credentials or real task identifiers are introduced.

The spec navigates the actual task-detail page. Auth and task responses are transport fixtures; product auth guard/store/event list/renderer and artifact link run normally. The nested `output` has the exact sanitized R8C structure and duplicate url/final_url, with no `data.sources` fallback. A scoped event-log locator asserts exactly one visible anchor, exact href, target and rel. Raw URL prose cannot satisfy these assertions. The artifact assertion clicks the actual accessible download link, waits for a browser download, verifies its filename and compares exact multi-byte UTF-8 bytes. It does not replace the renderer, download click or browser download event with a mock.

The test intentionally does not click the external IANA link; it verifies its attributes, not external navigation or popup success. It manually supplies a parsed task event, so the Hermes parser-to-component seam remains covered by MR15's component test rather than this browser test.

## Isolation and security limits

HTTP routing is installed before navigation; external page HTTP, unexpected API paths and API mutations are aborted and recorded. The task WS is intercepted before creation and closed normally without `connectToServer`; HMR is similarly intercepted. Service workers are blocked. Fixtures contain only synthetic owner/task/artifact data; traces therefore need no real credentials.

These are page-scoped routing controls, not a process-level network sandbox. The test opens no popup, so page scope is sufficient for its current actions, but future popup coverage must move interception to the browser context. Same-origin non-API requests are passed through rather than restricted to an exact page/static allowlist. Process environment is inherited; Next can load app-local env files. Consequently this source supports no explicit DB/provider path and controlled current browser traffic, not a universal claim that arbitrary future Next server code or inherited environment can never emit traffic. Execute with a sanitized test environment; do not use live secrets.

## Build and evidence limitations

The config runs **`next dev --turbopack`**, not a compiled `next build`/`next start` artifact. This deviates from the earlier built-test proposal. It can establish a development-server browser regression; it must not be labeled production-build validation. If build qualification is required, the runner must be revised and independently checked.

The direct MR16 parent `a907a31` already contains the renderer fix and should pass this test. The meaningful red control is pre-fix MR14 `7a5687be412f64070dbfe68889ed82a5e9dd7915` with the same test/config. After the reviewer finished, root independently ran that same synthetic browser test in an isolated MR14 worktree on this Mac. It failed at the intended event-log assertion: expected one source anchor, received zero throughout the 15-second assertion window. The test SHA was `644eb8dd234451c818d252b7e1a9c85ef7b3e3441236dab74f7a26bd46249e37`, config SHA `f0c56a324097045ba8127d2749def16135fb0f67e52053261f4eaa12ffe55d88`, and retained synthetic trace SHA `9e9d44ec51c826ebe17afd2e07209e7f96d43a66b6c23a0d538a379d654ba850` under `/tmp/cloudru-manus-s5b-ui-browser-parent-red/test-results/`. This is root-observed red evidence, not execution by the independent reviewer.

Root subsequently independently ran exact MR16 on Mac after `npm ci --ignore-scripts --prefer-offline`: `npx playwright test --config=playwright.hermes-source-browser.config.ts e2e/hermes-source-browser.spec.ts` **PASS 1/1 in 8.2 seconds**, with no provider/DB invoked. This is root-observed local green evidence, not execution by this reviewer. It does not remove the default-suite discovery defect. Autopilot follow-up is preparing a move outside default discovery; this review's NO-GO remains bound to the original exact head until the corrected head is reviewed.

## CI and disposition

Root independently confirmed the discovery finding on exact MR16: a scoped Playwright `--list` under `playwright.config.ts`, using a dummy loopback database URL without starting the database, lists this spec as one test. A full unbuilt-worktree list additionally requires generated DB build output, so no full collection pass is claimed. Minimal correction: exclude this file in the default config, or move it outside default `e2e` discovery while updating dedicated `testDir`/`testMatch` to keep it runnable.

The dedicated config selects precisely this spec, but the MR adds no package script or CI job invoking it, and no GitLab/GitHub CI definition was found in the reviewed source. Remote CI status is unverified. The concrete default-suite discovery conflict above must be fixed through the authorized coder before integration. No other blocking code/security defect found in this small test-only diff.

After repair, label successful evidence **browser regression with mock API on a local Next development server** unless the runner changes. It does not establish real authentication/ownership, persisted report or audit retrieval, R8C live popup/download, wrapper witness or N2 acceptance. Existing Hermes N2 NO-GO and exhausted provider allowance remain unchanged.
