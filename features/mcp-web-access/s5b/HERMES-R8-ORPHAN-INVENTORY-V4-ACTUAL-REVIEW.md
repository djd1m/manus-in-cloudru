# Independent actual V4 current-visibility review

2026-10-18. **Scoped actual-result GO for this exact current-visibility observation. No task/admission GO.** No new network/DB/task operation by reviewer. dz recall consulted.

Private receipt `/private/tmp/manus-s5b-hermes-r8-current-orphan-inventory-v4-20261018/receipt.json` SHA **fada12ecf33de8a26a38d4ecd33ef399b08d9f9777517b6d81771af6b78c5e11**,672bytes, regular/non-symlink/current-owner0600 under0700root, independently verified. Executed source15c9421d6996f269c28a69dfbe63440c30b8764d0ddc4bec6c0b958075d84b7b and bindingecb08eca3334546f0a362f723588abc1f27e13039954b50df74dcfefbbdcc104 match exact reviewed identities; immutable r6 failure receiptf228bc… matches.

Receipt strict observed shape: version4, scope retained-qa-current-running-paused, decision CURRENT_VISIBLE_ABSENCE, count0, pages1, completePage=true, states running/paused, startedAfter2026-10-18T13:55:12Z. Source hashes agree with actual files. No raw response, SID, token, account label, key or prompt is stored. authenticatedE2BAccountIdentity=UNVERIFIED and historicalCreateHttpCount=UNKNOWN remain explicit.

Source constructs exactly GET http://127.0.0.1:4300/v2/sandboxes?state=running,paused&startedAfter=2026-10-18T13%3A55%3A12.000Z&limit=100. Its accepted result requires exactURL/nonredirect200/JSON, bounded body and post-await deadline, one array page and terminal pagination-token absence; a token would fail PAGE_CAP without another GET. These properties are accepted as exact-source-bound execution evidence, not separately retained raw headers/body or a new reviewer remote observation.

ObservedAt **2026-10-18T15:02:57.043Z**. Independent local review at15:03:21.618Z found age24.575s. Under the proposed300s freshness rule, it expires at **2026-10-18T15:07:57.043Z**; the eventual admission gate must recheck age against actual current time, including no future timestamp. This note does not extend validity. If age reaches300s, stop; no refresh GET is authorized here.

Zero rows prove only no running/paused sandbox from this window visible under the retained credential/control context at observation. They do not authenticate E2B account/team, prove historical zero creates, cover out-of-window/stopped resources or guarantee future absence. Preserve V3 failedHTTP400 history. Separate credential provenance, current startup/readiness/ledger and exact admission binding remain required before any task.
