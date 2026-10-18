# R8 static prebinding draft independent review

2026-10-18. **Activation/integration NO-GO: frozen R8 admission helper cannot consume inventory v3.** Static hash mappings and startup bindings pass; draft remains safely closed. No source/binding activation, live operation or product/package edit. `dz recall` consulted.

Exact draft `/tmp/manus-s5b-hermes-r8-admission-prebinding-draft-20261018.json` SHA `bd15dd4f5f7adf1be1decb6d33c17fb3e5a0cdc0d333f87f1708d343a592d98a` independently reproduced. Frozen package remains `2cf202a16b440c9e79fae94bb3528e31a54393e4eb2d3554b387281bfe35d421`, original closed binding `2ca8cd61c67868fdb80961c1927f77e04375b86b1c79924ceac6efb99ac03e45`, driver `205d5bc0f94b625cc8acec4901c92cd33c155bc4698db88579c94e3c0b5044f5`.

## Safe static checks

Compared every top-level field against the closed base: exactly28 changed fields, no missing or added fields, no other nested delta. Twenty-two reviewed hashes match the corresponding frozen package entries: package bytes; script; admissions launcher; audit window; wrapper witness; audit copy; dependency tree; acceptance gate; owned-process identity; native result matcher; full20 read-only IO and DB target; startup binding; admitted identity; R8 Next build; full21 conservation and collector; safe projection; full21 evaluator; R8 history; R8 final conservation; current orphan helper.

The other six changes are actual startup PID62689/PID62710, receipt path/hash and independent review path/hash. Receipt SHA is `f00185b332c693f2c267f5103a4b31828e48f84a36fc3e4728f4f7a6d857e6e7`; actual review SHA is `c292b1ff4343df704a500f0b1bb2176175fb4948a64ad4815f8a1f18055e69dd`. Unmodified draft correctly rejects in startup loader because startupActualReviewGo=false. A clone changing only that flag in memory passes the exact loader and startup/full21 history comparison. This is local compatibility evidence, not process liveness or activation.

All12 operational/review/build flags remain false, newAdmissionsAuthorized=0 and liveOperationsPerformed=0. The five orphan receipt-path/hash, review-path/hash and executed-binding-hash fields remain null. Two inherited unused legacy fields also remain null: reviewedQaBuildTreeSha256 and reviewedHistoricalReceiptGateSha256. Neither is referenced by this R8 driver. Baseline, full21/r6 evidence, caps, product identity and existing F2 acceptance flags are unchanged.

## Blocking v3 incompatibility

The exact frozen `current-orphan-inventory.cjs` (`542d67931af15f8e97aa8db1d0dca612aba1abd6c990b3e304b87112a7818f2b`) hardcodes v1 source/binding/receipt paths, demands sourceBinding.version=1 and receipt.version=1, demands expectedAccountId equal the QA ledger label, and checks both sourceBinding.qaApiLogSha256 and receipt.sourceHashes.qaApiLog against the old binding field. Inventory v3 uses new paths, version3, no whole-log hash and explicit authenticated E2B account identity UNVERIFIED. TinyFish account labels do not authenticate an E2B account/team.

Reviewer reproduced CurrentOrphanInventorySourceChanged using a purely in-memory candidate with v3 paths; rejection occurs at path equality before reading any substituted evidence or making any network call. No v3 receipt was fabricated or consumed. Merely providing accepted v3 receipt hashes and flipping GO flags cannot resolve this source-level mismatch. Copying v3 evidence into v1 paths or relabeling it version1 is not an acceptable workaround.

A separately frozen and reviewed admission successor must consume the exact v3 contract, remove whole-log dependency, bind its precise credential/control visibility scope without asserting authenticated account-wide absence, and preserve historical create count UNKNOWN. Source/package/helper hashes and corresponding reviewed mappings must change together. The former R8 source GO remains scoped to its frozen v1 contract; it does not certify this new integration.

## Remaining future binding work

There is no valid final binding-only delta for this frozen R8 package. After a reviewed successor and separately accepted fresh v3 actual inventory exist, bind exact successor source/package/helper hashes, v3 source/executed-binding/receipt/review paths and hashes, preserving actual R8 startup/full21/build bindings. Set only the explicitly reviewed admission flags and newAdmissionsAuthorized=1; retain one new task, cumulative user ceiling15, zero personal/preparation, no retries, and success-only22tasks/5checks/8receipts/spend4+4. Current readiness/conservation/orphan freshness, owned processes and all actual N2 evidence gates remain required. This note grants none of those flags or execution authority.
