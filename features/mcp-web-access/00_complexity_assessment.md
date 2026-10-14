# S5a concrete routing
Task kind: feature
Tier: XL, 50 explicit source/test/build targets against integrated S4b74f3: guest MCP/SDK relay, host provider and durable budgets cross lifecycle/ownership boundaries. This is a small capability, not a new platform.
Status: NOT DISPATCHED. Final targets/names are in06_implementation_plan; current K1/K2 results are recorded in evidence/ and SOURCE-GATES.md, not inferred here. Code only Autopilot GPT-6 Sol; root credentials/live validation; independent Astra planning/review.
Existing root-accepted host-provider ADR and independent direction review govern. Basic relay and two REST operations have bounded prerequisite receipts, not app/all-runtime acceptance. No app code, keys or provider calls here.

| ID | Refusal |
| --- | --- |
| A1 | Guest cannot select another owner/task/session or arbitrary provider operation. |
| A2 | Duplicate/replayed/late relay request cannot spend again or revive cancelled task. |
| A3 | Concurrent tasks cannot overspend durable global/task budgets. |
| A4 | Search nested fetch/unknown fields cannot bypass URL and fetch budgets. |
| A5 | Timeout/local abort/partial body cannot become complete provider success. |
| A6 | Guest gets no provider key, new host HTTP gateway or public ingress. |
| A7 | Missing MCP/tool result cannot silently fall back to native/unbudgeted web. |
