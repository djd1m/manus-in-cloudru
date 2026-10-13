# Independent S4b Codex plan review

**Verdict: GO for root publication and Autopilot implementation of the scoped S4b plan.** No unresolved precode blocker remains after the active-configuration-layer clarification below. This is independent plan approval, not implementation, test, native compatibility or live readiness acceptance.

Reviewed against actual main `0fce09273cfcb9ff412c75a7d219c62a99cc0722` and accepted S4a product `85776d2`. Inputs: S4b requirements/source seams/domain/architecture/ADR/implementation plan/Autopilot brief/refinement notes; recorded K1/K2 receipts; actual runtime admission, schema, existing Codex configure/launcher, native event and auth-failure receipts. This reviewer did not author/refine the original plan. Project recall was consulted. Only this independent report was written by the reviewer; no application code, dispatch, tests, provider calls, key access or VM actions were performed.

## Design and reuse assessment

The fixed Claude/Codex descriptor approach is proportionate to adding one actual runtime. The plan names the real S4a services and preserves the existing task/admission/cleanup machinery instead of copying a runner, introducing a generic queue, or relying on provisional service names. Focused Codex command/parser/config hooks are justified by native differences. OpenCode/Hermes remain explicit pending work and do not inflate this slice.

V5 neutral material correctly avoids claiming a Codex task contains a Claude v1/v2/v3 execution identity. Keeping legacy v1–v4 readable while normalizing source/recipe/overlay consumption through one accessor is coherent. Purpose/material/nonce constraints and runtime-specific preparation fingerprints prevent a personal probe or a successful Claude recipe check from becoming Codex authority. Implementation tests must exercise the actual consumers, not only schema serialization.

Per-runtime defaults and the global selected runtime are distinguished concretely. Initialization-only runtime rows remove the actual read-side default clobber seam. Common preferenceVersion serializes default changes while settingsVersion remains reserved for readiness changes; explicit task overrides leave defaults untouched. Existing owned-attempt/generation/CAS authorization is extended by stored runtime across settlement, cancellation, precise failure and source/default/delete guards. Missing Codex configuration or readiness has an explicit unavailable/conflict outcome, with no Claude fallback or implicit Codex enablement.

## Native profile, authority and configuration boundary

Existing `configure.py('codex', ...)` and `run-agent.py` substantiate the proposed keyless CODEX_HOME bootstrap and subsequent local gateway launch: generated provider route is loopback, gateway receives the user's FM credential, CLI receives the generated gateway credential, and existing child cleanup remains available. The plan preserves command-scoped FM injection after preparation, observed asset checks, fixed total deadline, PATH restoration after SDK login and `/artifacts` permission. It does not invent a public gateway, new image capability or independent lifecycle service.

The host-side bounded TOML parser is a grounded implementation choice: it avoids assuming guest Python 3.11/tomllib or installing dependencies during preparation. A maintained direct dependency with reviewed version/lock is an implementation gate. The plan protects specific identity/provider/gateway fields while allowing supported additive native skill content; it does not freeze the whole native profile or promise universal protection from deliberately trusted executable code.

**Clarification requested and incorporated during this review:** the original wording could be read as guarding only CODEX_HOME/config.toml. The author added “Active Codex configuration layers” to architecture and aligned TASK-3, the Autopilot brief and risk table: protect supported active home/project/ancestor configuration and selected profiles according to the pinned CLI's actual behavior; refuse an unsupported/ambiguous override channel or exclude it using a verified fixed capability. Do not guess discovery rules. Negative fixtures and root native identity acceptance cover this boundary while positive additive-skill cases remain required. I reread the applied wording; the ambiguity is resolved. This does not require another paid planning probe.

## Native parsing and source consumption

The command/parser contract is supported by retained Codex native receipts: thread identity, correlated started/completed command items, recovered exit 17 and startup item-error diagnostics differ from a genuine turn failure. Requiring recognized `turn.completed` plus process exit 0, retaining terminal failure and labelling reconstructed fixtures accurately avoids the prior fail-open/false-provenance classes. Generic error text is not treated as fabricated revoked-key evidence.

AGENTS.md/selected-source references and one active `.agents/skills` root are explicit Codex delivery requirements rather than a renamed CLAUDE.md bridge. Preservation of source bytes/tree and exclusion of inactive roots are covered in the plan. Their actual discovery/consumption remains a root live gate; historical standalone native receipts are not substituted for product acceptance. The repaired fixed 48-byte probe script is retained as staged data that only native dispatch executes, without artifact preseed or ambiguous model-written hex conversion.

## Claude compatibility and gates

The plan distinguishes registration/default changes from actual executable identity changes. Adding Codex alone must not overwrite Claude preferences/checks. A genuinely changed shared helper hash must honestly stale affected checks, with root-owned manifest refresh/revalidation; historical records stay readable and old hashes are not grandfathered. This is a necessary accepted deployment consequence, not an inconsistency in the compatibility promise.

K1 records the actual accepted source and concrete planned names. The reread K2 result is PASS over 69 targets/one ADR with no failures, warnings or skips; it remains a completeness receipt, not security approval of future code. Required returned-code review, dependency/asset verification, DB/parser/helper/browser/typecheck/build gates, mandatory S3/S4a regressions and explicit Codex browser command are appropriate. New target/export or source-head changes still require their stated gate refresh.

Root may publish the reviewed source/plan and dispatch within its existing authorization. Final Codex readiness requires returned-code review and the planned real personal check, selected source/reference/single-root skill/recipe, artifact, cancellation and confirmed-cleanup evidence. This report performs none of those actions and makes no full-four-runtime or S5 completion claim.
