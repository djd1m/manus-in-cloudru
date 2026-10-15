# Same embedded Bun TLS comparison

One authorized pinned OpenCode sandbox, ordinary FM37.44.197.215/32 + DNS8.8.8.8/32 policy, TTL90s. Source seam was verified before execution in `EMBEDDED-BUN-TLS-SEAM.md`. `BUN_BE_BUN=1 opencode --version` and metadata eval both confirmed embedded Bun1.3.14; executable SHA-256 matched `77b2cfe4b97df6f15c3673b22100b9f79c711f25ecb9bf513bb82526b15d24fa`.

Both fresh processes used clean environment, empty owned HOME/cwd, `--no-install --use-system-ca`, NODE_TLS_REJECT_UNAUTHORIZED=1, and unauthenticated HEAD to exactly `https://foundation-models.api.cloud.ru/v1/models` with redirect:error and8s abort. DNS matched only approved37.44.197.215. Baseline returned HTTP404 in64ms. Comparison added only NODE_EXTRA_CA_CERTS pointing to the existing image `/etc/ssl/certs/ca-certificates.crt`, returning HTTP404 in53ms. Both exited0 with empty stderr. Existing CA hash was714d457d580922dbf1d0be8bd35ba236a842b50b0072ae791582a19adef772a5. No CA was copied/injected, no package installed, no auth/model request or endpoint redirect occurred.

Both results demonstrate strict TLS completion for this fixed endpoint in the actual embedded global-fetch runtime with the compiled application's source-known system-CA flag restored explicitly. They bypass OpenCode startup/provider SDK/config and the credentialed request. Therefore they do not identify the original certificate-error destination or prove that a personal check will succeed. They do not support a guessed CA injection repair.

Sandbox `ir8eywxr81xq971ho1ld7` killed and direct GET404 confirmed. Receipt `docs/evidence/s4c-embedded-tls-comparison.json`. Exactly two unauthenticated HEAD requests were attempted; no further sandbox/personal retry followed.
