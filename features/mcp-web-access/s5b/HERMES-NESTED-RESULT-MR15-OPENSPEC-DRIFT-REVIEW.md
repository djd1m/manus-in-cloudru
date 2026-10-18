# Independent MR15 OpenSpec semantic review

2026-10-18. **GO to commit the reviewed documentation reconciliation after the parent's final docs check. No live N2, replay, startup or release GO.** Independent Astra review distinct from Autopilot Sol implementation; `dz recall` consulted. No product edits, live calls or evidence snapshot recording performed.

Reviewed the main-workspace diff for `openspec/changes/native-managed-web/specs/native-managed-web/spec.md`, `acceptance-map.md` and `tasks.md` against exact MR15 `a907a31a27c2ef9356c10a87689260ec4f9e0d95`, its tests and independent source review, root's local-QE note, and `HERMES-R8C-ACTUAL-RESULT-INDEPENDENT-REVIEW.md`.

- S5B-UI-SOURCE states observable, testable behavior consistent with the implementation: native tool_result metadata, recognized string/object/array result wrappers, HTTPS-only candidate URLs, UTF-8 limits of 65,536 bytes for nested string parsing and 2,048 bytes for candidate URLs, normalized de-duplication, ten-link/depth-six caps and safe new-tab attributes. Root corrected the missing parse-size limit during review. Existing source-review coverage limitations remain; this document does not turn untested boundary cases into executed tests.
- The checked MR15 item records source/local completion only. Root's local-QE note supports parent red 3/11, fixed focused 11/11, full web 43/43 and typecheck PASS. Authenticated browser replay/downloads stay pending, and neither SSR nor the parser fixture is represented as live evidence.
- Current accounting is 22 tasks / 5 checks / 8 completed receipts, spend 4 search / 4 fetch, cumulative user15. R8C product completion and real results are distinguished from missing wrapper witness and UI acceptance. Hermes N2 remains NO-GO, fleet/release items remain unchecked and no provider/replacement admission is granted.
- The 20-task checkpoint is explicitly historical. Root also marked the bottom F2 20-to-21/user14 checklist historical and superseded by R8C. The acceptance map explicitly identifies its older conditional ceiling as consumed/superseded; those preserved paragraphs do not reset the current budget or authorize another task.
- All relative Markdown links in these three files resolve locally, including the new R8C actual-review and MR15 source-review links. `git diff --check` passes. Root reported an earlier `npm run docs:check` PASS (accepted14/80), and will rerun it after the final wording changes; this reviewer did not execute that gate. No `docs:record` or accepted-feature snapshot advance is claimed.

Reviewed file SHA-256 values, in the order above:

```text
86c0efcdbeb33b07bb37b23e32e33acd85d22d8334a1de7109cace87f7cdd0c9
9906ca71786c7b8ede3480e6638ecf4c8f7333f902027150ee45bce5b4f5b9a2
0c8322810ec2c078dbfd1d1c25f97ed05e95e2839ab2e0f9acb8d3b31e5aacc0
```

No remaining blocking semantic drift found in the proposed three-file change. This scoped documentation decision does not complete the overall S5b delivery/drift/release checklist or retroactively accept R8C.
