# Independent actual known28 pre-intent stop review

2026-10-20. **Actual attempt refused; NO-GO for retry or admission. The authorized one CLI invocation is consumed.** Reviewer inspected immutable source/bindings, Node module resolution, absent outputs and root's disposable diagnostic script only. No CLI/producer invocation, DB/control/browser/provider call or operational output mutation by reviewer.

Root reports the one reviewed CLI invocation exited1 with sanitized Known28WrapperRefused, followed by orchestration STOP_KNOWN28/statusUNKNOWN. There is no more specific saved CLI error log. Independent checks show every source/plan/binding/pins/ref anchored by the execution-review manifest remains unchanged, and known28 intent/receipt plus admission intent/receipt/stage remain absent. No admission entry followed the stop.

## Confirmed deterministic source/binding contradiction

Producer `known28-v1.mjs` derives PACKAGED_HELPER from dirname(fileURLToPath(import.meta.url)) at line10, then line136 requires literal B.helperPath equality. Independently evaluated Node's module resolution **without importing or invoking the producer**: the reviewed `/tmp/.../known28-v1.mjs` resolves to its `/private/tmp/...` canonical file URL. PACKAGED_HELPER therefore has the canonical prefix while the exact reviewed binding contains the lexical `/tmp/...` helper path. Literal equality is false; canonical file identity is equal.

Wrapper bindingCheck requires helperPath=path.join(pins.producerRoot,helper), where the reviewed pins producerRoot retains `/tmp`. Thus the wrapper accepts a path that the imported producer rejects. Producer rejection occurs after its read-only owned-process checks but **before** helper execution, durable intent at line164 and directGet404 at line176. No hash/file-content mismatch is required to trigger it.

Root's disposable `known28-helper-alias-noeffect-v1.mjs` was inspected, not rerun. It passes actual immutable source/input bytes and a synthetic API key, always-injected throwing fake fetch, and temporary output directories. Reported lexical case: Known28AdapterMissing, fake fetch0, no temporary outputs. Canonical case: fake fetch1, OwnedSidReadbackUnknown, temporary intent/receipt only, then its own temp directory cleanup. The code supports this causal control and contains no native control-fetch path; it tests the real producer rather than the earlier fake-producer handoff.

## Honest effect classification

**Supported classification: pre-intent/pre-control-dispatch rejection; no readback result and no admission.** The immutable producer always persists intent before any control GET and has no operational intent-deletion path. Absence of that intent plus the deterministic mismatch and root's no-deletion report support zero control GETs for this invocation. This is source/order evidence, not an independent remote traffic audit. The exact named guard reached by the original CLI is not directly logged because wrapper collapses failures; Known28AdapterMissing is the confirmed reproducing blocker, not a recovered original error payload. No404/known-SID absence, provider allowance use or task success is established. Do not call it a successful readback merely because no task was admitted.

## Minimal Sol repair and required evidence

Canonicalize both the bound helper path and producer-local expected helper using the existing reviewed operator-path rules, accepting only established system/tmp/var aliases, then compare exact canonical identity. Retain fixed producer directory, no symlink/escape, owner/mode, descriptor/hash and verified-helper-byte execution checks. Keep wrapper and producer using the same path contract. Do not use --preserve-symlinks, a custom loader, a loose suffix check, rewritten historical receipts or source-hash bypass to make strings equal.

Add an actual-shape integration test that uses normal Node file-URL import from a lexical/tmp path and the **real producer**, with temporary outputs and fake fetch only. Assert lexical and canonical safe aliases both reach the same bounded effect seam; unexpected links/foreign helpers still refuse before intent. Preserve the earlier failure fixture. The fake-producer wrapper handoff and pure preflightKnown28 tests were insufficient because neither exercised this producer-local imported-path comparison. The independent execution review missed that integration boundary; this note records the gap rather than crediting those earlier tests as full coverage.

Changing producer bytes changes its source pin; propagate exact new closure/digests through new wrapper pins, reviewed bindings and provenance only after source review. Preserve all old positive/closed plans, anchors and this consumed invocation. Any future live readback needs a **new separately reviewed one-shot scope** and fresh current prestate/process/transport/readiness evidence; this note grants none. No automatic retry, admission, cache rebase, policy rollback or service restart.
