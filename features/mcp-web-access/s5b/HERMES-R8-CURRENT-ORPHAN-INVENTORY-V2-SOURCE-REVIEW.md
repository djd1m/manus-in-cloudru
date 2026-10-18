# Independent current-orphan inventory v2 source/scope review

2026-10-18. **Scoped SOURCE GO for a read-only current-visibility observation under the retained control credential. No execution GO and no E2B-account-wide absence/admission acceptance.** No live inventory, DB or service operation by reviewer. V1 NO-GO remains history.

Root `/tmp/manus-s5b-hermes-r8-current-orphan-inventory-v2-20261018`. Independently verified inventory89b458e626015982f9499208d0c5df7ce2c0dd9890b49cdcf66b49dfdb99cd69; testsdb571c5a9b592c3a0def1adbddc096814f4274349cafc8d598a4bed555217c8c; closed binding5b5dca86fe5670cad7bb864f2fcc5bfcd28abeca3a18a9acf49cf88a2543404f; manifestf2de14a05eeb254e1dcc04f0579c5d1c6c52ff52b41d79d932fca695daccf1f1. All manifest entries match. Eight offline tests PASS, including intercepted exact CLI with local fixtures, closed-gate denial and late-header/body rejection after event-loop delay. Output receipt is absent.

## Fixed and retained controls

Built-in node:util.parseEnv replaces unresolvable dotenv. TinyFish account-label comparisons and whole API-log-derived hash are removed. Output explicitly says authenticatedE2BAccountIdentity=UNVERIFIED and historicalCreateHttpCount=UNKNOWN. Awaited header/body/decode results now receive explicit Date.now deadline checks, fixing v1's reproduced late-body acceptance. Timers abort pending requests as well.

Exact main path is GET-only /v2/sandboxes on http://127.0.0.1:4300 using the key held only in memory from retained QA config. Query startedAfter2026-10-18T13:55:12Z, running+paused, limit100, max3pages;3s/page,10s total,64KiB streaming body cap. It enforces200/manual redirects/exact final URL/JSON content type, array/row shape/window/state, token length/repetition and terminal token absence. Any visible row produces NO_GO_VISIBLE_SANDBOX. Errors are sanitized; no raw body/SID/page token/key/account label is persisted. Pinned SDK evidence reviewed in v1 supports this list path and pagination header.

The receipt is only current visibility under the supplied credential and control endpoint. Zero rows cannot independently identify the E2B account/team, prove historical zero creates, or rule out resources outside the requested window/states or created after observation. Source GO is valid for observing this bounded result; adoption as an admission prerequisite requires separate credential/control provenance and independent actual-result review. Do not relabel UNVERIFIED as authenticated account proof.

## Explicit execution-binding conditions and residual traps

Prepare a separate reviewed binding that changes only the three operation flags and corrects receiptPath to `/tmp/manus-s5b-hermes-r8-current-orphan-inventory-v2-20261018/receipt.json`. The frozen closed binding still names v1 there. This field is unused by the source, which writes ROOT/receipt.json; correction is required for truthful operator instructions and provenance, not to redirect execution.

Before invocation executor must verify exact source/binding hashes, exact fixed QA config and failed-receipt paths, current-owner regular non-symlink private config0600, immutable r6 receipt hash/task identity, expected control endpoint and absent v2 output. Main currently checks absolute paths but does not itself enforce owner/mode/nonlink or refuse an existing output before GET; final wx protects against overwrite only. These must be explicit independently reviewed executor/wrapper preflight conditions, or implemented in a new source revision if claiming code-enforced single-use/private-file gates. Do not claim v2 itself enforces them.

Keep separate E2B credential provenance without printing/hashing its value. If no such provenance can support the later admission decision, observation may still be recorded honestly but cannot satisfy that decision's expected-control-account prerequisite. Preserve zero mutation/provider/create scope and the exact limits/window. One invocation only; no retry after incomplete/unknown result or output collision, no credential substitution and no widening pagination/state/window to manufacture absence. Actual result review and the separate R8 task binding remain mandatory.
