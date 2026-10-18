# Independent focused review: full20 archival collector r3

2026-10-18, Astra. **Scoped SOURCE GO. Actual DB/HTTP read still requires bound inputs and separate root execution decision; no startup/admission GO.** No live reads or product/package edits by reviewer.

Verified SHA256: package51fc22424ad33557753e020c14f7051e160bcf1cbf7b47850bc3b165e115302c; binding7d4a4f02549aacf949c761c2bf6bccd209e653d423b52e7b5049b56772dc686c; archive3bebca233c079ba70641896da24293b5d238d3c79fe5ad77fa6539bd1b32f949; db-target57f4611bdc66dc31aede922fe24aa7fa7254e4cf07d3eff8536c9bbfae328ebc; offline receipt96ea94a4eead10bb854f3e048e0941992a98704edfb3aa6450b83e9a2f5679fe.

Independently ran complete offline-check: exit0/PASS. Additional exact-helper URL matrix passed: main postgres/postgresql database manusru accepts omitted schema or explicit public only when expectedName/schema are pinned manusru/public; rejects empty/foreign/duplicate schema, wrong database/protocol and fragment. QA remains exact manusru_e2e with exactly one explicit s5a_liveqa_20261015 schema; absent/public/duplicate QA schema rejects. No private URL was read or printed in tests.

New helper is hash-checked against package and reviewed binding before require. archive.cjs replaces only the incompatible common URL validator with distinct QA/main calls. Collector, readonly-io, safe projection, historical evaluator and two-read helper are byte-identical to reviewed r2. Thus redirect-manual/exact response URL/post-await cutoff, bounded cap+1 SELECTs, RepeatableRead READ ONLY transactions,1500ms two-read equality, artifact-path/event-data/raw-snapshot exclusions and16+last4/20/5/6/spend3/3/main invariants remain unchanged and retested.

GO/sourceReview flagsfalse and archive/projection/receipt outputs absent. Expected control origin/asset/main target and review bindings remain prerequisites; this source compatibility fix must not rewrite private database URLs or mutate schemas. The resulting archive will prove observed-now stability only, not historical last-four byte continuity or API readiness. Actual archival result and independent review are still needed before startup conservation use.

No remaining blocker in this focused revision. Preserve prior revisions/history. Only this review note written; dz recall consulted.
