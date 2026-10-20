# Autopilot Sol brief: private one-shot known28 wrapper

2026-10-20. Implement a small standalone operator wrapper and focused offline tests. **No live GO.** Planner/reviewer: Astra; implementer: Autopilot Sol. No product app, database, provider, browser, admission-driver or existing producer changes. Do not create operational intent/receipt files or enable private authority flags. See `HERMES-NEXT-N2-KNOWN28-STATIC-PRODUCER-REVIEW-20261020.md` for reviewed limits.

## Deliverable and fixed source

Deliver one auditable `.mjs` wrapper plus its offline test, suitable for later installation into a private owner-held directory. Keep implementation linear: validate environment and files, construct inputs, invoke the existing producer once. No new framework, service or retry layer. Autopilot uses synthetic fixtures; actual private operator files are installed/checked locally afterward, not copied into the remote coding task or repository.

The actual producer must remain exact MR19 `1090db1fdd269d29aa46977ff291bb53ec52810f`, at `/tmp/cloudru-manus-s5b-admission-mr19-review/scripts/qa/s5b-hermes-n2-next/known28-v1.mjs`. Pin its SHA `f39ccfe79eefaf1012adb07037ac6fe5f19dbf0885f8d25c865d39fff1e2cdc6`, packaged helper `8a286223a0a5b16db721a43fe101faa131f8331be4f8732c66cae0628ab1c41f`, and exact sibling `operator-path-v1.mjs`/`owned-process-identity.cjs` hashes from the independently reviewed closed admission source map. Verify the four-file closure before dynamic import. Do not import the admission entry, DB client, SDK or browser module. Preserve packaged helperPath identity beside this exact producer.

## Closed binding and input bytes

Use reviewed `/tmp/manus-s5b-hermes-n2-admission-closed-20261020/known28-producer-binding-closed.json`, currently `go:false` and `independentlyReviewed:false`. Default execution with closed authority must refuse before producer invocation, key extraction or any output creation. Never silently flip flags; a later independently reviewed version may enable them. Bind the concrete binding digest externally in the private invocation review, rather than embedding its own digest inside it.

Load these immutable inputs into the producer's existing shape:

| Argument | Source |
| --- | --- |
| `helperBytes` | Exact packaged `full20-readonly-io.cjs` beside producer |
| `manifestBytes` | `/tmp/manus-s5b-hermes-n2-qa-next-20261020/historical-sid28-manifest.json` |
| `startupBytes` | `/tmp/manus-s5b-hermes-n2-startup-binding-live1-20261020/startup-receipt.json` |
| `sourceBytes.safeProjectionBytes` | `/tmp/manus-s5b-hermes-stable22-refresh.S31szZ/safe-projection.json` |
| `sourceBytes.r8ReceiptBytes` | `/tmp/manus-s5b-hermes-one-n2-r8c-admission-prep-20261018/receipt.json` |
| `sourceBytes.receiptFiles` | Exactly nine `{path, bytes}` entries from the pinned manifest, checked against each full SHA; no glob/discovery |
| `sourceBytes.r8cSid` | The known R8C sandbox identity derived from that pinned R8C receipt; validate it against the pinned manifest/union, never print it |
| `apiKey` | In-memory `E2B_API_KEY` from the exact pinned QA env described below |

The legacy descriptor `/tmp/manus-s5b-hermes-n2-sid28-readback-prep-20261020/binding.json` supplies previously reviewed ref paths/digests; it is **not** a producer binding. Fixed manifest/startup/stable22/list hashes are recorded in the source review and producer. Bind the QA env's full digest privately using the reviewed legacy ref; do not accept an untrusted mutable ref as a new authority. The full R8C receipt hash is pinned in the manifest. Do not replace actual inputs with constructed stand-ins during operational invocation.

Read the QA config at `/tmp/manus-s5b-hermes-n2-qa-next-20261020/qa-keybound.env` as bounded bytes with verified hash. Parse only the needed env assignments as data; never shell-source/evaluate it or export its contents into process.env. Require the configured `E2B_API_URL` to match the already approved origin `http://127.0.0.1:4300` under the existing controlOrigin semantics, and extract only its nonempty `E2B_API_KEY` into memory. Reject duplicate/ambiguous needed assignments and malformed quoting. Do not introduce alternative key sources, provider keys or configuration precedence. Current transport ownership is a separate prerequisite, not proven by a URL comparison.

All reads require absolute normalized paths, current owner, regular files/no symlinks, bounded sizes, and descriptor identity/hash checks. Private operational files and their directories require0600/0700; historical repository receipt/source files may retain their reviewed non-writable-by-others modes. Honor only the established macOS `/tmp`→`/private/tmp` and `/var`→`/private/var` aliases; reject other symlink substitutions. Reuse the reviewed operator-path handling; do not invent a stricter alias rule that breaks actual inputs.

## Invocation contract

Require operationId `hermes-n2-admission-20261020-one`, exact reviewed sorted28-SID list/hash, fixed origin, and these private paths:

- Intent: `/tmp/manus-s5b-hermes-n2-admission-closed-20261020/known28-readback-intent.json`.
- Receipt: `/tmp/manus-s5b-hermes-n2-admission-closed-20261020/known28-readback-receipt.json`, matching admission's late ref exactly.

Both must be absent before invocation. Call exported `runKnown28Readback(binding, inputs, {fetcher: nativeFetch})` exactly once; nativeFetch delegates directly to built-in fetch and preserves URL, headers, redirect policy and AbortSignal. No retrying SDK, replacement dispatcher, proxy adapter or timeout reset. Producer owns process checks, durable exclusive intent/receipt writes, max28 sequential GETs, per-request4s/aggregate90s limits and success classification. Do not duplicate or bypass that logic.

Run from a sanitized, pinned Node environment. Reject loader/preload overrides (`NODE_OPTIONS`, `NODE_PATH`, dynamic-loader injection) and ambient proxy/dispatcher overrides; do not load dotenv automatically. Actual launch preparation must establish clean environment before Node starts, since a running script cannot undo a preload. No automatic health, tunnel, DB, API, browser or account-list request in the wrapper. Do not start/restart services. Error output is a bounded allowlisted classification only, never raw exception/stack/request URL/config/SID/key.

## Provenance and offline acceptance

Keep wrapper bytes/hash, exact source closure, binding digest, immutable input digests, Node identity and independent review in a separate private pre-execution provenance record. No self-hash cycles. Producer intent/receipt schema stays unchanged; actual result/intent digests can be retained separately afterward. Never copy, rewrite, retimestamp or regenerate a receipt to satisfy admission. Existing intent means consumed one-shot even after crash; failure/unknown/stale result means stop, not retry.

Offline tests must verify closed binding refuses with zero producer/fetch/spawn/output calls; wrong source/input hash, operation/list/path, mode/symlink, config origin and duplicate key reject before effects; `/tmp` alias handling accepts the established form. An explicit dependency-injected test adapter may inspect prepared argument structure and count one producer call using synthetic inputs, without importing/running the real effectful producer. Distinguish this handoff test from actual readback proof. Preserve original producer tests; do not fake an operational EXACT_28_404 receipt or call live endpoints to test the wrapper. Test execution may use disposable fixture directories only, never actual operational output paths.

Provide changed-file list, offline results and remaining limitations. Independent review of exact wrapper and concrete private inputs precedes any authority change. Future readback must be scheduled near separately approved admission: consumer requires receipt completion age<90seconds, with expensive static checks consuming that budget. No automatic refresh or freshness extension. Success proves absence only of28 known SIDs, never account-wide orphan absence or full Hermes N2 acceptance.
