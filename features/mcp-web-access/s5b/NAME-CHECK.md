# S5b actual planning gates — 2026-10-16

Unmeasured planning handoff note; no changes to closed ideation snapshot/receipts. No product tests or native acceptance claimed.

## K1 actual CLI and source census

Actual commands, both exit2:

```sh
dz name-check --module managed-web-profile --export applyManagedWebProfile --project /Users/dpzhechkov/Documents/cloudru-manus --json
dz name-check --module build-hermes-mcp-template --project /Users/dpzhechkov/Documents/cloudru-manus --json
```

Both returned `outcome:not-established`, `results:[]`, reason `the workspace could not be scanned, so no name was checked — this is not a clean bill`. Installed scanner assumes packages/@dzhechkov/top-level src layout; source at `/opt/homebrew/lib/node_modules/@dzhechkov/harness-cli/node_modules/@dzhechkov/harness-core/src/name-check.ts` separates pure classification from CLI facts. No toolkit patch/fake workspace/forged exit0 was used.

Equivalent actual source collision check: `rg --files apps packages scripts` listed248files. Inspected220 source files with ts/tsx/js/jsx/mjs/cjs/mts/cts/py suffix, excluding dist/node_modules/.next. Basenames checked across all248: managed-web-profile, build-hermes-mcp-template, hermes-mcp-packaging.test, Dockerfile.hermes-mcp — zero existing path matches. Word-boundary scan of all220 source files for applyManagedWebProfile — zero occurrences, including declarations/imports/reexports. This is stronger than declaration-only for that exact identifier; it does not claim semantic alias discovery. No new CLI command or other public export is planned. New symbols introduced by implementation require their own source check.

K1 name-availability property is established by equivalent real source census; the installed dz CLI verdict remains NOT-ESTABLISHED. Root independently verifies this substitute. Counts refer to current source before implementation, not dist artifacts.

## K2 actual command

```sh
node .agents/skills/feature-adr/scripts/check-plan-completeness.mjs features/mcp-web-access/s5b --tier=L --require-requirements
```

Actual exit0: `K2 plan-completeness: PASS (0 failure(s), 1 warning(s), 0 skip(s)) over 2 ADRs, tier L`.

2026-10-18 TASK-16 recheck on amended requirements/ADR/implementation plan before Hermes Autopilot dispatch: the same command exited0, `K2 plan-completeness: PASS (0 failure(s), 1 warning(s), 0 skip(s))`, C9 scanned54targets/47on disk/0 unlisted byte-identical twins. C8 again warned that prefixed `S5B-FR`/`S5B-NFR` lines are outside its recognized contract shape; this is the existing parser limitation, not evidence that requirement coverage was validated. `hermes-cli-mcp-filter.test.ts` is a proposed new test and has no existing file-name collision in the returned candidate; Autopilot must add it and prove the causal pinned filter test. The reported C9 count does not establish semantic identity of drifted copies.

C9:46targets,42on disk,0unlisted byte-identical twins. C8 warning: validator does not recognize prefixed S5B-FR/S5B-NFR declarations, so its requirements check was vacuous. Independently extracted all12 exact IDs (FR1–8,NFR1–4 with S5B prefix) from requirements and compared against actual `### TASK-` headings:12covered,0missing. The plan also explicitly maps ADR001/002, A1/A2/A3/A4/A5/A6, all8conditions and9amendments. No gate-script or measured-requirements edits were made to hide the warning.
