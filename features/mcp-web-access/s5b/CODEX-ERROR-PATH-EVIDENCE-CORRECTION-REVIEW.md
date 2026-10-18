# Correction: actual Codex error path was approval refusal

2026-10-18, independent Astra. **The prior claim of actual Codex host invalid_arguments is unsupported and contradicted by the identified task's stored native result.** Downgrade that live-host-error claim. No new task/provider call is needed or authorized to correct documentation.

[Sanitized projection](CODEX-ERROR-PATH-SANITIZED-PROJECTION.json) was produced from actual retained QA Prisma SELECTs inside SET TRANSACTION READ ONLY. The task is the exact Codex task linked by RETAINED-QA-PROC-STAT-ADMISSION.json. Tool-call event sequence2 is managed fetch_content with input exactly matching the specified public-port444 fixture. Tool-result sequence3 has the matching emitted native call ID and JSON message exactly equal to the known static string `MCP tool call requires approval, but approval policy is never`. It contains no host invalid_arguments result. Event IDs and immutable admission-receipt SHA are bound in the projection; no raw prompt, credential, environment, provider payload or native raw output was saved.

Task-owned receipt count is0 and task search/fetch units0. Historical account before/after remains1search/1fetch with2receipts. This proves absence of charged/reserved rows for that task and retained zero delta. It does **not** prove the host URL validator was reached or provider dispatch attempted. The actual error is native approval refusal before managed invocation, consistent with the later approved Codex fix.

The bounded scan covered all54 stored tool_call/tool_result events in the20-task QA schema (hard limit1000), projecting only tool-result outputs in memory. No invalid_arguments or spaced invalid arguments occurrence was found. This is a statement about this retained event population, not proof that no such behavior exists elsewhere. Actual Codex live host URL-rejection evidence is currently NOT ESTABLISHED.

## Correct acceptance scope

S5B-ERR currently has local maintained-server/API/real-DB validation/refusal evidence and separately scoped Hermes keyless fake-host native error evidence. The retained Codex task supplies native approval-policy refusal/zero-ledger-delta evidence, **not** host invalid-public-port rejection. Live Codex/OpenCode host invalid_arguments and each runtime's error→success recovery must remain unproved unless other concrete evidence is independently located. Do not relabel native approval rejection as URL validation, infer host execution from the tool call, or rerun a paid task just to restore the old narrative.

The valid-only N2 contract may still deliberately exclude all-runtime live error recovery, but that narrower scope must now explicitly exclude the missing Codex host-error observation too. Codex/OpenCode real successful N2 and N1/conservation evidence are unaffected. No fleet GO follows.

## Narrative corrections required

Correct current contract statements consistently in root/canonical mirrors; preserve historical receipts and review files, attaching this dated correction rather than rewriting actual evidence:

- `01_requirements.md:115,119`: replace claimed observed host invalid_arguments with actual approval refusal; state host validation live-unproved.
- `03_adr/001-reuse-owned-loopback-relay.md:73,75`: remove assertion that Codex invoked the host invalid-port path/received expected host error; update accepted error-evidence boundary.
- `06_implementation_plan.md:126`: same correction to the actual error-only task narrative. Keep it failed as a positive task.
- `LIVE-ACCEPTANCE-OPERATIONS.md:80,84`: correct retrospective observed-code claims and current retained error scope. Historical original test recipes remain recipes, not actual observations.
- `openspec/changes/native-managed-web/specs/native-managed-web/spec.md:24` and `acceptance-map.md:8`: replace actual-Codex-host-error wording; preserve proposed status and report missing live coverage explicitly.
- `RETAINED-QA-VALID-WEB-PLAN-REVIEW.md:7,17`, `RETAINED-QA-VALID-WEB-SOURCE-REVIEW.md:9` and this reviewer's `PARTIAL-NATIVE-FLEET-REVIEW.md:13,32`: historical interpretation is superseded by this direct event inspection. In particular my partial review treated the documented error as an evidence-packaging gap; it is instead a substantive classification error.
- Check references in `CODEX-MCP-APPROVAL-FIX-PLAN-REVIEW.md:47`, `CODEX-MCP-APPROVAL-SOURCE-REVIEW.md:37` and `QE-APPROVAL-FINAL-RUNNER-REVIEW.md:15`: retain local-test requirements where they are prospective, but remove any reliance on the false prior native host-error claim.

The inspected immutable JSON admission receipt itself does not claim an invalid_arguments event; its zero-spend and failed-positive status are consistent and must remain unchanged. Preserve exact source/event/receipt identities. Final ERR review must cite this projection and explicitly distinguish native approval failure, host-side local validation and Hermes keyless error transport.

Only sanitized evidence JSON and this correction note were written. No DB mutation, product/accepted-doc edit, E2B/model/provider/app call or new resource. dz recall consulted.
