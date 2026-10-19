# Hermes N2 QA startup-only package V1

State: **GO=false** in the versioned example binding. This is an operator
startup-only executable, not an admission driver. It starts no service unless
an exact private 0600 binding with `go:true` set only after independent review,
a separately reviewed package-source digest set,
a private independent-review file/digest, and the explicit startup GO environment
are all supplied. No such binding or review is included in this checkout.

The command is `node scripts/qa/s5b-hermes-n2-next/startup-v1-check.mjs
/absolute/operator-private/binding.json`. Its external environment gates are
`S5B_HERMES_N2_STARTUP_V1_GO=1`,
`S5B_HERMES_N2_STARTUP_V1_BINDING_SHA256`, and
`S5B_HERMES_N2_STARTUP_V1_REVIEW_SHA256`. These are review/binding digests,
not credentials. See `startup-v1.example.json` for the exact input shape.
The example keeps `go:false` and is intentionally invalid until an independent
review authorizes a private `go:true` binding with reviewed files and source digests. CLI output contains fixed status metadata;
private configuration, DB URLs, key material, projections and raw logs stay
outside the checkout.

Before spawn, the command verifies the reviewed helper bytes, exact private
inputs, candidate Git commit/tree, selected source/module files, installed
dependencies, complete Next/API/workspace dist trees, BUILD_ID, qualified Hermes
descriptor with accepted SHA256 `b7846bf65df8756f0e9d4f58197cd9c7b455a83c690e9744716bd447507d64af`,
key-bound QA config, private nonblank key file, main health, free QA
ports, and two fresh QA/main READ ONLY safe projections. It durably writes a
unique intent and receipt before the first child. API receives only the private
QA config plus explicit production/dotenv routing; UI receives a four-variable
nonsecret allowlist. It captures each child handle/PID before the fallible group
read before any fallible receipt update, checks direct health/listener/cwd/group identity, then compares a new READ
ONLY projection to the exact policy-only overlay. A failed health check still
attempts the actual policy observation and identity-bound cleanup. UNKNOWN
remains UNKNOWN. The receipt never grants task readiness or admission.

The package deliberately performs no task POST, personal/preparation check,
E2B create/control GET, TinyFish/FM call, policy rollback or refund. It makes no
historical SID absence claim; the R8C-inclusive inventory has 28, while the old
r8 launcher had 27. The old launcher and its UI secret forwarding are unused.

The private r9 manifests are absent from this checkout. The structural
verifiers were tested with local synthetic trees and refusal mutations, while
compatibility with the exact operator-held manifest payloads and a real startup
remains unverified here. Independent source and concrete binding review must
check those payloads before setting the explicit GO gate.
