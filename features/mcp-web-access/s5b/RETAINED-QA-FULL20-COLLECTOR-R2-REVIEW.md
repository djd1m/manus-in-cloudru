# Independent exact-byte review: full20 archival collector r2

2026-10-18, Astra. **Scoped SOURCE GO; actual DB/network read remains gated by fresh input binding and separate root execution decision.** All three prior findings closed. No live DB/GET/E2B/service/provider action by reviewer.

Verified SHA256: package1eb2927bfa1ba16cdfac054c27217a538ea1be4ee85e1c78de8b2ba32e52ffe6; bindinga5495fc71d96a0fcb0a203a55ccc51151291a2907e37dbe6e99a8ff58b44ac52; collector64e67ff241484937c4769b689d7b9d51c2eb6b507b90bffcc631fa91f16d9fa4; readonly-io8a286223a0a5b16db721a43fe101faa131f8331be4f8732c66cae0628ab1c41f; offline receipt941f85e265a575a75ba2116e71fa6fd92b34fc710a71bc3a9805e3e527b13160.

Independently ran full offline-check: exit0/PASS. Additional exact-helper mocks independently rejected redirected foreign404,302, wrong-path404 and final404 at the90s cutoff; exact expected404 passed. An independent collector mock asserted query take/LIMIT bindings and returned2001 event rows; collector stopped with ProjectionReadSizeBound. No network/DB was used by these checks. dz recall consulted.

## Closure

ARCH-1: credentialed GET now sets redirect=manual; only exact original response URL/status404 with no redirected flag is accepted. A redirect is neither followed with the credential nor counted as absence. Main health reads likewise require exact response URL/manual redirects. P1 closed.

ARCH-2: both historical SID and main health paths check absolute deadlines after await before accepting status. A late final response fails rather than returning a successful total. P2 closed.

ARCH-3: every materializing Prisma list now has deterministic cap+1 take/order and scalar SQL has fixed LIMIT. Bounds: tasks/scalars65 with64 cap, checks17/16, receipts33/32, events2001/2000, artifacts101/100, settings9/8, migrations101/100; FM-presence SQL LIMIT2. Overflow rejects the snapshot, never accepts truncation. Existing statement/transaction timeouts remain. P2 closed.

## Preserved evidence/privacy scope

archive.cjs, safe-projection.cjs, archive-eval.cjs and two-read.cjs are byte-identical to reviewed initial revision; root is derived from __dirname. Artifact query remains only id/taskId/size/createdAt: no path/name/content. Event.data and full executionSnapshot never enter JS; static SQL returns approved identifiers only. FM encrypted-field presence is boolean SQL output, not ciphertext/nonce/tag bytes. Session count does not expose tokens; provider args/outcomes/raw payloads remain excluded.

Two observations1500ms apart retain separate QA/main RepeatableRead READ ONLY transactions and canonical byte/hash equality. Immutable historical16 and last-four ID/outcome binding,20/5/6/spend3/3/caps4/4, main account and quiescence/open0 checks remain. HistoricalLast4EventArtifactContinuityProven=false and actualRuntimeApiReadinessStillPending=true remain explicit. The collector creates a new observed-now baseline, not a retroactive immutable20-task history or live readiness result.

Fixed historical receipt origins and exact source/build/dependency hashes remain validated offline. Actual27-SID inventory/readback must still match fresh bound inputs and use only reviewed origin. Null reviewed hashes/control origin/asset/selector/main-target inputs and GO/sourceReview flags remain closed. Archive receipt/manifest/projection outputs are absent. No input may be silently rebased to observed mismatches or used to enable startup/admission.

No remaining blocker found in this revision's source scope. Only this review note written; product/package and accepted docs unchanged. Actual collected projection and historical/readback claims require independent review before use as startup conservation reference.
