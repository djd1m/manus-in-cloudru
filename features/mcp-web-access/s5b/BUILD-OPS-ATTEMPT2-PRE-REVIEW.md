# Independent operational attempt2 pre-review

**SCOPED GO for the reviewed attempt2 driver design; execution GO remains false pending actual root bindings.** No substantive defect found in the focused delta. Both flags are false, all future candidate inputs null, and no attempt2 receipts were found. Operation/private directories were observed as0700.

Reviewed exact files in `/tmp/manus-s5b-build-ops-attempt2`:

- build.py: `ce799650ccdc2dc9f43c47cbbc1a6aecf952452b41e185be50b749391cdb7c3e`.
- import-template.mjs: `e52b7e1e1af6e4fae9e50bddb2496794fac354076fc0f88122241c60bbab9ab0`.
- Package and binding contain these matching hashes.

Actual diff was read against original build.py `fbff34a2bb549caec9537e8ebebb3e8aa0151d1d899682ed2279cf08d2e042f1`, whose hash was rechecked. Import changes only ROOT to the separate attempt2 path. Earlier operational review findings and accepted scope are recorded in [BUILD-OPS-PRE-REVIEW.md](BUILD-OPS-PRE-REVIEW.md).

## CA transformation

The new function reads the two public bundles in memory, rejects private-key markers and unexpected PEM labels, validates both with SSLContext, and deduplicates certificate blocks using SHA-256 of decoded DER. System-first ordering is preserved; certificates absent from get_ca_certs still remain as distinct PEM blocks. It checks that the result's loaded CA fingerprints contain the original loaded union. There is no deliberate trust removal or TLS-verification bypass.

The512000-byte guard runs before helper materialization, broker/SSH launch, remote secret staging or Docker. Parsing, base64, SSL loading and oversize failures propagate before remote effects. The exact qualified in-memory bytes are later written as the BuildKit CA secret and used by the verified preflight. Metadata records size/hash/counts, not certificate contents or secret values.

The preparation report states203 unique certificates,199 loaded CA fingerprints preserved and312556 bytes. Those numeric offline results were read from REVIEW.md/package, not independently recalculated or executed here. Runtime guard and trust-preservation logic were inspected directly. No claim is made that the future Docker build succeeds.

## Regression check

The actual diff leaves random owner marker creation/readback, UID/mode/nonsymlink checks, revalidation before deleting only two scoped secret files, unknown-owner no-unlink status, private exclusive0600 build.log, scoped proxy credentials, strict TLS and one fixed no-redirect HTTPS HEAD unchanged. Existing cooperative timeout/no-blind-retry semantics and root external watchdog/readback ownership are unchanged. Exactly one explicit build and push remain; import remains a separately gated operation requiring successful immutable-digest and cleanup evidence.

Attempt2 uses distinct operation files/receipts/context. Remote tag/directory and template alias still derive from the bound commit and nonce, so root must bind a **fresh attempt2 nonce** to keep remote resources distinct. Previous attempt files are not mutated by the new paths.

## Preconditions and skipped checks

Root must bind the actual accepted source tree and its exact helper/Dockerfile/proxy hashes. candidateCommit must describe the actual selected source HEAD; component provenance such as a112e must not be substituted for canonical combined HEAD52fa when that canonical tree is selected. This report does not independently accept either candidate revision or a new image/digest. Final full identifiers and bytes remain root source-qualification work.

No probe/helper/test/network/VM/cloud/Docker/template/model/provider operation was executed. Only static source/package inspection, directory metadata checks, memory recall and this report write were performed. BuildKit/import runtime compatibility, live trust/HEAD success, image behavior and cleanup remain unproved until the separately authorized execution. This scoped verdict does not enable either GO flag while bindings remain null.
