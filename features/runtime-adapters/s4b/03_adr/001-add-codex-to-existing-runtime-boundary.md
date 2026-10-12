# ADR-001: Add Codex through existing runtime/readiness boundaries
## Status
proposed, conditional on accepted S4a. No dispatch/gate PASS yet.
## Context and options
S4a implements Claude-specific settings/admission/manager/helper. Copying them repeats lifecycle races; merely changing a selector leaves Claude parser/config/default semantics wrong.
| Option | Benefit | Cost |
| --- | --- | --- |
| Fixed descriptor dispatch + shared readiness/lifecycle, dedicated Codex parser/config hooks | actual end-to-end capability without new platform | deliberate hardcoded seam refactor and per-runtime config proof |
| Copy Claude services/runner per runtime | isolated coding | duplicated cleanup/authority and defaults drift |
| Change template/outer runtime flag only | tiny diff | wrong native stream/profile and fabricated execution identity |
## Decision
Choose descriptor dispatch, actual runtime-admission reuse and runtime-neutral new Codex material while retaining legacy Claude snapshots. Per-runtime defaults independent of global default. Existing native local gateway lifecycle preserved. No global check resets from registering Codex; actual changed executable identities stale honestly.
## Consequences and confirmation
Accepted downside: one refactor spans shared seams and needs Claude/S3 regression plus Codex actual check/task/source/recipe/artifact/cancel proof. Observed asset identity retains TOCTOU limitation. Root owns manifest/live work; coder tests, Astra reviews. Required test areas: runtime-admission/default isolation, Codex parser derived fixtures, keyless native profile/gateway config, shared lifecycle/artifact; exact target/test file gates finalized after accepted source.
