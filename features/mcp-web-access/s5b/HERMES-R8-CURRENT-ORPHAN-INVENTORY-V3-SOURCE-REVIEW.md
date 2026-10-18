# Independent exact inventory v3 source/scope review

2026-10-18. **Scoped SOURCE GO for one bounded current-visibility observation under the retained control credential. No execution GO or account-wide absence/admission acceptance.** No live E2B/API/DB/service/provider operation. Package/product untouched; dz recall consulted. V1/V2 history remains unchanged.

Verified source99f9106379ac5a809cd7037c5d3af29c413ef34153b15c3c5bcd661c22d34698; tests02043c311341fe5263ced887daa94a4074133da84ac7af47b9c32cccc8c57adc; closed bindingb259e2679ced5105caee53e7b99fd7d785f3add0a1acda9989514096afc9dab9; source manifest3e5d997e17cada512fefa34666268fb2f58279e75b5ef74e17f0457a7b253a0a. All manifest entries match actual files.

## Closed gaps and source behavior

The exact source uses only built-in modules, including node:util.parseEnv. After three GO flags, it requires the fixed QA config path and exact output path derived from its actual module directory. Binding correctly uses `/private/tmp/manus-s5b-hermes-r8-current-orphan-inventory-v3-20261018/receipt.json`, matching macOS Node canonical module location; /tmp is the known filesystem alias, not a second output target.

Existing output is refused by lstat before failed-receipt/config/key/network access, including dangling-link entries. QA config must be regular, non-symlink, current-owner0600 and at most64KiB; O_NOFOLLOW open plus fstat device/inode/type/owner/mode/size checks precede parse. The immutable r6 receipt hash/task identity is checked. Key remains in memory and is never printed/hashed/stored. Final output is exclusive wx/0600. This prevents sequential reuse after an output exists, not concurrent-invocation races; executor must invoke only one instance.

GET scope remains exact control origin http://127.0.0.1:4300 and /v2/sandboxes, startedAfter2026-10-18T13:55:12Z, running+paused,100rows/page, at most3pages,64KiB/page,3s/page and10s total. Manual redirects, exactURL/status200/JSON type, bounded streaming/decode, row window/state checks, finite tokens/repetition refusal, terminal token absence and post-await deadline checks remain intact. Any visible sandbox yields NO_GO_VISIBLE_SANDBOX regardless of owner fields. Errors produce sanitized classes, never raw response/key/SID/page token.

## Independent tests and limits

All10supplied tests pass. They exercise exact CLI GO-false refusal, copied exact source with network intercepted for existing output/wrong paths, private-file symlink/mode/owner negatives, pagination/cap/privacy, and delayed header/body rejection despite event-loop blocking. Static source order confirms private config is not read in the early refusal branches. Current exact output is absent and canonical binding path independently matches.

Reviewer additionally ran injected-fetch negatives for wrong origin before fetch, actual streaming body exceeding64KiB, malformed JSON, repeated pagination token and foreign final URL: all reject. These supplementary diagnostics are not modifications to the frozen test suite. No real key or network was used in tests.

Source explicitly preserves authenticatedE2BAccountIdentity=UNVERIFIED and historicalCreateHttpCount=UNKNOWN. Zero rows establish only visibility under this supplied retained credential/control endpoint for these states/window at that observation time. They do not independently authenticate an E2B account/team, prove historical zero creates, cover older/out-of-window/stopped resources or guarantee future absence. Do not infer account identity from the TinyFish ledger label.

## Required separate execution binding

Prepare and independently review a draft changing only go/reviewed/executionAuthorized totrue; retain exact origin/window/limits/config/output/failed receipt/task bindings and frozen source bytes. Preserve closed binding and manifest; verify source/draft hashes, private package ownership and output absence immediately before one invocation. Source-manifest's closed-binding hash remains historical lineage, not the new executed-binding digest. No source self-hash authorization gate exists, so exact executor-side source verification is required as part of that binding decision.

No concurrent invocation, repeat after unknown/partial result, output deletion or credential/path substitution. Main checks current private-file identity but cannot prove the key's stable historical value or authenticated account association. Bind separate retained credential/control provenance without exposing/hashing its secret if the later admission decision needs it. A scoped observation can be recorded with identity UNVERIFIED, but cannot alone satisfy an independently authenticated account-wide cleanup requirement.

Actual receipt must separately pass exact source/binding/hash/output scope/completeness/count review. Neither SOURCE GO nor a future CURRENT_VISIBLE_ABSENCE result authorizes a task, personal check, sandbox creation/kill or provider call. R8 startup/readiness/ledger and one-task admission remain separate gates.
