# Completion: МанусРУ

## Deployment Plan

### Environments

| Env | Purpose | Platform Infra | Sandbox Infra |
|-----|---------|---------------|---------------|
| Local | Development | Docker Compose | E2B cloud (dev account) |
| Staging | Testing | 1 VPS (4 vCPU) | E2B cloud (staging) |
| Production | Live | 1 VPS (8 vCPU) | E2B cloud (production) |

### docker-compose.prod.yml (Platform Only)

```yaml
version: "3.8"
services:
  web:
    build: ./apps/web
    ports: ["3000:3000"]
    environment:
      - NODE_ENV=production
      - API_URL=http://api:4000
    restart: unless-stopped

  api:
    build: ./apps/api
    ports: ["4000:4000"]
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${DATABASE_URL}
      - REDIS_URL=${REDIS_URL}
      - E2B_API_KEY=${E2B_API_KEY}
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
      - BROWSER_USE_KEY=${BROWSER_USE_KEY}
    restart: unless-stopped

  worker:
    build: ./apps/worker
    environment:
      - REDIS_URL=${REDIS_URL}
      - E2B_API_KEY=${E2B_API_KEY}
    restart: unless-stopped

  postgres:
    image: postgres:16-alpine
    volumes: ["pgdata:/var/lib/postgresql/data"]
    environment:
      POSTGRES_DB: manusru
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    volumes: ["redisdata:/data"]
    command: redis-server --appendonly yes --maxmemory 1gb
    restart: unless-stopped

  minio:
    image: minio/minio
    volumes: ["miniodata:/data"]
    command: server /data --console-address ":9001"
    restart: unless-stopped

  prometheus:
    image: prom/prometheus
    volumes: ["./monitoring/prometheus.yml:/etc/prometheus/prometheus.yml"]
    restart: unless-stopped

  grafana:
    image: grafana/grafana
    volumes: ["grafanadata:/var/lib/grafana"]
    restart: unless-stopped

volumes:
  pgdata:
  redisdata:
  miniodata:
  grafanadata:
```

**NOTE:** No Docker socket mount. No sandbox containers on VPS. Sandboxes are in E2B cloud.

### E2B Template Build & Deploy

```bash
# Build custom sandbox template (one-time + on updates)
cd e2b-template
npx e2b template build --name manusru-agent --cpu 2 --memory 2048

# Verify template
npx e2b sandbox spawn manusru-agent -- echo "Template works"
```

### Initial Production Setup

```bash
# 1. VPS: Ubuntu 22.04, 8 vCPU, 32GB RAM
curl -fsSL https://get.docker.com | sh

# 2. Clone & configure
git clone git@github.com:team/manusru.git && cd manusru
cp .env.example .env.production
# Edit: DATABASE_URL, REDIS_URL, E2B_API_KEY, ANTHROPIC_API_KEY, etc.

# 3. Build & start platform
docker compose -f docker-compose.prod.yml up -d --build

# 4. Migrate DB
docker compose exec api npx prisma migrate deploy

# 5. SSL
certbot --nginx -d app.manusru.ru

# 6. Build E2B template
cd e2b-template && npx e2b template build --name manusru-agent

# 7. Smoke test
curl https://app.manusru.ru/api/health
```

---

## CI/CD Pipeline

```yaml
# .github/workflows/deploy.yml
name: Deploy
on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci && npm run lint && npm run typecheck && npm run test

  deploy-platform:
    needs: test
    steps:
      - name: Deploy to VPS
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.VPS_HOST }}
          key: ${{ secrets.VPS_SSH_KEY }}
          script: |
            cd /opt/manusru && git pull
            docker compose -f docker-compose.prod.yml up -d --build
            docker compose exec -T api npx prisma migrate deploy

  deploy-template:
    needs: test
    if: contains(github.event.head_commit.message, '[template]')
    steps:
      - name: Build E2B template
        run: cd e2b-template && npx e2b template build --name manusru-agent
        env:
          E2B_API_KEY: ${{ secrets.E2B_API_KEY }}
```

---

## Monitoring

### Key Metrics

| Metric | Alert |
|--------|-------|
| task_completion_rate | < 70% |
| sandbox_create_latency_ms | p99 > 2000 |
| event_bridge_latency_ms | p99 > 500 |
| api_error_rate | > 5% per 5min |
| e2b_cost_usd_daily | > $100 |
| anthropic_cost_usd_daily | > $200 |
| active_sandboxes | > 80% of plan limit |

### Alerting
- Telegram bot for critical alerts (API down, cost spike)
- Email for medium (disk usage, sandbox errors)
- Grafana dashboards: Platform, Agent Performance, Costs, User Activity

---

## Backup

| Data | Method | Frequency | Retention |
|------|--------|-----------|-----------|
| PostgreSQL | pg_dump → MinIO | 6 hours | 30 days |
| Redis | RDB snapshot | 1 hour | 7 days |
| MinIO (artifacts) | Already on persistent volume | - | Per plan |
| Config (.env) | Git | On change | Permanent |

---

## Rollback

```bash
# Platform rollback
git checkout v0.1.0
docker compose -f docker-compose.prod.yml up -d --build

# E2B template rollback
# Templates are versioned by E2B, use previous template ID
# Or rebuild from git tag:
git checkout v0.1.0 && cd e2b-template && npx e2b template build
```

---

## Handoff Checklists

### Development Team
- [ ] Repo access, dev environment setup (README)
- [ ] Docker Compose runs locally
- [ ] E2B API key (dev account)
- [ ] Anthropic API key
- [ ] E2B template builds and runs
- [ ] Test suite passes

### Operations Team
- [ ] VPS SSH access
- [ ] Monitoring dashboards configured
- [ ] Alerts set up (Telegram)
- [ ] Backup scripts installed
- [ ] SSL auto-renewal
- [ ] ЮKassa production credentials
- [ ] E2B production API key

---

## Launch Checklist

### Pre-Launch (T-7)
- [ ] All Phase 1 features working on staging
- [ ] E2B template tested (50+ task runs)
- [ ] Billing flow tested (ЮKassa sandbox → production)
- [ ] Security review (OWASP Top 10)
- [ ] ToS, Privacy Policy published
- [ ] Landing page ready

### Launch Day (T-0)
- [ ] Production deploy, smoke test
- [ ] Enable registration
- [ ] Announce on channels
- [ ] On-call engineer 24h

### Post-Launch (T+7)
- [ ] Review user feedback, fix critical bugs
- [ ] Analyze: completion rate, avg cost/task, NPS
- [ ] Plan Phase 2 priorities
