# /deploy — Deploy to Environment

## Argument
$ARGUMENTS — environment: "dev", "staging", "prod"

## Steps

### dev (local)
```bash
# Infrastructure (postgres, redis, minio)
docker compose up -d
# Database migrations
cd packages/db && DATABASE_URL="postgresql://manusru:manusru@localhost:5432/manusru" npx prisma migrate deploy && cd ../..
# Start API (background)
cd apps/api && npm run dev &
# Wait for API to be ready
sleep 5 && curl -sf http://localhost:4000/api/health > /dev/null && echo "✅ API: http://localhost:4000"
# Start Web (background)
cd apps/web && npm run dev &
sleep 5 && echo "✅ Web: http://localhost:3000"
```

### staging
```bash
# Проверки перед деплоем
npm run lint && npm run typecheck && npm run test:unit
# Deploy via SSH
ssh staging "cd /opt/manusru && git pull && docker compose -f docker-compose.prod.yml up -d --build"
ssh staging "cd /opt/manusru && docker compose exec -T api npx prisma migrate deploy"
echo "✅ Staging: https://staging.manusru.ru"
```

### prod
```bash
# Все проверки
npm run lint && npm run typecheck && npm run test
# Confirm
echo "⚠️ PRODUCTION deploy. Proceed? (y/n)"
# Deploy
ssh prod "cd /opt/manusru && git pull && docker compose -f docker-compose.prod.yml up -d --build"
ssh prod "cd /opt/manusru && docker compose exec -T api npx prisma migrate deploy"
# Smoke test
curl -f https://app.manusru.ru/api/health || echo "❌ Health check failed!"
# Tag release
git tag -a v$(date +%Y%m%d) -m "Production release"
git push origin --tags
echo "✅ Production: https://app.manusru.ru"
```
