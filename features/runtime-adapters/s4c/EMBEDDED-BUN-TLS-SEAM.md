# Verified keyless embedded-runtime TLS seam — source evidence only

The seam is supported; it has NOT been executed by this reviewer. No sandbox, FM/TinyFish request, install, key or VM operation was performed. Only official public source/docs were read over HTTPS, following root's existing no-billing source-read authorization; no TinyFish provider operation was used.

## Primary evidence

- [Bun standalone executable documentation](https://bun.sh/docs/bundler/executables#act-as-the-bun-cli) documents BUN_BE_BUN=1 since Bun1.2.16: the compiled executable exposes the Bun CLI instead of running its bundled entrypoint. [Bun runtime reference](https://bun.sh/docs/runtime) documents --eval/-e, --no-install and --use-system-ca.
- Pinned OpenCode1.18.35 [root package](https://github.com/anomalyco/opencode/blob/53d1eabb61e21162157817bf677da0a4ad3332e3/package.json) selects Bun1.3.14. Its [build script](https://github.com/anomalyco/opencode/blob/53d1eabb61e21162157817bf677da0a4ad3332e3/packages/opencode/script/build.ts)172–180 compiles a standalone binary and bakes `--user-agent=opencode/<version>` and **`--use-system-ca`** into execArgv. Its native MCP implementation also deliberately sets BUN_BE_BUN when invoking opencode as a local runtime.
- Bun tag bun-v1.3.14 resolves `0d9b296af33f2b851fcbf4df3e9ec89751734ba4`. [cli.zig](https://github.com/oven-sh/bun/blob/0d9b296af33f2b851fcbf4df3e9ec89751734ba4/src/cli/cli.zig)556 places standalone graph loading AND its baked execArgv handling inside the branch skipped by BUN_BE_BUN. **Therefore bare eval without explicit --use-system-ca is not equivalent to the pinned app's intended trust mode.** Preserve that flag explicitly in the primary comparison.
- Pinned [root_certs.cpp](https://github.com/oven-sh/bun/blob/0d9b296af33f2b851fcbf4df3e9ec89751734ba4/packages/bun-usockets/src/crypto/root_certs.cpp)160 loads NODE_EXTRA_CA_CERTS;242 adds system certs when --use-system-ca or NODE_USE_SYSTEM_CA=1 is active. [Linux loader](https://github.com/oven-sh/bun/blob/0d9b296af33f2b851fcbf4df3e9ec89751734ba4/packages/bun-usockets/src/crypto/root_certs_linux.cpp)97 onward supports SSL_CERT_FILE/SSL_CERT_DIR and standard Linux bundles/directories. Extra certs are loaded once, so comparison must use separate processes with env set before startup, not mutate env after first fetch.

These are pinned source/build intentions. The actual guest embedded Bun version must first be read from the same binary; OpenCode --version alone is the application version and does not establish Bun.version. A different embedded version must be recorded and assessed, not silently treated as1.3.14.

## Exact supported invocation proposal for root

Use the existing observed OpenCode binary (resolve/record its actual path/hash as usual) in a fresh empty owned guest cwd/HOME with no autoload config/dotenv, no credentials/proxy, and approved existing FM network route. This launches no OpenCode session/model. Root owns sandbox/outer deadline/cleanup. First metadata only:

```sh
env -i PATH=/usr/local/bin:/usr/bin:/bin HOME="$DIAG_EMPTY_HOME" \
  BUN_BE_BUN=1 NODE_TLS_REJECT_UNAUTHORIZED=1 \
  /usr/local/bin/opencode --no-install --use-system-ca \
  --eval 'console.log(JSON.stringify({runtime:Bun.version,execPath:process.execPath}))'
```

Then the same embedded runtime with explicit source-equivalent system trust, one unauthenticated fixed-origin HEAD (manual redirect means no follow to another endpoint). JS has no imports or package install and prints no headers/body/key:

```sh
DIAG_JS='const hard=setTimeout(()=>process.exit(124),7000);(async()=>{const r=await fetch("https://foundation-models.api.cloud.ru/v1",{method:"HEAD",redirect:"manual",signal:AbortSignal.timeout(5000)});console.log(JSON.stringify({runtime:Bun.version,httpResponseObserved:true,status:r.status}));if(r.body)await r.body.cancel();})().catch(e=>{console.log(JSON.stringify({runtime:Bun.version,httpResponseObserved:false,errorName:String(e?.name??"unknown").slice(0,64),errorCode:String(e?.code??"unknown").slice(0,64),message:String(e?.message??"unknown").slice(0,160)}));process.exitCode=1;}).finally(()=>clearTimeout(hard));'
env -i PATH=/usr/local/bin:/usr/bin:/bin HOME="$DIAG_EMPTY_HOME" \
  BUN_BE_BUN=1 NODE_TLS_REJECT_UNAUTHORIZED=1 \
  /usr/local/bin/opencode --no-install --use-system-ca --eval "$DIAG_JS"
```

If root authorizes the comparison, repeat **once in a fresh process**, adding only `NODE_EXTRA_CA_CERTS=/etc/ssl/certs/ca-certificates.crt` before the executable, after verifying that existing image file is the system bundle and recording its hash. Keep --use-system-ca and all other inputs identical. This compares default source-equivalent trust with explicitly loading the already present approved system bundle; it neither copies a corporate build secret nor disables verification. No package/network-policy/image changes, no retries, no model endpoint POST or credential injection.

An HTTP401/403/404/405/redirect response still proves that strict TLS completed for this fixed hostname in this diagnostic; it is not model/auth acceptance. A HEAD failure must be classified from safe runtime error, not automatically called TLS failure. External command timeout should exceed the JS7s cleanup bound only by a small fixed margin; receipt must retain both outcomes and final sandbox404.

## Interpretation limits

This is the actual binary's global fetch runtime, with the pinned build's CA flag explicitly reproduced. It bypasses OpenCode application startup, provider SDK, auth/config plugins and model request body, so success does NOT identify the original UnknownError endpoint or prove the application request succeeds. Failure under default trust and success with the existing system bundle would support a narrow native CA-loading difference; it would not by itself authorize changing the app/image. Both passing would shift attention back to the original request/startup path rather than justify a guessed CA fix. No hard claim is made about immutable artifact/source parity from a version string.

Do not use rejectUnauthorized:false, NODE_TLS_REJECT_UNAUTHORIZED=0, hostname-check overrides, curl-k or an unaudited trust file. Do not add BUN_BE_BUN to the product launcher: that would intentionally bypass OpenCode itself. Research stops here; root decides whether to perform this one bounded same-runtime keyless comparison.
