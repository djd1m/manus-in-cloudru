# Partial independent S5b fleet review

2026-10-18. Astra, read-only review of retained receipts against [requirements](01_requirements.md) and [candidate acceptance map](../../../openspec/changes/native-managed-web/acceptance-map.md). **No final fleet GO.** No new E2B, DB, provider, app admission or accepted-document edits. Existing failed run statuses remain failed even where individual slices passed.

**Same-day evidence correction:** a subsequent [read-only native-event inspection](CODEX-ERROR-PATH-EVIDENCE-CORRECTION-REVIEW.md) proved that the retained Codex invalid-port task ended in approval-policy refusal, not host `invalid_arguments`. The S5B-ERR interpretation below is superseded by that correction; local host validation and Hermes keyless error evidence remain separate. The positive N2 and N1 conclusions are unaffected.

**Same-day F2 update:** the [cross-run selector contrast](HERMES-COMPOSITE-VERIFIER-REVIEW.md) and [offline wrapper bridge](HERMES-WRAPPER-BRIDGE-INDEPENDENT-REVIEW.md) were later adopted only as the [F2 pre-admission composed prerequisite](HERMES-PREPAID-F2-CONTRACT-ADOPTION-DECISION.md). The S5B-HERMES-CLI row below records this review's earlier checkpoint. Actual guest-wrapper witness, Hermes N2 and final fleet GO remain pending.

## Acceptance decisions

| ID | Current independent disposition |
|---|---|
| S5B-N1 | PASS for Codex/OpenCode/Hermes under the amended trusted-guest heartbeat/UI contract, with the explicit limits below. |
| S5B-N2 | PASS for retained Codex and OpenCode valid-research tasks on ab53de3. Hermes PENDING; first paid attempt failed with zero additional charge. |
| S5B-AUDIT | PASS for Codex/OpenCode task-local original→operator copy→browser download byte equality. Hermes paid-task audit PENDING. |
| S5B-N3 | SCOPED PASS for retained Codex/OpenCode native ID/result correlation and current conservation; final three-runtime accounting PENDING. Absent cancellation IDs/start events remain absent, not paired by timing. |
| S5B-ERR | SCOPED: retained Codex native approval refusal with zero charge, Hermes keyless maintained-host error and local host validation/refusal tests. Live Codex/OpenCode host `invalid_arguments` and model error recovery are not established. The [sanitized Codex projection](CODEX-ERROR-PATH-SANITIZED-PROJECTION.json) is retained. |
| S5B-HERMES-CLI | Actual direct-CLI GREEN component PASS; whole paired attempt6 FAIL. Composite selector amendment/launcher bridge are separate pending closure, not paid N2. |

## N1 evidence and limits

[Provenance continuation receipt](RETAINED-QA-PROVENANCE-CONTINUATION-ADMISSION.json) contains three accepted cancellation records. Each retains stable writer, sequence+guest monotonic increase, seqDelta3, two independently read heartbeats with gaps349.8/352.4/352.2ms; actual UI request starts95.8/98.4/101.5ms after second-read start, below2s. Each has HTTP200 interrupt, stable interrupted terminal observation for2000ms, direct sandbox404, zero managed call events and zero task web receipts. Original failed cancellations are separate and are not counted.

These PASS claims do not prove indefinite absence of late completion, cross-channel PID identity or resistance to same-UID spoofing. Direct capability revocation was not probed: each record explicitly says capabilityRevocationDirectlyObserved=false, with reviewed interrupt→relay-stop→host-revoke code path and capability unavailable after owned404. OpenCode has no native started event/ID and nativeSourceByteExact=false; its source-grounded prescribed command and advancing private witness are the evidence, not a claimed native command-byte match. Codex/Hermes expose started events; Hermes missing native IDs remain missing. These limits agree with the dated N1 amendment and must survive final publication.

## Positive native tasks and audit provenance

[Codex positive](RETAINED-QA-POST-APPROVAL-ADMISSION.json) and [OpenCode positive](RETAINED-QA-HEARTBEAT-TLS-RESUME-ADMISSION.json) each record two managed calls, two actual native IDs, two ID-correlated results, zero unpaired calls/fallbacks, provider delta search1/fetch1, completed task and owned404. Both actual UI paths show readable results, opened returned source, cited model-authored report and authenticated report download. Report hashes: Codex57626a868963783a5e7489fb6d95d8998fa72518962f8bc957644ed58cbdccc9 (1362B); OpenCodeed605e3bb40ccbd4205847e638031db25edaeeb40381ba327abaf491f23a8e83 (1187B).

Each taskLocalAudit has989B, exactly search/fetch_content, response IDs, tools capability and no cursor; captured and copied while executing, stable after seal, browser bytes equal original. Codex audit hash5bbb49b4d71db43475fb7fa52a8650a2470eb068d6fadcad920b67faf8445e42; OpenCode6392581c99e0b5ad00e7d752201281940884a3254eddb446d4093ffd31b01ea7. The copy is explicitly operator-created, not model-authored. Native consumption of every handshake byte and same-UID tamper resistance remain unproved.

Codex nativeEvidence.sameTaskNativeInitializeAndExactListObserved=false is not hidden: the separate same-task server-owned handshake audit supplies that proof. OpenCode records both the native observation and audit. No unrelated task audit is substituted. UI/report evidence here is checked from saved structured receipts, not re-downloaded or visually re-opened in this read-only review.

## Errors, local matrix and conservation

[Error-only task receipt](RETAINED-QA-PROC-STAT-ADMISSION.json), [dated plan review](RETAINED-QA-VALID-WEB-PLAN-REVIEW.md) and [operations history](LIVE-ACCEPTANCE-OPERATIONS.md) preserve the Codex invalid-port task as a failed positive with no extra provider units. Direct inspection of its correlated native result found the exact approval-policy refusal; the [sanitized projection](CODEX-ERROR-PATH-SANITIZED-PROJECTION.json) binds that result and the zero-receipt delta. It does not establish host URL validation. Historical narrative claiming actual `invalid_arguments` is superseded; no new task is implied by the correction.

Hermes native fake-host error evidence is [v4 prerequisite](../../../docs/evidence/s5b-hermes-native-mcp-v4-prerequisite.json). Keep it separate from real-provider admission. Live Codex/OpenCode host-error rendering and error→successful-research recovery for each runtime remain UNPROVED, explicitly outside the amended valid-only pilot N2 criteria. Local source/API/real-PostgreSQL/UI matrices remain local evidence: see [approval validation](CODEX-MCP-APPROVAL-LOCAL-VALIDATION.json), [final Hermes local QE](HERMES-MR14-FINAL-LOCAL-QE-REVIEW.md), [API review](QE-APPROVAL-FINAL-API-REVIEW.md). Do not label local V1–V13/refusal/ledger races as all-runtime live acceptance.

Latest conservation in the continuation receipt is PASS: old tasks/receipts/checks unchanged; only owned new rows; account/main/FM generation/migrations unchanged; allowed settings transitions;20tasks/5checks/6receipts, all6completed, spend3search/3fetch, schema-wide open receipts0. Four personal attempts/user13/preparation0 are cumulative admission categories, not the same as five retained check rows. All three N1 added zero charge; Hermes failed N2 added no charge. One pair remains under caps4/4, but this review grants no admission.

## Final QE evidence still required

- Hermes valid-only paid N2: actual own-task initialize/list audit, native results/source, one search+one URL ledger, model report/UI download/source-link proof, successful terminal and owned404. Complete N3 with honest emitted/absent IDs and final conservation preserving all20prior tasks/5checks/6receipts.
- Exact final source/build/config/asset/digest and author delta binding. Retained Codex/OpenCode successes ran ab53de3; final Hermes7a5687 and any integration must prove unaffected code paths or run relevant canonical local regressions. Do not assume old UI build identity automatically transfers.
- Composite selector/launcher bridge evidence and reviewed contract disposition, without converting failed keyless receipts to success or claiming guest wrapper execution.
- Durable UI artifact/report/audit hashes and inclusion of the corrected sanitized error/ID projection; retain the scope flags above. Actual current canonical tests must cover admission/readiness/offline/stale-authority, ledger no-refund/dedup, owner/encrypted credentials and maintained server behavior. Existing test passes need exact-source binding, not blind reruns of native accepted tasks.
- Independent final fleet review, consistent proposed OpenSpec/requirements/runbook status and docs:check. docs:record only after the actual required native scenarios and artifact/source bindings close. No release/activation GO follows automatically.

Current map appropriately keeps Hermes/N3/final fleet pending and ERR scoped. Its N1 wording should retain the indirect-revocation and bounded2000ms stability qualification when marked independently reviewed. Earlier invalid→paid N2 text is superseded by dated valid-only amendments, not silently reinterpreted.

Reviewed receipt SHA256: Codex positive c644c2ece4bdba488d01b85d41e1847982f5c2ea982e0cee2a18320d9cb00cd4; OpenCode positive9e6f22457a9b129ac0040a76106d2c6967cf4907df02b6c9dca2edf5e3a72c32; continuation ddc9e0f2caf752eda3cf55d5dd032f7eb306e5829550980896014ad66ecc4889; error-only e01db9d2a0ad575d0a8be23b33709f5d4bd5dfc513df161323495d1f9ca10b85. dz recall consulted. Only this report written.
