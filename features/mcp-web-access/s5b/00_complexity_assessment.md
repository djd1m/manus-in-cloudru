# S5b complexity assessment

Task kind: feature

## Scope and baseline

PLANNED, 2026-10-16. Managed TinyFish search/fetch for Codex, OpenCode and Hermes, reusing accepted Claude S5a. Published upstream base: `ea8ae4a6df2ab139930bd59d57f19ad24b6726a0`; equivalent local `5d14696403f19adad2820c5e1807c4a735d81d4e`; tree `67aa983ab0e7b29b254d8989bc39e5d9c5454b93`. Root must bind the later planning-only seed before Autopilot admission. No implementation or acceptance is claimed.

## Scoring

| Dimension | Score | Reason |
| --- | ---: | --- |
| Files | 3 | About 28 product/test targets plus conditional packaging; reassess if scope exceeds 30 |
| Domains | 3 | Existing task admission, sandbox runtime integration, web capability/accounting |
| Integrations | 3 | Three native MCP clients, one existing provider/transport; boundary overlap at 3 resolved by no new infrastructure |
| Breaking changes | 2 | Additive snapshot capability and availability behavior; historical snapshots remain readable |
| Data models | 1 | No new DB models or migrations |
| Cross-cutting | 4 | Authority, bounded lifecycle/errors, secret isolation and native configuration validation |
| Total | 16 | L; XL dimension independently requires at least L |

## Active steps and gates

Tier L: 0 → 1 → (2,3) → 3.5 → (4,5) → 6 → 7 → 8 → 9. Reference AQE mode: CLI installed, AQE MCP unavailable; no fleet initialization or semantic-memory call claimed. Owner's autonomous continuation covers tier selection. AGENTS overrides skill model defaults: planner/reviewer GPT-6 Astra, product coder corporate Autopilot GPT-6 Sol. Missing `.claude/shards/feature-adr.shard.md` is not invented governance. Read code-impl before planning.

Estimate: requirements/research 15 min, planning 30 min, coding 45 min, local QE 30 min; native qualification/acceptance duration is separately uncertain. These are estimates, not deadlines or spend authorization.

Durable recall executed against the absolute project path: 10 lexical candidates, 3 applied advisory patterns: reuse bound relay; preserve accounting through code changes; FM has no native search. Historical claims must be checked against current source/evidence. No new lesson stored by this planning pass.

Five independent QCSD reports now exist; eight core conditions are addressed by this author revision, with origin verification/convergence still pending. K1 names, K2 completeness, implementation, QE and fleet remain NOT RUN. Steps 4–5 contain the reviewed-design rework; Step 6 stays provisional until convergence. Canonical OpenSpec, central manifest and accepted evidence remain unchanged.

## Acid corpus

| ID | Refusal to prove |
| --- | --- |
| A1 | Runtime-validation/personal checks cannot receive a web binding or provider reservation |
| A2 | Unmanaged MCP or changed protected native config fails before FM dispatch |
| A3 | Stale owner/generation/policy/config identity cannot reserve or dispatch |
| A4 | Duplicate relay UUID cannot dispatch twice; fresh relay UUID (even same native JSON-RPC ID replay) cannot escape shared caps |
| A5 | Cancellation/relay loss prevents late result revival and cleans sandbox |
| A6 | Unqualified Hermes MCP image cannot advertise or launch managed web |
