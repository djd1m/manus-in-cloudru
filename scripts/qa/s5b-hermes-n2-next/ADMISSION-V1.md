# Hermes N2 one-task admission v1 — CLOSED / GO=false

`admission-driver-v1.mjs` orders one reviewed admission: packaged source and
current process/build gates, two safe prestate and read-only readiness reads,
fresh known28 receipt, explicit current owned `Базовый` revision, exclusive
fsynced intent, one UI click/POST, unique owned-row reconciliation, same-task
witness and audit, terminal cleanup, native search/fetch evidence, authenticated
UI stages and byte-equal downloads, final conservation, and owned API/UI
shutdown. `operator-io-v1.mjs` supplies the bounded Prisma, Playwright,
source/process and owned-SID effect adapters; it takes target-checked clients,
the existing-SID connector and private operation inputs at construction. It
has no live CLI or checked-in GO binding. Offline tests cover ordering,
effect boundaries and refusals. Uncertain POST consumes the attempt and is
never retried; QA API remains available if the outcome or owned cleanup is
unknown. A private exclusive receipt retains the task/SID association,
fixed witness refusal classes, evidence digests, UI stages and observed
failure conservation. No shutdown is attempted before confirmed terminal
cleanup and direct owned 404.

The driver imports the current product `runtimeIdentityMatches` from the
SHA-bound built API module, then applies it to the owned completed personal
validation task snapshot, current model, asset/config and check authority.
The selected revision must belong to the current owner's undeleted `Базовый`
harness. The driver does not explicitly request `/settings` or
`/api/runtime-settings`, which may settle checks. Normal `/tasks` browser
navigation can issue route requests; the driver repeats safe projection and
readiness checks after navigation. The adapter composes MR17/MR18 read-only projections and
source/process verification. Its live behavior cannot be exercised against
private current state in this checkout.

The original product task deadline controls the `AuditWindow`; the current
reviewed operator setting is 300000 ms. Witness probing starts at the first
executing row with a known SID, has at most 12 attempts, and failure to capture
it is NO-GO. The supplied reference witness retains its argv, executable,
UID, PID/start, parent/session and two-second checks. The diagnostic copy adds
only six fixed refusal classes. The exact source, generator and paired offline
fixture are packaged under `witness/`. Their public SHA256 values are pinned
in `admission-v1.mjs` with the five reviewed CJS helpers. The complete
historical R8C driver is unavailable; its excerpts remain historical input,
not a verified live result.

`known28-v1.mjs` is a separate GO=false control readback phase. It validates
the exact sorted 28-ID union derived from hash-bound private source bytes,
startup receipt, manifest, helper, owned process
identities and fixed loopback origin, then writes an exclusive fsynced attempt
before its one bounded helper call. It records sanitized attempted/confirmed
counts. A successful receipt proves exact 404 only for those 28 known IDs in
that interval. The full private manifest/list, startup bytes and control key
are absent here; no live GET was issued.

The startup receipt SHA is
`099d75a268d4a3cfe87fa090a80b36fb10d8bb481238f743aaa5410da0f8e30b`;
the safe baseline SHA is
`dab1489b77173250f5bc9621d9cad44c2f882b4972d08af4a08ca731b2854f41`.
Neither SHA proves present readiness without the current read-only checks.
R8C's absent wrapper witness and incomplete UI acceptance remain UNKNOWN.
No credentials, session, prompt, SID list or private projection is stored in
this package. Live admission, provider spend, downloads, 404 and conservation
remain unobserved.

The package remains CLOSED. A separately reviewed private binding and entry
surface must pin the full executable closure before module import, load exact
private inputs, and classify any route-cache additions after task navigation.
No checked-in flag or synthetic fixture authorizes live admission.

Offline checks:

```sh
node --test scripts/qa/s5b-hermes-n2-next/*.test.mjs
python3 scripts/qa/s5b-hermes-n2-next/witness/test_offline.py
npm run docs:check
```
