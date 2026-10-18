# Independent MR15 nested-result source review

2026-10-18. **Scoped source GO for the narrow renderer fix; no live N2, startup, replay or release GO.** Independent Astra review, separate from Autopilot Sol implementation. `dz recall` consulted before review and conclusion. Code-critic criteria applied; test execution delegated to the parent as required by that skill.

Reviewed isolated `/tmp/cloudru-manus-s5b-ui-fix-review` HEAD `a907a31a27c2ef9356c10a87689260ec4f9e0d95`, whose direct parent is exact MR14 `7a5687be412f64070dbfe68889ed82a5e9dd7915`. Initial worktree clean. Exact parent diff: only `apps/web/src/components/task-event-item.tsx` (+6) and its test (+72); `git diff --check` clean. MR15 URL supplied by parent: https://git.sbercloud.tech/devplatform/idp/cloudru-manus-mvp/-/merge_requests/15; remote state was not independently queried. Plan reviewed from main-workspace `HERMES-NESTED-RESULT-SOURCE-LINK-PLAN-REVIEW.md`, which is absent from this product worktree.

## God-object growth

None. Existing source-link helper receives one bounded wrapper case; no new service, abstraction or product responsibility.

## Security violations

None found. A string `result` is decoded only when both its UTF-16 length and UTF-8 encoding fit 65,536 bytes. JSON parsing is guarded; only structured `url`/`final_url` metadata becomes a candidate. Each decoded/object result traversal consumes one depth step and the existing `depth > 6` guard remains. Ordinary prose is not scraped, interpreted as HTML or used directly as an href.

Existing HTTPS-only URL validation, 2,048-byte candidate limit, normalized URL de-duplication, maximum ten rendered anchors, React escaping, `target="_blank"` and `rel="noopener noreferrer"` remain intact. The URL byte limit is on the input candidate, as before; URL normalization may percent-encode it into a longer href. The new parse bound applies specifically to string `result`, not pre-existing top-level output/text parsing; this patch does not claim a global parser allocation limit.

## Architectural concerns

None. The canonical renderer helper is extended in place. Source search found no sibling sourceLinks implementation in web components. No API, DB, runtime, provider, parser, auth or ownership boundary changes.

## Anti-pattern violations

None. Ignoring malformed optional JSON metadata is the declared no-anchor behavior, not suppression of a required business operation failure.

## Type / contract issues

No new mismatch found. The renderer still expects serialized `event.data.output`. The new Hermes fixture invokes actual `parseHermesStreamJson`, checks its output remains the nested serialized string, and renders that emitted event. The parser preserves short string output and stringifies non-string output; the observed incident shape therefore reaches this new branch. It does not itself manufacture the wrapper. Its existing 10,000-character output truncation remains; this is not a general repair for long truncated Hermes outputs.

The sourceLinks `tool_result` gate is unchanged, as are native IDs, toolError presentation, existing `text`/`results`/`content` traversal and structured `sources` fallback. Existing Codex/OpenCode/Hermes parser-based tests remain unmodified.

## Edge-case sweep

Inspected null/primitive/malformed values, recognized array/object wrappers, nested string wrappers, depth-six boundary and depth-seven rejection, unsafe protocols, normalized duplicates and the ten-anchor limit. Array traversal retains its existing first-ten-elements bound. No write-side concurrency, deletion, restart or migration behavior is involved.

## Test quality

Seven added tests exercise observable rendered anchors rather than URL text present in raw output. The incident fixture checks exactly one anchor with href/target/rel, then checks the same result through the real Hermes parser. That positive test must fail on the parent helper because it never traverses `result`; execution of the red/green comparison remains the parent's responsibility.

Additional cases cover direct results, object/array result wrappers, malformed JSON/prose, HTTP/javascript/data/protocol-relative rejection, multi-byte URL candidates either side of 2,048 bytes, normalized sources de-duplication, ten-link cap, depth six/seven, and oversized result text. No mocked renderer or parser hides the risk variable. Vitest's `src/**/*.test.{ts,tsx}` collection includes the file and root `test:web` invokes the web suite. No GitLab/GitHub CI definition was found in the reviewed worktree, so remote CI collection/execution is unverified.

## Process / done-ness gaps

Root separately reports execution on exact `a907a31` in the isolated worktree with the existing pinned node_modules symlink: focused TaskEventItem **11/11 PASS**, full web **8 files / 43 tests PASS**, web typecheck **PASS**, and diff whitespace check **PASS**. These are root-observed results, not tests executed by this reviewer. No paid/live calls were involved. Applicable documentation reconciliation/docs-check remains the parent's delivery step. No product code or tests were edited by the reviewer.

The plan's explicit non-tool_result regression test is absent. A malformed URL candidate and the multi-byte 65,536-byte result parse boundary also lack dedicated fixtures. These are **nonblocking coverage limitations**, not demonstrated source defects: the unchanged event gate/URL exception guard and new UTF-8 bound directly enforce those behaviors. They must not be reported as tested cases. Object/text/content compatibility beyond the existing parser fixture is established by unchanged source, not an exhaustive new wrapper matrix.

## Production safety

No deployment or provider operation performed. Local component SSR does not prove browser navigation, current owner access or downloads. The remaining zero-provider UI replay must follow its separately reviewed plan, pin this fixed product source and the existing completed task, and capture explicit source-anchor/popup-intent and report/audit download results with step diagnostics and conservation evidence.

Even a green replay is supplemental post-completion evidence. It cannot recover the deleted sandbox's missing wrapper-to-CLI/interpreter witness or identify the original failing locator without its trace. Original R8C N2 NO-GO and exhausted 4/4 provider allowance remain unchanged; no new task, replay startup or release authorization is created here.

## Suggestions only

Add the small missing event-gate and UTF-8 parse-boundary assertions in a future authorized test change if stronger regression coverage is desired. No blocker warrants broadening this six-line fix.

## Skipped checks

Live E2B/FM/TinyFish, product/browser startup, remote MR state, deployment, database/auth/ownership validation and paid operations were outside this exact two-file review. Tests and typecheck remain the parent's separate execution responsibility. No full Hermes/S5b acceptance claim follows from this note.
