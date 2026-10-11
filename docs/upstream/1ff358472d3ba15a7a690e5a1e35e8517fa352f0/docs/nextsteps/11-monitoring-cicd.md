# 11 — Monitoring & CI/CD

**Приоритет:** P3 — Low
**Команда:** `/plan monitoring`
**Сложность:** Medium (infrastructure, не код)

## 11A — Monitoring (Prometheus + Grafana)

### Что нужно

1. **Fastify metrics plugin** — `fastify-metrics` (Prometheus format)
   - HTTP request duration, count, status codes
   - Active WebSocket connections
   - Active sandboxes count

2. **Custom metrics**:
   - `manusru_tasks_total` (counter, labels: status, template)
   - `manusru_sandbox_duration_seconds` (histogram)
   - `manusru_active_sandboxes` (gauge)
   - `manusru_users_total` (gauge)

3. **Prometheus** — добавить в docker-compose:
   ```yaml
   prometheus:
     image: prom/prometheus:v2.53.0
     ports: ["9090:9090"]
     volumes:
       - ./monitoring/prometheus.yml:/etc/prometheus/prometheus.yml
   ```

4. **Grafana** — dashboard:
   ```yaml
   grafana:
     image: grafana/grafana:11.0.0
     ports: ["3001:3000"]
     volumes:
       - ./monitoring/grafana/dashboards:/etc/grafana/provisioning/dashboards
   ```

5. **Alert rules** — Prometheus alerting:
   - API error rate > 5%
   - Sandbox creation failures > 3/hour
   - API response time p95 > 2s

### Файлы

```
apps/api/src/plugins/metrics.ts            — NEW: Prometheus metrics
monitoring/prometheus.yml                   — NEW: Prometheus config
monitoring/grafana/dashboards/             — NEW: Grafana dashboards
docker-compose.yml                         — add prometheus, grafana
```

## 11B — CI/CD (GitHub Actions)

### Что нужно

1. **PR checks** — `.github/workflows/ci.yml`:
   ```yaml
   jobs:
     lint:     # ESLint
     typecheck: # tsc --noEmit for all packages
     test:     # vitest run for all packages
     build:    # next build, tsc
   ```

2. **Deploy** — `.github/workflows/deploy.yml`:
   - Trigger: push to main
   - Build Docker images
   - Push to registry
   - SSH deploy to VPS (docker-compose pull + up -d)

3. **E2B template build** — `.github/workflows/e2b-template.yml`:
   - Trigger: changes in e2b-template/
   - Build and push E2B template
   - Update template ID in config

### Файлы

```
.github/workflows/ci.yml                  — NEW
.github/workflows/deploy.yml              — NEW
.github/workflows/e2b-template.yml        — NEW
```

## 11C — Nginx + TLS

1. **nginx.conf** — reverse proxy для API + Web
2. **Let's Encrypt** — certbot auto-renewal
3. **docker-compose.prod.yml** — production overrides

### Файлы

```
nginx/nginx.conf                           — NEW
nginx/Dockerfile                           — NEW
docker-compose.prod.yml                    — NEW
```
