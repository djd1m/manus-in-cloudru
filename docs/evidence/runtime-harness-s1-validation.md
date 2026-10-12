# Runtime harness manual S1 — validation scope

Snapshot: `96d89f96-f521-505d-ad13-78353fca1e14`, fixed remote result over base `09671534`, inspected in `/tmp/cloudru-manus-s1-review`. This document wires tested behavior before root integrates final product files and records the main baseline; no code merge, deployment or hash recording is claimed here.

Independent Astra [fix-delta review](../../features/runtime-harness-a/S1-INDEPENDENT-CODE-REVIEW.md) gives scoped S1 code-review PASS and closes G1/F1–F4. Reviewer did not run tests. Root separately reported the following passing checks on the fixed snapshot: API 214, sandbox 90, web 5, real DB 9 and browser 5; typecheck, API build and web build passed. DB-only tests require the explicit test:db run and are not proven by their skip in the ordinary API suite.

The manifest's verify list uses existing commands: `test:api`, `test:db`, `test:sandbox`, `test:web`, `test:e2e`, `typecheck`, `build:api`, `build:web`. Root owns fresh baseline recording after main code integration and final live-scope review. Do not run docs:record on the pre-integration source or manually insert a passing hash receipt.

Fresh custom-harness [live UI receipt](runtime-harness-s1-live-ui.json) exists but is in progress at this writing: registration, key-input clearing, manual save/reload and task creation are recorded; final instruction output, artifact and cleanup are not yet established. No S1 live PASS is claimed. Root must inspect terminal receipt and update this paragraph before recording final evidence. Earlier e2b-live-ui and native four-runtime probe receipts do not substitute for this run.

Accepted S1 limitation: configured template reference remains an alias with null unverified image/runtime metadata; reference hashing does not prove immutable remote image identity. Manual-only library/default/selection behavior is implemented in the tested snapshot. Imports, startup commands/validation, native runtime adapters and external MCP remain proposed; B/C remain design references over the planned shared domain.
