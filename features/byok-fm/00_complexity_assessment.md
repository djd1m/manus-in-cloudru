# byok-fm: routing

Task kind: feature

Tier: M. files 3 (11–15 incl tests/migration/UI seam), domains 2 (account/execution), integrations 1, breaking 1, models 2 (one settings model), cross-cutting 2 (secrets): total 11 → M.
Active steps: 0, 1, 3, 3.5, 5 (light), 6, 7, 8. Reference mode. Planning/review Astra; implementation Sol by explicit owner request. Autonomous owner authorization supersedes intermediate confirmation prompts. No agent fleet is asserted; quality/risk/testability lenses below are this independent planner’s assessment.

| Acid ID | Case |
| --- | --- |
| A1 | Cross-user access plus missing session must fail without exposing key. |
| A2 | Tampered ciphertext and missing key cannot trigger a sandbox. |
