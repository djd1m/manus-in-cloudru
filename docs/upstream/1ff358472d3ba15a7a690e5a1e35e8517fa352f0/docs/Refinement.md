# Refinement: МанусРУ

## Edge Cases

### Sandbox Edge Cases

| Case | Detection | Handling |
|------|-----------|---------|
| E2B sandbox fails to create | SDK error | Retry 3x, then queue task + notify user |
| Sandbox Agent SDK doesn't start | Health check timeout | Kill sandbox, recreate |
| Claude Code hangs (no events for 60s) | Event stream timeout | Send interrupt → wait 10s → kill sandbox |
| Claude Code stuck in loop | Same tool call 3x in a row | Inject "you appear stuck, try alternative approach" |
| Task exceeds timeout | Timer | Send interrupt, collect partial artifacts, report |
| E2B API unavailable | Connection error | Queue task, retry in 5 min, alert ops |
| Sandbox runs out of memory | E2B OOM event | Collect partial results, suggest smaller task |
| User sends message to finished task | Session ended | Return error "task already completed" |

### Agent Quality Edge Cases

| Case | Handling |
|------|---------|
| Claude produces empty result | Auto-retry once with "your output was empty, please try again" |
| Claude misunderstands task | User can send follow-up mid-task |
| Subagent returns bad data | Claude Code's built-in verification handles this |
| Browser automation blocked (CAPTCHA) | Claude detects and reports to user |
| Task requires login to website | Claude pauses, requests credentials from user |

### Billing Edge Cases

| Case | Handling |
|------|---------|
| Task started but fails immediately | Don't count against quota |
| Task interrupted by user | Count against quota (resources consumed) |
| ЮKassa payment fails | Retry webhook, don't downgrade for 48h |
| Plan downgrade mid-cycle | Keep current plan until period ends |

---

## Testing Strategy

### Test Pyramid

```
          ╱╲          E2E (10%): Full task flow with mock E2B
         ╱──╲
        ╱    ╲        Integration (30%): API + billing + event bridge
       ╱──────╲
      ╱        ╲      Unit (60%): Sandbox lifecycle, templates, billing logic
     ╱──────────╲
```

### Unit Tests (Vitest)

| Module | Key Tests |
|--------|-----------|
| Task Templates | Prompt generation, variable injection |
| Sandbox Lifecycle | Create/destroy flow, timeout handling, retry logic |
| Event Normalizer | All event types correctly normalized |
| Billing | Quota calculation, plan limits, overage protection |
| Auth | Session management, OAuth flow |

### Integration Tests

| Scenario | Components | Mock |
|----------|-----------|------|
| Task submission → sandbox creation | API → E2B SDK | E2B (recorded responses) |
| Event streaming | API → Sandbox Agent → WebSocket | Sandbox Agent (simulated events) |
| Billing flow | API → ЮKassa webhook | ЮKassa (test mode) |
| File upload → sandbox injection | API → MinIO → E2B | - |

### E2E Tests

| Scenario | Steps |
|----------|-------|
| New user journey | Register → submit task → view results |
| Upgrade plan | Login → billing → payment → verify quota |
| Real sandbox test | Submit "2+2=" → verify correct answer (smoke test) |

---

## Performance Optimization

### Sandbox Warm Pool
- Keep 2-3 pre-created sandboxes ready (pay for idle time, but <500ms start)
- Rotate pool: destroy idle after 5 min, replenish
- Benefit: user sees "task started" instantly

### Event Streaming Optimization
- Buffer events client-side (batch render every 100ms, not per event)
- Compress event payloads (screenshots as thumbnails until user expands)
- SSE → WebSocket bridge: single connection per user, multiplexed tasks

### Cost Optimization
- `CLAUDE_CODE_SUBAGENT_MODEL=claude-sonnet-4-5-20250929` — subagents on cheaper model
- Task complexity → model selection: simple tasks can use Sonnet for everything
- Prompt caching: CLAUDE.md system prompt is same across tasks → KV-cache reuse
- E2B pause: if user needs to think mid-task, pause sandbox (no compute cost)

---

## Security Hardening

### Sandbox
- E2B Firecracker = hardware-level isolation (KVM)
- `--dangerously-skip-permissions` safe inside Firecracker (can't escape)
- No host access, no cross-sandbox access
- Network: outbound HTTP/HTTPS only
- Timeout: hard limit per plan (10-60 min)
- Disk: limited by E2B template config

### Rate Limiting

| Endpoint | Limit |
|----------|-------|
| POST /api/tasks | 10/min per user |
| POST /api/auth/login | 5/5min per IP |
| POST /api/auth/register | 3/hour per IP |
| WS connections | 5 per user |
| File upload | 50MB max, allowed types only |

### Input Validation
- Task text: max 10,000 chars, sanitized
- File uploads: .csv, .xlsx, .pdf, .txt, .json, .zip, .png, .jpg only
- Filename sanitization: no path traversal
- Agent output sanitization: strip XSS before rendering

---

## Technical Debt Prevention

| Rule | Enforcement |
|------|------------|
| TypeScript strict mode | tsconfig.json strict: true |
| No `any` types | ESLint rule |
| API validation | Zod schemas on all endpoints |
| Test coverage > 70% | CI gate |
| Dependencies updated | Renovate monthly |
| E2B template pinned | Pin SDK + template version |
| Sandbox Agent SDK pinned | Pin version, thin abstraction layer |
