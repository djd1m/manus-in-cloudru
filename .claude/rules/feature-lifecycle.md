# Feature Lifecycle Protocol

## Standard Flow
Every new feature follows this lifecycle:

```
1. PLAN     → /feature [name] или /plan [name]
2. VALIDATE → requirements-validator (INVEST ≥70, SMART ≥70)
3. IMPLEMENT → parallel Task tool, TDD approach
4. REVIEW   → @code-reviewer + brutal-honesty-review
5. MERGE    → squash to main, tag if release
```

## Documentation
Each feature creates:
```
docs/features/[name]/
├── spec.md          # Feature specification
├── pseudocode.md    # Algorithms
├── tasks.md         # Implementation tasks
└── tests.feature    # BDD scenarios (Gherkin)
```

## Validation Gate
- INVEST score < 50 → BLOCKED, return to PLAN
- INVEST score 50-69 → WARNING, proceed with caution
- INVEST score ≥ 70 → READY for implementation

## Review Gate
- CRITICAL issues from @code-reviewer → MUST FIX before merge
- WARNING issues → SHOULD FIX
- Test coverage < 70% → MUST add tests

## Skills Used
- `.claude/skills/sparc-prd-manual/` — feature planning
- `.claude/skills/explore/` — task exploration
- `.claude/skills/goap-research/` — research if needed
- `.claude/skills/problem-solver-enhanced/` — complex decisions
- `.claude/skills/requirements-validator/` — validation
- `.claude/skills/brutal-honesty-review/` — post-implementation review
