# Diagnosis: first stopped-image r3 extraction attempt

2026-10-18, independent Astra read-only review. **No automatic second create, E2B fallback or paid admission GO.** Next step is bounded read-only command-context diagnosis and offline instrumentation, not another resource attempt.

Actual safe receipt: FAIL_UNKNOWN_OR_INCOMPLETE, createOutcome unknown; remote UNKNOWN_CREATE_OR_EXTRACTION / DockerCommandFailed without CID; reconcile RECONCILE_UNKNOWN / ownedContainerAbsent=false. Started12:14:45.878Z, finished12:14:46.829Z. Root separately reports three exact-name typed NOT_FOUND reads over about3s and zero ownership-label matches,13.6GiB free, exact cached image/digest/no volumes, Docker29.9. This reviewer did not run those remote checks.

## Source narrows the failure, but cannot identify the command

In remote.py:303–321, no-CID DockerCommandFailed can arise from the initial cached-image inspect command or from docker create returning nonzero before a valid ID is recorded. A later cp failure would retain the CID because result.ownedContainerId is set before copying. Post-create ownership inspect uses its own typed classifier and would report ContainerInspectUnknown/ContainerNotFound, not this generic code. Thus the observed result does not justify saying create definitely ran, nor that tar/symlink copying failed.

The sub-second total duration and DockerCommandFailed do not support the15s create timeout or35s extraction deadline as observed causes. Existing disk space rules out neither a permission/context error nor a daemon/container creation failure; it is not a diagnosis. Root's successful separate image inspect shows the image was available in that check's execution context, not that the package's precise docker executable/context/command succeeded. No stderr subtype or last command stage was retained, so actual flag/daemon/root-cause inference is unavailable.

The remote result initializes containerCreateAttempted=1 before image inspection. That is an intended ceiling/optimistic marker, not proof the create call was entered. Host does not preserve that field, but future diagnostics should use not_started/submitted/known/unknown states rather than a hardcoded attempt claim.

## Required read-only/offline next step

1. Prepare a GO-false diagnostic mode whose allowlist excludes create/cp/rm/start/exec/pull/build. In the same pinned SSH→python subprocess context as host.py, repeat only exact image-inspect and bounded docker version/help/typed-notfound checks. Report fixed stages, exit-code category, public executable/version identity and safe context-equality booleans. Do not output context env, socket credential, daemon config, arbitrary stdout/stderr or command-line secret material. Compare whether the earlier root preflight used different executable, sudo, PATH, context or environment without assuming which differs.
2. Instrument remote operations with fixed lastStage enum (image_inspect/create/owned_inspect/public_copy/cleanup/reconcile), explicit createEntered and known-ID state, and allowlisted error categories such as permission_denied, daemon_unavailable, flag_unsupported, image_missing, name_conflict, storage_failure, template_parse_failure, unknown. Match bounded stderr in memory; never persist the raw text or guessed cause. Keep unknown fallback and preserve prior failed receipt unchanged.
3. Test injected failure at each stage, especially pre-create inspect failure (create count0), explicit create rejection, timeout/unknown create, ownership failure and later copy failure retaining CID. Test host projection and sentinel non-disclosure. Preserve typed NOT_FOUND versus UNKNOWN and deadline-before-Popen tests. New execution source requires a new frozen hash/review.

A read-only preflight can establish whether image inspection/context is the blocker. If it passes in the exact package context, the old result remains unclassified unless a retained daemon event or fixed error diagnostic can safely identify the historical create rejection. Do not assert a resource-changing command succeeded or failed at a particular stage from a different successful read-only command.

## Unknown outcome and follow-up readback

Repeated NOT_FOUND and zero owned labels prove no matching container was visible at those observation times. They do not retrospectively settle whether the daemon received a create request that could complete later. Keep createOutcome unknown and ownedContainerAbsent=false in the historical receipt. Retain the unique name/nonce privately for bounded exact-name/label follow-up; if a matching container appears, verify exact image/name/label/stopped/no-mount ownership before separately authorized removal. Never replace unknown with success or issue another create because a short wait elapsed.

The root may reconcile further with actual Docker daemon completion/error events if available through a separately reviewed bounded read-only projection; no unrestricted daemon logs or secrets. Without authoritative completion evidence, retain the uncertainty and manual follow-up obligation.

## Route choice after diagnosis

A corrected stopped-container package remains potentially lower cost than E2B, but only if exact context and observed failure are sufficiently controlled. If Docker create remains unavailable or ambiguous, the earlier metadata-only one-sandbox fallback is a separate resource plan requiring independent review and root decision; it must not hide the first unknown Docker outcome. Do not use the sole paid Hermes task to discover an unbound interpreter prerequisite. No interpreter hash was obtained and no readiness/F2/N2 status improves from this failed extraction.

Only this note written. No remote/VM/Docker/E2B/DB/provider action by reviewer; dz recall consulted.
