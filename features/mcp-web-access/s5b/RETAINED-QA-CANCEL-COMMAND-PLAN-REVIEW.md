# Independent cancellation command and sequence plan review

**PLAN GO for preparing the one-line encoded foreground command and amended sequence; use the accepted interpreter-only decoder amendment below, with no additional mandatory keyless resource. Execution still requires exact script review.** No coding, script, resource/network/model/provider call or test was performed. Only this plan review was written. AGENTS/code-critic and memory recall apply.

## Facts and limits

Current cancellation-recovery receipt was read: one local user attempt, zero personal/preparation; STOP ForegroundNativeToolAlreadyCompleted, accepted=false; owned sandbox GET404, final conservation PASS, current9tasks/5checks/two completed provider receipts/spend1/1. Root's sanitized event diagnosis reports native command/result within4milliseconds, exit1/Python SyntaxError line12 and no marker. Actual shell input differed from the intended long multiline command. That supports a command-representation failure, not a passing cancellation or a proven product defect. Attribution to model rewriting versus wrapper transformation remains unknown. Both cancellation attempts stay consumed and immutable.

## Command design

Use one fixed, reviewed Python source encoded to a single canonical Base64 token, with this shell shape:

`printf %s BASE64_TOKEN | /usr/bin/base64 -d | /usr/bin/python3 - /tmp/SAFE_MARKER SAFE_TOKEN`

Validate Base64 alphabet/length and round-trip decoded bytes against a pinned source hash offline. Marker/token must use strict safe ASCII alphabets with no whitespace, quotes, shell metacharacters or leading option ambiguity. The resulting command contains no embedded Python quoting/newlines, interpolation or substitutions; printf's format is constant. Python reads the complete script from stdin, receives marker/token as arguments, publishes its own PID/start-tick/private fsynced marker and sleeps300 in the same foreground process. It does not spawn a detached hold. Do not let the model decode/rewrite the source or synthesize marker contents.

Observe the real native tool input containing the exact encoded token and marker/token, replacing the old literal time.sleep300 input test, which would now fail because that source is encoded. Retain source-start/result-absence evidence where emitted, safe fixed diagnostic enums, same-SID rawGET/process identity and actual UI interrupt within the existing2second freshness and earlier120second/product deadline. No successful tool_result is required before interruption; a completed/error hold result still fails. Avoid requiring native IDs when not emitted, and keep pair claims false without observed pairs.

## Feasibility gate

/usr/bin/python3 is established by earlier actual guest observations. This review did **not** find exact accepted Codex/OpenCode/Hermes image evidence for /usr/bin/base64: the repository node24-bookworm Dockerfile is generic Claude provenance, not sufficient attestation of those accepted images. Linux/Debian expectation alone must not be reported as observed CLI availability. Before spending, root must establish the exact decoder binary/flag through already available image/source evidence, or prepare a separately reviewed one-keyless-sandbox qualification on the relevant already accepted image. No extra resource is authorized implicitly here. One sandbox can qualify the immediate Codex prerequisite but cannot by itself prove a different runtime image contains the binary.

Prefer reusing existing source/image facts over another diagnostic. If decoder availability cannot be grounded for all remaining images without extra resources, consider a short static Python-base64 decoder using the already proved interpreter, with fixed minimal quoting, and separately review its exact generated command. Do not silently substitute that alternative for the reviewed pipeline. Any local command/AST/round-trip checks are offline evidence only, not native wrapper success.

## Admission order and accounting

The accepted order is **Codex cancellation → Codex positive → OpenCode positive → OpenCode cancellation → Hermes cancellation → Hermes positive**. This supersedes the earlier all-positives-first proposal, which was incorrect for the current admission policy. Both remaining cancellations must occur while spent is3/4 in each dimension; the last Hermes positive consumes the final pair. Require the real snapshot.web binding on every admitted N1 task and preserve the native relay-revocation requirements. No offline cancellation substitution is allowed.

Expected sequential spend/receipt counts: start1/1 with2receipts; Codex cancel leaves1/1/2; Codex positive yields2/2/4; OpenCode positive yields3/3/6; OpenCode cancel and Hermes cancel each leave3/3/6; final Hermes positive yields4/4/8. Before every admission require current web availability and both spent dimensions strictly below their caps, exact expected totals, no open receipts and adequate remaining budget for unfinished positives. Unexpected cancellation charge or other drift stops before the next admission, with all charges retained. Each task still needs its own catalogue/call/error/artifact evidence; no reuse across tasks.

Stop after any failed required predicate; reordering is not permission to continue after a failed Codex cancellation or failed positive. Do not replace tasks or refund charges. This ordering reduces the chance later cancellation-observer friction prevents all product evidence, but cannot guarantee acceptance or bypass a stop condition.

Explicit operational ceiling amendment: prior2 failed user attempts + at most6remaining tasks = **8 cumulative user attempts**. Personal attempts remain4, preparation0, provider allowance remains only+3search/+3URLs under same account/revision caps4/4, initial spend1/1. One more corrected Codex cancellation is permitted by this plan; another failure stops for separate diagnosis, with no automatic replacement.

## Preserved-history and delivery gates

Create a distinct private package/receipts, retain all failed tasks/history and reuse exact accepted6ae source/Next build/current readiness. Fresh baseline is9tasks/5checks/2receipts; original settings/defaults/FM/migrations/main, old resource404/process shutdown and owned listener checks remain. No new personal recheck, enable toggle, DB seed, image/build/VM or provider research. Full success expects15tasks/5checks/8receipts/spend4/4; early-stop conservation follows actual owned rows and charged units, never success totals or reset history.

Concrete command/observer/order changes require independent frozen-byte review and root-controlled stage GO. This plan neither executes a keyless qualifier nor authorizes a blanket retry loop; it makes no claim of native cancellation, provider or release acceptance.


## Accepted interpreter-only decoder amendment

**PLAN GO, without another mandatory keyless sandbox**, for this replacement command shape:

`printf %s BASE64_TOKEN | /usr/bin/python3 -m base64 -d | /usr/bin/python3 - SAFE_MARKER SAFE_TOKEN`

This supersedes the separate /usr/bin/base64 prerequisite above. The official [Python CLI module index](https://docs.python.org/3.14/library/cmdline.html) lists base64; inspected [CPython3.14 Lib/base64.py](https://github.com/python/cpython/blob/3.14/Lib/base64.py#L537) selects decode for -d and reads piped stdin/writes binary stdout when no filename is supplied. Its readline decoder accepts a final line without newline after printf closes the pipe. Python's stdin script invocation preserves marker/token as argv1/argv2. The decoded script is executed only by the final foreground interpreter; the decoder does not detach the hold.

Previously observed guest /usr/bin/python3 plus this standard-library source contract and root-reported local exact-byte decode/exit0 check are sufficient feasibility grounds for this bounded operational correction. They are not an observation of this exact CLI pipeline in every guest and do not prove native wrapper delivery. No separate executable/package/install is introduced. This reviewer read official source through native web but ran no decoder, local command test, guest or resource operation.

Retain strict Base64 and safe-argument alphabet/length/round-trip/source-hash validation. The full generated command must remain one ASCII line without quotes, embedded newlines, substitutions or backslashes; only fixed pipeline separators are shell syntax. The observed outer /bin/bash -c wrapper may still surround it, but cannot consume inner Python quotes/newlines that no longer exist. Do not assert the earlier alteration was caused by the model rather than wrapper. Exact token/provenance and same-PID/live-hold/fresh UI interruption checks remain mandatory, so decoder failure or command rewriting cannot qualify as cancellation merely because a pipeline exits0.

Concrete frozen-script review and root GO remain required. No acceptance criteria, task/provider ceilings, sequence or fail-stop conditions change: one additional corrected Codex cancellation attempt within cumulative8users, then the budget-aware sequence specified above only if every preceding slice passes. Another failure stops without automatic replacement.


## Admission-budget correction — source verified

Independent read of accepted apps/api/src/services/runtime-admission.ts lines95–107 confirms snapshot.web is included only when both spent values are strictly below account caps. web-policy.ts lines38–48 projects unavailable when either cap is reached. Therefore the prior order placing both cancellations after all three positives would fail web availability or produce an offline snapshot, violating unchanged N1. That earlier recommendation is withdrawn.

**Amended PLAN GO** uses Codex cancel → Codex positive → OpenCode positive → OpenCode cancel → Hermes cancel → Hermes positive. No admission after spent4/4 is planned. Existing task ceiling8cumulative, personal4, preparation0 and provider+3/+3 remain unchanged. No policy/source changes, quota increase or acceptance relaxation are needed. Concrete driver order and spend-oracle implementation must match this amended sequence before execution. No resource or admission was run during this correction.
