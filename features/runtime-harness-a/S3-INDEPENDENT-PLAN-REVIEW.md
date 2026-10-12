# Independent S3 plan review

2026-10-12. Read amended `S3-AUTOPILOT.md`, current task cancellation/deletion/timeout code and actual `package-egress-security-group.json` / `preparation-egress-enabled-probe.json` receipts. Project memory recalled. This review changes only its own artifact; no app code or S1/S2 current-behavior baseline changed.

**GO for the amended S3 design, conditional on future accepted-S2-head refresh and concrete dispatch gates.** This is not permission to dispatch against the current unaccepted S2 snapshot, nor a claim that startup recipes or installer networking have passed acceptance.

## Bounded lifecycle corrections resolved

- Reconciliation now includes terminal success/failure/cancellation with pending/failed/unknown cleanup, preserving valid results/artifacts rather than either skipping leaked resources or rewriting the task result.
- Task/validation deletion is refused while cleanup or a create outcome remains unresolved. Deletion serializes with cancellation and late sandbox-ID persistence so it cannot erase the only cleanup record. This reuses existing rows; no new service or cleanup aggregate is required.
- The single-owner validation admission slot remains occupied through unresolved cleanup, including success followed by kill failure. A failed kill cannot create an unbounded sequence of new sandboxes. Definitive no-create outcomes release admission.
- Existing operator `TASK_TIMEOUT_MS` remains a fixed total task deadline across creation, preparation and CLI. The preparation cap is bounded by remaining time; CLI gets the remainder. Cleanup has a finite separate attempt budget so task timeout cannot suppress kill.

These corrections have explicit real-DB/SDK test cases in the amended brief, including cancel/delete/late-create-ID races and terminal cleanup recovery after restart.

## Recipe and handoff contract

The shared preparation operation, one Bash session, explicit step/protocol boundaries, bounded logs, syntax-only distinction and real disposable validation are practical within the existing stack. Exported variables/cwd survive under validated data handoff; protected profile/provider variables are reconstructed from operator state. Whole-sandbox cancellation terminates descendants and prevents later steps/CLI. A late success cannot overwrite accepted cancellation or make an obsolete fingerprint eligible.

Task snapshots pin source/recipe/entry and nonsecret runtime/image/profile/model/policy inputs. Labels and instruction overlay remain separate from preparation invalidation. Actual task preparation runs again in a fresh sandbox and may fail even after previous validation. Same native config identity must be observed during installer and CLI use; merely writing files into a mock sandbox does not prove this.

No mandatory separate OS user, FM proxy, new queue or post-start secrecy guarantee is imposed. User-approved executable code may access its own task's FM authority after credentialed start. Keyless means credentials are absent during validation/preparation; it is not certification of imported code. Control/shared provider secrets remain outside the guest. Personal credential/model runtime connectivity is a separate later S4 check, not inferred from preparation success.

## Egress evidence boundary

The actual SG receipt records the original 8 rules preserved and 12 registry IPv4 /32 TCP443 rules retained, with no ingress/public-port change. The paired guest receipt records public npm metadata success and exact pinned `@dzhechkov/harness-cli@0.8.48` tarball integrity under the package profile, refusal of the same metadata URL under default FM/DNS, and confirmed cleanup for both sandboxes.

This does not prove dependency installation, package/lifecycle execution, arbitrary domains, pip/GitHub, private-address enforcement or IPv6 policy. The proposed combined registry+FM+DNS profile also needs its own live exercise. The amended draft keeps these limitations explicit and preserves retained SG configuration. No broad egress expansion or infrastructure redesign is authorized by this review.

## Remaining dispatch and acceptance gates

1. Accept the final S2 implementation and refresh S3 against its actual source/revision/selection APIs. Finalize file/export targets and K1/K2 on the exact published source SHA before Autopilot GPT-6 Sol dispatch.
2. Root verifies usable immutable image/runtime/profile identity and the deployed factory/SDK capabilities needed for per-command env, sandbox ID, kill/reconnect and network profile. Unknown identities remain blockers for their affected combination.
3. Returned-code review and final tests cover actual Bash step semantics, keyless create and handoff order, protected env/profile handling, source fingerprint invalidation, owner admission, cancellation during creation/steps, unresolved cleanup/deletion/restart and unchanged total timeout.
4. Root live acceptance demonstrates offline success/failure/cancel/timeout, real pinned npm installation beyond `pack --ignore-scripts`, selected config visibility, cwd/env handoff, a fresh task rerun, downloaded artifact and observed cleanup. Private/IPv6 enforcement must be verified or the relevant path explicitly disabled before claiming that boundary.
5. Only passing tested S3 behavior updates OpenSpec/evidence/docs. Offline-only preparation is useful progress but does not close the full requested package-install outcome. S4 adapters/personal runtime checks and S5 web activation retain their own gates.

No unresolved design blocker remains after the bounded lifecycle amendments. Concrete source-head and live gates remain intentionally open.

## Accepted template-identity refinement

Reviewed `S3-TEMPLATE-IDENTITY.md` and amended draft after root's explicit acceptance of `operator-observed-build-v1`. The earlier requirement here for usable immutable actual-image identity is **superseded for this MVP**: future dispatch may use the documented operator-observed asset manifest, exact selector/expected template/build, operator revision, CLI version and observed launcher/configurator hashes, with pre/post metadata and keyless guest checks before user recipe execution. Mismatch fails/stales and enters normal cleanup; `imageDigest` remains null.

**Conditional S3 design GO remains valid under that practical contract.** This does not supply cryptographic attestation or remove mutable-tag TOCTOU/ABA risk; operator lifecycle control is the explicitly accepted trust assumption. Hashing the manifest is a configuration fingerprint, never an actual guest-image digest, and base OCI receipts cannot be relabelled as a derived template digest. No new VM/service/build architecture is required to close this review. Accepted S2-head refresh, concrete target/gates, actual lifecycle/network/installer/handoff tests and live evidence remain open as above.
