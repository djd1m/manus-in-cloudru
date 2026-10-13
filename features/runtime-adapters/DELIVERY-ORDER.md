# Recommended delivery order after S4b

Planning recommendation for root decision, 2026-10-13. No dispatch/order change is made by this note. Current Autopilot S4b work continues to acceptance; full requested Claude/Codex/OpenCode/Hermes outcome is preserved.

**Recommend: accepted S4b → S5a Claude web → S4c OpenCode → S4d Hermes → S5b web adapters for the remaining three.** This brings real research capability to the working application sooner. The user's research failure exposed missing search/fetch, which another runtime alone does not solve. Claude is already an accepted runtime; it does not technically require OpenCode/Hermes to call our two-tool MCP capability.

## Why this is a bounded reorder

The approved S5 plan already separates a complete Claude vertical slice from reuse across the other runtimes. S5a adds one shared host REST adapter/budget service and guest MCP/SDK relay, then Claude configuration/events/cited artifact. S4b is the useful preceding dependency because it establishes the actual runtime descriptor/material/default seams over the accepted S3 lifecycle. After S4b acceptance, S5a can extend those concrete seams without guessing future adapters or building another runner/platform.

S4c/S4d then reuse the same runtime and lifecycle boundaries while retaining Claude web regressions. They need not activate their own web capability yet. S5b remains limited to runtime-specific MCP config/client/dependency and native tool-result differences, reusing the S5a provider, budget and relay implementation. There is no need for a second provider abstraction or universal plugin system to support this schedule.

## Boundaries that make the reorder safe

- Wait for **accepted S4b source**, inspect the actual returned descriptors/config/helper/lifecycle, then finalize S5a file/export/ADR confirmations and K1/K2 plus independent concrete-plan review. Current provisional S5 wording “accepted S3/S4” must be narrowed to accepted S3/S4a/S4b for S5a if root adopts this order; full S5 still requires all four adapters.
- S5a must be a real useful Claude search+fetch→native tool results→cited downloaded artifact slice, with owner binding, durable reservations, finite buffers/deadlines, cancellation and confirmed cleanup. Do not spend the slice only on hidden backend scaffolding or mark MCP ready from the existing transport/REST prerequisite receipts.
- Keep the approved S5 shared-account/service-cap/remote-fetch-trust policy and server-only provider key. Do not reopen settled account-policy requirements or claim provider no-overage guarantees that the policy explicitly does not establish. No new UI credential, wizard, VM, public ingress or host MCP gateway.
- Capability readiness remains per runtime and separate from personal FM readiness. After S5a, UI explicitly shows web available for validated Claude only; Codex/OpenCode/Hermes do not inherit it from a global flag. A task requiring web on an unsupported pair gets a clear reason, never silent fallback to Claude, native search or another provider.
- One Autopilot coding task at a time touches shared runner/schema/profile code. Read-only planning/tests may proceed independently; do not merge competing S4c and S5a implementations against the same unaccepted head.
- Shared helper/config changes in later slices trigger the existing truthful identity/recheck rules and relevant Claude-web regression, rather than claiming universal zero rework. Root controls final operator manifests/live probes; planning adds none.

## Acceptance and completion

Root must explicitly adopt the scheduling recommendation and publish the accepted-head S5a brief. Then Autopilot codes, independent reviewers examine final code, and root performs the scoped authorized Claude/provider live flow under the existing policy. Keep S4b/Claude/S3 regressions and required browser gates. Remaining OpenCode/Hermes runtime work and S5b remain visible outstanding deliverables; neither “research now useful” nor S5a completion closes the all-four goal.

If accepted S4b reveals a concrete lifecycle/descriptor flaw that blocks adding a capability, repair that bounded flaw first. Otherwise there is no demonstrated dependency requiring both remaining runtime adapters before Claude web. This recommendation changes sequence only; no new architecture ADR or paid exploratory probe is needed.

## Root delivery decision, 2026-10-13

Accepted: after reviewed/tested S4b, prioritize S5a Claude search/fetch, then OpenCode and Hermes adapters, then reuse the same web capability across the remaining runtimes. This changes scheduling only; implementation gates, exact-source plans, independent review, operator policy and the full four-runtime goal remain. No parallel coding on shared lifecycle/profile code. S5a is not dispatched or accepted by this decision.
