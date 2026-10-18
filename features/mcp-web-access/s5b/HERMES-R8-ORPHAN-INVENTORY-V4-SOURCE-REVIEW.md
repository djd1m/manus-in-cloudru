# Independent exact inventory v4 source/scope review

2026-10-18. **Scoped SOURCE GO for one GET current-visibility observation. No execution or task/admission GO.** No network/DB/task/service operation by reviewer; package/product untouched. dz recall consulted. V3 failure remains a consumed failed observation, not an absence result.

Verified inventory15c9421d6996f269c28a69dfbe63440c30b8764d0ddc4bec6c0b958075d84b7b; tests9087656629f8ac00d06211d10c61aa9a5724ba35d489ba43196d58b23353642f; closed bindinge4696a191ba53cac07d27a9d084c6d0f085906b0ee0df8baf292cdd99e5ee835; manifest4afa26ab3fc84acbb988b235715c2cfe91549bfae116526ab7cc692653da9eb9. Every listed file hash matches; canonical private/tmp v4 output path matches actual module root and lstat output refusal confirms absence.

## Exact delta and verification

Compared v3→v4 source: new buildInventoryUrl emits one state=running,paused parameter with fixed encoded startedAfter and limit100; MAX_PAGES changes3→1; request/finalURL comparisons use that exact string; schema/version/output bindings become4. Other private-file, deadline, response, scope and privacy logic is unchanged.

Independent11/11offline tests PASS. The new test hashes both installed E2B SDK2.46.1 (98c64964…) and openapi-fetch serializer (ebea0cc2…), constructs the pinned form/explode:false final URL and compares byte-for-byte with v4, including a token containing reserved characters. Test proves one state parameter and exact serialization. Unlike v3 tests, this directly covers the missing query parity. Runtime does not load a mutable SDK for the request; its fixed encoder is the reviewed code.

Pagination-token response fails PAGE_CAP after exactly one fetch, with no second page. A complete nonempty page yields NO_GO_VISIBLE_SANDBOX irrespective of account fields. Retained tests verify early GO/output/wrong-path refusal before network, private file owner/mode/symlink rejection, exact CLI context, late headers/body rejection despite blocked timer, redirect/stale/wrong-state rejection and output identity privacy. No live request was used.

## Scope and unchanged protections

Fixed retained QA env path is read with owner0600/regular/nonlink/64KiB bounds plus O_NOFOLLOW/fstat identity; output path is exact and pre-existing output refuses before key/network access. Key is not printed, hashed or persisted. GET-only /v2/sandboxes on exact loopback4300 uses manual redirects, exact final URL/200/JSON, streamed64KiB body cap and explicit post-await deadline checks. Fixed window starts2026-10-18T13:55:12Z and states running+paused. Budget is one GET, at most100rows,3s page within10s total; terminal token absence is mandatory for completeness. No automatic pagination, retry, create, kill or provider call.

Zero rows can establish only current visibility under this retained credential/control/window/state scope. Preserve authenticatedE2BAccountIdentity=UNVERIFIED and historicalCreateHttpCount=UNKNOWN. This neither authenticates the full E2B account/team nor proves historic zero creates. Separate control/credential provenance and actual-result acceptance remain necessary for later use.

Root/Sol additionally report a bounded VM log at14:51:03.419Z showing a unique matching v3 repeated-state GET returningHTTP400. This narrows the previously unknown response status through operator-reported time/query correlation, not cryptographic request identity or independent reviewer log inspection. It supports the serializer repair but does not turn v3 into a successful inventory. The original actual-failure review remains immutable.

## Future exact one-read execution binding

Prepare a separate draft changing only go/reviewed/executionAuthorized=true. Preserve exact canonical v4 output, fixed QA config/failed receipt/task, origin/window, maxPages1 and limit100. Independently review draft SHA against the frozen source/manifest, verify private file/root modes, output absence and no concurrent invocation immediately before execution. The source cannot prevent two simultaneous authorized processes from both issuing a GET before final wx; executor must launch only one instance.

Do not reuse v3's execution authorization or claim receipt absence grants a retry. A separately reviewed v4 binding can authorize one new read-only observation. Any non200/redirect/late/malformed/oversized/out-of-scope/partial or transport result stops; existing RESPONSE_SCOPE remains deliberately coarse and no raw response should be exposed to diagnose it. Preserve sanitized actual failure rather than automatically rereading. A successful result needs separate exact receipt/source/binding/completeness/scope review. No task/startup/provider authorization follows from SOURCE GO.
