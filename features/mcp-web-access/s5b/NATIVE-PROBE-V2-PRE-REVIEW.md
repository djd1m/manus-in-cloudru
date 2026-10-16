# Independent native probe v2 pre-review

**SCOPED GO for this exact operational diagnostic design and bound inputs.** Binding remains go=false; root controls the separately authorized launch and external watchdog. No substantive delta defect found. Script `/tmp/s5b-hermes-native-mcp-v2-probe.mjs` SHA-256 `b1fdae130269f3093a983d04444f57661395d279bdfec85015dfd39afe29fedc`; package and binding match. Predecessor hash `31401bbc71b82c00fbe81c76661ea92d330614c95829f5d3ffe878d7836f6d4f` was rechecked and the actual diff inspected. Applicable AGENTS/code-critic and memory constraints were applied.

## Input binding

Local attempt2 receipts were read: PUSHED_IMMUTABLE with scoped-secret cleanup true, and TEMPLATE_READY_NOT_ACTIVATED with ready status and matching IDs. Both refer to immutable OCI digest `127.0.0.1:5005/agents/hermes-mcp-s5b@sha256:08caca224316028322c91a63d4a154ed825f42974d42deba7c3f2221b3f00cdb`. The exact selector is `fstht3j1ly1ih3tfrg5f:build-af67c813-c950-46d4-b357-40e35bb3bca9`; v2 checks this linkage before sandbox creation. This reviewer did not repeat the build/import or make cloud readback calls.

CandidateRelease `/tmp/cloudru-manus-s5b-combined-review` satisfies the allowed prefix and is distinct from the prior accepted Library release. Actual compiled relay SHA-256 `a9d09e46aa1b9007486c3f5bb496da555d4431f2a9a5d646aa7d59c22c639d25` and bundled server SHA-256 `cb43b64fce3d3405ac6b2e9d84f3114ff54ab28a082787a3dcff1c900664a15e` were recomputed and match binding. The separate descriptor `s5b-keyless-native-probe-52fa4609-af67c813.json` was read and observed mode0600; its IDs, revision and hashes match. The script does not modify main config or activate/promote that descriptor.

## Metadata command

One additional fixed command executes in the same owned sandbox before relay startup. It uses an absolute Python executable and shell-quoted constant source; it accepts no arbitrary command input. It requests only distribution versions, PATH lookup results, five selected regular-file hashes, bounded runtime marker, seven credential-presence booleans, Python version and the fixed Hermes --version command with a3-second subprocess timeout. Raw environment values and file contents are not emitted. CLI output is retained only on successful bounded version output, then must equal the descriptor expectation.

The metadata SDK command has15-second timeout and18-second cooperative wait; both returned streams have16-KiB acceptance limits. Those are post-buffer checks, not hard RSS limits. File-size caps are checked before hashing, and symlinked selected hash files are rejected. PATH lookup is path-resolution evidence, not independent attestation of every symlink target. The runtime marker read is limited to33 characters. The fixed list emits exactly the five paths checked by the host.

Exact Python3.14.8, MCP2.0.0/httpx2.7.0/starlette1.3.1, selected hashes, PATH names and hermes marker are required before native MCP runs. CLI text copied from the prior descriptor remains an expectation, not a fresh observation. A mismatch or command exception fails and flows through owned cleanup. Credential-name checks cover only the specified seven names, not arbitrary files/secrets. No full-rootfs or complete secret-absence attestation is claimed.

## Resource and cleanup invariants

One Sandbox.create remains, envs empty,90-second TTL, deny-all outbound and no public traffic. The180-second host budget is explicitly cooperative; external process lifetime remains root's watchdog responsibility. The unchanged native route uses maintained relay/server and actual Hermes registration/registry handlers, with deterministic host search success and fetch error callbacks; no provider/model/TinyFish request is added. Native graceful close remains explicitly unproved.

Unchanged finally logic stops/revokes the retained relay, attempts SDK kill, direct DELETE and GET404 for the retained owned sandbox ID. Missing404 overwrites success with FAIL_CLEANUP; unknown creation remains failure without retry, and late handle resolution follows retained cleanup. Metadata failures occur inside the same try/finally, so they cannot bypass this path. The extra command does not create a second sandbox or install software.

## Limits of this verdict

No diagnostic, CLI, sandbox/network/cloud/provider call, test or image operation was executed by this reviewer. Only source/diff/hash/local-receipt/descriptor inspection and this report write occurred. Actual metadata, native client interoperability and sandbox deletion remain to be observed. Existing local product gates were reported by root, not rerun here. The only permitted success claim after a future successful run is selected metadata plus native client call-path observation and confirmed owned sandbox deletion, not agent/UI/E2E acceptance or production activation.
