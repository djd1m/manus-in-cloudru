# S5b conditional accessibility review

**Role verdict: CONDITIONAL (one bounded wording correction).** Independent accessibility planning input to core QCSD, not an overall plan GO or WCAG conformance certificate. HAS_UI=true because existing availability/results gain three runtimes; HAS_UX=false because no new journey, screen, wizard or layout is proposed.

## Scope and evidence

Reviewed `01_requirements.md`, both `03_adr/*.md`, and existing source: `apps/web/src/components/{runtime-settings-a,personal-runtime-panel,task-create-dialog,task-execution-picker,task-event-item,task-event-list}.tsx`, existing result-rendering test definitions, task-detail artifact markup and native event parsers. `05_architecture.md` and `06_implementation_plan.md` remain provisional skeletons; this report does not approve their eventual content. Repository AGENTS and Step 3.5 conditional-agent instructions were read; `dz recall` returned historical native/runtime evidence, not S5b acceptance.

No source modifications, test execution, browser/assistive-technology inspection, provider calls, package qualification or E2B operations were performed. Only this report is written.

## Findings

### A11Y-S5B-001 — available-web text incorrectly identifies Claude for every runtime

- Severity: WARNING; classification: wording; owner: host carries into plan, Autopilot implements, independent reviewer verifies.
- Evidence: `apps/web/src/components/task-create-dialog.tsx:144` uses `personal.web?.available ? 'доступен для обычной задачи Claude' : ...` while `personal` already follows the selected/default runtime. Enabling S5b backend availability will show Claude-specific text for Codex, OpenCode and Hermes. Settings already use generic “доступен”.
- Impact: misleading capability information in both visible text and the accessibility tree at the exact changed state. This is a concrete content-correctness delta, not a claimed independently proven WCAG failure.
- Minimal change: use runtime-neutral availability wording or the actual selected runtime name, keeping the existing paragraph/component. No new control or layout is needed.
- Confirmation proposed: extend existing task-create component test coverage with `reports web availability for the selected native runtime`: available Codex/OpenCode/Hermes and default-runtime cases must not claim that only Claude has the capability; unavailable reason remains visible. This proposed check has not been created or run.

No other established S5b-specific accessibility defect is identified in the reviewed planning/source scope. Existing broad UI debt is not promoted to a new blocking requirement.

## Bounded WCAG 2.2 AA confirmation scope

These are implementation regression observations to include in existing API-backed UI acceptance, not additional journeys or claims of completed testing:

| Changed state | Source evidence / minimal later confirmation | Relevant WCAG checks |
| --- | --- | --- |
| Unqualified/missing Hermes client; policy disabled; exhausted budget | Settings and task form render `web.reason` as text, separate from runtime readiness. API must supply an understandable reason that identifies the web prerequisite without inviting a user to install packages per task. A ready offline Hermes remains selectable and its launch stays enabled; the same separation applies to other ready native runtimes. FR-7/ADR-002 already require this. | 1.3.1 information/relationships; 3.3.1 error identification where applicable; 4.1.3 for any changed asynchronous status presentation |
| Asset update stales validation while composing | Task form keeps `text` on failure and clears it only after successful creation. SELECTION_STALE refreshes library and exposes `role="alert"` plus existing reselection/default controls. Exercise one stale native case with keyboard: draft remains, error is perceivable, focus is usable, valid alternatives remain reachable. No forced-focus redesign follows from this source review. | 2.1.1 keyboard; 2.4.3 focus order; 2.4.7 focus visible; 3.3.1 |
| Native managed tool names/results/errors and absent call IDs | Existing renderer displays arbitrary tool names/output and does not need IDs to render. Event container is keyboard-focusable `role="log"`; URLs are native anchors. Existing unpaired-Hermes test definition covers no invented undefined ID, but has not been run here. Feed actual new runtime result/error shapes through existing mapping and confirm readable error text; failure must not become empty output or imply a successful tool call. | 1.3.1; 4.1.3; truthful textual error status |
| Citations and downloadable artifacts | Source extraction accepts explicit `sources` and bounded structured HTTPS output without requiring a particular MCP tool name. Link text is the URL; download anchors have `aria-label="Скачать <path>"` and a visible-focus rule. Confirm new native envelopes actually preserve source metadata and artifact paths, then keyboard-open one source/download per existing acceptance flow. | 2.1.1; 2.4.4 link purpose; 2.4.7; 4.1.2 name/role/value |

The native select already has an associated label; readiness, not web availability, filters runtime choices and gates launch. Backend implementation must preserve that separation. A qualified package import alone must never become a truthful UI claim of accepted native MCP interoperability: FR-7 and ADR-002 retain actual qualification/handshake requirements.

Existing availability paragraphs are not live regions, and the generic result renderer visually chooses error styling only for event type `error`, not every parser's toolError/isError flag. These are pre-existing surfaces, not newly established S5b blockers. If S5b changes their status semantics or introduces an error with no readable text, the implementing/reviewing team must resolve that concrete delta under FR-2; this review does not demand a global event/UI accessibility rewrite.

## Handoff

Carry A11Y-S5B-001 into the bounded implementation plan and retain the above checks within existing UI/native acceptance. Recheck any actual UI delta after Autopilot implementation. This advisory report does not write convergence receipts, establish core reviewer closure, or authorize coding/native spend.
