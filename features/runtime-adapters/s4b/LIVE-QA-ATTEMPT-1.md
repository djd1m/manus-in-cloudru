# S4b live QA attempt1 — personal probe failed

2026-10-13, product12971be168abd261e747c2f28a191b3b551af51b, isolated UI3226/API4226 and manusru_e2e/s4b_liveqa_20261013. [Retained receipt](../../../docs/evidence/s4b-live-qa-attempt1.json). **FAIL at personal-check-settle**, not a script-exit success or product acceptance.

Actual UI registered an owned QA user, saved the approved dedicated FM key/M2.5, verified empty key input, enabled Codex and admitted its personal check. The internal task created a real sandbox, then reached failed with generic `STREAM_ERROR`/“Sandbox execution failed”; personal check failed, no48-byte artifact and no native tool/terminal events were retained. Exactly one credentialed operation was admitted, zero keyless validations, no automatic retry. Actual provider dispatch/request count is unproven and is not inferred from the admission count.

Owned check `a94fdfa5-286b-4716-aad6-a00ba7b22515`, task `64cb28ea-1fbb-491b-a022-6f4b5f815bb4`, sandbox `irfic981jwbjkrucyz6kv`. App cleanup confirmed and independent control GET returned404. Owned QA user `986bea6f-5c88-4738-bc02-7eddead0be45` and diagnostic rows remain in the dedicated schema. Source/recipe/selected-task/cancel steps stopped and did not allocate additional sandboxes.

Safe inspection found only the final error event/code. SandboxManager catches a non-SandboxError and replaces it with a generic STREAM_ERROR; its logger also emits only code/taskId, omitting the underlying class/phase. Current persisted observations cannot distinguish executable/root/profile/staging/CLI-start causes. No raw credential/provider data was printed, no source changes or live retry performed. Root must authorize a specific bounded diagnostic or have Autopilot improve safe failure localization before retrying; do not assign an unproven cause.

Main Library S4a LaunchAgents, owner settings, VM/SG/templates/tags remained untouched. QA services remain available for root coordination; all attempt-owned sandbox resources are absent. No OpenSpec/current baseline acceptance was updated.
