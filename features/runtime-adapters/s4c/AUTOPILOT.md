# S4c OpenCode implementation handoff

Planner: Astra; coder: Autopilot GPT-6 Sol; independent reviewer: separate Astra. Existing parent ADR-002, current project AGENTS and code-impl apply. Source baseline is actual integrated S5a product4af6bef3a49d463b189ee828b5c4e9da00c60aab in main working tree; exact published head is a required root handoff amendment. Do not dispatch from an unpublished tree or overlap shared-runner coders. Requirements, architecture and06 plan in this folder are normative; earlier PROVISIONAL-BRIEF/PINNED-SOURCE-NOTES are retained historical research, superseded below where resolved.

## Deliver one useful OpenCode slice

Enable/check/default/override→source/recipe task→download→cancel through existing A UI and API. OpenCode starts disabled/unchecked; missing operator config affects only OpenCode. Keep exact latest attempt/FM generation and owner serialization, default-only preference versions, old-history reads and no fallback. Reuse existing internal personal-validation Task and one S3 cleanup lifecycle. Fresh personal check executes fixed staged script through real native shell; exact48bytes plus final native stop/CLI0/cleanup required. UI has existing runtime selector/actions, not another wizard or repeated card buttons. OpenCode has no web until S5b; keep Claude S5a web fully functional.

## Native contract, settled from pinned primary source

OpenCode1.18.35 source tag resolves53d1eabb61e21162157817bf677da0a4ad3332e3. Existing native event/auth/image receipts are cited in PINNED-SOURCE-NOTES; no new paid planning probes. Use run-agent run --format json with robust prompt quoting and restored cwd/env after SDK login. Managed /bin/bash and existing headless permissions support ordinary shell/read/write/skill actions and /artifacts; deny webfetch/websearch and unsupported MCP. Permission ask is auto-rejected in noninteractive native run unless auto mode; configure explicit needed permissions rather than enabling universal auto-approve.

Root explicitly accepted **context196608** from shared M2.5 metadata and **outputBudget32000 as service generation limit**, grounded in pinned ProviderTransform.OUTPUT_TOKEN_MAX=32000, maxOutputTokens(model,...), request.ts129 and llm.ts320 forwarding to actual AI SDK call. Native provider models[model].limit requires context+output; set both. Unknown context refuses; never advertise32000 as provider max. App-shipped keyless helper augments the existing generated OpenCode profile before user recipe, so no configurator/image rebuild is introduced merely for these fields. Bind/readback them in snapshot/current identity and profile guard.

Pinned provider.ts158 registers @ai-sdk/openai-compatible in BUNDLED_PROVIDERS;1853–1862 returns the bundled SDK before generic Npm.add1868. Therefore fixed provider route needs no dynamic provider-package install. Config loader's separate background Npm.install is not that route: core/npm.ts147–198 checks writable directory, node_modules and package-lock declared dependency names, then may reify. External plugin code waits config dependencies only when plugins exist. No blanket assertion that all cold startup is install-free; no new package-egress/image change based on speculation.

Pinned ShellTool uses Effect ChildProcess.make(...,{shell,cwd,env}), then @effect/platform-node-shared4.0.0-beta.83 NodeChildProcessSpawner forwards to node:child_process.spawn with the shell option. This resolves the previously open caller path; the separate login Shell.args helper is not called here. Preserve final cwd/env/PATH and test actual Node-spawn shell semantics with faithful outer-SDK-login fixture. Do not apply Codex login/snapshot flags to OpenCode. Model tool-call count is not a product correctness requirement.

Config is JSONC with env/file substitutions and multiple merges, not OPENCODE_CONFIG-only isolation. Use directly pinned maintained jsonc-parser3.3.1 on the host, check public tarball/integrity/license at dependency gate. Bound input/path/file sizes before parsing. Do not evaluate arbitrary file/env substitutions in guards: permit only known managed FM placeholder and explicitly supported literal local instruction/skill paths; reject unsupported authority substitutions. Guard managed/home/global/ancestor/.opencode/config-content/managed-/etc sources supported on Linux and applicable agent/plugin discovery. Reserve OPENCODE_ plus OpenCode XDG redirect variables; reconstruct managed env last. Deny unsafe provider/model/context/output/auth/shell/permission-web changes while preserving benign source/instruction additions and owner-trusted recipe execution. Never freeze every native content directory or promise post-start secrecy.

Selected native support: valid SKILL frontmatter, intended .opencode skill(s) or other source-proven supported single root selected by actual guard, immutable bundle references and admitted recipe-created skills sharing the root. Retain combined1000 entries, path/link/special-file/collision safeguards and same validation/task staging exactly once per fresh sandbox. Disable/check broader .claude/.agents compatibility discovery so inactive library content cannot activate. Built-in customize-opencode skill exists; do not confuse its presence with a forbidden user root or assert a total native catalogue count equal to staged directories. Unsupported JS plugin/agent/MCP formats get an honest reason, no universal plugin claims.

Native parser uses actual part.callID, state.status/input/output/metadata.exit. Recovered nonzero tool exit is not final failure. Intermediate step_finish tool-calls is not final stop. Top-level error APIError/status400 is the observed invalid-format case, not proof of revoked401. Require true terminal+CLI0 and exact artifacts; no exit0-only completion or fabricated IDs. Derive fixtures explicitly from sanitized receipts, preserve bounded native metadata/error categories.

## Implementation constraints

Add explicit snapshotV6 for OpenCode neutral material and authority; current identifiers use s4c-opencode-native-1/s4c-opencode-json-1. Keep v1–v5 history, including old Codex adapter. Expand runtime settings/default/source/recipe/delete/history guards by actual runtime, not copied aggregations. Existing S5 web code excludes OpenCode; no relays/reservations even on personal/recipe requests. Manager must route by explicit runtime/schema rather than treating any non-Codex input as Claude. Keep known sandbox ID, fixed deadline and late cleanup across every branch.

Do not change e2b-template/configure.py/run-agent.py images, VM/network/firewall or provider credentials. Only root refreshes observed helper manifests after actual helper bytes change. Tests must catch stale previous helper/preparation/PASS rather than bypassing identity. API/DB errors need precise owned state, not generic enabling fallbacks.

## Optional precise keyless prerequisite, root decides

If installed image/cache metadata still cannot establish cold config initialization, root may authorize ONE fresh sandbox from the known OpenCode asset, no FM credential, deny-all outbound, existing TTL/cleanup. Inspect actual package/version/profile/config-directory cache facts and run pinned bounded `opencode debug config`/local config resolution only if its own help/source proves no model request; observe actual completion and attempted install diagnostics. No npm install, fake package-lock/node_modules sentinel, registry allowance or key read. Compare package/bootstrap result with source paths above, stop at the first unmet prerequisite and cleanup404. This proposal has not run and is not implied authorization. It is a targeted activation/dependency question, not a requirement to repeat historical model success probes.

## Completion

Final K1/K2 receipts and independent plan GO on published accepted S5a head precede coding. Autopilot returns exact source/tests, independent code review, root required full local gates and real OpenCode personal+selected source/recipe+exact artifact+cancel/404. Preserve S3/Claude/Codex/S5a regressions and failed receipts; update tested OpenSpec/manifest/docs only afterward. Full four-runtime goal still needs Hermes and remaining web adapters; no paid/source/VM actions are authorized by this planning document.

## Root publication binding and admission — 2026-10-15

The conditional source gate above is satisfied by accepted published S5a head
`54c314153aad95b701f4da16190f285ffebb88cc`, tree identical to local83e56e0,
containing exact product4af6 and separately reviewed docs-toolfb3eaaf. Integrated
record/check passed12features64AC. Actual-source K1 was repeated and retained the
same fingerprint21815486f85255af54c55c184d884a46e69686010f5cef06a7b19226880a9320.
Independent plan GO is recorded in INDEPENDENT-PLAN-REVIEW.md.

The optional keyless proposal was subsequently executed once: see
COLD-CONFIG-PROBE.md and s4c-opencode-cold-config.json. Native1.18.35 debug-config
accepted the context/output/web-deny settings under deny-all outbound, without
FM credentials/model calls; sandbox404. This does not prove full plugin/model
startup, and no repeat probe is requested.

Autopilot task `ba3049bb-b623-4d81-a8ba-d9ae89dd9ebc`, initial turn
`turn-0a38cc82-930b-48ec-b7c9-349255e6332d`, resolved repository base
manus/runtime-harness-a-base to54c3141. Output branch manus/runtime-adapters-s4c.
Requested Sol/medium8CPU15360MiB; applied planning=false/validation=true.
Follow-up polling confirmed implementing with gpt-6-sol routing. Main S5a
activation is a separate operation, not a source implementation blocker.
