# S4d accepted-base planning gates — no dispatch

2026-10-15. Bound accepted published S4c `18612efbf064f2aff49850bd4048fc72d1c77390`, tree `aadb9976c9868c5272c35bac94896848fdf72b59`; actual local HEAD `9f014c747919d62acf37e3cd4fc3843f7dcfe50b` has the identical tree. All14 integrated checks and13feature/72AC docs acceptance are root-reported S4c evidence, not Hermes acceptance. Runtime activation remains a separate operation.

## K1

Installed `dz name-check --module hermes-runtime-adapter --export hermesArgv,ExecutionSnapshotV7Schema --project /Users/dpzhechkov/Documents/cloudru-manus` returned **exit2 NOT ESTABLISHED**. Its fixed packages/@dzhechkov source-layout assumption does not scan this application. Raw output retained; not relabelled as PASS.

Reused the S4c actual-source census mechanism with installed harness-core exportedNamesIn/decideNameCheck and Hermes names. It includes tracked/untracked apps/packages/e2e/scripts source, excluding generated/dependency files. **Exit0,24 planned names FREE**,219 source files,345 exported declarations; fingerprint `4052f1e4149374d2b469da0b280db1146984f2f141c0360f6a2e1dc30db75f93`. No new table/command. Re-export aliases and additional coder names still require build/renewed name checks. This explicit applicability fallback is not native CLI PASS.

## K2

Installed command: `node .agents/skills/feature-adr/scripts/check-plan-completeness.mjs features/runtime-adapters/s4d --tier=XL --require-requirements`.

**Exit1 FAIL**, one failure, zero warnings/skips. All11 requirements, inherited ADR002 and acid coverage resolve;58 targets,45 already present, no unlisted byte-identical twins. Sole failure:

`C3: target line rejected: "- apps/web/src/app/(dashboard)/tasks/[id]/page.tsx" — markdown residue`

That exact existing Next.js route is a real implementation target, not Markdown residue. The installed parser's MARKDOWN_RESIDUE_RE unconditionally rejects brackets/parentheses. The target was deliberately retained; no fake path, dropped scope, tool patch or fabricated PASS. Root must resolve this known parser applicability limitation before dispatch under the installed gate rule. An independent review may assess the plan, but does not turn this literal exit1 into script PASS.

Root subsequently authorized an exact-path applicability assertion and independent Astra scope resolution, preserving raw FAIL. [Assertion](evidence/k2-exact-path-assertion.json) verifies the file exists, is Git-tracked and is named verbatim in the trailing target block, recording its source digest. Separate reviewer owns final applicability verdict; no parser modification or disguised raw PASS.

## Current plan decisions and limits

Native-default Hermes output, no32000/extra_body alternative or new output knob. Reuse actual workingDirectory generator/handoff and immutable source-relative references, retain OpenCode permission/parser regressions. Current SandboxManager509lines; keep focused new native helpers outside it and review final responsibilities/size. Shared helper baseline e2f8407 requires root refresh of all affected observed assets/readiness if bytes change. Existing provisional independent review remains historical; fresh independent rebind review is assigned separately.

Receipts: [gate exits](evidence/gate-exits.json), [native K1](evidence/k1-native-cli.txt), [census output](evidence/k1-source-census.txt), [full source census](evidence/k1-source-census.json), [K2](evidence/k2-plan.txt). Planning helper writes only these evidence files. No product coding/tests/provider/sandbox activity; no global hashed S4c docs changed. Autopilot MCP authentication is currently blocked: **no dispatch and no local coder fallback**.

Operational update from root after this rebind: main S4c cutover on18612ef is now PASS. This is root's separate operational result, not a Hermes gate or readiness claim.
