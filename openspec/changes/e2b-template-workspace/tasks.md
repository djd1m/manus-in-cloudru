# Tasks

- [x] Check fixed paths for symlinks and write access before any task file or CLI command.
- [x] Add bounded noninteractive repair and post-repair checks for the two paths.
- [x] Normalize only E2B `CommandExitError` at the existing factory result boundary.
- [x] Test writable, repaired, denied, symlink and recheck-failure branches; run sandbox/API validation and independent review.
- [x] Record local test and source-hash evidence after final validation.
- [x] Reconcile the root-owned live FM UI task outcome separately after it finishes.

The operator's live SDK preflight verified the existing template, workspace repair, file operations and sandbox kill. The reviewed live UI diagnostic then completed a tiny FM task, streamed its terminal event, downloaded a 37-byte artifact, observed invalid-key failure and interrupted an active guest task. Its QA database rows were deleted. A separate SDK inventory readback found zero running sandboxes both before and after; that is bounded cleanup evidence, not proof of forensic erasure or production readiness. The first diagnostic attempt timed out in settings before task creation and cleaned its QA row; the later pass followed an owned web restart and hardened waits, with the original timeout cause unproven. Local validation: sandbox 89 tests and API 210 tests, including the real SDK nonzero-exit contract; DB 1, web 4 and demo E2E 3 bring the distinct local suite total to 307. Receipts: [live UI](../../../docs/evidence/e2b-live-ui.json), [cleanup inventory](../../../docs/evidence/e2b-live-cleanup.json), [summary](../../../docs/evidence/e2b-live-summary.json).
