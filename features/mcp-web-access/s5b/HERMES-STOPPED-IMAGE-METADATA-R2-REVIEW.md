# Independent exact-byte review: stopped-image metadata r2

2026-10-18, Astra. **Scoped SOURCE GO for root to bind exactly one reversible, never-started stopped-container extraction.** Root execution decision/binding and independent actual cleanup/metadata review remain required. No SSH/Docker/E2B/VM/provider operation or flag toggle by this reviewer.

| File | Independently verified SHA256 |
|---|---|
| host.py | 39d7da5bcf00b83a57f2a95a60a24dddce8a0776fbe2b58034bb4f9361355188 |
| remote.py | 3213053af12a709c9b60ec69f1cd9d272e2fe7eefda0faf28e49423e8d699f49 |
| test_offline.py | da4b34fd1fd71b0ce2e578e80a3103b19ed758f6e7d93425294dca2855cfabaa |
| package.json | 4ddfae300c6547bdba57d6664ad941a9d68f116b8128a60782184fc68a5c268c |
| binding.json | 7c142b8de98feed914dfcf963cd4c72cd5944bf74d4adb197984cebe9aabf1f7 |
| REVIEW.md | 99a25576916df371113b62d17264887726f4865ed955120affe9b0829c9c5256 |

Independently ran19 offline tests: PASS. Additional exact-code mocks checked mixed NOT_FOUND/UNKNOWN absence rounds, zero Popen after expired cutoff, and unknown-create repeated absence remaining false: PASS. Package root0700, receipt absent and both GO flagsfalse. dz recall consulted.

## Prior finding closure

**META-1 CLOSED.** Host journals createOutcome unknown and passes an expected CID only when an owned ID was returned. Reconciliation with unknown create and repeated exact-name absence returns UNKNOWN_CREATE_ABSENCE_OBSERVED, ownedContainerAbsent=false; it cannot qualify metadata. A late found container is inspected for exact ownership before removal, with no second create. Typed absence does not falsely settle an unknown daemon operation.

**META-2 CLOSED.** Exact-name/ID inspection replaces regex name filtering. A bounded stdout/stderr classifier recognizes only exit1, empty stdout and one of three exact missing-object strings containing the exact requested identifier. Daemon/permission/transient/malformed/oversized outputs remain UNKNOWN and raw stderr is never serialized. Known-ID cleanup requires three rounds of exact ID and name NOT_FOUND; any UNKNOWN/FOUND blocks confirmation. Host final qualification binds reconciliation to the same returned CID. Root's separately performed Docker29.9 nonexistent-ID read-only probe reportedly matched one allowed form; this supports compatibility but is not an execution by this reviewer.

**META-3 CLOSED.** Both Docker invocation paths check remaining absolute time before Popen. Image/create/cp operations are clamped to extraction35s; cleanup stays under remote60s. Already expired work starts no Docker subprocess. Separate bounded host reconciliation cannot silently qualify incomplete extraction. Timeouts retain UNKNOWN obligations, not replacement creates.

## Preserved scope and remaining limitations

One immutable cached-image create, pull=never/networknone/restartno/read-only, no start/exec/build/push/tag/E2B or app admission. Exact RepoDigest/imageID and absent declared volumes are rechecked. Root separately reports matching cached digest and volumes0. Unique durable name/label and owned image/name/stopped/no-mount verification protect removal; rm-v targets only the verified CID.

Tar remains bounded in memory with no host extraction; unexpected member shape/count/type, traversal, hardlink/device, oversized file and symlink escape/cycle failclosed. CLI and wrapper public hashes are pinned; interpreter chain stays within allowed public software routes. No env/config/credentials or arbitrary daemon output enter receipts. Actual Docker-cp archive shape remains a compatibility fact to observe; if different, stop and clean up, do not relax parser rules automatically.

The extraction provides public on-disk image identity, not actual guest loaded /proc executable, wrapper execution, signal behavior, F2 or paid N2 acceptance. Root must independently confirm exact owned container absence and review returned public paths/UID/modes/symlink chain/hash plus template-image lineage before binding interpreter identity. Unknown create/cleanup remains pending reconciliation even if a temporary absent observation exists. No retry resource follows automatically.

No remaining blocking source concern found in this narrow revision. Preserve the initial NO-GO package/report. Only this review note written.
