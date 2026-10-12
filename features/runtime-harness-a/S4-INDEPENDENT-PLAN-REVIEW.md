# Independent S4 draft review

Reviewed `S4-AUTOPILOT-DRAFT.md`, current FM settings and Claude parser, prior S3 lifecycle/identity decisions and project recall. Planning review only; active S3 brief, application code and current behavior/evidence baseline were not changed.

**GO for the direction; not yet GO for coding dispatch.** Accepted S3 interfaces and fresh native stream/completion evidence remain real dependencies. Three bounded policy/concurrency decisions below must be explicit in the final brief; none requires a new service or broader product scope.

## Decisions to settle before dispatch

1. **Do not introduce mandatory 24-hour paid revalidation by default.** The proposed TTL is not an owner requirement and cannot guarantee upstream access between checks. Prefer persistent eligibility for the same settings generation, asset, adapter/parser, model/profile and policy identity, with visible checkedAt, explicit recheck and invalidation on relevant observed authentication/model failure. Do not show continuous-health wording or run paid background checks. If root deliberately chooses a TTL, record its concrete operational reason and user-facing expiry behavior; avoid adding a configuration knob solely because a draft suggested one.
2. **Pin check attempt identity, not only configuration identity.** Random credential generation correctly prevents key replacement/delete-recreate ABA without hashing secrets. In addition, task/check callbacks must compare the exact personalValidationId or monotonic check-attempt version. A task started under check A may fail authentication after a newer check B succeeds under the same key/model/asset; generation equality alone must not revoke B. Acceptance also compares enabled state/current settings version so a late check cannot undo disable. Add the same-generation A-fails-after-B-succeeds and disable-during-check races to real-DB tests.
3. **Define the credential launch boundary as a concrete serialized decision.** A compare followed later by per-command injection leaves an unspecified settings-update race. Use a short owner-serialized transaction to authorize/capture the exact generation and check receipt for the launch, then use only that captured authority. State that launches authorized before a subsequent settings change may proceed under captured authority; later launches fail stale. Do not hold a DB lock throughout provider/CLI network execution or claim instantaneous external key revocation. If stricter pre-injection cancellation is intended, specify that different ordering explicitly; an unqualified “compare again before injection” is not a linearization contract.

These are final-contract refinements, not findings that existing S4 implementation is broken—there is no accepted S4 implementation yet.

## Native completion and real source prerequisites

The current Claude parser inspection confirms it ignores nested `user.message.content[].tool_result`, discards tool-use IDs and treats some result shapes broadly. Those are actual inspected-source gaps. Other runtime event shapes and terminal predicates in the draft are hypotheses until the fresh sanitized stream capture lands; historical exit counts, old M3 helper traces and guessed fixtures are insufficient.

Before each adapter is dispatched, record a small explicit completion/error/correlation contract tied to observed runtime/version/receipt. Require CLI exit plus the runtime's genuine terminal predicate; neither an intermediate OpenCode step finish nor a tool's recovered nonzero exit decides whole-task success. For missing Hermes native call IDs, preserve truthful uncorrelated events instead of matching concurrent calls by tool name. The exact probe artifact is additional evidence for personal checks; artifact existence alone must not manufacture a missing native terminal result. Parser fixtures must exercise real captured envelopes and chunk boundaries, not only JSON invented by the implementer.

Native instruction/skill roots also need isolated single-root proof. The proposed per-adapter roots are not accepted solely because an older smoke populated several locations simultaneously. Keep passive instruction bridging available where supported, while refusing unsupported native extension formats honestly. This does not justify disabling three requested runtimes indefinitely or requiring universal plugin support.

## Scope and reuse assessment

Personal check/enable/default/task separation matches approved A. Migration must preserve Claude default and historical snapshots without seeding personal PASS. Runtime and per-runtime harness defaults belong in shared server state; task overrides leave them unchanged. The account has only its own FM credential, never an E2B key. A personal check uses managed synthetic input, not the user's potentially expensive recipe/source; preparation remains a distinct gate.

Reuse accepted S3 lifecycle/admission, observed-asset checks, source integrity, deadlines, durable cleanup and job registry. One unresolved personal-check sandbox must share admission with preparation, including failed/unknown cleanup. A focused personal-validation record is justified by distinct credentialed semantics; a generic workflow bus or four duplicate sandbox managers is not. Retain existing gateway/launcher credential behavior with truthful boundaries.

The existing inspected FM default is M3 and the draft's M2.5 no-row default correction is grounded in owner instructions. However S3 may already change model/context plumbing: refresh that section against accepted S3 instead of implementing a parallel metadata source or reverting its work. Preserve explicitly saved model values and encryption; unknown metadata gets an honest reason, not guessed context or model substitution.

The “newest requested check controls readiness” rule is explicit and testable. Keep the UI to enable/check/result/reason plus normal default/task choice; no extra wizard, recurring paid checks, B/C renderer, network settings or generic installer UI is necessary.

## Final gates

Root accepts S3 and refreshes actual modules/schema/lifecycle seams; native probe evidence settles each parser and discovery contract; root resolves the three policy decisions above; final target census/K2 and independent concrete-plan review precede sequential Autopilot adapter tasks. Final returned-code tests and each runtime's personal check plus actual selected-source task/artifact/cancel/cleanup receipt establish S4 acceptance. Existing native probe success alone does not. No tests, live commands, app edits or active S3 changes were performed by this reviewer.
