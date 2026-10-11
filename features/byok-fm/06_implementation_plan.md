# byok-fm: implementation plan

Inputs read: 01_requirements.md; 03_adr/001-reuse.md; 03.5_quality_risks.md; 05_architecture.md; current source and reference documents.

Goal: satisfy every acceptance ID with observed tests, retaining external dependency limitations.

- [ ] Implement AC-101 under ADR-001: Authenticated users save, replace and delete only their own FM settings; reads return only {configured, model, updatedAt}, never a key suffix or plaintext.
- [ ] Implement AC-102 under ADR-001: Keys use authenticated encryption with fresh nonce, server key and user binding; tampering/wrong key fails closed.
- [ ] Implement AC-103 under ADR-001: Missing FM key blocks task launch; the launching user’s settings determine credentials; model-only edits preserve key.
- [ ] Implement AC-104 under ADR-001: No payment/tier prerequisite; no global Anthropic key fallback; secret values never enter API responses, task events or logs.
- [ ] Verify A1: Cross-user access plus missing session must fail without exposing key.
- [ ] Verify A2: Tampered ciphertext and missing key cannot trigger a sandbox.
- [ ] Run `apps/api/src/__tests__/fm-settings.test.ts` and record actual command/result.
- [ ] Run `apps/api/src/__tests__/credential-crypto.test.ts` and record actual command/result.
- [ ] Run typecheck/build and applicable baseline regression tests; independently review changes.
- [ ] Update openspec/changes/cloudru-manus-web/tasks.md and acceptance-map.md after this tested feature; pending live checks stay pending.

EXPECTED_CODE_TARGETS:
- packages/db/prisma/schema.prisma
- packages/db/prisma/migrations/20261012000000_fm_settings/migration.sql
- apps/api/src/services/fm-settings.ts
- apps/api/src/lib/credential-crypto.ts
- apps/api/src/routes/fm-settings.ts
- apps/api/src/config.ts
- apps/api/src/index.ts
- apps/api/src/routes/tasks.ts
- apps/api/src/__tests__/fm-settings.test.ts
- apps/api/src/__tests__/credential-crypto.test.ts

K1: run name-availability before creating new exports/modules. K2: run installed check-plan-completeness.mjs with --tier=M --require-requirements before coding. Proposed filenames may be reconciled with implementation as long as acceptance mapping remains exact.
