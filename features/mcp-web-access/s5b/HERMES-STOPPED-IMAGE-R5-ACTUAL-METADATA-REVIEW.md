# Independent actual review: public interpreter metadata

2026-10-18, Astra. **GO to bind the expected public console-script/interpreter identities into the reviewed r3 paid-package preflight. NOT startup/admission/paid GO.** No remote/Docker/E2B/provider action or package edit by reviewer.

Actual r5 receipt SHA256 **3d174e205f3fca360bee8017da502fd51e5ef6daf783686d1465ad09ff83fead**,12:34:53.379–12:34:58.871Z, PUBLIC_IMAGE_METADATA_PENDING_INDEPENDENT_REVIEW. createEntered=true, knownId=true, createOutcome known; one stopped-container scope, start/pull/build/push/E2B/app/FM/TinyFish counts0. Remote metadata complete, cleanup entered/errornone, owned absence true; separate reconciliation confirms the same known CID and name absent. Root independently reports exact CID/name typed NOT_FOUND and ownership-label inventory0. This reviewer inspected the receipt, not the remote daemon.

Reviewed source remains host2520c17… / remote743d40a…. Executed packageb343374f92e79523782399e3e87ecf6f57d3859b9af49a5d9f2e3c0f85ab58c1 and binding7c8638a1081fe39e67af8bdc017ee1fce70c64379dfb6a30b0263b13ba33a261 agree. In-memory reversal of only package.go and binding.go/rootReviewGo/reviewedPackageSha256 reproduces exactly the reviewed GO-false package4f38187… and bindingf776337…. No unreviewed executable delta observed; receipt path is the exact r5 destination.

## Accepted public identities

| Public file | Bytes / mode / UID | SHA256 |
|---|---|---|
| /opt/hermes/.venv/bin/hermes |309 /0755 /0|7fa0602a9f388de08b3ad951af02b7d113b3716fdfc77b63d00373a32d947ca9|
| /opt/e2b-agent/run-agent.py |4552 /0755 /0|e86cdb82058c69052589f39473de05af06b0e853cf3c6cedb1880d6c4206babb|
| /usr/local/bin/python3.14 |18248 /0755 /0|18e5076d335579021f66100894222c763322c2a84c8eb78ad572e099b37de56f|

Observed CLI link /usr/local/bin/hermes targets the exact regular console script above. Its shebang is /opt/hermes/.venv/bin/python, whose symlink targets /usr/local/bin/python3, then relative python3.14 resolves to /usr/local/bin/python3.14. No escape/unexpected route or writable-group/world public file was recorded. CLI/wrapper hashes equal prior independent evidence. Receipt contains only public metadata and safe status/ownership fields, no raw env/config/credential/provider output.

Build-attempt2 receipt remains PUSHED_IMMUTABLE with matching image ID/digest08caca224316028322c91a63d4a154ed825f42974d42deba7c3f2221b3f00cdb; template receipt remains TEMPLATE_READY_NOT_ACTIVATED with the same image and qualified selector fstht3j1ly1ih3tfrg5f:build-af67c813-c950-46d4-b357-40e35bb3bca9. This supplies independent image-file identity before the paid task, rather than learning an expected hash from that task itself.

## /proc and evidence limits

This is the hash of the resolved on-disk interpreter executable in the accepted image. Under the observed shebang chain it is the expected child /proc/exe target, **not an observation of a running guest process**. Template/runtime modifications, alternative interpreter resolution or deleted/replaced executable must still fail the live witness. The reviewed inspector compares child /proc/exe resolution to the shebang interpreter resolution and compares its public file hash to this expected hash; retain both checks.

The18248B executable hash is not a hash of all dynamically loaded Python libraries or proof of loaded memory bytes. Immutable image/source binding supplies the broader deployment assumption. The task-owned witness remains a trusted-guest process observation, not hostile-guest attestation. It must still prove actual wrapper→CLI parentage/flags and same task/SID/deadline, with no raw argv/env leakage. Full F2/N2 and signal behavior remain unproved here.

First r3 extraction stays FAIL_UNKNOWN_OR_INCOMPLETE/createOutcome unknown/ownedContainerAbsent=false. Successful r5 removal does not settle that distinct historical name. Preserve its bounded follow-up readback obligation and all previous failed receipts. No second r5 create or extra E2B follows from this review.

Bind the exact entry path/hash and interpreter hash plus this receipt/review provenance; recheck package source/build/readiness/baseline and all-owned cleanup before any separately reviewed startup/admission. Only this review note written; dz recall consulted.
