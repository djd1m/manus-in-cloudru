# Exact local-merge source review

2026-10-19. **Conditional SOURCE GO for local-only merge after final isolated tests/docs gates; no activation/release GO.** Reviewed integration28c4f30651d340561bbee9ad8ce006f0c54b2e42/tree42a5ef8094324dc95c93253d9411c845e52f11aa against local main7cb3264e95d66dcf7c920050c0628e9f08cdc1bc. Applied `.agents/skills/code-critic/SKILL.md`; no tests/code edits/live operations. dz recall consulted. architecture/vision.md/degradations.md are absent, so explicit project contracts and prior reviews govern scope.

## God-object growth (BLOCKING)

No new production god-object finding in this scoped integration review. Touched sandbox-manager is544lines and protocol audit176lines. Immutable pinned upstream fixture bodies are provenance inputs, not newly consolidated application responsibility.

## Security violations (BLOCKING / HIGH)

No new auth/ownership bypass found in the inspected integration paths. Task POST retains authenticate (`apps/api/src/routes/tasks.ts:77`); owner/current personal authority is required before snapshot creation (`runtime-admission.ts:74`). Web reservation retains account-row locking and owner-qualified task lookup, and strengthens full snapshot/runtime/digest/purpose/deadline validation (`web-budget.ts:17`). Guest relay/profile guards retain exact host capability and no guest provider key. These conclusions inherit the accepted MR14 and earlier source reviews; they are not a new live security certification.

## Architectural concerns (HIGH / MEDIUM)

No new integration architecture finding. Exact product delta from MR14 is the already reviewed nested-source renderer/tests plus isolated browser regression/config; compared MR16 finalb9de0a1e… relevant source/test/config paths against candidate: no delta. MR14 source GO and MR15/MR16 reviews retain their stated scopes.

## Anti-pattern violations

No new material finding in the reviewed incremental renderer/test integration. Existing guarded parse failures are deliberate refusal of malformed provider metadata, not swallowed execution failures.

## Type / contract issues

SourceLinks repair remains bounded to recognized result wrappers with64KiB decode limit, depth budget and structured HTTPS URL extraction. No raw provider text becomes href. Prior exact MR15 review and MR16 mock-API browser review apply; mock auth/download is not retained real auth/ownership evidence.

## Edge-case sweep

Traced missing Hermes asset qualification, global web disabled, exhausted/mismatched account, stale personal authority, wrong runtime/digest and foreign task owner. UI availability and admission both gate Hermes on asset.webMcpClientQualification (`web-policy.ts:40`, `runtime-admission.ts:96`); manager independently rejects an unqualified web snapshot before sandbox work. No separate N2/release-accepted flag exists in runtime code, by design of this candidate.

## Test quality

MR16 isolated spec sits outside default e2e discovery; exact final review supports dedicated red/green source-link+fixture download coverage. Root must run its dedicated config explicitly alongside required API/sandbox/MCP/web/DB/local browser suites. Reviewer ran no tests. Existing paid `test:e2e:personal` is not a substitute for local coverage; retained QA must not be a fixture target.

## Process / done-ness gaps

**Merge gates remain open, not a newly discovered production vulnerability.** Candidate `openspec/changes/native-managed-web/acceptance-map.md:13` still says docs:record waits for pending native scenarios. Lines15–19 honestly preserve R8C NO-GO but contain historical exhausted-allowance wording before the owner's new authorization. Before local-only recording/merge, explicitly reconcile current policy: local automated evidence may be recorded for its defined scope while Hermes live N2 remains pending, or wait for the newly authorized actual attempt. Do not silently ignore line13 or turn MR15/MR16 mock evidence into N2 PASS. Preserve historical4/4 and append the separately bounded new authorization rather than rewriting it.

Final isolated tests and docs:check are pending with root. docs:record runs verify scripts and must use the same safe disposable environment. At review time integration worktree has generated changes in apps/web/next-env.d.ts and two workspace screenshot files. This GO binds HEAD, not unreviewed generated output; reconcile/inspect them before final measurement/staging and do not blindly add screenshots or claim clean tested source. Any source-changing resolution requires applicable re-review/tests.

## Production safety

Read-only inspection of authoritative recorded main config found WEB_ENABLED=true, provider account/key-file configured, but the referenced main Hermes descriptor has **no webMcpClientQualification** and is not the qualified QA asset path. No credential value was printed or hashed. Installed API/web plists reference immutable Library release5d838156… and its recorded config, not root/integration checkouts. Consequently local merge does not change those running jobs; an ordinary restart of the unchanged installed jobs still executes that Library release. This is file/config evidence, not a fresh process-health claim.

If candidate code were separately launched with the unchanged main descriptor, its Hermes web gates remain closed despite WEB_ENABLED=true. Conversely, switching to the qualified descriptor plus valid personal readiness/account allowance enables new Hermes web snapshots automatically at `runtime-admission.ts:96–109`; setting qa/docs review flags has no runtime effect. Codex/OpenCode web are also newly eligible under the shared global policy. Therefore no source-deploy/rebuild/main restart from the new checkout, asset substitution, plist change or Library cutover is included in local merge. Such activation needs separate accepted scope/source/config/data/rollback gates. Missing N2 does not automatically prevent a user-authorized local source merge, but prevents claiming the full release accepted.

## Suggestions only (LOW)

None added.

## Open questions for the parent

None requiring a new owner permission question for the already authorized test/local-merge work. Root must choose and record the explicit local-only docs interpretation versus awaiting the new live result; activation remains separately gated.

## Skipped checks

No tests/lint/typecheck, DB inspection, main health/startup, egress/resource action or complete re-audit of every inherited MR14 test fixture. Prior detailed reviews cover those original deltas; this review focuses exact integration, renderer regression, auth/ownership consumer paths and actual deployment-reference separation. Final GO requires root's passing isolated test evidence, honest canonical docs record/check and a clean reviewed final commit; recheck main/integration HEADs before merge and preserve unrelated work. No remote push/tag, paid attempt or activation is authorized by this report.
