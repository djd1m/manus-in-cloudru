# Witness diagnostic execution-path comparison

2026-10-18. **PLAN GO for preparation of one isolated Docker image-topology diagnostic; NO live Docker/VM/E2B execution GO.** E2B API sandbox execution remains NO-GO for the asserted all-egress-denied scope. Local evidence/planning only; no remote action, network test, code edit or resource allocation. dz recall consulted.

| Path | Isolation evidence / diagnostic scope | Decision |
|---|---|---|
| E2B create network allowOut[]/denyOut0.0.0.0/0/readback | Historical PoC did not establish private/metadata/IPv6 isolation. SDK field support and echoed policy do not prove those boundaries. | Keep live NO-GO for no-egress claim. |
| Existing VM, exact local image, Docker network none | Can remove nonloopback interfaces/routes in a separate network namespace rather than rely on an unqualified egress denylist. Still requires exact daemon/config/runtime readback. | Materially stronger and feasible for image wrapper/CLI topology; preparation GO only. |

Docker none is a different execution environment. It cannot prove envd/E2B task behavior, original runner transport, real runtime MCP/web/paid-model integration or the destroyed R8C sandbox's same-task witness. A successful synthetic result remains supplemental topology evidence; R8C N2 NO-GO and exhausted provider allowance remain unchanged.

## Required source/package design

Use one new GO-false, versioned host/remote/supervisor package. Bind exact already-accepted local image content identity and immutable registry digest from existing evidence, plus wrapper/CLI/resolved-interpreter public hashes, UID/modes and frozen reference/diagnostic inspector hashes. Never equate image ID with registry manifest digest without checking their separate fields. No pull/build/push or new tag mutation. Use the existing reviewed image only, with a no-pull policy and collision refusal.

Allocate at most one stopped container with unique fixed-run owner label/name and persist intent before create. Record known full CID durably before start; lost response is UNKNOWN and never triggers a second create. Every inspect/exec/stop/rm operation must recheck CID/name/image/label against that run. Add no host bind mounts, Docker socket, devices or host namespaces. Refuse unexpected image-declared volumes or inherited mounts; permit only explicitly reviewed bounded tmpfs/writable-layer locations needed by the synthetic profile/runner. No host HOME/config/SSH/API/provider secrets enter the container. Copy only hashed public diagnostic files, not mount the working directory.

Create with network none, no published ports, cap-drop ALL, no-new-privileges and normal seccomp confinement; no privileged/custom-device/host PID/IPC/network settings. Pin the execution UID to the image/witness expectation; root with all capabilities dropped may be needed to reproduce the existing UID contract, but do not silently change that contract. Prefer read-only image filesystem with narrowly bounded writable tmpfs for profile/workspace/tmp; ensure runner execution requirements are understood rather than failing accidentally on noexec. Any compatibility exception requires source review.

Set explicit CPU/memory/PID/tmpfs limits and one original lifetime budget (at most120s from start, work≤90s, cleanup≤30s). Docker has no implicit lifetime TTL from these flags: require a durable independent VM-side watchdog before allowing wrapper work, surviving SSH/client loss, bound to only this owner/CID. Preserve one inspector command/two internal samples. No automatic second container or widened timeout after failure.

Before CLI startup, fail closed unless inspected Docker configuration matches network none and runtime network namespace contains only loopback with no nonloopback interface/default route for either supported address family. Compare namespace identity against host to exclude accidental host networking. No mounted host sockets/paths or ambient inherited proxy endpoints. This is network-namespace/configuration evidence under a trusted Docker daemon/host, not proof against a compromised host/kernel. Do not contact metadata/public/provider addresses to test isolation as part of this plan.

Use a deterministic fake-model server bound to container loopback only, with allowlisted metadata/chat endpoints, bounded body/time and fixed safe stage counters. No real model credential; any synthetically required key must be an explicit nonsecret placeholder. Disable actual managed web and host provider routing. Prove bounded wrapper/CLI-alive plus fake-endpoint readiness before spending the sole inspector call; immediate Popen is insufficient. If empty-MCP configuration makes the pinned CLI exit, establish a separately reviewed inert-loopback alternative offline first, never improvise it on the resource. Keep real image wrapper/CLI and original witness predicates unchanged.

Only safe enum/stage/count output and canonical witness/public hashes may be returned. Suppress/sanitize raw process argv/env/prompt/arbitrary errors and daemon logs; no whole-log hashes. A refusal remains refusal; diagnostic reason class is not necessarily the original R8C cause.

## Remote preflight and future binding

Read-only preflight must establish exact SSH VM/host-key/daemon endpoint/context/version, available resource headroom, existing workloads unaffected and exact image present. Bind image inspection fields and entrypoint/UID/volume configuration; do not dump raw image/container environment. Historical stopped-image r5 metadata establishes expected public bytes only and does not authorize starting a container. Preserve any earlier unknown container ownership obligations separately; do not delete old names while cleaning this run.

Inspect newly created stopped-container security/network/mount/resource configuration before start. Runtime loopback-only proof must precede fake-model/CLI work. Define bounded local offline tests for wrong daemon/image/label/CID, unexpected mounts/network/namespace, create uncertainty, late start, watchdog/SSH failure, helper output rejection and cleanup. Independent exact source review and then exact resource binding are required before create; a plan or source-only fixture PASS is insufficient.

On every known-start path stop only the owned CID, escalate only within reviewed budget if necessary, remove only that container and any explicitly owned ephemeral resources, and read back typed absence for CID/name plus empty unique-label inventory. No broad prune, foreign process kill, daemon restart or shared network changes. Unknown ownership/cleanup means NO-GO and preserved diagnostics, not another attempt.

This alternative is materially safer for a strictly no-external-network synthetic diagnostic because its isolation can be demonstrated structurally without new platform assumptions. It is not necessarily cheaper or equivalent to E2B; it consumes one explicitly authorized VM/container resource. Full Hermes acceptance and any conditional release remain separate product/evidence decisions.
