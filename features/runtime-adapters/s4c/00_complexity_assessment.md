# S4c routing

Tier: XL. One runtime slice touches shared contracts/authorization, native helper/config/parser, existing UI and more than30 code/test targets. Reuse parent ADR-002, no new system architecture. Autopilot Sol codes, Astra plans/reviews, root owns tests/operator/live. No dispatch until S5a accepted/published and current plan review.

| ID | Acid case |
| --- | --- |
| A1 | Foreign owner/stale generation/default race cannot authorize wrong runtime or secret. |
| A2 | Internal probe cannot leak through normal task/WS/artifact routes. |
| A3 | Cancellation/late create/unresolved cleanup preserves identity and admission. |
| A4 | Native intermediate finish/exit17/missing terminal cannot forge task success. |
| A5 | Selected source/recipe native root+references/cwd/env/PATH survives actual execution. |
| A6 | Protected config/env or unknown context refuses before FM without banning trusted recipe code. |
| A7 | OpenCode never receives S5a web capability or silently switches runtime/provider. |
| A8 | Shared changes preserve Claude/Codex/web behavior and old task history. |
