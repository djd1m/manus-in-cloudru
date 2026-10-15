# ADR-002 inherited — Hermes native adaptation

Source-bound application of [parent ADR-002](../../03_adr/002-share-lifecycle-and-adapt-native-events.md), not a new architecture decision. The existing one-task/one-sandbox lifecycle and authority remain; only native profile/command/discovery/parser differ. Alternatives copied managers and generic exit0 parsers remain rejected for the parent's reasons. Hermes no-ID events and unknown release provenance are preserved honestly.

Accepted cost: maintenance of a bounded supported native config subset and explicit observation/source uncertainty. Revisit only on a demonstrated process requirement the existing lifecycle cannot represent. No gateway/image change or generic security platform follows from an unknown version label.

## Confirmation targets for later K2

1. packages/sandbox/src/__tests__/hermes-event-parser.test.ts checks terminal/error/optional-ID semantics.
2. packages/sandbox/src/__tests__/hermes-runtime-adapter.test.ts checks actual shared-manager lifecycle and native source/handoff boundaries.
3. apps/api/src/__tests__/hermes-runtime-db.test.ts checks owner/generation/default/history and unresolved cleanup.
4. e2e/hermes-runtime.spec.ts exercises actual API-backed happy and negative user flows. Root separate authorized native receipt establishes real behavior.

Confirmation tests are implementation targets, not executed evidence. Planning gate results are recorded separately in SOURCE-GATES.md.
