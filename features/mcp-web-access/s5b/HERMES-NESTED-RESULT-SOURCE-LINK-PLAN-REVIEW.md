# Independent UI source-link repair plan and acceptance review

2026-10-18. **GO to dispatch the narrow product fix through Autopilot Sol. No live replay/startup/provider/task GO.** Planner/reviewer remains separate from coder. Local source inspection and pure reproduction only; no product edit. dz recall consulted.

## Confirmed problem and scope

On exact MR14 product7a5687be412f64070dbfe68889ed82a5e9dd7915, sourceLinks in apps/web/src/components/task-event-item.tsx visits text/results/content but not result. Independently extracted the actual function and reproduced: tool_result.data.output containing JSON of `{result: JSON.stringify({results:[{url,final_url}]})}` produces0links, whereas direct results produces1. Root's read-only actual-task diagnostic identifies this shape in completed R8C fetch output. This is a genuine product rendering gap that explains an absent exact source anchor; the original receipt still lacks a precise Playwright locator trace.

Fix only recognized nested result traversal, keeping links derived from structured url/final_url metadata. Decode a string-valued result as JSON inside try/catch, then inspect its parsed object/array with the same depth budget. Object/array result wrappers may use the same bounded traversal. Do not regex-scrape arbitrary provider prose for URLs, treat the wrapper string itself as href, or change provider/model output contracts to hide the issue.

Preserve existing output/text/results/content and event.data.sources behavior, HTTPS-only URL validation,2048UTF-8-byte URL limit, normalized de-duplication, at most10rendered links and depth≤6 with each recursive traversal/unwrap consuming budget. Malformed JSON/unsafe or oversized URL candidates yield no anchor without throwing. Preserve target=_blank and rel=noopener noreferrer. No raw provider text becomes HTML/href. No API/DB/runtime/parser/provider or unrelated UI refactor is needed.

## Required meaningful tests and acceptance

- A red-before/green-after component test for the exact sanitized nested string-result shape from the incident: url and final_url containing the same returned IANA URL yield one visible anchor with exact normalized href and the expected safe target/rel. Assert an anchor, not mere URL text already rendered in raw tool output.
- An integration fixture through the actual Hermes event parser into TaskEventItem, if the parser creates this envelope; verify the real resulting output shape rather than manually assuming it. Existing Codex/OpenCode/Hermes source-rendering tests must stay green.
- Direct serialized results object, top-level result array and supported result object/array/text/content wrappers retain source links; duplicate url/final_url and repeated sources render once. Retain structured sources fallback for truncated output.
- Malformed string-result JSON and ordinary text containing a URL produce no new anchor; http/javascript/data/protocol-relative/invalid candidates reject. Include required URL-byte boundary/oversize and multibyte cases, over10distinct URLs and depth boundary/excess nesting. Traversal must not bypass depth by repeatedly decoding result strings.
- Non-tool_result events do not gain source anchors. Existing toolError/native ID presentation is unchanged.

Run focused component tests, the web suite and typecheck with isolated local test configuration; tests make no paid/network/provider calls. Independent code/source review follows. Reconcile acceptance scenarios/docs only with tested behavior; docs:record evidence follows tests, never anticipates live acceptance. Later zero-provider owner UI replay can verify source anchor/popup intent and existing report/audit downloads with stage markers under its separate reviewed plan.

## Autopilot delivery choice

Prefer **one new Autopilot coding task** based on exact7a5687… from hermes-mr14, with a new fix branch/MR and provenance linking completed task122267fe-9206-4975-8182-82f8c1932f56/MR14. Verify that branch resolves to the intended SHA before dispatch. This keeps the accepted historical MR14 and its evidence immutable and scopes a small reviewable delta. Do not reopen the completed task via continue_task merely to reuse its identity; terminal-task continuation semantics are unverified here and offer no benefit for this two-file fix. Expected product diff is the component plus focused tests, with documentation only where required by the contract.

This fix does not restore the missing live wrapper witness, recover provider allowance or convert R8C into accepted N2. Preserve22tasks/5checks/8receipts/spend4/4/user15 and original NO-GO. A later replay is supplemental post-completion UI evidence; full Hermes/S5b release acceptance remains separately blocked until its mandatory criteria and product-scope decision are resolved.
