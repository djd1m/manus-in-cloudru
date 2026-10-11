# web-workspace: implementation plan

Inputs read: 01_requirements.md; 03_adr/001-reuse.md; 03.5_quality_risks.md; 05_architecture.md; current source and reference documents.

Goal: satisfy every acceptance ID with observed tests, retaining external dependency limitations.

- [ ] Implement AC-301 under ADR-001: Russian Cloud.ru Manus auth, task composer/list/detail, events, result and artifact download work against the local API.
- [ ] Implement AC-302 under ADR-001: Personal FM settings exposes model/key save, configured state and deletion; refresh never repopulates plaintext.
- [ ] Implement AC-303 under ADR-001: Apply inspected Cloud.ru tokens and responsive accessible controls; remove payment and unsupported marketing claims.
- [ ] Implement AC-304 under ADR-001: Browser E2E covers registration/login, settings, task/event/result/download, logout; record explicit execution mode and screenshot evidence.
- [ ] Verify A1: Saved key never appears after refresh or in localStorage.
- [ ] Verify A2: Narrow viewport and failed API request retain usable labeled controls and truthful states.
- [ ] Run `e2e/workspace.spec.ts` and record actual command/result.
- [ ] Run typecheck/build and applicable baseline regression tests; independently review changes.
- [ ] Update openspec/changes/cloudru-manus-web/tasks.md and acceptance-map.md after this tested feature; pending live checks stay pending.

EXPECTED_CODE_TARGETS:
- apps/web/src/app/globals.css
- apps/web/src/app/layout.tsx
- apps/web/src/app/page.tsx
- apps/web/src/app/settings/page.tsx
- apps/web/src/components/nav-bar.tsx
- apps/web/src/components/task-create-dialog.tsx
- apps/web/src/lib/api-client.ts
- apps/web/src/types/api.ts
- e2e/workspace.spec.ts
- playwright.config.ts

Existing Next route-group files under apps/web/src/app/(auth) and (dashboard), including tasks/[id]/page.tsx, may need presentation/API updates. The installed K2 target parser rejects parentheses/brackets in literal Next paths; this limitation is recorded rather than misnaming those files. Include actual route-group changes in the drift review.

K1: run name-availability before creating new exports/modules. K2: run installed check-plan-completeness.mjs with --tier=M --require-requirements before coding. Proposed filenames may be reconciled with implementation as long as acceptance mapping remains exact.
