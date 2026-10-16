# Independent build-tag and native v3 pre-review

**SCOPED GO for the exact tag-assignment operation and conditional v3 diagnostic design.** No substantive defect found within the owned single-build alias scope. Both bindings remain go=false. This review performs no tag assignment, cloud/network call, sandbox creation, test or provider/model operation. Repository AGENTS/code-critic and memory recall applied.

Reviewed exact scripts:

- `/tmp/s5b-hermes-assign-build-tag.mjs`: `1cc8e08de73fec8ba52a607fbba6b10561aa286db46a6f4da0efef091681963f`.
- `/tmp/s5b-hermes-native-mcp-v3-probe.mjs`: `e86d59fe65b300fd61577e5958b23c23156f3e2e1a2ebd52ddc00abd603a730a`.

Both hashes were recomputed. Assignment package/binding and v3 binding match. The actual v2→v3 diff was inspected. Prior failed v2 receipt and root's creation diagnosis are separate evidence, not overwritten by either new script. The root-reported404/no-sandbox reconciliation was not independently repeated against the cloud here.

## Tag operation

Actual local E2B2.46.1 source confirms Template.assignTags(targetName, tags, options) sends one POST /templates/tags with target in name:tag form and wraps a scalar tag into an array. Return fields are buildId/tags. getTags(templateId) performs GET /templates/{templateID}/tags and maps buildID to buildId. The script uses these methods and fields correctly.

Source is the new owned alias `agent-hermes-mcp-20261016-52fa4609-2889e8b9ebca:default`; destination is solely `build-af67c813-c950-46d4-b357-40e35bb3bca9`. Build/template receipts are checked for the same image and ready identity. One preflight GET requires the current default mapping to build `af67c813-c950-46d4-b357-40e35bb3bca9` on template `fstht3j1ly1ih3tfrg5f`, and requires destination tag absence. Only that destination tag is assigned: default is not included in the mutation.

One post-assignment GET must observe destination→exact build and default→same build before TAG_READBACK_CONFIRMED. Readback, rather than successful POST alone, is the success gate. Failure/timeout is not retried; unresolved result stays UNKNOWN_TAG_ASSIGNMENT_NO_RETRY. Late promise handlers record outcome without promoting failed readback to success. The30-second overall budget and8-second SDK signals are cooperative; root remains responsible for external lifetime bounds and later exact readback on unknown outcome.

The preflight and mutation are not transactional. Scoped acceptance assumes root's owned unique alias has no concurrent build/default mutation, as assigned. Post-readback enforces the actual requested mapping and unchanged default; it is point-in-time mapping evidence, not an immutable-tag guarantee. No template build/create, image operation, existing accepted alias activation or sandbox operation is present in this script. Only identifiers, booleans and exception classes are saved/printed; no credentials or raw API error text are emitted.

## V3 gate and unchanged resource limits

The v3 diff only changes package/binding/receipt/GO paths and adds exact successful tag-receipt requirements before Sandbox.create. Missing receipt, mismatched template/build/tag, nonconfirmed status or false mapping flags fail closed before creation. The selector is retained as the explicit build tag, not default. Root must complete and verify the tag operation before enabling v3.

The remaining v2 body is unchanged: one new keyless sandbox,90-second TTL,180-second cooperative host budget, deny-all egress, same fixed metadata command, maintained relay and real Hermes registered search/fetch handlers with deterministic host callbacks. No provider/FM/TinyFish request, arbitrary-command input or install is added. Native graceful close remains unproved. All owned-handle paths retain SDK kill, DELETE and GET404; absent404 and unknown creation cannot remain success. Separate v3 receipt preserves the earlier failed v2 evidence.

## Limits and next owner

Root owns one tag assignment followed by exact readback, and only then a separately authorized one-sandbox v3 run with its external watchdog. This source review does not assert a successful tag mutation, native client run, metadata identity, cleanup, production activation or UI/E2E acceptance. No new source changes or additional framework are requested.
