# R8 startup artifact-review binding clarification

2026-10-18. **Original scoped SOURCE/PACKAGE GO stands; no startup execution GO.** The reported stale-review bypass is not present in the frozen startup source. No live operation or package/product change; dz recall consulted.

Independently reverified startup sourceb34350ee0c227efd7140d94a42bcdbbb48269fcb02cb343e427e9e2019ee6ef9 and closed bindingbad0d13d2d01c83a4fcad99647d6478591ad407b29c571c392edb4df35385591.

Actual start-owned.cjs lines98–100 read **r8QaBuildReviewPath** and **r8QaBuildReviewSha256**, then require qaBuildReviewed=true. Those fields already point to HERMES-R8-QA-NEXT-ARTIFACT-INDEPENDENT-REVIEW.md and exact hash **ebd37c7a4d716809783c00b70b0b23e740057cd32173d09621e71e804a77bf01**, independently reproduced. offline-check line44 validates the same r8 fields.

The older qaBuildReviewFile/qaBuildReviewSha256 fields remain inherited from earlier packages and refer to the old MR14 build review, but this startup source does not read them. They are redundant historical fields, not the active r8 build gate. Setting qaBuildReviewed=true cannot cause this frozen source to substitute those legacy aliases for its r8 fields.

No executable revision or mandatory binding correction is needed for startup correctness. An exact startup-only draft must preserve the active r8 path/hash above. If root elects to harmonize the two unused aliases for clarity, that is a binding-only change to the same new path/hash and must appear explicitly in the reviewed draft delta; it does not replace checking the active r8 fields. No concrete execution draft has been accepted by this clarification.

For any future admission package, inspect which fields its own source reads rather than inheriting this conclusion by name. A package that actively consumes the legacy old-review fields for the new r8 build would require corrected binding and independent review. There is no basis to mark the current frozen startup source NO-GO on that hypothetical behavior.
