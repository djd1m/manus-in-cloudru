# cloudru-e2b: routing

Task kind: feature

Tier: M. files 3 (11–18 incl tests/shared types), domains 2 (execution/artifacts), integrations 2 (self-hosted E2B), breaking 1, models 1, cross-cutting 2 (failure handling): total 11 → M.
Active steps: 0, 1, 3, 3.5, 5 (light), 6, 7, 8. Reference mode. Planning/review Astra; implementation Sol by explicit owner request. Autonomous owner authorization supersedes intermediate confirmation prompts. No agent fleet is asserted; quality/risk/testability lenses below are this independent planner’s assessment.

| Acid ID | Case |
| --- | --- |
| A1 | CLI emits valid result then exits nonzero: no completed state. |
| A2 | Final result before artifacts and split JSON chunks: no data lost; artifacts downloadable after kill. |
