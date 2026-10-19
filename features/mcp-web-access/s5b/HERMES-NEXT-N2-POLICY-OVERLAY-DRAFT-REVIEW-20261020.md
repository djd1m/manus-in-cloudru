# Independent policy-overlay draft review

2026-10-20. **GO for this exact data-only expected-state draft in further startup preparation. No policy application, startup or admission GO.** Reviewer performed local file/pure-data checks only, after dz recall; no DB, network, provider or service operation.

Private directory: `/tmp/manus-s5b-hermes-n2-qa-next-20261020`. Both reviewed files are regular, non-symlink, current-owner, mode0600.

| File | SHA256 |
|---|---|
| policy-overlay-manifest.json |43ff338eb1eb2e81180df967180816181ca3b78b0ab707399668f9dd4a6a86e2|
| expected-post-policy-projection.json |dab1489b77173250f5bc9621d9cad44c2f882b4972d08af4a08ca731b2854f41|

The manifest names the accepted refreshed stable22 projection at `/tmp/manus-s5b-hermes-stable22-refresh.S31szZ/safe-projection.json`; its actual SHA remains **b7565a247fadf1c99d9434e09958f3d9860fc7bcbce0b9874d713004bbf5132a**, 57,632 bytes. Independently re-derived expected stable serialization equals the proposed 57,645-byte output. Recursive comparison changes exactly `account.revision`, `account.searchCap`, and `account.fetchCap`: revision becomes `s5b-hermes-n2-one-20261020-v1`, caps become5/5 from4/4. All other projected values are unchanged, including spend4/4, 22 tasks, 5 checks, 8 receipts and no active/open work. The manifest correctly says `PREPARED_NOT_APPLIED`.

This is an expected poststate, not fresh evidence that the DB currently matches either state. A separately reviewed startup executable must freshly compare retained QA and main to the original accepted prestate before any policy-capable API start, bind this exact overlay/config, then compare actual poststate to the overlay and main to its unchanged reference. Unexpected policy/account/history/task/receipt changes stop the operation. Record any applied policy even if startup subsequently fails; do not refund/rebase/reset history or silently roll back an uncertain result.

The owner's new one-search/one-fetch authorization permits preparing this bounded transition; it does not make caps an adequate admission guard. Exactly one task POST, no retry, wrapper witness, authenticated UI downloads, source/asset/runtime identity, budget conservation and owned cleanup still require their separately reviewed executable/binding. See `HERMES-NEXT-QA-BUILD-SOURCE-CONFIG-REVIEW-20261020.md` for the remaining startup closure requirements.
