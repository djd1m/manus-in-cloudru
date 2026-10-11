# Git Workflow

## Commit Rules
- Commit after each logical change (not at end of session)
- Format: `type(scope): description`
- Max 50 chars for subject line
- Types: feat, fix, refactor, docs, test, chore
- Scopes: web, api, worker, sandbox, db, config, e2b-template

## Examples
```
feat(api): add task creation endpoint
feat(sandbox): implement E2B lifecycle manager
fix(web): fix WebSocket reconnection on disconnect
test(api): add billing webhook tests
refactor(sandbox): extract event normalizer
docs: update Architecture.md with E2B template
chore: update dependencies
```

## Branch Strategy
- `main` — production-ready
- `feat/xxx` — feature branches
- `fix/xxx` — bug fix branches
- Tag releases: `v0.1.0`, `v0.2.0`

## PR Discipline
- Use `@code-reviewer` before merge
- Squash commits on merge to main
- Delete branch after merge
