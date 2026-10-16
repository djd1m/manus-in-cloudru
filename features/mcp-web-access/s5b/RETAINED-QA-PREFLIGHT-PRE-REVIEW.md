# Independent retained QA preflight/config review

**SCOPED GO for read-only observation and private config preparation only, conditional on fresh accepted source binding; no service-start/admission GO.** One reconciliation-coverage gap below must be closed before claiming startup is safe. No script, database query, model/provider call or service process was executed by this reviewer. Only this report was written; AGENTS/code-critic, runbook and memory recall applied.

The files changed before first review read. This report covers actual preflight.cjs SHA-256 `e26f06688f7cc9642faa103ebbc6ef4592003560c3e8587335364f1c1bc8a68c` and prepare-env.mjs `ae804a0340648136e0fbc544ff00c726a78e5fea1a20ccba7da59aae0adc53a2`, not the earlier ee215e/612570 hashes in the assignment. Current package/binding match actual bytes. Both flags false; candidateRoot/sourceCommit null, fail-closed.

## Concrete gap

**MEDIUM — incomplete web-receipt reconciliation coverage.** preflight queries webRequestReceipt only for s5a-qa-tinyfish-20261015 and computes open receipts from that subset. Actual apps/api/src/services/web-budget.ts reconcileWebRequests reads reserved/dispatched receipts across the entire QA schema, without account filter, then may settle stale task/generation rows. Another account's open receipt can therefore be invisible to this preflight and mutate during startup. Query schema-wide open receipts and require zero, or mirror the full mutating predicate. Preserve the account-specific two-receipt baseline separately. This does not make the current script a write operation; it limits the completeness of READY_FOR_PRIVATE_ENV_REVIEW as startup evidence.

Task selection matches current source: lifecycleVersion2 and active status OR pending/failed/unknown cleanup. Harness selection matches current terminal-status list plus pending/failed/unknown cleanup. Terminal cleanup failures are included. Current future candidate must still be bound and its exact startup predicates rechecked; this comparison used /tmp/cloudru-manus-s5b-combined-review source.

## Allowed read-only preflight scope

Prisma operations are select/find/count/aggregate plus one constant SELECT of migration names/checksums. No mutation, migration, reset, session creation or key decryption appears. FM projection contains model/generation/timestamp only; session query counts rows without selecting tokens. Task, receipt and personal-check projections omit prompts, ciphertext, nonce/tag and provider outcome payloads. Receipt is private0600; stdout contains counts/status, not migration contents or IDs. Main policy/spend is queried separately read-only.

Baseline requires same retained account/revision, caps1/1, two completed settled receipts and spent1/1, three tasks, one task owner with existing FM model and unexpired session, no selected cleanup candidates, and main policy100/100 with zero spend. It does not prove all old task IDs match an earlier historical list; it records a new structural baseline for later comparison. Hashing this deliberately restricted baseline would not hash secret tokens or ciphertext, because none are selected; no public hash export is implemented here.

Ports4234/3234 are checked for current listeners with lsof; no process is killed. That proves point-in-time absence, not future exclusive ownership. The script does not prove no other process owns the retained schema, nor compare candidate migration files to the observed migration history. Those remain explicit runbook gates before startup. Config preparation does not satisfy them implicitly.

## Private config preparation

A second GO and matching recent preflight are required. It rereads retained env in memory, preserves old crypto/session/E2B values and provider-key-file path, checks retained schema/account/revision/caps and protected key-file mode, and rejects an inline TinyFish key. It does not read/decrypt the owner FM key or serialize database ciphertext. New qa.env is exclusive-create0600; old env/main config are not written. No dotenv source or original S5a registration helper is executed.

It selects existing main Claude/Codex/OpenCode descriptors and the independently qualified isolated Hermes asset, checks helper expectation and Hermes qualification, and writes only proposed ports/origins, current assets, TLS verification and caps4/4 over the retained env. The asset hash must remain b7846bf65df8756f0e9d4f58197cd9c7b455a83c690e9744716bd447507d64af. No database account is updated by this script; later API startup policy sync would be the deliberate allocation mutation under separate review. Existing spending is not reset and no new identity is created.

The scripts do not themselves implement admissions ceilings, browser/session restoration, causal native evidence or provider-budget conservation. Package ceilings are future-driver requirements. Actual env effectiveness, same crypto/account context, network/CA/proxy settings, fresh port/schema ownership and unchanged old rows require root's pre-start/after-start checks. No source-gate or FM/UI acceptance is inferred from this operational review.
