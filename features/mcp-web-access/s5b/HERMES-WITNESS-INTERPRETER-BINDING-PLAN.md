# Plan: bind public Hermes entry/interpreter identity

2026-10-18, independent Astra read-only plan. **No new resource/VM/Docker/network execution authorized or performed.** Prefer an independently reviewed read-only inspection of the already existing immutable image on its build host over another E2B. Current retained local evidence does not supply the required interpreter SHA.

## Available and missing evidence

Attempts5/6 attest the resolved Hermes console-script SHA7fa0602a9f388de08b3ad951af02b7d113b3716fdfc77b63d00373a32d947ca9 and pinned image/selector. They do not retain the console-script shebang text or resolved interpreter byte hash. v6 prerequisite retains Python3.14.8, which is version evidence, not binary identity.

Inspected accepted build-attempt2 Dockerfile/build receipt/template receipt. Dockerfile uses UV_PYTHON_DOWNLOADS=never and uv sync --locked --no-dev --extra mcp, then creates /usr/local/bin/hermes→/opt/hermes/.venv/bin/hermes. Build receipt records immutable image08caca224316028322c91a63d4a154ed825f42974d42deba7c3f2221b3f00cdb and template import binds it. None records interpreter SHA. A pinned source commit/lock/Python version does not determine installed executable bytes; do not invent a hash from them or use the workstation Python.

Image content identity cryptographically commits to its filesystem, so the bytes may be recoverable without launching a container. Local build receipts alone do not expose them. The remote image availability and exact OCI manifest/config relationship have not been read during this task; no claim that it is still cached on the VM is made.

## Preferred next plan: existing-image read-only extraction

Prepare a small independently reviewed read-only command package for the already-owned build VM/registry. First resolve the qualified image by immutable identity, not mutable tag, and verify it against the accepted build/template chain. Use existing credentials only in the established private mechanism; do not print auth/config. Do not docker run/create/pull/build/push/tag, start a VM, change a template or inspect running unrelated containers.

If the image is locally cached, a read-only Docker image inspection/export can expose its immutable layers without creating a container. Parse the filesystem with an audited bounded OCI-layer reader honoring ordered layers, whiteouts and symlinks; do not naively extract arbitrary tar paths onto the host. If export requires temporary archive bytes, use a private owned directory, fixed size/time ceiling and cleanup, retaining only public-file metadata. If only registry reads are available, a separately reviewed manifest/blob retrieval can provide the same immutable content; do not assume a manifest digest is interchangeable with a config/image ID. Stop on identity ambiguity, missing layers or unexpected format.

Extract only the public metadata result: exact CLI symlink relationship, resolved console-script size/mode/owner/SHA (must equal already observed7fa0602a…), absolute shebang interpreter route, fully resolved interpreter regular-file identity/size/mode/owner/SHA, wrapper source hash and image manifest/config binding. No env/config/credential file content, layer payload or arbitrary path list belongs in the receipt. This qualifies a prior expected interpreter hash independently of the paid task. The later live witness compares that expected hash to the actual running interpreter resolved via /proc, while retaining trusted-deployment limitations.

An image extraction is sufficient only if template import does not replace the target executable. Bind existing import/build provenance and any runtime patch list; if that relationship is unclear, explicitly stop. The paid witness will failclosed on mismatch even after image-based qualification.

## Fallback: one public-software metadata-only sandbox

If existing-image inspection cannot establish the bytes, author a new frozen GO-false metadata-only package for exactly one sandbox on the existing qualified selector, with independent exact-byte review and separate root resource decision. This is a proposed fallback, not a seventh authorization.

Suggested finite envelope: one create promise, guest TTL60s, external host watchdog≤90s, metadata work≤20s after known create, cleanup reserve≥20s; at most two bounded metadata commands, output≤8KiB and strict public file/type/size limits. No application task/check/preparation admission, FM/TinyFish credential, Hermes CLI/chat/MCP registration, model/provider call, package install or lifetime extension. Guest deny-all external egress/publicfalse; host control strictTLS. Read only public CLI/wrapper/interpreter metadata; one invocation of the pinned venv Python may hash /proc/self/exe to prove which interpreter actually ran. Do not inspect environ or emit arbitrary errors.

Require exact image/template identity, one-create ownership journal, late-known create cleanup, SDK kill and bounded control DELETE/GET404, plus independent root owned404. Unknown create/cleanup stops and retains UNKNOWN; no replacement/retry create. Freeze the resulting public hashes and independently review before binding the paid package. QA task/check/ledger counters remain unchanged; this is nevertheless an extra infrastructure resource and must be separately approved within the operational scope.

## Why not silently learn the expected hash inside the paid task?

Reading a hash in the same paid sandbox and immediately comparing it to that just-read value is consistency evidence, not an independently pinned interpreter identity. It must not satisfy the current expected-hash gate by self-confirmation. The product starts FM execution immediately after admission; there is no reviewed pause between create and dispatch for the operator to qualify an unknown interpreter. A mismatch or missing witness could therefore consume the sole paid attempt/provider allowance before discovery.

A deliberate contract could instead treat immutable image/template plus root-owned interpreter observation as sufficient without a pre-known file hash, but that is a changed trust/evidence claim requiring independent design approval, not a null-field workaround. Current package/contract requires prior expected binding, so keep it failclosed. Preferred risk order: existing-image read-only extraction; separately reviewed bounded metadata-only resource if necessary; avoid spending the sole paid task merely to discover its prerequisite.

No DB/resource/provider calls, product or operational package edits. Only this plan written; dz recall consulted. The r2 package still needs new exact-byte review after all source fixes and bindings.
