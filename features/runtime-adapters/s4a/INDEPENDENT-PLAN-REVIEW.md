# Independent S4a concrete plan review

Reviewed final requirements, ADR, domain, architecture, plan and AUTOPILOT brief against accepted S3 main7c7502f, actual TaskRepository/SandboxManager/FM settings seams and native event/error evidence. Project memory recalled. **GO for the bounded Claude-only S4a dispatch**, subject to root publishing the exact accepted source/plan SHA and attaching applicable K1/K2 receipts. No app code or current S3 documentation changed by reviewer.

## Contract clarification closed

DefaultHarnessId-only edits now use existing RuntimePreference.version, do not bump readiness settingsVersion and do not invalidate a valid personal check. Per-runtime/global projection updates remain atomic, and new harness S3 eligibility is checked independently. This closes the earlier ambiguity that would make “set default” immediately stale its own prerequisite PASS. A regression is named in TASK-2.

## Scope and implementation assessment

A focused PersonalRuntimeValidation identity/result row linked to internal Task purpose is a sufficient reuse boundary. Existing Task lifecycle/cleanup/reconciliation remains canonical; there is no third cleanup runner or workflow platform. Internal purpose is server-only and excluded from ordinary task/WS/artifact access; sanitized owned validation routes expose only appropriate state/digest/category. Tests must include direct-ID and purpose-spoof paths, not merely hide cards in the UI.

Random settings generation plus exact latest attempt/settingsVersion/config fingerprint CAS covers key replacement, model edits, delete/recreate and same-generation old callback races. The short owner transaction captures credential authority and creates the authorized task/plan without network work. Settings ordered after that boundary may leave captured work running; no instant revocation claim is made. Shared owner admission includes S3 preparation and unresolved personal-check cleanup. No automatic paid checks, TTL or seeded migration success is added.

The v4 wrapper/canonical execution-plan accessor preserves accepted v1/v2/v3 source and recipe checks. Model metadata is centralized: no-row default becomes M2.5, known context196608 applies consistently, saved model/key values remain untouched, unknown context gets a reason rather than fallback. Keyless managed profile initialization before command-stage FM reuses S3 helpers and the approved PATH restoration contract. The helper reads selected context from its nonsecret environment, so it need not be duplicated for Claude.

Claude parser work is grounded in the actual nested tool_result and is_error failure envelopes. Derived synthetic fixtures must retain provenance and are not raw captures. is_error dominates success-like subtype, recovered tool exit does not fail the whole task, and missing native terminal/process failure cannot be converted to success merely from an artifact. Only precise current-attempt authentication evidence may revoke readiness; generic HTTP400 remains a request failure.

UI stays within A: enable/check/reason/progress/cancel/cleanup/checkedAt plus existing defaults/task selection. An unchecked migrated Claude is shown honestly; task-only override does not mutate defaults; no-ready state links to checking settings without erasing the task draft. Other three runtimes remain explicitly pending for their sequential slices and are not blockers to this bounded slice. Full S4 is not complete after S4a.

## Acceptance gates retained

Coder must implement actual shared admission and runtime launch transaction, not layer a second check around the current pre-resolved credential race. Returned-code review must inspect purpose filtering, exact-attempt CAS, selected-model propagation, native terminal handling, source/recipe plan unwrapping and cleanup reuse. Root runs real DB/API/parser/sandbox/browser suites, mandatory S3 preparation regression and the actual personal-Claude check→selected task→artifact/cancel/cleanup flow. Conditional browser tests need an explicit required command. Operator observations alone cannot seed user readiness.

No unresolved pre-code blocker remains in the amended plan. K1/K2 are completeness/name gates, not runtime proof; final publication SHA and fresh scoped acceptance evidence remain root-owned. Reviewer performed no tests, provider calls or code edits.
