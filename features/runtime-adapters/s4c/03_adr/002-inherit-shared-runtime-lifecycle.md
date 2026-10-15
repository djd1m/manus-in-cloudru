# ADR-002 inherited: shared lifecycle, focused native adapter

Status: application of existing [parent ADR-002](../../03_adr/002-share-lifecycle-and-adapt-native-events.md), not a new architecture decision. Existing S3/S4b/S5a ownership/deadline/cleanup/source/capability boundaries remain authoritative. OpenCode owns only native config/discovery/argv/parser differences. Alternative copied managers or generic exit0 parsing remain rejected for the parent's stated reasons.

Accepted cost: pinned native-format maintenance and explicit unsupported native-config subset; not universal plugin safety. Reconsider only if a proven native process requirement cannot fit existing lifecycle. No new VM, gateway, service, queue or personal validation table.

## Confirmation

1. packages/sandbox/src/__tests__/opencode-event-parser.test.ts verifies native terminal/tool-error/correlation contract.
2. packages/sandbox/src/__tests__/opencode-runtime-adapter.test.ts verifies launch/source/profile/handoff and cleanup use of shared manager.
3. apps/api/src/__tests__/opencode-runtime-db.test.ts verifies owner/generation/default/history boundaries.
4. e2e/opencode-runtime.spec.ts verifies complete account→task→artifact/recovery UI via actual API fixture; root separate native receipt establishes real execution.
