# Independent exact-byte review: stopped-image metadata package

2026-10-18, Astra. **SOURCE NO-GO pending cleanup/unknown-outcome corrections below.** No remote SSH, VM/Docker mutation, E2B, provider or GO toggle performed. Independently ran13 offline tests: all PASS. Additional exact-helper adversarial check confirms generic inspect failure is currently classified as absence. Only this report written; dz recall consulted.

Exact hashes matched: host6dc7b9e3a9ada6ad4cc350a9a4de3eff88d6520080f774d6aa0a43acb63b27a2; remote8e51d726286507dae6c3d4498e2e4df005007d1f45fde7c95e7ecd964714277d; packagef1faaed84e908e2e9cf9516f5553d63927dc24bcf2fab80898c3b52444a29503; binding91ae771d00e328af512b4cab2b84cb9ae463dd39b36b3d8b7aa2f0a31d798c52; test3abe077d7b0781273f0aaaf661372887e449ca63a15fe0fedcf6202fa48dc215; reviewc627ad780f310b7964ba6c73394f06be7e474487257fdb166186fad88f776d25.

## P1 META-1: unknown create may be followed by a false settled absence claim

remote run kills the Docker CLI on timeout but cannot cancel a create request already accepted by the daemon. On unknown create, cid may remain unset and remote finally performs no CID cleanup. Host then invokes one reconciliation. remote.main reconcile returns NAME_ABSENT/ownedContainerAbsent=true immediately when the name filter is empty; host copies that boolean even when extraction outcome was unknown.

Causal scenario: daemon accepts create, CLI times out before response, name lookup temporarily empty, host records absence, daemon completes the uniquely named stopped container afterward. Overall status remains FAIL, but the claimed settled cleanup/absence can be false and the orphan may escape follow-up if root trusts that field.

Required correction: preserve explicit createOutcome=unknown and do not promote a single instantaneous name absence to settled ownedContainerAbsent=true in this path. Retain the durable unique name/label and UNKNOWN/manual readback obligation unless authoritative create completion/removal is established. No retry create. Add a fake delayed-create-after-empty-read case and verify unknown status/cleanup obligation survives. Bounded later reconciliation may record observations, but elapsed time alone is not proof that an unknown daemon operation finished.

## P2 META-2: generic inspect failure is treated as confirmed nonexistence

remote.cleanup accepts any ValueError DockerCommandFailed from final ID inspect as successful absence. run deliberately discards stderr, so daemon outage, permission/context failure and actual not-found are indistinguishable. The existing test encodes this incorrect equivalence. Independent reproduction with generic inspect failure returned True.

Use a bounded fixed-result classifier with FOUND / NOT_FOUND / UNKNOWN; retain no arbitrary daemon text, but distinguish the installed Docker's exact missing-object result from unrelated failures. Require positive exact-name/label ownership checks before removal and authoritative exact ID/name absence afterward. Do not rely solely on regex name-filter emptiness. The filter semantics have not been verified by this reviewer against the installed daemon; an empty result is weaker than a typed exact-name not-found check. Test daemon error, permission error, malformed/multiple/mismatched IDs and real-notfound separately. Successful rm is supporting evidence, not permission to label an independent failed readback confirmed.

## P2 META-3: deadline checked after Docker subprocess starts

remote.run creates Popen before computing/checking remaining HARD_CUTOFF. Cleanup may call run after prior operations exhausted the cutoff, so a Docker rm/inspect command can already reach the daemon before the function notices expiry and kills its CLI. cp_public checks only before invocation and uses a timeout bounded to HARD_CUTOFF, not remaining extraction40s.

Check the applicable absolute deadline before Popen, and clamp extraction commands to extraction cutoff while preserving the separate cleanup reserve. Once cleanup cutoff expires, report UNKNOWN rather than launching another command. Add fake-clock tests proving Popen count0 when already expired and no extraction spill into reserved cleanup budget. Root can then reconcile under a separately explicit bounded readback, not hidden post-cutoff work.

## Retained strengths and Docker compatibility limits

Pinned host/identity/known-host options and StrictHostKeyChecking are reused; image/config ID, exact RepoDigest and absent declared volumes are rechecked before one create. Root separately reports that exact digest is present and volumes0; this reviewer did not contact Docker to verify. Unique durable name/label is written before SSH. Create uses immutable local ID, pull=never, networknone, restartno, read-only and never invokes start/exec. Ownership image/name/label/stopped/mount/network checks precede rm-v, so no unrelated container removal is intended.

Public copy is bounded in-memory tar parsing; no filesystem extraction. Traversal/hardlink/device/extra-member/type/size and symlink escape/cycle are rejected, CLI/wrapper hashes must match and host projects only public metadata. Interpreter chain is restricted to the known venv/usr-local routes. Docker cp actual archive shape and create/inspect formatting remain installed-version compatibility assumptions: an unexpected tar member count or flag rejection should failclosed and must still clean up via corrected logic. Synthetic tar tests do not prove actual daemon behavior. Do not broaden path/type rules merely to accommodate a failure.

No raw env/config/credential or arbitrary errors are emitted. Metadata success remains pending independent root readback/review and template lineage validation, not guest execution/loaded interpreter/full F2 proof. Preserve this frozen package; issue a new revision with corrected hashes and failure-matrix tests. No container extraction execution is approved by this review.
