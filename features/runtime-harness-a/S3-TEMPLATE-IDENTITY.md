# S3 template identity: observed build, not invented image digest

Research 2026-10-12. Read-only SDK/source/metadata inspection; no sandbox creation, builds, tag mutation, VM changes or provider credentials. Applies to installed SDK2.46.1 and current private control metadata.

## Concrete findings

1. Public create schema accepts `templateID: string`, not a separate `buildID` or digest. SDK forwards the selector unchanged as `body.templateID`. There is no typed direct-build pin in the inspected API. A bare UUID, `template:UUID` or digest selector must not be invented: server support was not established. Sources: [NewSandbox schema](../../node_modules/e2b/dist/index.d.ts), around2439; [createSandbox implementation](../../node_modules/e2b/dist/index.mjs), around4941.
2. `templateId:build-UUID` currently names a **tag**. The local proof script itself called `Template.assignTags(expected.alias, 'build-'+expected.buildId)` before using that selector; it did not acquire a reserved immutable reference. SDK exposes generic assign/remove tag APIs. Its contract establishes no immutability/reserved-prefix guarantee for `build-*`; treat these as operator-managed mutable locators unless stronger deployed server evidence is obtained. No mutation test was performed. Sources: SDK `assignTags/removeTags/getTags` around6544–6589 and types around12086; feasibility [live-cli.mjs](</Users/dpzhechkov/Documents/2026 AI DEV/e2b-cloudru-feasibility/agent-images/live-cli.mjs>) around52.
3. `SandboxInfo`, raw `SandboxDetail` and create response expose `templateId/templateID`, envd version and sandbox metadata, **not actual buildID or image digest**. SDK `getInfo` explicitly maps these fields without build identity. Thus comparing tag mapping before/after creation is useful drift detection but does not attest the actual sandbox build and does not close a concurrent re-tag/ABA race. Client-supplied sandbox metadata would merely repeat our expectation. Sources: types around2649/2678/9578 and getInfo implementation around4706.
4. Fresh authenticated read-only requests returned:
   - `GET /templates/vl6tbwio7zfyeksnlm7o`: HTTP200; build `ac94a5e3-ba21-44c5-a8c5-3a7795a58eda`, status `ready`.
   - `GET /templates/vl6tbwio7zfyeksnlm7o/tags`: HTTP200; `default` and `build-ac94a5e3-ba21-44c5-a8c5-3a7795a58eda` both map to that build.
   - `GET /templates/.../builds/ac94a5e3-ba21-44c5-a8c5-3a7795a58eda/status`: HTTP200, same build/template, `ready`; logs discarded.
   - `GET /templates/.../builds/ac94a5e3-ba21-44c5-a8c5-3a7795a58eda`: HTTP404. No digest field in the successful responses. No synthetic sandbox created for this research.
5. The feasibility `ready-images.json` contains real OCI digest references, but those are **base image identities**. Current `*-paths` templates were subsequently built through `.fromTemplate(baseAlias)`, copied launcher/configurator/rg and added symlinks. Therefore those base OCI digests cannot truthfully be used as current E2B image digests. The historical patch receipt establishes a build result, not a cryptographic hash of a created VM. Sources: [patch-templates.mjs](</Users/dpzhechkov/Documents/2026 AI DEV/e2b-cloudru-feasibility/agent-images/patch-templates.mjs>), [patch receipt](</Users/dpzhechkov/Documents/2026 AI DEV/e2b-cloudru-feasibility/evidence/agent-runtimes/e2b-template-patches.json>), [base OCI identities](</Users/dpzhechkov/Documents/2026 AI DEV/e2b-cloudru-feasibility/agent-images/ready-images.json>).

The vendored upstream subset is locked to `c403dffd87759ebd3e8451941f99930cf4705ba1`; locally it contains selected orchestrator/shared files and Embed release config, **not API template/tag resolution handlers**. Therefore this review does not claim source-proven server rejection of every direct-UUID selector or prove tag overwrite behavior/reserved namespace implementation. A public raw path lookup for the presumed sandbox-create handler returned404. Do not replace this absence with an assumption. Source lock: [e2b-lock.json](</Users/dpzhechkov/Documents/2026 AI DEV/e2b-cloudru-feasibility/upstream/e2b-lock.json>).

## Small S3 approach with honest limits

Root accepted this practical observed-build approach for MVP on2026-10-12: do not block S3 on unavailable cryptographic attestation. The tag-control/TOCTOU limitation below is the explicitly accepted downside.

Use an operator-controlled structured **runtime asset identity**, for example:

- `identityKind: operator-observed-build-v1`;
- expected `templateId`, `expectedBuildId`, exact selector/tag;
- operator asset revision (explicit configuration revision, not fabricated digest);
- expected runtime CLI version and managed-profile schema version;
- expected launcher/configurator SHA256 values from real observed files.

Fingerprint the canonical configuration plus recipe/source/network/model/profile identities. A SHA256 of this manifest is a **configuration fingerprint**, not an OCI/image digest. The existing fresh [inventory](../../docs/evidence/runtime-image-inventory-20261012.json) establishes Claude CLI2.1.296 and real launcher/configurator hashes. Name fields accordingly; do not fill `imageDigest` with selector text, build UUID or hash of either.

Before creating validation/task sandbox, resolve exact tag and expected build-ready status; reject missing/mismatched metadata. After create, compare `getInfo.templateId`, recheck tag mapping, and inspect the selected small runtime/launcher/profile identity before executing user preparation code. Fail closed on mismatch and run normal cleanup. Version-only CLI probes must invoke the binary directly because current `run-agent` requires FM_API_KEY; preparation remains keyless. Small file hashes prove only those files, not the whole guest image.

Accepted limitation: correctness trusts the operator's controlled template/build/tag lifecycle and backing artifacts. No concurrent re-tagging/rebuilding/replacement of an admitted asset is permitted by that operational process; changes create a new operator asset revision and invalidate preparations. This is an operational trust assumption, not a lock supplied by the SDK. A malicious/buggy operator or undetected re-tag race is outside this proof. Describe readiness as checked against the observed operator build identity, not immutable-image attestation.

If S3 insists on cryptographically immutable **actual created build** proof, this approach is insufficient: require a verified deployed create-by-build contract plus returned actual build identity, or a trustworthy server-side build/artifact attestation matched to sandbox creation. That is a separate E2B capability/operator integration; do not quietly invent it in product code. Current manifest fingerprints may remain useful while this stronger requirement is explicitly deferred.
