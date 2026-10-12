# S3 live-workspace fix — API/domain delta review

Reviewed snapshot `70f30c0b` against `20063d76` using patch-block comparison and current source in `/tmp/cloudru-manus-s3-review`. **Scoped API/domain/workspace-integration review PASS.** Prior identity/cancellation/cleanup findings remain closed; no new actionable defect found in this narrow delta. Helper step-status semantics are reviewed separately by runner Astra.

Validation now invokes shared `ensureWorkspacePaths` after observed guest identity and before selected source staging or recipe execution. Sandbox ID persistence and active registration still precede these operations, and cancellation is rechecked immediately after workspace preparation and before user preparation. Unsafe/unrepairable paths throw into the existing bounded cleanup path; no FM credential is introduced by the preflight.

The shared helper extracts the existing task workspace behavior rather than adding another privilege boundary: fixed /workspace and /artifacts paths, symlink refusal before repair, noninteractive sudo ownership repair and repeated safety/writability checks. It accepts no user command/path; each command uses the same absolute deadline. Task execution now calls this same helper, preserving its existing policy and reducing validation/task drift.

New real-DB validation cases cover successful repair, unsafe path and failed repair; they assert that user helper starts only after a successful preflight and each case confirms one cleanup. Focused helper tests check post-repair checks and refusal to start SDK commands after deadline. These assertions are meaningful source evidence, not a claim reviewer executed them.

The new `test:e2e:preparation` script explicitly selects S3_E2E=1 and the API-backed preparation browser scenario through the existing build/fixture command. It adds a runnable gate instead of silently skipping that scenario in the ordinary suite. No route ownership, snapshot/fingerprint, config dependency, database lifecycle transition or task timeout policy changed in this delta.

Root owns full tests and fresh live attempt2 on the exact accepted helper/asset revision. Earlier live failure receipt must remain historical evidence. Reviewer ran no tests/services/live calls, read no .env.live-qa and changed no product files; generated local QA output is outside this verdict.
