# S5b independent testability review

Initial verdict: **CONDITIONAL**, testability **79/100**, acceptance completeness **8/12 = 67%** under the conservative rubric below. This is the testability role's assessment, not whole-Step-3.5 GO, K1/K2, implementation approval or native acceptance. Reviewer: independent GPT-6 Astra, `qcsd-testability`, family `codex`; Reference QE, no AQE fleet called.

## Scope and evidence

Reviewed all seven measured inputs, verified each SHA-256 against host nonce `d7ab60ab-eab5-49f0-85df-f6848ffc2435`, revision `4cc18f3de62c9a12baedd59392b7b553acc34a93b89c8863283358a065ade9fb`. Requirements/research/two ADRs are substantive; domain is provisional and architecture is an explicit skeleton. Step 6 is not assessed or required as an already-completed artifact at this phase. Relevant flags: HAS_UI=true, HAS_SECURITY=true, HAS_UX=true; conditional reviewers are coordinator-owned.

Read project AGENTS.md, recalled project memory, applied feature-adr Step 3.5 and requirements-validator. Read existing real-PostgreSQL budget/capability tests and maintained-server protocol test titles. No code edits, test execution, model/provider/VM calls or production qualification performed.

Supplemental `docs/evidence/s5b-hermes-mcp-prerequisite.json` establishes Python 3.14.8, missing mcp/httpx2, four source-file matches, absent listed credential names, one owned sandbox and direct cleanup404. It does not establish a working native MCP client or compatible lock. Requirements/research still describe that observation as future work; update the factual status during author rework without converting it into qualification. No extra testability condition is needed for an already explicit future locked-image/native qualification gate.

## Ten principles

Scores are design readiness judgments, equally weighted; sum 790 / 10 = 79. They do not measure tests executed.

| Principle | Score | Assessment |
| --- | ---: | --- |
| Observability | 80 | Events, receipts, downloaded artifacts and direct404 provide independent outputs; native error/no-ID evidence needs explicit matrix. |
| Controllability | 75 | Local authority and injected host failures are feasible; native cancel/fallback control and admission allocation need specification. |
| Decomposability | 90 | Schemas, native guards, host ledger, maintained server and real native acceptance have distinct boundaries. |
| Simplicity | 90 | Reuses relay, provider adapter and ledger; no new gateway or entities. |
| Stability | 85 | Runtime/config identity and historical snapshot policy are clear; Hermes lock remains future prerequisite. |
| Information | 65 | Primary-source anchors and reuse inventory exist; UI fallback/required-web states and native fault oracles incomplete. |
| Communication | 65 | Owners and prohibitions explicit; test level and evidence expectations need concrete cross-runtime mapping. |
| Relation to prior work | 85 | S5a DB and protocol tests are reusable, but presently Claude fixtures cannot establish new-runtime coverage. |
| Time | 65 | Six admissions and 3+3 units bound live work; native failure coverage allocation and early-cancel semantics are not yet stated. |
| Accountability | 90 | Autopilot implements, root operates acceptance, independent Astra verifies; no mock-as-live ambiguity. |

## Acceptance completeness and INVEST/SMART

An AC is complete here when its trigger, observable outcome and appropriate evidence level are explicit enough to reject an incorrect implementation without choosing new product semantics. Eight of twelve FR/NFR rows meet this bar. FR-1 is partial because default/optional/mandatory/harness behavior under unavailable web is unspecified; FR-2 lacks per-native fault/no-ID evidence; FR-5 lacks explicit mixed-runtime ledger test coverage; FR-6 lacks bounded native cancellation control/evidence mapping. These four partial rows are grouped into three conditions, avoiding duplicate findings.

INVEST: valuable, negotiable within preserved safeguards, and testable in principle; independence is intentionally limited by S5a and Hermes packaging, so do not penalize useful reuse as an architectural defect. Estimability/smallness remain conditional on native qualification. SMART: specific/relevant outcomes and finite host limits exist; missing state matrix and native timing/evidence mapping prevent a full measurable/time-bound rating. Do not invent latency SLOs, sprint deadlines or broad security-scan requirements for this slice.

## Concrete acid corpus and evidence levels

All cases below are planned acceptance oracles, not passing tests. Use actual snapshot/admission/manager paths for each applicable V4/V5/V6/V7 runtime; schema-only success is insufficient.

| Acid | Real negative input / boundary | Required observable rejection |
| --- | --- | --- |
| A1 | runtime-validation and internal personal-check admission; inject web into corresponding snapshot | No binding, relay start, provider invocation or new receipt; valid ordinary user counterpart reaches intended seam. |
| A2 | For each native parser, add unmanaged MCP via supported recipe/project/profile layer; replace owned URL/tool allowlist after controlled injection | Preparation/final guard fails before FM credential dispatch and provider reservation. Keep native web disabled; preserve ordinary init and PATH. |
| A3 | Independently change owner, generation, policy revision, config/asset identity, task status/deadline | Real DB-backed capability rejects with zero provider transport calls and unchanged spend; valid current counterpart admits. |
| A4 | Race Codex/OpenCode/Hermes on one account's last unit; same ID/same args; same ID/changed args; new ID after exhaustion; generation restart | One permitted last-unit reservation; duplicate never redispatches; changed args conflict; new ID cannot escape account/task limits; failed/unknown/deleted-task history retained. |
| A5 | Cancel during active native call, expire host deadline, lose relay, deliver late result/late SDK handle | Task remains terminal, capability revoked, no later delivery/reservation, retained spend; every created sandbox cleaned, native evidence direct404. |
| A6 | Missing package/client, unqualified asset, stale readiness after asset change | API and launch refuse managed web with actionable reason; ordinary offline Hermes works; qualified actual native counterpart is required later. |

Real DB means RUN_DB_TESTS=1 against PostgreSQL with tests executed rather than skipped. Existing `web-budget-db.test.ts` uses Claude-only snapshots and tests account locking, duplicate conflict, unknown receipt retention and generation task cap; `web-capability-db.test.ts` uses Claude-only authority/provider-spy tests. Extend these fixtures through actual new-runtime authority paths. A mocked provider transport is appropriate for dispatch-count assertions; a mocked reservation transaction is not atomicity evidence. Keep QA account history; isolated database fixtures do not authorize production spend resets.

Maintained-server tests establish wire protocol for that server/client combination only. Native executables must independently initialize, list exactly two tools, call and receive host result/error. Codex session404/reinitialization and OpenCode HTTP-to-SSE fallback must remain inside host deadline/accounting; whether a particular native retry path is actually induced must be stated. Hermes package import or a generic SDK client cannot replace Hermes tool registration/call evidence.

## Conditions

### S5B-T-01 — HIGH, structural: native evidence and bounded fault matrix

Before planning, requirements/ADR must map each Codex/OpenCode/Hermes native acceptance to successful initialization/list/call/result, a controlled host tool error, cancellation/relay-loss or deadline coverage, event-ID presence/absence oracle, and terminal/cleanup evidence. State which cases use maintained-server or local manager tests and which require the actual native executable. No manufactured call/result ID pairs, cached catalogue, package import or generic SDK substitute. Cover known retry/fallback boundaries through controlled native qualification where feasible; explicitly limit any remaining inference. Allocate cases within existing admissions/provider units (e.g. keyless native controlled endpoint tests plus bounded live cancels/positives) and state cancellation trigger and absolute deadline; do not silently add paid admissions. This condition tightens FR-2/FR-6 evidence, not a demand to implement before ideation closure.

### S5B-T-02 — HIGH, structural: availability/default/offline/harness semantics

Before planning, publish a finite acceptance matrix for explicit runtime selection and default selection, enabled/disabled/exhausted account, missing/stale personal readiness, qualified/unqualified Hermes, and historical no-web snapshot. Define optional-web task vs harness/source declaring web mandatory (`requiresWeb` or the existing equivalent): optional may run offline only with honest unavailable state; mandatory must not silently downgrade. Assert API availability, capture, launch and browser visible reason agree, including stale state between availability and admission. Preserve existing compact A UI and selected source/recipe bytes. Specify API-backed browser positive/refusal coverage and offline path; no new layout/provider wizard is required.

### S5B-T-03 — HIGH, structural: mixed-runtime authority/ledger refusal matrix

Before planning, bind A1–A4 to actual runtime/purpose/config authority and real PostgreSQL tests with provider-call and receipt/spend oracles, including mixed-runtime last-unit race, concurrent duplicate, changed-argument conflict, new-ID quota refusal, restart/generation and failed/unknown no-refund history. Explicitly require DB tests to execute rather than skip. Existing Claude fixtures and mocked budget tests alone cannot qualify new snapshot branches. Preserve current owner/encryption regressions and Claude regression. Name planned tests/locations during design rework; tests are implemented by Autopilot later.

## New risks and handoff

No additional serious testability risks identified after complete measured-scope review beyond S5B-T-01–03. Evidence: seven inputs, supplemental keyless receipt, concrete existing Claude DB fixtures and maintained-server boundaries reviewed. All three conditions are structural acceptance corrections, owned by `qcsd-testability`; no condition verification or author-delta verification is claimed at initial review. Coordinator owns synthesis/conditional roles and host gate; origin reviewer must verify its own conditions against the settled measured revision after author rework.
