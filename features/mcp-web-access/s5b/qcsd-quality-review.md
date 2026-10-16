# S5b independent QCSD quality review

Date: 2026-10-16. Role: independent GPT-6 Astra quality criteria advocate. Verdict: **CONDITIONAL, quality plane only**. Planning review; no implementation, native acceptance or whole Step 3.5 approval claimed.

## Scope and evidence

Reviewed `00_complexity_assessment.md`, `01_requirements.md`, `03_adr/001-reuse-owned-loopback-relay.md`, `03_adr/002-qualify-locked-hermes-client.md`, repository `AGENTS.md`, installed `03.5-ideation-swarm.md` and its condensed reference AQE protocol. Read the current `apps/api/src/services/runtime-admission.ts` admission branch as bounded compatibility context. Did not depend on provisional Step 6, run providers/native clients, change source, or invoke AQE MCP/fleet tools. `dz recall` ran against the absolute project path; its S5 relay/default and FM-no-search results are advisory and consistent with the supplied scope.

The design fits the owner's product intent: default TinyFish search/fetch across all three actual native clients, existing Claude relay/host/ledger reuse, original runtime/source/recipe/PATH constraints, host-only provider keys, historical snapshots, and no extra gateway/VM/database/billing/provider-selection interface. Accepted localhost/E2B limitations are retained, not reopened as defects. An offline or unqualified Hermes interim state cannot establish feature completion.

## Flags and HTSM assessment

HAS_UI=true (existing UI availability/events/download flow); HAS_SECURITY=true (ownership, credentials, native configuration); HAS_UX=true (availability and ordinary offline user journey). Conditional specialist coverage belongs to the root's orchestration. These flags do not require a new interface or a visual redesign.

Scores below measure clarity/testability of planned quality criteria, not measured product quality. Weights total 100. All ten categories assessed; weighted score **89.2/100**. The one unresolved compatibility criterion is Q-S5B-1.

| HTSM category | Weight | Score /100 | Relevant criterion and evidence boundary |
| --- | ---: | ---: | --- |
| Capability | 20 | 90 | FR-1/2/8 and NFR-3 demand all three actual native tool flows plus Claude regression, genuine cited downloads and exactly two exposed tools. |
| Reliability | 14 | 90 | FR-5/6 and NFR-2 bound replay, cancellation, late handles, deadlines and cleanup; native cleanup needs direct 404. |
| Usability | 8 | 75 | FR-7 gives Hermes an actionable unavailable reason; the general disabled/exhausted-policy offline journey needs explicit acceptance in Q-S5B-1. |
| Charisma | 2 | 90 | Preserve compact A interface and meaningful native tool/error feedback; this integration does not justify new layout polish work. |
| Security | 16 | 95 | FR-3/4, NFR-1/3 and ADR-001 bind owner/runtime/config authority before FM dispatch and retain provider key isolation. |
| Scalability | 6 | 90 | Shared atomic caps, global4/task2 and traffic bounds match the accepted pilot; no enterprise scale target is needed. |
| Compatibility | 16 | 90 | Pinned native config formats, HTTP qualification, historical reads, ordinary offline launches and source/recipe preservation are covered, subject to Q-S5B-1's availability matrix. |
| Performance | 4 | 90 | Existing whole-attempt/task remainder and bounded output constraints suffice; no invented throughput or RSS guarantee. |
| Installability | 8 | 85 | ADR-002 requires observed locked image identity and compatible transitive dependencies, with retained rollback. Actual client qualification remains an operational prerequisite. |
| Development | 6 | 90 | Reuse owned relay/ledger, causal guard checks, real PostgreSQL tests, exact-source evidence, independent review and Autopilot-only implementation keep scope maintainable. |

## Findings and acceptance conditions

### Q-S5B-1 — Complete the non-Hermes unavailable-web compatibility matrix

Severity: WARNING. Classification: structural acceptance clarification. Owner: planner/root; originating reviewer: qcsd-quality.

Evidence: FR-1 states only the enabled/current/qualified positive case; FR-7 explicitly preserves ordinary offline Hermes for missing MCP. The opening paragraph promises existing offline behavior generally, but no scenario fixes availability/admission semantics for disabled policy, missing configured account, account revision mismatch or exhausted search/fetch allowance for the other runtimes. Current `authorizeRuntimeLaunch` leaves Claude's web binding absent in these cases and continues ordinary task admission. Extending eligibility across runtimes can unintentionally turn account-level web unavailability into an entire runtime outage, or advertise web despite launching without it. Existing quota/replay criteria do not themselves specify this user-facing admission behavior.

Minimal correction: add one requirement or ADR confirmation matrix covering Claude, Codex, OpenCode and qualified Hermes with each of those policy/allowance states. Preserve current ordinary offline admission and native restrictions; omit web binding/relay/reservation; report web unavailable consistently without claiming search capability. Clarify that a capability already bound and subsequently stale/revoked must fail closed rather than silently downgrade. This uses existing availability/error surfaces and requires no UI redesign or policy toggle.

Acceptance condition: the settled requirements/ADR explicitly distinguish (a) no web capability at ordinary task admission, which preserves valid offline launch, from (b) stale/revoked capability after binding, which refuses dispatch. The proposed automated integration matrix must assert availability/snapshot/actual-launch agreement and zero web relay/reservation in (a), plus refusal before provider dispatch in (b). Keep positive default-runtime inheritance and explicit-runtime selection in that matrix. No provider call is necessary to test the negative rows.

Suggested amendment for root's consolidated report (planned test; not claimed to exist):

AM-1 (qcsd): Preserve offline runtime admission when managed web is unavailable and refuse stale bound capabilities. Confirmation: disabled/missing/mismatched/exhausted policy rows agree across availability, snapshot and launch for all four runtimes, create no web relay/reservation, and stale bound capability refuses dispatch → test `preserves offline launch across unavailable web policies` (fails if reverted).

## Concrete verification focus

- Unit/manager: generated native configuration admits exactly the owned endpoint/tool allowlist and preserves original instruction bytes, normal init and PATH; malicious replacement refuses before FM dispatch.
- Integration: real PostgreSQL shared-account caps/replay remain common across runtimes; the Q-S5B-1 matrix exercises actual admission/manager seams rather than schema helpers alone.
- Native/browser: each real pinned client initializes, lists and calls both tools, yields actual results/errors and a cited downloadable artifact, then produces direct sandbox cleanup404. Retain the bounded cancel/positive acceptance plan and Claude regression.
- Hermes: keyless package/import evidence is only the prerequisite; actual native registration/call/result is still necessary. Expected cached source subsets are not full-image attestation.
- Events: preserve genuinely available IDs and attribution; absent native tool IDs must remain absent. Do not claim native call/result ID pairing from timing or successful artifact output alone.

These are confirmations of existing requirements, not additional findings or unbounded test expansion. Existing trusted-localhost, provider DNS/redirect, SDK buffering, remote billing/abort and new-ID retry limitations remain accepted as documented.

## Role verdict

**CONDITIONAL** until Q-S5B-1 is made explicit and independently checked against the settled design snapshot. No quality-plane blocker or critical defect identified. All three runtime native successes remain mandatory for implementation acceptance; this review supplies no such evidence.

Root must combine the separate Risk and Testability reviews and required specialist coverage before the overall Step 3.5 decision. The installed convergence protocol additionally requires a host-prepared snapshot and each originating reviewer's own bound receipt; this task authorized only this Markdown artifact, so no receipt or convergence closure is asserted here. Focused re-review should cover the correction and its affected admission/availability dependencies; it need not reopen accepted pilot limitations.

## Focused conditional-specialist review

At unchanged host nonce `d7ab60ab-eab5-49f0-85df-f6848ffc2435` and revision `4cc18f3de62c9a12baedd59392b7b553acc34a93b89c8863283358a065ade9fb`, independently read the accessibility/security reports and actual task-create rendering code. Adopted **Q-S5B-2**, WARNING, wording: task-create-dialog.tsx:144 hardcodes Claude in the available-web branch although personal follows the selected/default runtime. Plan runtime-neutral or actual-runtime copy in the existing paragraph and component confirmation for available Codex/OpenCode/Hermes/default selection plus visible unavailable reasons. No layout/control change or proven WCAG failure is implied. SEC-S5B-002 offline/stale-bound semantics remain covered by Q-S5B-1; describe any absence of an explicit required-web API honestly. Native replay-ID namespace finding is assigned to risk. Both own conditions remain open; no design correction or whole-Step closure claimed.
