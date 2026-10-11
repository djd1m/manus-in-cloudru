# Cloud.ru Manus web adaptation

## Why
Reuse the existing Manus web platform for Cloud.ru self-hosted E2B and personal Foundation Models keys, removing billing and making local acceptance reviewable.

## What changes
Encrypted account-scoped FM settings; explicit live/demo sandbox configuration; correct task/event/artifact lifecycle; Russian Cloud.ru UI using inspected Copilot tokens; meaningful local API and browser acceptance.

## Scope and impact
Feature slices: byok-fm, cloudru-e2b, web-workspace (M each; brand-only token change is S). See feature plans and docs/architecture/ADR-001-cloudru-reuse.md. Existing auth/session/task boundaries are reused. Payments and subscription gating are removed. No new agent orchestration engine, worker fleet or infrastructure deployment is in scope.

## Evidence boundary
A local demo sandbox proves web/API/persistence behavior only. Live self-hosted E2B/FM connectivity, network isolation and production readiness require independent acceptance on actual operator-provided resources. Autopilot did not create a remote task because GitHub repository URLs were rejected; implementation uses local Sol fallback.
