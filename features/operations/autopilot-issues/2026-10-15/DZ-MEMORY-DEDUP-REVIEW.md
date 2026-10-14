# S5a missing dz: fresh dedup and classification

2026-10-15. **Recommendation: no new AISDLC-877 comment at this point.** The demonstrated occurrence is an unprovisioned repository/local-environment instruction in the remote coding environment, not an established Autopilot product defect. Do not promote it to a platform incident solely because a shell command returned127.

## Evidence and boundary

Root supplied the public occurrence from task `5c481dac-263a-4ffd-8822-2975c22aa440`, turn `turn-1aefd4a3-82e0-4212-88b9-060faefbfc1f`: command item `38616139-3cac-47a8-9ebd-170dcdce0c7a` attempted repository-instructed `dz recall ... --project /Users/.../cloudru-manus` and exited127 because dz was unavailable. Public agent message `3b8eb52a-de98-4c8f-97ec-3afafb09ec55` disclosed that memory recall could not run. These exact items are root-provided observations; this reviewer did not reconstruct their raw payloads or claim a separate remote reproduction. A bounded read-only timeline page did not include those older item IDs.

Local facts independently inspected on this Mac:

- Tracked `AGENTS.md` requires `dz recall` with the owner's absolute Mac project path. The directive does not establish that the remote environment contains that path, binary or memory data.
- Mac `dz` resolves to `/opt/homebrew/bin/dz`, a global symlink into `@dzhechkov/harness-cli`; no `node_modules/.bin/dz` exists here. The project's directly named `skills-feature-adr` and `p-replicator` packages expose their own bin names, not dz. Thus a normal project dependency install is not evidence that dz should be available remotely.
- Only `.dz/config.json` was found in the tracked `.dz` file list. This does not establish that the owner's local memory store has been supplied to the remote task.
- Because executable lookup failed first, the Mac `--project` path was not successfully evaluated. Its non-portable form is a separate prerequisite concern, not a second reproduced remote path error.

Confirmed impact is limited to unavailable requested recall. There is no evidence here that the product's required implementation/tests failed because of this memory step, that the agent concealed the failure, or that Autopilot promised to provide this optional external tool/store automatically. The local AGENTS requirement remains real; the missing provisioning/portability contract must be resolved by the coordinator/repository owner rather than assumed away.

## Fresh Jira readback

Authenticated existing Jira page **17** (page16 is now another issue), GET readback of AISDLC-877 and all **55 comments** succeeded. The complete returned comment bodies were searched for dz/recall/memory/missing-command/path wording; all comment openings/IDs were inspected, and the closest environment/caller reports plus the latest entry were read in full. This is not a claim that every historical full body was manually reread. Latest entry in that response: `2449063`, updated2026-10-15 01:13:58+0300. No exact dz-recall occurrence was found.

| Reference | Relation / disposition |
| --- | --- |
| `2439173`, existing report10 | Closest environment-preparation theme; includes unavailable Bandit/exit127 and missing Python dependencies. Already asks for exact tool/setup provenance before interpreting checks. Similar improvement class, not a proved identical dz cause. |
| `2441306` | Caller CLI/path preparation error; reinforces that caller/repository setup must not automatically be attributed to Autopilot. Different literal/mechanism. |
| `2441433` | Host-path fixture portability; related portability lesson, not an exact duplicate. |
| `2444776` | Prisma checksum HTTP403, a required application-test dependency acquisition failure. Not this occurrence: dz recall has no established equivalent product verification prerequisite/provisioning guarantee. |
| `2444178` | Required dependency missing from lock and incomplete public diagnosis. Here the missing optional tool is openly disclosed; no analogous diagnostic omission established. |

AISDLC-877's description collects product-improvement proposals; it does not itself promise arbitrary owner-global CLI provisioning. The earlier [Oct13 dedup](../2026-10-13/DEDUP-REVIEW.md) was read and its last42-comment snapshot was not treated as current. No raw comments, browser auth data, secrets, query text or dialogue transcripts are copied into this file.

## Minimal next action / promotion criterion

Root can clarify the repository/dispatch boundary: local root performs recall and supplies applicable nonsecret memory context, or a documented remote setup explicitly provisions the supported CLI, a remote checkout-relative project location and authorized memory input. Merely installing dz would not prove the Mac path/store is available. Do not weaken mandatory product tests, fabricate recall success or install an arbitrary tool/credential source as recovery.

A distinct Autopilot report becomes justified only with evidence of a supported remote memory/tool setup contract that Autopilot accepted but failed to honor, or misleading success/blockage behavior beyond the disclosed unavailable optional tool. Then describe the promised setup, observed command/stage, concrete downstream impact and a falsifiable clean-environment acceptance case, with fresh Jira dedup again. Current recommendation is repository/caller setup follow-up locally; no new defect draft or Jira publication is warranted yet.

No Jira mutation, comment draft in the UI, task reply, tool installation, configuration/product edit or provider probe was performed. Root reviews this verdict before any external action.
