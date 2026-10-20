# Independent known28 static producer/provenance review

2026-10-20. **Source/lineage GO for preparing a concrete private invocation; current producer readiness NO-GO. No control GET, DB, provider, browser, admission or live-readback GO.** Independent Astra review; dz recall consulted. Only local source/metadata/hash reads and this review note; no operational bindings or receipts changed. No keys or SID values are reproduced.

## Exact inspected source and lineage

Reviewed clean MR19 worktree `/tmp/cloudru-manus-s5b-admission-mr19-review`, HEAD `1090db1fdd269d29aa46977ff291bb53ec52810f`. `known28-v1.mjs`, packaged `full20-readonly-io.cjs`, `operator-path-v1.mjs` and `owned-process-identity.cjs` match the exact hashes in the closed admission binding. Packaged helper hash is `8a286223a0a5b16db721a43fe101faa131f8331be4f8732c66cae0628ab1c41f`; producer hash is `f39ccfe79eefaf1012adb07037ac6fe5f19dbf0885f8d25c865d39fff1e2cdc6`.

All references in the legacy prepared readback binding match actual file hashes, including manifest `1be4b40e190cae6246a9711db8be632d6317ae078f97e13795d8c67a48a00b38`, safe projection `b7565a247fadf1c99d9434e09958f3d9860fc7bcbce0b9874d713004bbf5132a` and startup `099d75a268d4a3cfe87fa090a80b36fb10d8bb481238f743aaa5410da0f8e30b`. The referenced QA config hash matches without displaying its contents. All nine historical receipt hashes match. Independently recomputed the union from22 safe task rows, nine historical receipts and actual R8C receipt: exactly28 unique SIDs, equal to the manifest's sorted list and SHA `9269952b01c1b0d326fb036ca31fe1f10003cee7d9fdd8341ab235e8746a199e`. Full R8C receipt hash matches the manifest; its shorter source prefix check does not weaken this invocation because the full manifest bytes are pinned.

Both existing private preparation/admission directories are owner-held0700 and non-symlink. Checked preparation references are regular non-symlink0600 files. Startup receipt contains the exact required schema/status and API/UI PID identities. These are static observations; current process continuity and actual control-origin tunnel ownership were not probed. The legacy and admission-target readback receipt paths are absent.

## Concrete preparation gap

`/tmp/manus-s5b-hermes-n2-sid28-readback-prep-20261020/binding.json` is a **legacy preparation descriptor**, not the argument schema accepted by `runKnown28Readback`. It has `schemaVersion`, `expectedOrigin`, `expectedListSha256` and `refs`; producer requires `version`, `origin`, `listSha256`, `sids`, `operationId`, `helperPath`, `intentPath`, `receiptPath` and both explicit authority booleans. It would refuse even if its go flag alone were flipped. Its receipt path is also different from the immutable late-input path in the new admission binding.

Prepare a new versioned producer binding, retaining the legacy descriptor unchanged. Bind:

- `version` to `s5b-hermes-n2-known28-readback/1`; initially `go:false`, `independentlyReviewed:false`.
- `operationId` exactly to `hermes-n2-admission-20261020-one`, matching closed admission and its late receipt ref.
- `origin` exactly `http://127.0.0.1:4300`; `sids` from the already verified manifest and the exact list digest above.
- `helperPath` to the packaged helper **beside the reviewed imported producer**, not the historical helper-copy path in legacy refs. Identical bytes alone do not satisfy the producer's exact packaged path check.
- `receiptPath` exactly `/tmp/manus-s5b-hermes-n2-admission-closed-20261020/known28-readback-receipt.json`, matching the existing late ref. Do not generate elsewhere then copy/retimestamp it.
- A distinct fixed, initially absent private `intentPath`, for example the same directory's `known28-readback-intent.json`, independently accepted together with the wrapper. Preserve both files after any attempted operation; never choose a replacement path to retry.

No such completed binding/wrapper was supplied for this review. Therefore this note does not constitute exact invocation review or execution authorization.

## One-shot, request and receipt semantics

The producer verifies pinned startup/manifest/helper bytes and derives the set from pinned inputs. Before creating intent it compares current API/UI process groups with startup identity, checks the exact packaged helper file and loads the verified bytes. It writes durable exclusive0600 intent in an owner-held private directory before the first fetch; existing intent or receipt prevents reuse. A crash after intent consumes the attempt even when no receipt is written.

With the native non-retrying fetch adapter, directGet404 makes sequential GETs only to the fixed origin's `/sandboxes/<encoded known SID>` paths. There are at most28 requests; each timeout is at most4seconds, aggregate helper window90seconds, manual redirects only, exact response URL and404 required. Any non404/redirect/timeout/error stops the loop; no list/create/delete/retry path exists. Producer separately requires attempted28/confirmed28 and completion within its own90second window. Arbitrary injected fetchers can violate these assumptions, so the wrapper must bind a simple native-fetch delegate, not a retrying SDK/client.

Receipt has exactly version, operationId, status, attempted, confirmed, startupReceiptSha256, listSha256, accountWideOrphansProven:false and observedAt. This matches admission-entry's exact late schema. Failure receipts retain non-success classification/counts and cannot satisfy the consumer. Intent additionally records attempt1, startup/manifest/list and attemptedAt. Neither receipt nor intent contains raw SID list or API key.

The late consumer reads private0600 immutable bytes, requires exact operation/list/startup, successful28/28 status, nonfuture observedAt and age strictly below90seconds. Later driver checks repeat freshness before admission intent; do not exploit the boundary difference where the driver alone accepts exactly90seconds. Freshness is measured from receipt completion time, not each individual GET. The producer's own read window is separately below90seconds; earliest observations may therefore be older than receipt age. Preserve both clocks and do not describe this as28 observations all younger than90seconds at POST.

## Private wrapper is viable, but requires exact review

A new source-controlled product CLI is not technically required. A private, versioned review-wrapped one-shot script may import this exact exported producer and call it once, provided its full bytes/digest, producer/import-closure hashes, runtime identity, concrete binding, input refs and output paths are independently reviewed before effects. The wrapper must load private files through bounded regular-file/owner/mode/no-symlink checks, hash-check all immutable inputs, obtain the control key only in memory from the pinned config, derive the selected R8C SID from the pinned receipt, and pass the nine exact source-byte records. Never print config, raw receipt bodies, keys, SID values or request URLs containing SIDs.

Use a clean environment with no Node loader/preload overrides and no custom fetch dispatcher/proxy; inspect the reviewed wrapper for hidden retries or auxiliary requests. Bind the fixed approved control origin/key relationship and independently establish existing local control transport ownership before execution. The producer's API/UI group checks do not themselves authenticate the service listening on4300. Keep startup/readback provenance distinct from transport reachability; no preparatory HTTP probe is authorized by this note.

After exact private wrapper/binding review and a separate scoped execution GO, enable only the reviewed producer authority fields in a new versioned binding and run once with native fetch, as late as feasible before the already reviewed admission path. Hash and retain actual intent/receipt/wrapper/binding provenance without altering receipt fields; the consumer requires exact schema, so do not insert provenance keys into that receipt. An actual success proves only these28 known SIDs returned404, not account-wide absence or historical create count. If execution fails, output is missing, ownership drifts or freshness expires, stop; no recapture, refreshed timestamp or automatic new intent is authorized.

No live absence result exists from this review. Full Hermes N2/release acceptance remains a separate decision with its original witness/UI requirements.
