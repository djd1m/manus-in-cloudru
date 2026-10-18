# Independent focused review: pre-startup comparator r2

2026-10-18, Astra. **Scoped SOURCE GO; actual read-only comparison and any startup/admission remain separately gated.** No DB/HTTP/service/E2B/provider calls or product/package edits by reviewer.

Verified SHA256: package7fd99f76226feccac706d1d2476369dc03b6fdb61aa74845cc8e2534fa6a549c; bindingb587db8c62ea1fe37657044e821e93df0eff6b790c3a90aefdb224a805d51426; compared0cbd765f3110e8724c25bf30905cc4536f03b6982d793c16e37efc5255b52da; offline receipt1faecf9daf44bb57fd82f43132958da564cfd85f42d701206ea351525c42bbe7. Independently ran full offline-check and additional URL matrix: PASS.

COMP-1 CLOSED. Comparator imports archival r3 db-target only after exact archived package/dependency hashing. Main accepts default/explicit public only for pinned manusru and approved PostgreSQL protocols; duplicate/empty/foreign schema and wrong target fail. QA remains one explicit s5a_liveqa_20261015 schema on manusru_e2e. No private URL rewrite or schema mutation is needed.

Other comparison behavior is unchanged: exact future archive package, manifest/projection and separate independent actual-result review hashes must be supplied before reading current state. Root directory/file ownership/modes and safe byte limits are checked. Current safe projection must byte/hash-match the independently reviewed archive; no rebase or self-generated expected snapshot occurs. The archive manifest stays immutable pending-review output, with its actual acceptance supplied by the separate review binding; collector source review alone must not fill that role.

Clarification of transaction counts: this comparator takes **one fresh QA observation and one fresh main observation, two read-only transactions total**. It compares them to the archive established from two earlier QA/main rounds1500ms apart. It does not perform two fresh composite rounds itself; this matches its declared one-fresh-prestart-comparison design. Do not report otherwise.

Hash-bound archival r3 collector/projection/io preserve RepeatableRead READ ONLY, bounded cap+1 queries, no raw snapshot/event.data/artifact path/content, and no provider/session/credential payload reads. Current source/build/dependency identities, QA ports off/main health and exact bound historical SID404 use manual redirects, exact response URL and post-await deadlines. Actual API readiness after startup remains independently required.

Flags remainfalse, archiveRoot/manifest/projection/actual-review bindings are null and compare receipt absent. No actual baseline comparison has passed yet. After archive collection and independent actual review, bind exact inputs and obtain separate root read-only execution decision; successful comparison still does not authorize reconciling startup or paid admission.

No remaining blocking issue in the focused source delta. Only this note written; dz recall consulted.
