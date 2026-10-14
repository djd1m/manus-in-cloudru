# S5a independent root plan review

2026-10-15. Scoped plan GO for the concrete Claude-only vertical in
S5A-AUTOPILOT-BRIEF.md and 06_implementation_plan.md, against integrated product
74f3f1536807d46d9f6daa5d1a6d16acdb183986. The planner and this reviewer are
separate from the Autopilot Sol coder. Publication and S4b verification remain
dispatch prerequisites; this is not implementation or live acceptance.

The plan reuses the existing owned task, execution snapshot, sandbox lifecycle
and native event/artifact paths. Two focused accounting models and one host
provider adapter are sufficient for the finite pilot allocation. The maintained
guest MCP implementation exposes only search/fetch_content; provider credentials
remain on the host. Personal checks and unsupported runtime pairs cannot obtain
web access. Capability availability is distinct from FM readiness.

Reviewed the actual installed E2B CommandHandle API and implementation: output is
retained before callbacks; disconnect promptly sets the disconnected flag and
aborts reception. The brief explicitly covers early output before handle arrival,
late cleanup, bounded transport overshoot and tests of retained output. It does
not substitute callback parsing bounds for SDK memory bounds. Startup receipt
reconciliation is limited to proven stale/dead generations, so another active
worker's requests must not be invalidated. These are implementation verification
obligations, not claims already proved.

Source/name census uses the installed name-check core over actual workspace
sources because native CLI layout discovery returned NOT ESTABLISHED. Its
reproducible FREE result and limitations are explicitly recorded in SOURCE-GATES;
the failed native invocation is not relabelled PASS. Installed K2 returned PASS
after concrete ADR test targets were added. New implementation names still need
the same actual-source census and build verification.

No additional architecture or user approval is required. Do not enable S5a from
historical REST/relay probes alone: actual packaged MCP client/server, local
failure/DB/concurrency tests and Claude native search/fetch with a cited artifact
remain required. Preserve failed receipts and report Claude-only scope. The
service caps are not billing or no-overage guarantees.
