# Personal runtime — accepted S4a Claude scope

2026-10-13: accepted source85776d2 integrated in main0fce092 after afd6/b2 review fixes and recovered managed-probe delta. Final local tests/builds and scoped live attempt2/supplement passed. Main S4a is activated after a verified offline backup and ninth migration; activation and current startup limitations are recorded separately. Codex/OpenCode/Hermes, S5 and B/C are not accepted by this contract.

## AC-045 — Personal readiness and exact current check
Operator asset availability is necessary but not account readiness. Claude must be enabled and latest personal check must match current owner, configuration generation, settings version, model/context, adapter/parser and observed asset; native success, exact managed nonce and confirmed cleanup required. Migration creates no successful check. No periodic TTL/paid background checks: checkedAt and explicit recheck are shown. Old same-generation check/task callback cannot revoke a newer successful check or undo disable.

## AC-046 — Credential/model generation and defaults
Key replacement, model change and delete/recreate rotate nonsecret configuration generation; no key hash/plaintext persisted in execution snapshots. Same-model-only no-op preserves generation/key. New/no-row settings default is MiniMaxAI/MiniMax-M2.5/context196608; existing saved model values remain unchanged. Unknown selected context is refused honestly, not replaced with M3 or a guessed window. Default-only harness changes use preference CAS and preserve personal check/readiness.

## AC-047 — Serialized launch and internal probe boundary
A short owner transaction checks/captures exact credential/check authority and creates the user task; it releases the lock before sandbox/provider network. Earlier settings change makes authorization stale; already-authorized work can retain captured authority after a later change. Internal personal-check tasks use the shared task lifecycle but are hidden from normal task list/detail/artifact/interrupt/cleanup/stream surfaces. Client-supplied purpose cannot create an internal probe or bypass readiness. Validation reads/cancel/cleanup remain owner-scoped.

## AC-048 — Claude native results and failures
Nested user.message.content[].tool_result is correlated by native tool_use_id and displayed with bounded content/error; recovered tool nonzero need not fail the whole task. Native result.is_error=true overrides subtype:success; CLI nonzero/missing genuine terminal cannot pass. Fixtures are derived synthetic from recorded native structures, not raw streams. HTTP400 invalid-format evidence is not a universal revoked-key401 claim; unknown provider categories remain unknown.

## AC-049 — A account/default/task UI
Explicit enable/check/cancel/recheck and checkedAt/reason/cleanup state survive reload. Readiness controls default/task choices; no operator-ready shortcut/fallback. Default-only edit preserves checkId/checkedAt; per-task source/harness override preserves default. Dirty task/recipe and slow-settings-load protections remain. Unknown model stale task submission returns409 without allocation; restore or disable/re-enable cannot revive old PASS. Simple A only; no new wizard or B/C switch.

## AC-050 — Managed probe and shared cleanup
Personal check runs a managed base probe, not user recipe: stage a fixed literal-print Bash script; actual credentialed native agent must invoke it to write48 ASCII nonce bytes. Preparation/host orchestration does not pre-create output. Exactly48 bytes plus true native completion/cleanup grant readiness; decoded24-byte nonce fails. Shared S3 late-create/cancel/admission/backoff/recovery rules apply; cancellation does not seed success or lose sandbox identity. Real attempt2 and supplement confirmed sandbox404 and only owned QA rows removed.

## AC-051 — User task and legacy compatibility
New user task snapshotv4 captures authorization and selected legacy/manual/source/recipe execution plan. Historical v1–v3 snapshots remain readable; new launches pass current personal readiness. The current metadata source feeds passive/prepared/profile context consistently; S3 recipe validity remains separate. Live selected SKILL/reference task produced exact22-byte browser download with cleanup404. Ordinary task cancellation preserved personal readiness. S1/S2/S3 regressions and explicit no-paid local personal E2E remain mandatory.

Acceptance ledger: docs/evidence/runtime-personal-validation.md. Prior failed live nonce attempt and recovered-delivery evidence retained. Operator-observed asset identity is not cryptographic image attestation; owner-trusted startup code boundary remains. Account personal checks for other runtimes and external web require later slices.
