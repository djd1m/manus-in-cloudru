# Independent exact-byte review: one-N2 executable r3

2026-10-18, Astra. **Scoped SOURCE/PACKAGE GO. Startup/admission remain NO-GO until fresh reviewed bindings and separate operational gates.** All three original material source findings are now closed; no remaining blocking defect found in this revision's reviewed scope.

## Exact bytes and actual offline checks

| File | SHA256 |
|---|---|
| package.json | 115b75046d22aaaedc51b01173247e5ea8e2cf6f9ff0f29c6340461dfbc2e6ae |
| binding.json | 67167ca80553f1cef2e323f4e8bbe96c40b84b81d98cd01b85edaf3da206ae42 |
| driver.cjs | cd6e3ed0c5a974b794ab2edb14f113ba48734b2a7525855d147866250979346a |
| start-owned.cjs | 8e984deff8f99ad3c9cab0a3aaaf0d5b87a46a6d5138d597bfc7a842b1ebe2ee |
| owned-process-identity.cjs | 5e7ff31d17f7b4664dc2c05f560178d20e3772fbc2a6b8842a57f6fe966f59b0 |
| offline-tests.json | e2edb1b7d8e2dcb295d24b17c259740190ac7204f6ba2ac48cf852ad60533972 |

Independently ran full offline-check.cjs: exit0/PASS. This verifies exact source/dist, fresh QA Next/dependency tree, GO-false launcher denial and all final-driver offline suites. Independently exercised parent handoff, known child reparenting after leader exit, initial/repeated empty-group observations and foreign member/PID reuse/PGID mismatch negatives against the exact helper: PASS. No real service, DB, E2B/model/provider or admission occurred.

## Finding closure

**Ownership schema and transitions CLOSED.** Startup, admission and shutdown use one schema. Persistent member identity now hashes PID|PGID|lstart; PPID is current ancestry metadata rather than a false PID-reuse signal. While leader is live, fromRows still validates each member's ancestry. After leader disappears, only previously known members with unchanged stable identities are admitted; new members fail. Returned accumulated state retains the original leader anchor, so empty→empty and dead-leader→empty readback no longer lose validation context. Tests now model startup's actual non-PID1 parent and leader-first exit, rather than an already-orphaned static fixture.

This follows the retained host PID/start-time ownership protocol, not hostile-process attestation. lstart precision and observation races are existing trust/measurement limitations; no claim of cryptographic OS identity is made. A changed identity or ambiguous descendant still produces UNKNOWN rather than targeting an unrelated group.

**Native result correlation remains CLOSED.** native-result-match.cjs is byte-identical to reviewed r2: exact managed tool name, matching emitted IDs or one uniquely named explicitly unpaired result. Terminal/duplicate/wrong-ID results cannot substitute. Full suite reran the adversarial cases.

**Early wrapper witness remains CLOSED for source scheduling.** Driver differs from r2 only in fixed root. It attempts the finite witness inside early executing audit polls, retains success and uses the same original cutoff. Late117s audit and rapid audit-before-wrapper cases remain covered. Separate12 witness attempts, audit40/40/81 and two copy operations stay bounded; no additional application task or deadline extension. Fast completion without witness remains inconclusive, never automatic retry.

## Preserved boundaries and next gates

Compared r2: startup source, native matcher, witness script, audit-window policy, acceptance gate, copy contract and build/dependency helpers are byte-identical. One POST persisted before request, uncertain ownership reconciliation without retry, exact owner/readiness/snapshot binding, AP-1 no-late acceptance, private audit/copy/UI equality, managed paid pair, cited model report, final conservation and owned cleanup remain intact. Source7a5687 and independently reviewed fresh QA build/dependency fingerprints pass the offline binding checks.

Actual startup/admission/review flags remain false; startup and task receipts do not exist. Guest interpreter/entry binding, fresh retained historical SIDs/settings/baseline/readiness, protected-state checks, owned process identities and independently accepted startup receipt remain execution prerequisites. Public-software hash extraction is a separate operational package, not authorized here. Changing review/fresh-input bindings must be documented and rechecked without changing source bytes or silently inheriting live GO.

The accepted F2 prerequisite is still composed direct-CLI/offline bridge; actual guest-wrapper witness and paid N2 are unobserved. No actual provider, fleet, release or full-product F2 acceptance is asserted. Preserve initial/r2 failures and reports as history. Only this review note written; dz recall consulted.
