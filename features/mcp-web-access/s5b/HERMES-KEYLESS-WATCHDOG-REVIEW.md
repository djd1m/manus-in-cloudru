# Independent exact-byte external watchdog review

2026-10-18, GPT-6 Astra. **SCOPED GO for root to bind and invoke this watchdog exactly once around the already reviewed keyless direct-CLI driver, with fresh receipts and the reviewed one-sandbox limits. No automatic full product F2, paid/app admission or native-release GO.** No watchdog, fake child, test, driver, service, E2B/model/provider or network operation was executed by this reviewer. Local source/hash/mode inspection only; this report is the sole write.

## Exact frozen identity

Root `/tmp/manus-s5b-hermes-fullcli-watchdog` independently observed0700; files0600. Actual hashes:

| File | SHA256 |
| --- | --- |
| watchdog.py | 0fe5b287653ef0eafa97e7553fef4ea3c67af81b7522dd5fd628d3a5970885c5 |
| test_watchdog.py | 46941dd2aa7f477a5fb40e41733163c9f757f3284dbbad98197e36eea7917b26 |
| package.json, GO-false state | df5ecf4c112955cde4d15cdb5dceaf7c79a4188da49e6fa1f4aa8a0f4aa1f636 |
| offline-tests.json | 85e8daea1fb56e7f92bf9aa953e27c3d9a31e1206e6fd0406dae90730cda1c88 |
| REVIEW.md | 30ab8c76a283c53952de9fb5a8e410abefa4d1927d342b3b00a4bc7cfbb161ce |

Fixed driver independently still hashes9f3cfc0551db4f745d70b124b10a5e9b090aebc399eb46f293c3f8ac21d98ddc; its package79d1b9afac94cec7d4b4d727222903a9a4286e21ac808d2ebe4fe222f45219ac, matching watchdog binding. Driver root now0700. Watchdog package.go=false, driver binding.go=false/externalWatchdogConfirmed=false, both live receipts absent. No source/resource-bound delta from the prior KCLI-1 correction was found.

## True external deadline and ownership

The watchdog is a separate Python parent, not a timer within the Node process. It records wall/monotonic start and175s absolute deadline before Popen/child setup; writes an exclusive-create0600 initial receipt; invokes only fixed `/opt/homebrew/bin/node` plus fixed driver path, with start_new_session=true, no shell, stdin/stdout/stderr DEVNULL and close_fds. There is one child creation and no retry path.

Normal wait expires at deadline−4s, approximately171s from wrapper start. It sends TERM only if the direct child is still live and os.getpgid(childPID)==childPID, waits at most2s, then KILL under the same ownership predicate and waits only remaining deadline. A reused/unowned PID/group is not blindly signaled. Unexpected wrapper failure likewise cannot kill an unowned identity. SIGINT/SIGTERM route through failure cleanup; interrupted/unknown creation remains explicitly UNKNOWN/readback-required rather than guessed cleanup.

The external175s bound includes Node imports/config/preflight, so it is stronger than driver's180s timer that starts later. It can intentionally preempt driver cleanup near its own deadline; this is why timed-out execution must remain UNKNOWN and require separate owned control-plane readback. GuestTTL120, driver work≤100s and cleanup reserve30 remain unchanged, with no CONNECT or resource replacement. Normal process scheduling/filesystem latency is not a hard real-time guarantee; no such stronger claim is needed for this bounded operational control.

This source permits root to make externalWatchdogConfirmed truthful **only for the actual invocation through this wrapper**. Do not flip that flag and call Node directly. Before invocation root enables watchdog package/env GO and driver binding GO/watchdog acknowledgement under the existing exact-source review; hash guards refuse changed watchdog/driver/package. No additional user permission flow is invented.

## Credentials, receipts and cleanup truth

Child environment is an explicit small allowlist: fixed PATH, actual user's HOME, TMPDIR/LANG, strict NODE_TLS_REJECT_UNAUTHORIZED=1 and exactly the diagnostic GO variable. No ambient credential/proxy/output stream is forwarded. Driver still loads only its pre-reviewed private operator control config in memory and supplies no real FM/TinyFish credential to guest/fake model. Wrapper itself performs no E2B request.

Atomic receipt writes are0600 under private root; no raw stdout/stderr/argv payload, token/key/env or provider content is persisted. Receipt contains own/child PIDs, deadline/timing, signals, exit code and safe driver-status enum. A driver cleanup404 value is explicitly `driverReceiptClaimedGet404`, not independent proof. readbackRequired remains true on every path, including normal child exit. Wrapper exit0 means child exit0/no watchdog timeout; **it does not mean the diagnostic qualified**. Root must inspect driver acceptance status, both controls and actual independent owned GET404/readback before accepting evidence. Timeout/unknown or malformed/missing driver receipt cannot be relabeled success from TTL expectations.

Original sandbox resource remains owned by the driver receipt/late-handle mechanism. Watchdog killing Node cannot itself kill the remote sandbox; root must reconcile any recorded/late/unknown create outcome without a second create and retain failure evidence. Unknown cleanup blocks qualification and paid continuation.

## Offline test evidence and scope

Read test source and frozen reported receipt. Tests use fake local Python children only: fast exit7 records no timeout/signals; timed child establishes own session, is terminated and yields UNKNOWN timeout; unrelated separately owned test group remains running until test cleanup; file mode0600 asserted. Static checks bind fixed production path/minimal env/no shell and GO-false package. Receipt additionally reports GO-false launch refusal without a real driver. Reviewer did not execute or independently reproduce these tests; they do not prove E2B404 or native Hermes behavior. SIGKILL fallback is source-inspected, not claimed separately exercised by the supplied sleeping-child test.

## Final disposition

No concrete blocking finding in this exact watchdog scope. It satisfies the previously missing actual external-process design when root launches through it, while preserving unknown-outcome/readback limits. Root may perform the single reviewed keyless diagnostic after final binding/mode/hash checks; no automatic retry, extra sandbox, third CLI control or app admission.

Direct Hermes CLI remains a partial product F2 surface: run-agent.py is not executed. Retain HERMES-DIRECT-CLI-SOURCE-EQUIVALENCE-BRIDGE-PLAN.md limitations and independently review actual control/source/cleanup output before broader conclusions. Accepted3N1/Codex/OpenCodeN2 and paid provider allowance/history are untouched by this review.
