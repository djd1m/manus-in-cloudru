# Independent MR17 source/ops review

2026-10-20. **SOURCE GO withheld for this exact offline package until the two path findings are fixed. Live-operation readiness is also NOT delivered.** Reviewed exact MR17 **83ce2763ee0ddba814becdaff5ce657c8c51c804**, base **4db7c535696bb8c136e9f2ebc9071f57dcbaccdd**, in `/tmp/cloudru-manus-s5b-hermes-next-ops-review`. Read-only source review; no tests/code/DB/VM/provider operations by reviewer. dz recall consulted.

Diff is six new files under scripts/qa/s5b-hermes-n2-next; no product runtime or service change. Compared with HERMES-NEXT-LIVE-N2-MINIMAL-PLAN-20261020.md and the separately authorized one-search/one-fetch intent.

## BLOCKING — supported-platform private-root refusal

`core.mjs:43–46` rejects realpath(privateRoot) when it differs from path.resolve(privateRoot). macOS's standard /var/folders→/private/var/folders alias therefore rejects a legitimate mkdtemp private directory. `core.test.mjs:66–91` expects that actual platform-generated directory to pass. Root independently reports default macOS run17/18 FAIL, and the same exact source with TMPDIR=/private/tmp18/18PASS. These are root-executed results, not tests run by this reviewer; they causally identify the alias defect, not live evidence. Changing TMPDIR only hides the source portability issue.

Fix direction: canonicalize the accepted real directory once for identity/containment comparisons while retaining lstat directory/nonlink/private-mode checks; permit normal ancestor aliases such as /tmp and /var. Canonicalize each artifact consistently. Add positive coverage with both real and aliased platform paths; do not remove all realpath/symlink checks.

## BLOCKING — checkout exclusion checks the wrong representation

The same `core.mjs:43–46` block excludes checkout by testing the **raw** binding.privateRoot string against CHECKOUT, although the preceding equality compares realpath with normalized path.resolve. A spelling containing /./ or ../ can normalize to a directory inside checkout yet evade the raw prefix test. This violates the promised outside-checkout private-artifact boundary; it is distinct from legitimate ancestor aliases.

Fix direction: compare canonical root against canonical checkout with component-aware containment, rejecting equal/descendant paths. Compare each canonical artifact's direct parent with that canonical private root; retain regular-file/non-symlink/mode protections and enforce the documented operator ownership. Test an apparently outside raw path resolving inside checkout, prefix-lookalikes, an actual checkout directory, symlink leaf/root, and aliased valid outside roots. Merely canonicalizing the positive fixture without fixing exclusion is insufficient.

## HIGH — executable workflow is absent; observations are self-reported

`README.md:11` explicitly says no runtime interfaces are included. `core.mjs:64–88` evaluates synthetic booleans; startup/policy/absence/intent/POST/witness/provider/report/UI/cleanup/conservation are not observations produced by executable provenance adapters. `checkBinding` hashes six caller-supplied files but does not parse/bind actual stable22 payload, current policy rows, startup PIDs/readiness, admission time/task identity or witness/audit/UI bytes. BASE is a declared input constant, not actual Git/source proof. This is a delivery gap against an executable next-N2 plan, not a hidden vulnerability in the current offline CLI.

`evaluate` returning accepted=true for an all-boolean fixture is permissible **only as a synthetic pure evaluator**. It must not become a live acceptance oracle without trusted adapters that derive those fields from exact evidence and bind the same task/owner/source/deadline. Its tests toggle fixture booleans; they do not prove durable single-intent writes, no duplicate POST after response loss, original deadlines, actual4→5policy transition, guest witness, authenticated downloads or cleanup. Future executable work must supply/review those interfaces separately, including final23/5/10/spend5/5/user16 verification and preservation of actual old22history.

The immediate corrective follow-up may remain narrowly scoped to path handling/tests. After it passes, the package can receive an **offline-scaffold source GO**, still not startup/admission readiness; there is no need to bundle a large unreviewed live adapter into that fix.

## Positive scope and evidence limits

GO=false is truthful: binding schema/checker reject go=true, and offline-check always emits accepted=false with fixed stage/result markers and sanitized exceptions. No network/DB/provider/task command exists. Stable22 identifiers/counts and same-account4/4→5/5/static spend4/4 shape match the planned history; those constants are not fresh actual reads. Marker output avoids copying arbitrary observation payloads. README correctly retains R8C UNKNOWN, old attempts/charges and external frozen witness provenance.

Parent reports docs:check PASS; that does not cure the required offline-test failure or create live evidence. No authentication/ownership/ledger operation was exercised here. Future exact runtime source/build/image/asset/witness verification, owned startup/current readiness, approved policy delta, durable one-POST/no-retry, task-owned native/report/UI/audit/terminal404 and final conservation remain mandatory. Owner authorization permits preparing that bounded workflow, not substituting fixture booleans for acceptance or activating this scaffold.
