# E2B 2.46.1 retained output — local evidence and remaining bound

[Receipt](../../docs/evidence/e2b-sdk-retained-output-local.json), operational script `/tmp/manus-e2b-retained-output-local.mjs`. Executed on this Mac only: no network, E2B control call, real sandbox/process, provider or secret source. The installed E2B2.46.1 module and Connect libraries are hashed in the receipt. This is SDK behavior evidence, not production relay acceptance.

## Actual class and construction limitation

`CommandHandle` and `Commands` are type-only exports; runtime `require('e2b').CommandHandle` is undefined. The diagnostic obtains the real SDK `Commands` constructor from an unconnected exported `Sandbox` instance's `commands.constructor`, injects a controlled Connect transport, then calls actual `commands.run(...,{background:true})`. Returned handles are the unmodified SDK class. This is an internal constructor seam used for a local experiment, not a supported product construction API. No `_stdout`, `_stderr` or other private field was read/mutated. All measurements use public `stdout`, `stderr`, `disconnect`, `kill` and `wait`.

The controlled transport yields process-start/data/end records and counts synthetic SendSignal calls; no OS command executes. Kill-count evidence means the SDK invoked its injected signal transport, not that a real guest process was killed.

## Measurements

With a local8MiB output threshold and bounded ASCII fixture events:

| Scenario | Callback bytes | Public retained stdout | Callback behavior |
|---|---:|---:|---|
| Abort-aware stream,1MiB events | 9MiB | 9MiB | Stops after threshold-triggering callback; no later callbacks |
| One event delivered despite abort,1MiB events | 9MiB | 10MiB | Additional event is retained but callback suppressed |
| Artificial35ms application-handle delay, four3MiB events | 12MiB | 12MiB | Four callbacks arrive before the application receives its delayed handle; pending stop applied afterward |

Every scenario invoked public disconnect and synthetic kill once, observed abort, and had stable callback counts after disconnect. The intentionally abort-ignoring fixture's underlying generator did not close before explicit fixture cleanup; it was manually closed through its owned iterator. All fixture iterators were closed and the bounded process exited. No claim that disconnect drains a live command or is equivalent to sandbox kill.

The35ms delay and chunk sizes are deliberately controlled fixture inputs. They do not establish a production maximum chunk, buffering window, overshoot or timing. The late-handle case models delayed application visibility; it is not evidence that the SDK naturally imposes35ms. Retained UTF-8 byte counts are not total JavaScript heap/RSS measurements.

## Source-grounded transport gap

Installed `e2b/dist/index.js`: CommandHandle constructor starts event handling at2224–2232; stdout/stderr append happens in `iterateEvents` around2374 before callback dispatch; `handleEvents` checks `disconnected` only after obtaining the next decoded chunk around2440. `disconnect` around2288 sets the flag and calls transport cleanup/abort, without clearing accumulated output. It does not wait for iterator drain.

Sandbox transport construction around5279 uses `@connectrpc/connect-web.createConnectTransport` with JSON format. The selected Connect-web stream parser (`connect-transport.js` around107) calls `createEnvelopeReadableStream` without a configurable small read limit. That helper (`connect/dist/cjs/protocol/envelope.js` around119) constructs `createEnvelopeDecoder(0xffffffff)`. The decoder reads a32-bit envelope length and allocates `new Uint8Array(length)` after the header, before the application callback. The E2B public command/connection options inspected expose no smaller retained-output/message-byte cap. SDK request concurrency limits are not byte limits.

Therefore an exact8MiB retained-memory bound, or8MiB plus a known small production chunk, is **not established**. The protocol envelope ceiling is approximately4GiB per encoded envelope, not a practical safe application memory cap; coalescing, decoder allocations, strings and pending replies add separate costs. This experiment deliberately does not allocate a huge envelope or infer deployed envd read sizes from synthetic chunks.

## Bounded options for the current decision

Keep the application's finite cumulative traffic counter, fail/revoke/stop/disconnect on overflow and preserve late-handle cleanup tests; describe it as a consumed-output policy with in-flight/SDK retention exposure, not a precise process-memory limit. Root must explicitly accept that remaining dependency behavior if using the current SDK. A tighter claim requires an authoritative deployed envd chunk bound plus the actual transport path, or a separately reviewed SDK change exposing a pre-allocation read limit/retention control. There is no verified configuration knob to recommend today. Do not patch SDK private fields, invent a small chunk bound, or introduce a speculative replacement transport/service merely to relabel this evidence PASS.
