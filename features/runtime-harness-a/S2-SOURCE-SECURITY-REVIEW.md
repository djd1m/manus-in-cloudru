# S2 independent source/security review

Reviewed 2026-10-12: Autopilot snapshot `b683c721-2e1c-57de-9f47-a643ebe83f32`, applied as uncommitted/untracked changes on `8b7f5ddd` in `/tmp/cloudru-manus-s2-review`. Verdict: **CHANGES REQUIRED**. This is source inspection, not passing test or live acceptance evidence. Root owns reproduction and gates; application files were not changed by this reviewer.

Scope: external HTTPS transport, public Git adapters, archive validation/classification, typed source loading and sandbox staging. Contract: `S2-AUTOPILOT.md`; reviewer method: `.agents/skills/code-critic/SKILL.md`. Project recall was consulted. `architecture/vision.md` and `architecture/degradations.md` are absent. Independent DB/UI/ownership review is separate.

## God-object growth (BLOCKING)

No finding in the scoped source modules.

## Security violations (BLOCKING / HIGH)

### SRC-1 — HIGH: production pinned lookup violates Node's address-array callback contract

`apps/api/src/services/external-source-fetch.ts:27-29` always invokes the HTTPS lookup callback as `(null, addressString, family)` and ignores `options.all`. The deployed Node 22 (`Dockerfile:21`) uses address-family autoselection, which requests all addresses and expects an address array. Thus the actual production connector can fail before connecting with an invalid-IP error, although every injected-connector test passes. This breaks normal public Git import at its first metadata request. It is a connector correctness defect, not evidence of an SSRF bypass. Root has been asked to reproduce against the real HTTPS request path.

Root reproduction: the actual default connector, real public DNS, and a harmless `https://api.github.com/repos/djd1m/dz-harness` request failed immediately under Node 25 with `TypeError`, code `ERR_INVALID_IP_ADDRESS`, message `Invalid IP address: undefined`; no HTTP request completed. The code-level callback mismatch also applies to the deployed Node 22 address-family autoselection path. This evidence is reported by root, not run by this reviewer.

Fix direction: explicitly implement the lookup callback's requested shape while returning only the validated pinned address; exercise the production connector with Host/SNI/certificate checks intact.

### SRC-2 — HIGH: ZIP paths are changed before the promised refusal check

`apps/api/src/services/harness-archive.ts:100,108-112` enables `decodeStrings` without `strictFileNames`. Installed yauzl defaults `strictFileNames` to false and replaces backslashes with forward slashes before emitting the entry (`node_modules/yauzl/index.js:864-866`). Therefore an archive entry such as `outer\\SKILL.md` becomes `outer/SKILL.md`, passes `validSourcePath`, and can be imported as passive. The brief explicitly requires rejection of backslashes and preservation of original relative paths. The direct `inspectSourceFiles` backslash test does not exercise this archive boundary.

Fix direction: reject forbidden raw ZIP names before normalization and enable strict filename behavior; retain the original path provenance.

## Architectural concerns (HIGH / MEDIUM)

No additional finding beyond the concrete contract defects below.

## Anti-pattern violations

No separate finding.

## Type / contract issues

### SRC-3 — HIGH: a resolved Git commit is discarded and the floating ref is resolved again

`apps/api/src/services/public-git-source.ts:40-43,55-58` resolves each candidate to a full commit for disambiguation but stores only ref/path. After choosing a candidate, it queries that floating ref again. For `/tree/main/docs`, the first response can resolve main to commit A and the second to B; the archive then comes from B. This violates the explicit S2 rule, “After the first full commit is resolved, all content requests use it; branch movement cannot change preview contents.” It also spends another request from the shared budget unnecessarily.

Fix direction: retain each candidate's validated resolved commit and use the chosen identity directly for the pinned archive request.

### SRC-4 — HIGH: bounded ambiguity lookup silently chooses when interpretations remain unchecked

`apps/api/src/services/public-git-source.ts:37-47` examines only the first four prefixes but accepts a single match even when the URL has more than four ref/path segments. Example: refs `main` and `main/a/b/c/d` both exist, and the URL is `/tree/main/a/b/c/d`; only main is found among the examined prefixes, so the code imports path `a/b/c/d` on main without checking/refusing the longer valid branch interpretation. This violates the explicit “never silently guess” contract. A lookup bound is valid; claiming uniqueness after a partial search is not.

Fix direction: refuse with a precise bounded-search reason when relevant interpretations remain unexamined, or implement a bounded provider strategy that proves the selected interpretation.

### SRC-5 — MEDIUM: explicit empty directories evade file/directory prefix collision validation

`apps/api/src/services/harness-archive.ts:112-118` checks only exact entry-name collisions and then discards directory entries. The later prefix check at lines 60-62 sees only files. Consequently a ZIP containing file `a.md`, directory `a.md/subdir/`, and `SKILL.md` is accepted despite an impossible file/directory tree. Mode/name disagreements are also accepted because regular-file and directory modes are allowed without checking their consistency with the trailing-slash marker. The brief requires file-versus-directory collision and malformed-entry refusal; this is an import-validation defect, not a demonstrated write escape.

Fix direction: validate a typed path tree including explicit and implicit directories before discarding directory metadata.

## Edge-case sweep

Read paths for empty input, size accounting, canonical digest loading, selection entry existence, wrapper/subdirectory handling, filesystem path refusal, and error cleanup. The code does enforce per-file and total expanded byte limits while reading file streams, counts ZIP directories toward 200 entries, verifies file CRC, rejects unsupported compression/encryption/special Unix types, and uses fatal UTF-8 decoding for file content. Identified exceptions are recorded above. Do not interpret inspection as proof for the untested hostile corpus.

## Test quality

### SRC-6 — HIGH: required security evidence omits the actual connector and most hostile archive/budget cases

`apps/api/src/__tests__/harness-source.test.ts:1-92` and `public-git-source.test.ts:1-71` replace the entire connector. They verify an address passed to a fake, not the actual lookup/socket binding or original Host/SNI. They do not cover the shared 30-second metadata+archive deadline and abort, streaming bodies without Content-Length, aggregate redirect/request exhaustion, branch movement, the archive limits at boundary/just over, lying size headers/ZIP bombs, or archive-entry special-file/path collision cases. The CRC test only asserts corruption rejection inside `if (offset >= 0)` after searching for a plaintext marker inside a compressed ZIP; it can pass without exercising CRC rejection at all. These are explicitly required S2 evidence, and the missing real connector check masks SRC-1.

Fix direction: add focused behavioral tests at the real boundary with deterministic malicious ZIP fixtures and mandatory corruption assertions; root runs them, remote coder supplies them through Autopilot.

## Process / done-ness gaps

Real CLI read of both selected instruction and sibling reference, artifact marker download, and cleanup remain root-owned live acceptance. The staging fixture proves writes and generated context only; it does not prove CLI consumption. No live claim is made in this review.

## Production safety

The transport uses HTTPS, provider host allowlists, all-address DNS validation, per-hop checks, bounded headers/body bytes, one request/redirect/deadline budget, and no credential injection. No raw upstream page is deliberately returned. These are positive inspected properties, subject to fixing/testing the real connector. Source digest is checked before sandbox allocation in `execute-task.ts`, and immutable source eligibility is enforced upstream by source selection/loading. Staging remains below `/workspace/.manus/harness/<revision>/source`; there is no native plugin installation in this slice.

## Suggestions only (LOW)

None.

## Open questions for the parent

`harness-archive.ts:26-40` classifies passivity almost entirely from paths/extensions, with LFS as its only content check. `references/settings.json` containing a native hooks or MCP configuration is counted as passive reference data; arbitrary YAML receives the same treatment. The brief says “MIME/extension/filename alone never grants safety” and requires unknown configuration to need preparation. Parent should resolve whether this implementation satisfies the intended positive passive-subset contract; it currently has no bounded data-only schema recognition. This is a classification-contract question, **not** a claim that trusted Markdown can prevent agent actions. Do not introduce generalized content censorship or Markdown safety certification.

## Skipped checks (transparency: what you intentionally did not check, why)

- No tests, lint, typecheck, network calls, or live E2B execution: independent critic instruction assigns those to root.
- DB transaction/ownership/immutable snapshot and UI lifecycle acceptance: sibling independent reviewer owns them; source loading was traced only to establish staging impact.
- S3 recipes and S4 native activation: explicitly outside S2.
- No new internet-isolation requirement: owner-approved trusted instructions remain accepted behavior.
- No application edits or commits; only this review artifact was written to the main planning workspace.

## Root reproduction addendum for the original snapshot

Root reported these actual reproductions; this reviewer did not rerun them:

- **SRC-1 confirmed:** actual default HTTPS connector failed before completion with `ERR_INVALID_IP_ADDRESS` / undefined IP (details above).
- **SRC-2 confirmed:** root changed both local-header and central-directory occurrences of `dir/SKILL.md` to the same-length `dir\\SKILL.md` (two replacements). `inspectHarnessArchive` accepted the malformed path and returned `SKILL.md`.
- **SRC-5 confirmed:** a ZIP containing regular file `a` and explicit directory `a/b/` was accepted, with output file `a`.

## Fix-delta review: snapshot d10a80df-57d8-543b-bca7-74432f842de2

Reviewed the fixed 44-file snapshot applied to the same base `8b7f5ddd` in `/tmp/cloudru-manus-s2-review`, including new production code and actual test assertions. **Scoped verdict: CHANGES REQUIRED — SRC-7 and the remaining portion of SRC-6.** This verdict supersedes the original source-code finding statuses; historical reproductions above refer only to the original snapshot. Test outcomes and live acceptance remain root-owned.

| Finding | Static fix-review status |
| --- | --- |
| SRC-1 | Code corrected: lookup returns an address array when `options.all` is true. A new local TLS fixture calls the real connector with a trusted fixture CA and checks body, Host and SNI without disabling TLS validation. Await root's execution evidence. |
| SRC-2 | Code corrected: yauzl now uses `strictFileNames: true`; the new test mutates both raw ZIP filenames and requires refusal. |
| SRC-3 | Code corrected: candidate choices retain validated commit IDs and the archive uses the selected ID without resolving its floating ref again. New moving-ref test would fail the original implementation. |
| SRC-4 | Code corrected: links exceeding the bounded four-prefix ambiguity search are refused before outbound requests. A new test checks both refusal and zero requests. |
| SRC-5 | Code corrected: explicit directory types are retained for ancestor checks, in either order, and mode/trailing-slash disagreements are refused. New tests cover file/empty-directory conflicts and case aliases. |
| SRC-6 | Partially corrected: real TLS/Host/SNI, deterministic mandatory CRC corruption, symlink, lying expanded size, oversize archive/file/entries/expanded total, rebind, shared deadline and throttling fixtures added. Remaining explicit S2 evidence below is absent. |
| Original classifier question | Partly resolved: JSON/YAML references now require preparation, and a bounded descriptive frontmatter subset is inspected. The new inspection has an encoding-variant bypass, SRC-7. |

### SRC-7 — HIGH: ordinary CRLF/BOM encoding changes native metadata eligibility

`apps/api/src/services/harness-archive.ts:30-38,59` recognizes native frontmatter only when raw decoded bytes begin exactly with `---\n`. The very same `SKILL.md` declaration `---\nname: demo\nrequires:\n - python\n---\n# Demo` is refused as preparation-required under the new test, but CRLF line endings (`---\r\n...`) or a leading UTF-8 BOM skip the metadata check entirely and reach passive eligibility. These are ordinary valid UTF-8 text representations and are accepted by `assertText`; the unknown dependency declaration has not disappeared. A source that requires preparation can therefore become runnable merely by changing its text encoding convention. This violates the classifier's chosen positive-subset/dependency contract; it is not an assertion that Markdown should sandbox the agent.

Fix direction: inspect a normalized text view supporting the declared newline/BOM conventions while retaining original bytes/digest; reject unrecognized native metadata forms conservatively and cover LF, CRLF and BOM variants with equivalent eligibility tests.

### Remaining SRC-6 — HIGH: streaming abort and aggregate-budget boundary evidence

`apps/api/src/__tests__/harness-source.test.ts:117-138` sends a seven-byte chunked success response to the production connector. It establishes socket behavior, but does not exercise exceeding the actual streamed byte limit or verify upstream socket termination on timeout/oversize. The deadline test at lines 181-189 injects a connector that advances fake time and cannot establish abort of the production stream. The tests named “shared ... request ...” stop at six metadata responses or four redirects; neither reaches the eight-request boundary. No fixture combines metadata plus pinned archive bytes against the total 10 MiB budget. Archive limit tests at lines 94-104 only check over-limit cases, without corresponding accepted exact-boundary cases for 200 entries, 25 MiB expanded total and 256 KiB file size. These remain specifically required S2 checks, rather than newly invented requirements.

Fix direction: finish focused streamed-oversize/deadline-abort, eight-versus-nine request, metadata-plus-archive total, and accepted/refused exact-boundary fixtures. Keep the TLS fixture's real connector and test-only CA; do not weaken production DNS policy.

No new staging/digest regression was found in this delta. The new corrupt-bundle execution test checks that allocation is not reached. Source ownership and durable snapshot consistency remain the sibling reviewer's scope. No application edits or tests were performed by this reviewer.

## Final source/security review: dc073f256b33b5f1d819a66781c81b8690b54eaf

Inspected the actual clean checkout at this full SHA, against accepted base `8b7f5ddd`, including the final production changes and test bodies. **Scoped static-review verdict: GO — SRC-1 through SRC-7 are closed by code and the required regression assertions are present.** This supersedes the previous CHANGES REQUIRED verdicts for the reviewed source/security scope. It does not declare tests passed, DB/UI review complete, or live CLI consumption accepted; those remain separately evidenced root gates.

Root confirmed the preceding snapshot's real HTTPS connector succeeded and independently reproduced its LF-versus-CRLF/BOM classification difference. Final closure below rests on the current source and tests, not those prior-snapshot outcomes.

- **SRC-7 closed:** `harness-archive.ts` normalizes only its inspection view by stripping a leading BOM and mapping CRLF/CR to LF before checking frontmatter. Retained bytes and digest calculation are unchanged. The source test contains explicit LF, CRLF and BOM native-dependency cases, each requiring `preparation_required`.
- **Remaining SRC-6 closed at static review:** the real TLS fixture now sends an unfinished oversized body and a delayed body through `connectPinnedHttps`; it requires typed size/timeout rejection and waits for the server-side socket close in both cases. It retains verified TLS, original Host/SNI and chunked/no-Content-Length behavior. Separate tests accept eight outbound calls, refuse the ninth before the connector, and accept exact metadata-plus-archive 10 MiB while rejecting one extra byte. Archive tests now accept exactly 25 MiB with each file exactly 256 KiB, and exactly 200 entries including directories, alongside over-limit refusal fixtures. Prior mandatory CRC and hostile ZIP tests remain present.
- **New connection delta checked:** `agent: false` gives each validated address a fresh socket and avoids global keep-alive/proxy-agent inheritance; only a fixture CA is copied from the optional test agent. The real TLS fixture explicitly connects the same original host first to one pinned address and then another, and checks both server-observed destinations. TLS certificate validation is retained.
- **New path delta checked:** `addDirectoryPaths` detects case/normalization aliases across explicit and implicit directories; the tests cover both archive and canonical-source paths. File/directory collision rejection and raw-backslash refusal remain in place.
- **New Git delta checked:** full commit URLs use their validated full identity directly and permit deep subdirectories; ordinary branch/tree URLs examine all prefixes up to seven and reserve the eighth request for content. Longer unresolved cases are refused. This broadens supported URLs without restoring partial-search guessing or floating-ref re-resolution. Tests cover the deep pinned and ordinary branch cases.

No new source-security or staging/digest correctness defect was found in this final delta. The classifier remains a restricted instruction-source bridge, not certification against arbitrary behavior from trusted instructions. No application edits, test execution, network calls or live sandbox work were performed by this reviewer.

## Portable TLS-test follow-up: 9b552cf6677829e6ebd9e1e9c9885562022df695

Inspected the clean checkout and diff from `dc073f256b33b5f1d819a66781c81b8690b54eaf`. **Scoped source/security verdict remains GO.** The only source-security-scope change is `apps/api/src/__tests__/harness-source.test.ts`; production source transport, Git, archive/classifier, digest loading and staging code are unchanged. The two other changed files concern web UI and browser tests and remain the sibling reviewer's scope.

The TLS fixture now sends both requests to explicitly pinned `127.0.0.1` and asserts two positive/distinct server-observed client ports while still offering a keep-alive agent. Distinct remote ports establish distinct TCP connections, so the fresh-socket/no-agent-reuse regression check is retained without requiring the unavailable macOS `127.0.0.2` alias. It no longer tests two different destination IPs, but retains actual connection to the injected pinned loopback address under the original `api.github.com` URL, verified fixture-CA TLS, Host/SNI checks, chunked response, and both oversize/deadline upstream socket-close assertions. This is an adequate portable test of the unchanged connector contract, not a weakening into a mocked-connector assertion.

No tests were run by this reviewer; root owns execution results. No application files were edited.
