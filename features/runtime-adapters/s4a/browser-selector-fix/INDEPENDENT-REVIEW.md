# Exact retry locator review

Verified actual git diff from accepted product85776d2245a1793fbf6aefdd7a7b1a84d4241f2f to Autopilot commit e3e97acdcad1be6773cf8e4179ee5df52d2d7427 (MR5). **GO for integration and root browser/doc gates.**

Exactly one file changed: e2e/workspace.spec.ts. Both intended FM retry-button queries now use name Повторить with exact:true. Visibility, action and recovered model-field assertions are unchanged; no first/nth, retry/skip, timing sleep or production label change. The distinct personal-runtime retry button remains outside the locator. This implements the approved S-tier plan without weakening coverage.

No product code delta; existing source857/live acceptance remains applicable and no paid live rerun is necessary for this selector-only fix. Root still runs targeted mobile and full default E2E, then records final documentation verification. Reviewer ran no tests and changed only this review artifact.
