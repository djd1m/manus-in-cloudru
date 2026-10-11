# Insights Capture Protocol

## When to Capture
- After solving a non-trivial bug (>15 min debug)
- When discovering undocumented behavior in E2B, Sandbox Agent SDK, ЮKassa, browser-use
- When finding an optimal pattern for a recurring task
- After integration issues with external services
- When a dependency has a gotcha (version pinning, config quirks)

## Before Debugging
**ALWAYS check docs/insights.md first** — the solution may already be documented.

## Format
Each insight entry in docs/insights.md:
```markdown
## [YYYY-MM-DD] Title

**Symptoms:** What was observed
**Diagnostic:** How we investigated
**Root Cause:** Why it happened
**Solution:** What we did
**Prevention:** How to avoid in future
**Tags:** #e2b #sandbox #billing #browser #deploy
```

## Auto-Commit
The Stop hook in .claude/settings.json auto-commits insights.md changes. No manual git add needed.

## Claude Behavior
After solving a complex debugging session, Claude should proactively suggest:
"Это был нетривиальный баг. Захватить инсайт? `/myinsights [название]`"
