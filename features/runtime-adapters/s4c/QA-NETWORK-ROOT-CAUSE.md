# QA egress root cause and recovery

Read-only factory observation of the actual QA API established `allowedOut: ["8.8.8.8/32"]` for the failing native OpenCode sandbox. Its credential, model, context, profile and launcher were correct. The partial private `.env.live-qa` omitted E2B_ALLOWED_OUT_CIDRS; `dotenv/config` then loaded that field from the isolated test `.env`, which intentionally allowed DNS only. The fallback in config.ts therefore never applied. Earlier direct diagnostic factories explicitly used the approved FM+DNS pair, explaining their different outcome.

This was an operator QA setup error. It is not attributed to Autopilot or a missing certificate, and no Jira product-defect comment is justified. Main Library configuration/services were outside this mistake's scope.

The private QA configuration now explicitly sets `37.44.197.215/32,8.8.8.8/32`, the already approved ordinary application policy. Fresh actual config readback confirmed both entries. Normal QA API was restarted without observation hooks. No TLS bypass, CA injection, image or security-group expansion was used.

In full application attempt5, the personal48 proof then passed and keyless selected-source/recipe preparation succeeded. This is the causal recovery evidence. The subsequent user task reached genuine selected SKILL read but exposed a separate working-directory/permission issue; it failed and was cleaned up, so S4c remains unaccepted.

Evidence: `s4c-observed-api-diagnostic.json`, `s4c-live-observed-personal-attempt4.json`, `s4c-live-full-attempt5.json`. All prior failed attempts remain retained with confirmed404 cleanup. Future QA setup must validate the effective parsed network policy at the actual factory consumer, rather than infer it from an incomplete environment file or defaults.
