# Hermes PATH repair final runner review — scoped source GO

Reviewed the entire four-file delta `96433a9041c01ec71ad066f5d8cd1f095da0ab67` → exact published candidate `62d9a9d91d989034816d57c057a50f31b4693cbf` in the clean detached review worktree. Prior full seven-file and round2 reviews supply unchanged-code coverage. This conclusion is bound to those exact bytes; Autopilot task completion/delivery confirmation remains root-owned.

**P1 is closed; no new concrete finding identified.** The premature SDK/Python expansion/existence-filtering call is removed. Production now preserves bounded raw init candidates in order, selects native defaults including `.bash_profile` for an absent/empty list, honors auto-source opt-out, and appends the managed hook last. Hermes itself resolves `~`, `$HERMES_HOME`, ordinary dotenv variables and missing files after loading its real runtime environment. No imitation of native dotenv/credential loading or additional environment replay is introduced.

## God-object growth / security / architecture

No new issue. The repair removes I/O and unsupported context emulation rather than adding another loading layer. Previously reviewed PATH-only quoting, hook identity/regular-file checks, managed-overlay incompatibility refusal and final authority verification remain unchanged. No native monkeypatch, provider/output policy change, helper-byte change or model-side repair was introduced.

## Contract and fix-delta audit

Both actual consumers remain wired to the common installation and verification: preparation validation uses the real handoff environment; SandboxManager verifies after runner staging immediately before native dispatch. The final diff does not weaken those callers, current snapshot authority, cancellation or deadline paths. Source/reference staging and prompt composition remain unchanged.

Defaults, opt-out, empty lists and explicit home/environment syntax are preserved without prefiltering. Raw missing paths intentionally remain in config so the native resolver handles them at the correct boundary. The managed PATH script contains no HERMES_HOME, ordinary dotenv, FM, model or credential export.

## Test review

All three changed test files were read. Manager/service fixtures no longer invent an SDK resolver response. The canonical filesystem suite retains real generated profile/hook bytes and real shell execution, and now covers runtime HERMES_HOME and ordinary dotenv-derived init paths alongside defaults/opt-out/empty-list/order/missing-file cases. Runtime values are supplied only at the simulated native resolution boundary, so the preceding prefilter would lose the init markers and fail the regression. These are local causal fixtures, not a claim that the native CLI was run by the tests. Existing predispatch hook/model tamper and PATH quoting coverage remains.

## Process / production / limits

Scoped source GO for `62d9a9d91d989034816d57c057a50f31b4693cbf` only. Root still needs exact-source local gate receipts, delivery confirmation and separately bounded actual application acceptance. The earlier native keyless diagnostic supports the chosen integration seam; it does not establish full CLI acceptance of this newly implemented code. Original run1/supplement1 FAIL receipts remain unchanged, as do admission/resource accounting obligations.

No tests, lint/typecheck, product edits, credentials/private-env reads, network/provider calls or sandbox operations were performed by this reviewer. Only this report was written. No extra criterion, framework or paid probe is requested.
