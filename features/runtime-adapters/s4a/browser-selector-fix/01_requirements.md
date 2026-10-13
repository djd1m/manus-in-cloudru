# Requirements
- FR-1: Both intended FM retry button queries in the mobile failure/retry scenario match the exact accessible name Повторить. They must not also select the personal-runtime button Повторить загрузку проверки.
- FR-2: Preserve every existing visibility/navigation/action assertion and scenario coverage. No first(), nth(), sleeps, blanket retries, skips or production label changes to hide ambiguity.
- NFR-1: Autopilot GPT-6 Sol edits only e2e/workspace.spec.ts on root-supplied accepted S4a branch. Root runs targeted mobile scenario and full default E2E, then resumes docs:record/check; prior failed log remains. Test-only delta does not require a paid live rerun.
