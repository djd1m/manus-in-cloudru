# Independent v5 keyless native/audit pre-review

**SCOPED GO for this exact one-sandbox keyless qualifier; execution binding remains go=false.** Script `/tmp/s5b-hermes-native-mcp-v5-probe.mjs` SHA-256 `f1aeaf71bcdaa35ea28d122b8d1ee4ec03d15bfcab5136ef578e98da488820cc` was recomputed and matches package/binding. Actual v4→v5 diff, audit producer and local source bindings were read. No resource/network/CLI/model/provider call, probe or test was executed by this reviewer; only this report was written. AGENTS/code-critic and memory recall applied.

## Exact bindings

Checkout HEAD observed `96a8a216fbfb7c0da798a837cbfe8bd80aed4913`, matching the script's explicit check. Recomputed relay SHA `a9d09e46aa1b9007486c3f5bb496da555d4431f2a9a5d646aa7d59c22c639d25`, new compiled server SHA `91526c57c04a2c714e7298d874657874b96185f4339c7fda075115437f0969cc` and audit-source SHA `c949717e7c90eae883f52e4bc7a1ce4907f55ba06c576ddd74bf7bc096411889` all match binding. New server bytes are host-injected; existing qualified image/selector and isolated descriptor remain the input, with no image/template/VM build.

The source HEAD guard is intentionally strict: later test-only integration changes HEAD and will fail before creation even if production bytes remain identical. Root must not bypass it; any revised source binding/script hash needs the corresponding narrow review.

## Audit and copy oracle

The unchanged native client path registers exact Hermes tool names and invokes one search success and one deliberate fetch error through the real maintained relay. It does not substitute a generic SDK MCP client. v5 requires that path to pass before examining server audit evidence.

The new discovery command requires exactly one matching directory, directory0700/file0600, matching UID, no symlinks, regular bounded file and only audit.json present. The path is constrained again on the host. File reads use the original owned SDK handle, never Sandbox.connect. The producer inspected here uses a private randomly named directory and atomic publication of an immutable first-completed-handshake envelope, matching the probe's pending/complete/unusable handling. A transient extra staging file or other unexpected directory content fails conservatively rather than fabricating success.

Host validation requires version1/scope first-completed-handshake/state complete, exactly two ordered initialize/tools-list records, status200/jsonrpc2, safe optional IDs, tools capability object, expected server name and exact bare fetch_content/search list without cursor. It records only safe shape/count/hash facts. No raw request parameters, nonce, env values, provider results or synthetic native IDs enter the receipt.

The fixed Python guest command checks constrained source and destination, no-follow source, bounded bytes, valid artifacts directory, and exclusive no-follow0600 output. It flushes/fsyncs the copied bytes; original-handle artifact readback must be byte-identical to the validated source. This proves an operational guest copy/readback route if the run succeeds. It is not model-directed copy-command provenance or browser download evidence; those remain per-paid-task acceptance requirements. No model-created catalogue summary is accepted.

## Resource and lifecycle invariants

Exactly one create remains, with empty env, deny-all egress/no public traffic and90-second sandbox TTL. Host budget is cooperative180seconds; root's210-second outer watchdog is separate and does not extend sandbox TTL. New discovery/read/copy steps have finite waits; audit polling reserves25seconds against the host budget. Expired TTL or other failures stay failures and enter cleanup. Output/file read caps are acceptance checks after SDK buffering where applicable, not RSS guarantees.

Finally retains relay stop/revoke, original owned SDK kill, direct DELETE and mandatory GET404. Missing404 overwrites success; unknown creation is retained without blind retry. Known late handle resolution still uses the owned cleanup path. No extra sandbox, preparation/app admission, FM/provider/TinyFish call or arbitrary model command is added.

## Verdict boundaries

No new substantive operational defect found in this focused delta. The independent production-component verdict and focused-test results were reported by root and are not rerun here. v5 must establish fresh actual native compatibility of the new bundle; previous v4 cannot stand in for that result. A successful v5 would qualify keyless actual Hermes protocol audit plus handler call path and copied artifact bytes only. It would not establish same-task native N2 evidence for later model tasks, client byte consumption, malicious same-UID resistance, graceful native close, UI download or paid acceptance. Paid operational gates remain closed.
