# Руководство администратора МанусРУ

**Версия:** 0.1.0
**Последнее обновление:** 2026-02-19
**Аудитория:** DevOps-инженеры, системные администраторы, технические руководители

---

## Содержание

1. [Обзор системы](#1-обзор-системы)
2. [Управление пользователями](#2-управление-пользователями)
3. [Управление задачами](#3-управление-задачами)
4. [Rate Limiting](#4-rate-limiting)
5. [Мониторинг и логи](#5-мониторинг-и-логи)
6. [Управление sandbox](#6-управление-sandbox)
7. [Безопасность](#7-безопасность)
8. [API для администрирования](#8-api-для-администрирования)
9. [Типичные проблемы и решения](#9-типичные-проблемы-и-решения)
10. [Масштабирование](#10-масштабирование)

---

## 1. Обзор системы

### Что такое МанусРУ

МанусРУ — платформа автономного AI-агента для русскоязычного рынка. Пользователь описывает задачу → Claude Code выполняет её в изолированном E2B sandbox → пользователь получает готовый результат (файлы, данные, отчёт, код).

**Ключевой принцип:** платформа НЕ является agent engine. Claude Code — это агент. Платформа управляет жизненным циклом: UI, биллинг, sandbox.

### Компоненты системы

```
┌──────────────────────────────────────────────────────────────┐
│                        VPS (RU регион)                       │
│                                                              │
│  ┌─────────┐    ┌─────────┐    ┌──────────┐    ┌─────────┐  │
│  │  web    │    │   api   │    │  worker  │    │ postgres │  │
│  │ :3000   │───▶│  :4000  │    │ (BullMQ) │    │  :5432   │  │
│  │ Next.js │    │Fastify 5│    │          │    │ pg 16    │  │
│  └─────────┘    └────┬────┘    └──────────┘    └─────────┘  │
│                      │                                       │
│                 ┌────┴────┐    ┌──────────┐    ┌─────────┐  │
│                 │  redis  │    │  minio   │    │prometheus│  │
│                 │  :6379  │    │  :9000   │    │  :9090   │  │
│                 └─────────┘    └──────────┘    └─────────┘  │
└──────────────────────────────────────────────────────────────┘
                         │
                         ▼
              ┌─────────────────────┐
              │    E2B Cloud        │
              │  Firecracker microVM│
              │  (один sandbox      │
              │   на одну задачу)   │
              └─────────────────────┘
```

| Компонент | Роль | Технология |
|-----------|------|------------|
| `web` | Фронтенд, UI | Next.js 15, Tailwind, shadcn/ui |
| `api` | REST API + WebSocket | Fastify 5, TypeScript, Zod |
| `worker` | Фоновые задачи | BullMQ 5, Redis |
| `postgres` | Основная БД | PostgreSQL 16 |
| `redis` | Очереди + кеш | Redis 7 |
| `minio` | Хранение артефактов | MinIO (S3-compatible) |
| `prometheus` + `grafana` | Мониторинг | Prometheus, Grafana |
| E2B Cloud | Изолированные sandbox | Firecracker microVM |

### Ключевые потоки данных

```
Создание задачи:
  POST /api/tasks
    → TaskRepository.create() → Prisma → PostgreSQL
    → executeTask() [non-blocking setImmediate]
      → SandboxManager.create() → E2B SDK → Firecracker VM
      → Claude Code CLI запускается внутри sandbox
      → события SSE → WebSocket → фронтенд

Стриминг событий:
  E2B sandbox → SSE → API bridge → WsManager → WebSocket → браузер

Сбор артефактов:
  /artifacts/ в sandbox → MinIO → ссылки на скачивание
```

---

## 2. Управление пользователями

### Модель пользователя

```sql
-- Просмотр всех пользователей с планами
SELECT
  id,
  email,
  name,
  plan,
  tasks_used_this_month,
  created_at
FROM "User"
ORDER BY created_at DESC;
```

Поле `plan` принимает одно из значений: `free`, `starter`, `pro`, `business`.

### Планы подписок

| План | Цена | Задач/мес | Параллельных | Таймаут sandbox | Модель |
|------|------|-----------|--------------|-----------------|--------|
| **Free** | 0 ₽ | 3/день | 1 | 10 мин | Sonnet |
| **Starter** | 990 ₽/мес | 100 | 2 | 20 мин | Sonnet |
| **Pro** | 2 990 ₽/мес | 500 | 5 | 30 мин | Opus + Sonnet |
| **Business** | 9 990 ₽/мес | 2 000 | 10 | 60 мин | Opus + Sonnet |

### Лимиты и квоты

```sql
-- Пользователи, исчерпавшие квоту в текущем месяце
SELECT
  u.email,
  u.plan,
  u.tasks_used_this_month,
  CASE u.plan
    WHEN 'free'     THEN 90   -- 3/день * 30 дней (приблизительно)
    WHEN 'starter'  THEN 100
    WHEN 'pro'      THEN 500
    WHEN 'business' THEN 2000
  END AS monthly_limit
FROM "User" u
WHERE u.tasks_used_this_month >= CASE u.plan
  WHEN 'free'     THEN 90
  WHEN 'starter'  THEN 100
  WHEN 'pro'      THEN 500
  WHEN 'business' THEN 2000
END;

-- Сброс счётчика задач (выполняется автоматически 1-го числа)
UPDATE "User" SET tasks_used_this_month = 0;

-- Ручное изменение плана пользователя
UPDATE "User"
SET plan = 'pro'
WHERE email = 'user@example.com';
```

### Регистрация и аутентификация

Регистрация выполняется через `POST /api/auth/register`. При создании пользователь получает план `free` по умолчанию (задаётся дефолтным значением в схеме Prisma).

Пароли хранятся в формате Argon2id (PHC-строка) с параметрами:
- `memoryCost`: 19 456 KiB
- `timeCost`: 2 итерации
- `outputLen`: 32 байта
- `parallelism`: 1

Сессии управляются через Lucia Auth 3. Сессии хранятся в PostgreSQL, идентификатор передаётся через HTTP-only cookie.

```sql
-- Просмотр активных сессий пользователя
SELECT s.id, s.user_id, s.expires_at
FROM "Session" s
JOIN "User" u ON u.id = s.user_id
WHERE u.email = 'user@example.com';

-- Принудительное завершение всех сессий пользователя (разлогин)
DELETE FROM "Session"
WHERE user_id = (SELECT id FROM "User" WHERE email = 'user@example.com');
```

### Удаление пользователя

```sql
-- ВНИМАНИЕ: каскадно удаляет все задачи и события
DELETE FROM "User" WHERE email = 'user@example.com';
```

Перед удалением убедитесь, что у пользователя нет активных задач:

```sql
SELECT COUNT(*) FROM "Task"
WHERE user_id = (SELECT id FROM "User" WHERE email = 'user@example.com')
  AND status IN ('pending', 'creating_sandbox', 'executing');
```

---

## 3. Управление задачами

### Жизненный цикл задачи

```
pending
  │
  ▼ (SandboxManager.create запущен)
creating_sandbox
  │
  ▼ (Claude Code CLI стартовал в sandbox)
executing
  │
  ├──▶ completed   (агент завершил работу успешно)
  ├──▶ failed      (ошибка: таймаут, E2B ошибка, crash агента)
  └──▶ interrupted (пользователь нажал "Остановить")
```

### Описание статусов

| Статус | Описание | Sandbox активен |
|--------|----------|-----------------|
| `pending` | Задача создана, ожидает запуска | Нет |
| `creating_sandbox` | Создаётся E2B sandbox | Нет (создаётся) |
| `executing` | Claude Code выполняет задачу | Да |
| `completed` | Задача завершена успешно | Нет (уничтожен) |
| `failed` | Ошибка выполнения | Нет (уничтожен) |
| `interrupted` | Прерван пользователем | Нет (уничтожен) |

### SQL-запросы для мониторинга задач

```sql
-- Распределение задач по статусам за последние 24 часа
SELECT
  status,
  COUNT(*) AS count,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) AS pct
FROM "Task"
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY status
ORDER BY count DESC;

-- Зависшие задачи (executing более 70 минут — максимальный таймаут Business плана)
SELECT
  t.id,
  t.status,
  t.created_at,
  EXTRACT(EPOCH FROM (NOW() - t.created_at)) / 60 AS age_minutes,
  u.email,
  u.plan
FROM "Task" t
JOIN "User" u ON u.id = t.user_id
WHERE t.status IN ('executing', 'creating_sandbox')
  AND t.created_at < NOW() - INTERVAL '70 minutes'
ORDER BY t.created_at;

-- Среднее время выполнения задач (только завершённые)
SELECT
  DATE_TRUNC('day', created_at) AS day,
  COUNT(*) AS total,
  ROUND(AVG(EXTRACT(EPOCH FROM (completed_at - created_at)) / 60), 1) AS avg_duration_min,
  ROUND(AVG(EXTRACT(EPOCH FROM (completed_at - created_at)) / 60)
        FILTER (WHERE status = 'completed'), 1) AS avg_success_min
FROM "Task"
WHERE completed_at IS NOT NULL
  AND created_at > NOW() - INTERVAL '7 days'
GROUP BY day
ORDER BY day DESC;

-- Процент успешных задач (task completion rate)
SELECT
  ROUND(
    COUNT(*) FILTER (WHERE status = 'completed') * 100.0 / NULLIF(COUNT(*), 0),
    1
  ) AS completion_rate_pct,
  COUNT(*) FILTER (WHERE status = 'completed') AS completed,
  COUNT(*) FILTER (WHERE status = 'failed') AS failed,
  COUNT(*) FILTER (WHERE status = 'interrupted') AS interrupted,
  COUNT(*) AS total
FROM "Task"
WHERE created_at > NOW() - INTERVAL '24 hours';

-- Топ ошибок за последние 7 дней
SELECT
  error,
  COUNT(*) AS occurrences
FROM "Task"
WHERE status = 'failed'
  AND error IS NOT NULL
  AND created_at > NOW() - INTERVAL '7 days'
GROUP BY error
ORDER BY occurrences DESC
LIMIT 20;

-- Буфер событий задачи (последние 20 событий)
SELECT
  sequence,
  type,
  data,
  created_at
FROM "TaskEvent"
WHERE task_id = 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'
ORDER BY sequence DESC
LIMIT 20;
```

### Принудительное завершение задачи

Если задача зависла в статусе `executing` и sandbox уже не отвечает:

```sql
-- 1. Обновить статус в БД
UPDATE "Task"
SET status = 'failed',
    completed_at = NOW(),
    error = 'Принудительно завершено администратором'
WHERE id = 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx';
```

После этого перейдите в E2B Dashboard и убедитесь, что соответствующий sandbox уничтожен вручную (если `sandbox_id` известен).

```sql
-- Получить sandbox_id зависшей задачи
SELECT sandbox_id, session_id FROM "Task"
WHERE id = 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx';
```

---

## 4. Rate Limiting

### Текущие настройки

Реализован in-memory rate limiter (скользящее окно) в `apps/api/src/middleware/rate-limiter.ts`.

| Лимитер | Окно | Максимум | Где применяется |
|---------|------|----------|-----------------|
| `rateLimiter` | 60 секунд | 10 запросов | `POST /api/tasks` (по IP) |
| `loginRateLimiter` | настраивается | настраивается | `POST /api/auth/login` (по IP) |

Значения по умолчанию для `loginRateLimiter` берутся из переменных среды:

```env
LOGIN_RATE_LIMIT_WINDOW_MS=300000   # 5 минут
LOGIN_RATE_LIMIT_MAX=5              # 5 попыток
```

### Как изменить лимиты

**Лимит задач (task rate limiter)** — задаётся в `apps/api/src/index.ts`:

```typescript
// Текущие значения
const rateLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 10 });

// Пример: 20 задач в минуту
const rateLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 20 });

// Пример: 10 задач в 5 минут
const rateLimiter = new RateLimiter({ windowMs: 300_000, maxRequests: 10 });
```

**Лимит логина** — задаётся через переменные среды (без перекомпиляции):

```env
LOGIN_RATE_LIMIT_WINDOW_MS=300000   # окно в мс (5 мин)
LOGIN_RATE_LIMIT_MAX=5              # максимум попыток
```

После изменения `.env` требуется перезапуск API-сервиса:

```bash
docker compose -f docker-compose.prod.yml restart api
```

### Поведение при превышении лимита

При превышении лимита API возвращает:
- HTTP `429 Too Many Requests`
- Заголовок `Retry-After: <секунды>`
- Тело:
  ```json
  {
    "statusCode": 429,
    "error": "RATE_LIMIT_EXCEEDED",
    "message": "Слишком много запросов. Повторите попытку через 42 сек.",
    "retryAfterMs": 42000
  }
  ```

### Ограничение текущей реализации

Текущий rate limiter — in-memory. При горизонтальном масштабировании (несколько инстансов API) каждый инстанс считает лимиты независимо. Для multi-instance деплоя необходимо заменить на Redis-based rate limiter (например, `@fastify/rate-limit` с Redis store).

---

## 5. Мониторинг и логи

### Pino — структурированные логи

API использует Pino (встроен в Fastify) с JSON-логами в production.

**Уровни логов:**

| Уровень | Когда | Пример |
|---------|-------|--------|
| `error` | Неустранимые ошибки | Падение sandbox, DB connection failed |
| `warn` | Потенциальные проблемы | Rate limit exceeded, login failed |
| `info` | Ключевые события | Task created, server started, task completed |
| `debug` | Отладочная информация | Только в development |

**Просмотр логов в production:**

```bash
# Все логи API (последние 100 строк)
docker compose -f docker-compose.prod.yml logs --tail=100 api

# Живой поток логов
docker compose -f docker-compose.prod.yml logs -f api

# Только ошибки
docker compose -f docker-compose.prod.yml logs api 2>&1 | grep '"level":50'

# Логи конкретной задачи (по taskId)
docker compose -f docker-compose.prod.yml logs api 2>&1 | \
  grep '"taskId":"xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"'

# Красивый вывод через pino-pretty (dev-инструмент, не ставить в prod)
docker compose -f docker-compose.prod.yml logs -f api | npx pino-pretty
```

**Структура типичного лога:**

```json
{
  "level": 30,
  "time": 1708340400000,
  "pid": 1,
  "hostname": "api-container",
  "taskId": "abc123",
  "userId": "def456",
  "template": "research",
  "msg": "Task created"
}
```

### Ключевые метрики для мониторинга

| Метрика | Порог алерта | Где смотреть |
|---------|-------------|--------------|
| `task_completion_rate` | < 70% | Grafana / SQL |
| `sandbox_create_latency_ms` (p99) | > 2 000 мс | Grafana |
| `event_bridge_latency_ms` (p99) | > 500 мс | Grafana |
| `api_error_rate` | > 5% за 5 мин | Grafana |
| `e2b_cost_usd_daily` | > $100 | E2B Dashboard |
| `anthropic_cost_usd_daily` | > $200 | Anthropic Console |
| `active_sandboxes` | > 80% от лимита | E2B Dashboard |
| API uptime | < 99.5% | Prometheus / UptimeRobot |

### Grafana дашборды

Доступны по адресу `http://<vps-ip>:3001` (или через nginx proxy).

Стандартные дашборды:
1. **Platform** — uptime, RPS, error rate, latency
2. **Agent Performance** — completion rate, avg duration, task types
3. **Costs** — E2B cost/день, Anthropic tokens/день, cost/task
4. **User Activity** — новые регистрации, активные пользователи, plan distribution

### Настройка алертов

Критические алерты отправляются в Telegram-бот. Настройка в `monitoring/prometheus.yml`:

```yaml
alerting:
  alertmanagers:
    - static_configs:
        - targets: ['alertmanager:9093']

rule_files:
  - 'alerts/*.yml'
```

Пример правила алерта:

```yaml
# monitoring/alerts/api.yml
groups:
  - name: api
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) / rate(http_requests_total[5m]) > 0.05
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "Высокий процент ошибок API ({{ $value | humanizePercentage }})"

      - alert: ApiDown
        expr: up{job="api"} == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "API недоступен"
```

### Проверка здоровья системы

```bash
# Health check API
curl -s https://app.manusru.ru/api/health | jq .
# Ожидаемый ответ:
# { "status": "ok", "uptime": 86400, "version": "0.1.0", "timestamp": "..." }

# Проверка PostgreSQL
docker compose -f docker-compose.prod.yml exec postgres \
  psql -U $DB_USER -d manusru -c "SELECT 1;"

# Проверка Redis
docker compose -f docker-compose.prod.yml exec redis redis-cli ping
# Ожидаемый ответ: PONG

# Проверка MinIO
curl -s http://localhost:9000/minio/health/live
# Ожидаемый ответ: HTTP 200
```

---

## 6. Управление Sandbox

### E2B Dashboard

Основной интерфейс управления sandbox: [https://e2b.dev/dashboard](https://e2b.dev/dashboard)

В дашборде доступно:
- Список активных sandbox (с ID, временем создания, потреблением CPU/RAM)
- История запусков и их длительность
- Биллинг по sandbox-времени
- Управление API-ключами
- Логи sandbox (stdout/stderr)

### Таймауты по планам

Таймаут передаётся при создании sandbox через E2B SDK:

```typescript
// В packages/sandbox/src/sandbox-manager.ts
const timeoutMs = getPlanTimeout(userPlan); // по умолчанию из конфига
await e2bFactory.create(templateId, { envs, timeoutMs });
```

| План | `timeoutMs` |
|------|-------------|
| Free | 600 000 (10 мин) |
| Starter | 1 200 000 (20 мин) |
| Pro | 1 800 000 (30 мин) |
| Business | 3 600 000 (60 мин) |

### Лимиты ресурсов E2B Template

Параметры шаблона задаются при сборке:

```bash
# Сборка шаблона с параметрами ресурсов
cd /opt/manusru/e2b-template
npx e2b template build \
  --name manusru-agent \
  --cpu 2 \
  --memory 2048

# Проверка списка доступных шаблонов
npx e2b template list
```

| Параметр | MVP | Рекомендации для Business |
|----------|-----|--------------------------|
| CPU | 2 vCPU | 4 vCPU |
| RAM | 2 048 МБ | 4 096 МБ |
| Disk | По умолчанию E2B | По умолчанию E2B |

### Принудительное уничтожение sandbox

Если sandbox завис (процесс E2B не завершился после таймаута):

```bash
# Получить список активных sandbox через E2B CLI
npx e2b sandbox list

# Уничтожить конкретный sandbox
npx e2b sandbox kill <sandbox-id>
```

Или через E2B REST API:

```bash
curl -X DELETE "https://api.e2b.dev/v1/sandboxes/<sandbox-id>" \
  -H "X-API-Key: $E2B_API_KEY"
```

### Обновление E2B Template

```bash
# 1. Внести изменения в e2b-template/
# 2. Собрать новую версию
cd /opt/manusru/e2b-template
npx e2b template build --name manusru-agent

# 3. Обновить TEMPLATE_ID в .env если изменился
E2B_TEMPLATE_ID=manusru-agent-v2

# 4. Перезапустить API
docker compose -f docker-compose.prod.yml restart api

# Откат к предыдущему шаблону (шаблоны версионируются E2B)
# Используйте предыдущий template ID или пересоберите из git-тега:
git checkout v0.1.0 && cd e2b-template && npx e2b template build
```

---

## 7. Безопасность

### Изоляция Sandbox

E2B использует Firecracker microVM (KVM) — аппаратная изоляция. Каждая задача запускается в отдельной виртуальной машине. Флаг `--dangerously-skip-permissions` в Claude Code безопасен внутри Firecracker.

Гарантии изоляции:
- Отдельное ядро Linux (Guest OS) для каждого sandbox
- Нет доступа к файловой системе хост-машины
- Нет доступа к сети VPS
- Автоматическое уничтожение VM после задачи

### CORS

Настройка CORS в `apps/api/src/index.ts`:

```typescript
await app.register(cors, {
  origin: config.CORS_ORIGINS,  // Из переменной CORS_ORIGINS
  credentials: true,
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
});
```

Переменная среды:

```env
# Разрешить только ваш домен
CORS_ORIGINS=https://app.manusru.ru

# Для staging (несколько доменов через запятую)
CORS_ORIGINS=https://staging.manusru.ru,https://app.manusru.ru
```

### Сессии (Lucia Auth)

- Сессии хранятся в PostgreSQL (таблица `Session`)
- Cookie: HTTP-only, Secure, SameSite=Lax
- Cookie подписывается секретом `SESSION_SECRET` (min 32 символа)
- Инвалидация сессии при logout: `lucia.invalidateSession(sessionId)`

```bash
# Генерация надёжного SESSION_SECRET
openssl rand -base64 32
```

### Валидация входных данных

Все эндпоинты валидируются через Zod:

| Поле | Ограничение |
|------|-------------|
| Текст задачи | max 10 000 символов |
| Email | Zod email format |
| Пароль | min 8 символов |
| Файлы | Расширения: `.csv .xlsx .pdf .txt .json .zip .png .jpg` |
| Размер файла | max 50 MB |

### Управление секретами

Все секреты хранятся исключительно в `.env.production`. Никогда не коммитить в Git.

```bash
# Обязательные переменные
DATABASE_URL=postgresql://user:pass@postgres:5432/manusru
REDIS_URL=redis://redis:6379
SESSION_SECRET=<min-32-chars-random>
E2B_API_KEY=<e2b-api-key>
ANTHROPIC_API_KEY=<sk-ant-...>
YUKASSA_SECRET=<yukassa-secret>
CORS_ORIGINS=https://app.manusru.ru

# Ротация API-ключей
# 1. Создать новый ключ в консоли провайдера
# 2. Обновить .env.production
# 3. Перезапустить сервисы: docker compose restart api worker
```

### Проверка безопасности (чеклист)

```bash
# 1. Убедиться, что .env не в git
git log --all --full-history -- .env*

# 2. Проверить открытые порты (наружу должны быть только 80/443)
ss -tlnp | grep -E ':(80|443|3000|4000|5432|6379)'

# 3. Проверить SSL-сертификат
openssl s_client -connect app.manusru.ru:443 -brief

# 4. Проверить заголовки безопасности
curl -sI https://app.manusru.ru | grep -iE 'strict-transport|x-frame|x-content'
```

---

## 8. API для администрирования

### Health Check

```bash
# Проверка работоспособности API
GET /api/health

# Пример запроса
curl -s https://app.manusru.ru/api/health

# Ожидаемый ответ
{
  "status": "ok",
  "uptime": 86400,
  "version": "0.1.0",
  "timestamp": "2026-02-19T12:00:00.000Z"
}
```

### Доступные эндпоинты API

| Метод | Путь | Описание | Auth |
|-------|------|----------|------|
| `GET` | `/api/health` | Статус API + uptime | Нет |
| `POST` | `/api/auth/register` | Регистрация | Нет |
| `POST` | `/api/auth/login` | Вход | Нет |
| `POST` | `/api/auth/logout` | Выход | Session |
| `GET` | `/api/auth/me` | Текущий пользователь | Session |
| `GET` | `/api/tasks` | Список задач пользователя | Session |
| `POST` | `/api/tasks` | Создать задачу | Session |
| `GET` | `/api/tasks/:id` | Детали задачи + события | Session |
| `DELETE` | `/api/tasks/:id` | Удалить задачу (не активную) | Session |
| `POST` | `/api/tasks/:id/interrupt` | Прервать задачу | Session |
| `POST` | `/api/tasks/:id/message` | Сообщение агенту (не реализовано) | Session |
| `WS` | `/api/tasks/:id/stream` | WebSocket стрим событий | Session |

### Полезные SQL-запросы для PostgreSQL

```sql
-- ---- ПОЛЬЗОВАТЕЛИ ----

-- Статистика по планам
SELECT plan, COUNT(*) AS users
FROM "User"
GROUP BY plan
ORDER BY users DESC;

-- Новые пользователи за 7 дней
SELECT DATE_TRUNC('day', created_at) AS day, COUNT(*) AS new_users
FROM "User"
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY day
ORDER BY day;

-- ---- ЗАДАЧИ ----

-- Общая статистика задач
SELECT
  COUNT(*) AS total,
  COUNT(*) FILTER (WHERE status = 'completed') AS completed,
  COUNT(*) FILTER (WHERE status = 'failed') AS failed,
  COUNT(*) FILTER (WHERE status = 'interrupted') AS interrupted,
  COUNT(*) FILTER (WHERE status IN ('pending', 'creating_sandbox', 'executing')) AS active,
  ROUND(AVG(EXTRACT(EPOCH FROM (completed_at - created_at)) / 60)
    FILTER (WHERE status = 'completed'), 1) AS avg_duration_min
FROM "Task"
WHERE created_at > NOW() - INTERVAL '24 hours';

-- Задачи по шаблонам (популярность)
SELECT
  COALESCE(template, 'custom') AS template,
  COUNT(*) AS count,
  COUNT(*) FILTER (WHERE status = 'completed') AS completed,
  ROUND(COUNT(*) FILTER (WHERE status = 'completed') * 100.0 / COUNT(*), 1) AS success_rate
FROM "Task"
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY template
ORDER BY count DESC;

-- Активные задачи прямо сейчас
SELECT
  t.id,
  t.status,
  t.created_at,
  ROUND(EXTRACT(EPOCH FROM (NOW() - t.created_at)) / 60) AS age_min,
  u.email,
  u.plan,
  LEFT(t.input_text, 80) AS task_preview
FROM "Task" t
JOIN "User" u ON u.id = t.user_id
WHERE t.status IN ('pending', 'creating_sandbox', 'executing')
ORDER BY t.created_at;

-- ---- СОБЫТИЯ ----

-- Количество событий по типам за 24 часа
SELECT
  te.type,
  COUNT(*) AS count
FROM "TaskEvent" te
JOIN "Task" t ON t.id = te.task_id
WHERE te.created_at > NOW() - INTERVAL '24 hours'
GROUP BY te.type
ORDER BY count DESC;

-- ---- ПРОИЗВОДИТЕЛЬНОСТЬ ----

-- Размер таблиц (для контроля роста)
SELECT
  relname AS table_name,
  pg_size_pretty(pg_total_relation_size(relid)) AS total_size,
  pg_size_pretty(pg_relation_size(relid)) AS table_size,
  pg_size_pretty(pg_indexes_size(relid)) AS index_size
FROM pg_catalog.pg_statio_user_tables
ORDER BY pg_total_relation_size(relid) DESC;

-- Медленные запросы (нужен pg_stat_statements)
SELECT
  query,
  calls,
  ROUND(mean_exec_time::numeric, 2) AS avg_ms,
  ROUND(total_exec_time::numeric, 2) AS total_ms
FROM pg_stat_statements
WHERE mean_exec_time > 100
ORDER BY mean_exec_time DESC
LIMIT 10;
```

### Операции с Docker Compose

```bash
# Статус всех сервисов
docker compose -f docker-compose.prod.yml ps

# Перезапуск одного сервиса
docker compose -f docker-compose.prod.yml restart api

# Просмотр ресурсов (CPU/RAM)
docker stats --no-stream

# Выполнить Prisma миграцию
docker compose -f docker-compose.prod.yml exec api npx prisma migrate deploy

# Открыть psql
docker compose -f docker-compose.prod.yml exec postgres \
  psql -U $DB_USER -d manusru

# Открыть redis-cli
docker compose -f docker-compose.prod.yml exec redis redis-cli

# Бэкап PostgreSQL вручную
docker compose -f docker-compose.prod.yml exec postgres \
  pg_dump -U $DB_USER manusru > backup_$(date +%Y%m%d_%H%M%S).sql
```

---

## 9. Типичные проблемы и решения

### Проблема: Задача зависла в статусе `creating_sandbox`

**Симптомы:** Задача более 5 минут находится в статусе `creating_sandbox`, пользователь не видит прогресса.

**Диагностика:**

```bash
# Смотреть логи API в момент зависания
docker compose -f docker-compose.prod.yml logs api 2>&1 | \
  grep -E '(creating_sandbox|SandboxError|E2B)'

# Проверить доступность E2B API
curl -s https://api.e2b.dev/v1/health -H "X-API-Key: $E2B_API_KEY"
```

**Причины и решения:**

| Причина | Решение |
|---------|---------|
| E2B API недоступен | Проверить [status.e2b.dev](https://status.e2b.dev), дождаться восстановления |
| Исчерпана квота E2B | Войти в E2B Dashboard, проверить лимиты, пополнить баланс |
| Истёк E2B_API_KEY | Сгенерировать новый ключ, обновить `.env`, перезапустить API |
| Сетевые проблемы VPS | Проверить `curl -v https://api.e2b.dev`, DNS, файрвол |

**Восстановление зависших задач:**

```sql
-- Перевести зависшие задачи в failed
UPDATE "Task"
SET status = 'failed',
    completed_at = NOW(),
    error = 'Sandbox creation timeout — принудительно завершено'
WHERE status = 'creating_sandbox'
  AND created_at < NOW() - INTERVAL '10 minutes';
```

---

### Проблема: Задача завершилась с ошибкой `SANDBOX_TIMEOUT`

**Симптомы:** Задача переходит в `failed` с ошибкой о таймауте.

**Диагностика:**

```sql
-- Посмотреть ошибки задач за последний час
SELECT id, error, created_at, completed_at,
       EXTRACT(EPOCH FROM (completed_at - created_at)) / 60 AS duration_min
FROM "Task"
WHERE status = 'failed'
  AND error LIKE '%timeout%'
  AND created_at > NOW() - INTERVAL '1 hour';
```

**Решения:**
- Если задача слишком сложная для текущего плана — предложить пользователю обновить план
- Увеличить таймауты в `packages/sandbox/src/sandbox-manager.ts`
- Разбить задачу на подзадачи

---

### Проблема: Исчерпана квота E2B (слишком много активных sandbox)

**Симптомы:** Все новые задачи падают с ошибкой создания sandbox. E2B Dashboard показывает 100% загрузку.

**Быстрые меры:**

```bash
# 1. Посмотреть активные sandbox через E2B CLI
npx e2b sandbox list

# 2. Уничтожить все sandbox старше 1 часа
npx e2b sandbox list --format json | \
  jq -r '.[] | select(.createdAt < (now - 3600) | todate) | .sandboxId' | \
  xargs -I{} npx e2b sandbox kill {}
```

**Долгосрочные меры:**
- Увеличить лимит concurrent sandboxes в E2B Dashboard (платный апгрейд)
- Ввести более строгий rate limiting для задач
- Настроить алерт при активных sandbox > 80% от лимита

---

### Проблема: PostgreSQL — нет подключений (connection pool exhausted)

**Симптомы:** API выдаёт 500 ошибки с `connection timeout` или `too many connections`.

**Диагностика:**

```sql
-- Текущие подключения к БД
SELECT count(*), state, wait_event_type, wait_event
FROM pg_stat_activity
WHERE datname = 'manusru'
GROUP BY state, wait_event_type, wait_event;

-- Максимальный пул подключений PostgreSQL
SHOW max_connections;
```

**Решения:**

```bash
# Добавить параметры пула в DATABASE_URL
DATABASE_URL="postgresql://user:pass@postgres:5432/manusru?connection_limit=20&pool_timeout=30"

# Или через Prisma datasource
# В packages/db/prisma/schema.prisma:
# datasource db {
#   provider = "postgresql"
#   url      = env("DATABASE_URL")
#   connectionLimit = 20
# }

# Перезапустить API после изменений
docker compose -f docker-compose.prod.yml restart api
```

---

### Проблема: Redis недоступен

**Симптомы:** BullMQ-задачи не выполняются, WebSocket может не работать корректно.

**Диагностика:**

```bash
# Проверить состояние Redis
docker compose -f docker-compose.prod.yml exec redis redis-cli ping

# Информация о памяти Redis
docker compose -f docker-compose.prod.yml exec redis redis-cli info memory

# Проверить логи Redis
docker compose -f docker-compose.prod.yml logs redis --tail=50
```

**Решения:**

```bash
# Перезапустить Redis (данные сохранятся, т.к. appendonly yes)
docker compose -f docker-compose.prod.yml restart redis

# Если Redis исчерпал память — настроить maxmemory-policy
# В docker-compose.prod.yml уже есть --maxmemory 1gb
# Для изменения — отредактировать и пересоздать контейнер
docker compose -f docker-compose.prod.yml up -d redis
```

---

### Проблема: Высокий error rate API (> 5%)

**Диагностика:**

```bash
# Посмотреть 500 ошибки в логах за последние 5 минут
docker compose -f docker-compose.prod.yml logs api --since=5m 2>&1 | \
  grep '"statusCode":5'

# Агрегировать ошибки по типу
docker compose -f docker-compose.prod.yml logs api --since=1h 2>&1 | \
  grep '"level":50' | jq -r '.msg' | sort | uniq -c | sort -rn | head -20
```

---

## 10. Масштабирование

### Текущие пределы MVP

| Ресурс | MVP лимит | Когда действовать |
|--------|-----------|-------------------|
| Concurrent sandboxes | 100 | При > 80 активных |
| API RPS | ~200 (1 инстанс) | При p99 latency > 500 мс |
| PostgreSQL connections | 100 | При pool exhausted ошибках |
| Redis memory | 1 GB | При > 80% использования |
| MinIO disk | По объёму VPS | При > 70% диска |

### Горизонтальное масштабирование API

API является stateless (сессии в PostgreSQL, rate limiter — in-memory, нужна замена). Для масштабирования:

```yaml
# docker-compose.prod.yml — добавить несколько реплик
services:
  api:
    deploy:
      replicas: 3  # 3 инстанса API

  nginx:  # добавить nginx как load balancer
    image: nginx:alpine
    ports: ["80:80", "443:443"]
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
```

```nginx
# nginx.conf
upstream api_backend {
  least_conn;
  server api_1:4000;
  server api_2:4000;
  server api_3:4000;
}
```

**Важно перед масштабированием API:**
1. Заменить in-memory `RateLimiter` на Redis-based (например, `@fastify/rate-limit` + Redis store)
2. Убедиться, что WebSocket-сессии корректно маршрутизируются (sticky sessions или Redis pub/sub)
3. Настроить `DATABASE_URL` с connection pooling (PgBouncer или Prisma Data Proxy)

### Вертикальное масштабирование Sandbox

Когда задачи требуют больше ресурсов (сложные вычисления, большие файлы):

```bash
# Пересобрать шаблон с увеличенными ресурсами
cd /opt/manusru/e2b-template
npx e2b template build \
  --name manusru-agent-pro \
  --cpu 4 \
  --memory 4096

# Обновить шаблон для Pro/Business планов
E2B_TEMPLATE_ID_PRO=manusru-agent-pro
E2B_TEMPLATE_ID_DEFAULT=manusru-agent
```

### E2B Self-Hosted (для 152-ФЗ, Phase 3)

В фазе 3 планируется переход на self-hosted E2B для обеспечения полного контроля над данными:

```bash
# Self-hosted E2B требует:
# - Сервер с поддержкой KVM (Firecracker)
# - Ubuntu 22.04+
# - Минимум 32 GB RAM, 8 vCPU на узел оркестрации
# Документация: https://github.com/e2b-dev/infra
```

### Расчёт стоимости масштабирования

| Сценарий | E2B cost/мес | Anthropic cost/мес | VPS/мес |
|----------|--------------|--------------------|---------|
| 50 пользователей (MVP) | ~$200 | ~$300 | $50 |
| 500 пользователей | ~$2 000 | ~$3 000 | $200 |
| 5 000 пользователей | ~$15 000 | ~$20 000 | $800 |

Ключевой рычаг управления расходами: роутинг модели (Haiku для простых задач, Sonnet для средних, Opus только для Pro/Business и сложных задач).

---

## Приложение: Переменные среды

```env
# Сервер
NODE_ENV=production
PORT=4000
HOST=0.0.0.0
LOG_LEVEL=info

# База данных
DATABASE_URL=postgresql://manusru:password@postgres:5432/manusru

# Redis
REDIS_URL=redis://redis:6379

# Сессии
SESSION_SECRET=<min-32-chars-random-string>

# E2B
E2B_API_KEY=<e2b-api-key>
E2B_TEMPLATE_ID=manusru-agent

# Anthropic
ANTHROPIC_API_KEY=sk-ant-...

# Browser-use MCP
BROWSER_USE_KEY=<browser-use-api-key>

# CORS
CORS_ORIGINS=https://app.manusru.ru

# ЮKassa
YUKASSA_SHOP_ID=<shop-id>
YUKASSA_SECRET=<secret-key>

# Rate limiting
LOGIN_RATE_LIMIT_WINDOW_MS=300000
LOGIN_RATE_LIMIT_MAX=5
```

---

*Руководство актуально для версии 0.1.0. При обновлении платформы проверяйте `CHANGELOG.md` на наличие изменений в конфигурации и API.*
