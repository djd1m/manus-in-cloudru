# Руководство по развёртыванию МанусРУ

> Версия: 2026-02-19
> Целевая аудитория: разработчики и DevOps-инженеры команды МанусРУ.

---

## Содержание

1. [Требования](#1-требования)
2. [Быстрый старт (development)](#2-быстрый-старт-development)
3. [Настройка окружения (.env)](#3-настройка-окружения-env)
4. [Сборка E2B шаблона](#4-сборка-e2b-шаблона)
5. [Продакшн-деплой](#5-продакшн-деплой)
6. [CI/CD (GitHub Actions)](#6-cicd-github-actions)
7. [Мониторинг](#7-мониторинг)
8. [Бэкапы](#8-бэкапы)
9. [Обновление и откат](#9-обновление-и-откат)
10. [Troubleshooting](#10-troubleshooting)

---

## 1. Требования

### Инструменты на машине разработчика / CI-сервере

| Инструмент | Минимальная версия | Проверка |
|---|---|---|
| Node.js | 20 LTS | `node --version` |
| npm | 10+ | `npm --version` |
| Docker | 25+ | `docker --version` |
| Docker Compose | v2 (plugin) | `docker compose version` |
| git | 2.40+ | `git --version` |
| E2B CLI | latest | `npx e2b --version` |

### Инфраструктура для продакшна

| Компонент | Требования |
|---|---|
| VPS (платформа) | Ubuntu 22.04 LTS, 8 vCPU, 32 GB RAM, 200 GB SSD |
| E2B Cloud | Аккаунт на e2b.dev, production API key |
| Anthropic API | Аккаунт с доступом к Claude Opus / Sonnet |
| ЮKassa | Аккаунт магазина, Secret Key + Shop ID |
| Домен | DNS A-запись на IP VPS |

> **Важно:** Sandbox-контейнеры НЕ запускаются на VPS. Все sandboxes работают в E2B Cloud (Firecracker microVM). VPS содержит только платформу.

---

## 2. Быстрый старт (development)

### Шаг 1. Клонировать репозиторий

```bash
git clone git@github.com:team/manusru.git
cd manusru
```

### Шаг 2. Установить зависимости

```bash
npm install
```

Монорепозиторий использует npm workspaces — все пакеты устанавливаются из корня.

### Шаг 3. Создать файл переменных окружения

```bash
cp .env.example .env
```

Открыть `.env` и заполнить минимальный набор для локальной разработки:

```dotenv
E2B_API_KEY=e2b_...           # Из дашборда e2b.dev
ANTHROPIC_API_KEY=sk-ant-...  # Из console.anthropic.com
BROWSER_USE_KEY=bu_...        # Из browser-use.com
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
```

Остальные переменные (DATABASE_URL, REDIS_URL, MINIO_*) уже прописаны для dev в `docker-compose.yml`.

### Шаг 4. Запустить инфраструктуру

```bash
docker compose up -d
```

Запустятся: PostgreSQL 16, Redis 7, MinIO, Next.js web, Fastify API, BullMQ worker.

Проверить статус:

```bash
docker compose ps
```

### Шаг 5. Применить миграции базы данных

```bash
docker compose exec api npx prisma migrate dev
```

### Шаг 6. Запустить seed (опционально)

```bash
docker compose exec api npx prisma db seed
```

### Шаг 7. Проверить работу

```bash
# Health-check API
curl http://localhost:4000/api/health

# Открыть фронтенд
open http://localhost:3000
```

---

## 3. Настройка окружения (.env)

Все переменные задаются в файле `.env` (dev) или `.env.production` (prod). Секреты никогда не коммитятся в git.

### Обязательные переменные

#### База данных (PostgreSQL)

```dotenv
# Строка подключения к PostgreSQL
# Dev: автоматически проставлена в docker-compose.yml
# Prod: указать внешний или docker-внутренний адрес
DATABASE_URL=postgresql://manusru:STRONG_PASSWORD@postgres:5432/manusru
```

#### Кэш и очереди (Redis)

```dotenv
# Строка подключения к Redis
REDIS_URL=redis://redis:6379
```

#### E2B (Firecracker sandboxes)

```dotenv
# API-ключ E2B Cloud — создаётся в дашборде https://e2b.dev
E2B_API_KEY=e2b_...

# Имя шаблона (задаётся при сборке, см. раздел 4)
E2B_TEMPLATE_ID=manusru-claude-agent
```

#### Anthropic (Claude API)

```dotenv
# API-ключ Anthropic — https://console.anthropic.com
ANTHROPIC_API_KEY=sk-ant-...
```

#### Browser-use MCP

```dotenv
# Ключ browser-use.com для управления браузером внутри sandbox
BROWSER_USE_KEY=bu_...
```

#### MinIO (хранилище артефактов)

```dotenv
MINIO_ENDPOINT=minio           # hostname сервиса (docker service name)
MINIO_PORT=9000
MINIO_ACCESS_KEY=minioadmin    # Сменить в prod на случайную строку 32+ символа
MINIO_SECRET_KEY=minioadmin    # Сменить в prod на случайную строку 32+ символа
MINIO_BUCKET=artifacts
MINIO_USE_SSL=false            # true если MinIO за отдельным TLS
```

#### ЮKassa (платежи)

```dotenv
YUKASSA_SHOP_ID=123456
YUKASSA_SECRET_KEY=live_...    # Получить в личном кабинете ЮKassa
YUKASSA_RETURN_URL=https://app.manusru.ru/dashboard
```

#### Приложение

```dotenv
NODE_ENV=production            # development | production
APP_URL=https://app.manusru.ru
API_URL=http://api:4000        # Внутренний адрес (docker network)
JWT_SECRET=<случайная строка 64+ символа>
SESSION_SECRET=<случайная строка 64+ символа>
```

#### Pino / логирование

```dotenv
LOG_LEVEL=info                 # trace | debug | info | warn | error
LOG_FORMAT=json                # json (prod) | pretty (dev)
```

### Генерация случайных секретов

```bash
# Генерация 64-символьного случайного секрета
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Или через openssl
openssl rand -hex 32
```

### Переменные только для продакшна

```dotenv
DB_USER=manusru
DB_PASSWORD=<сильный пароль>

# TLS / CORS
ALLOWED_ORIGINS=https://app.manusru.ru

# Мониторинг (Telegram-алерты)
TELEGRAM_BOT_TOKEN=...
TELEGRAM_ALERT_CHAT_ID=...
```

---

## 4. Сборка E2B шаблона

E2B шаблон — это образ Firecracker microVM, в котором запускается Claude Code CLI, sandbox-server (HTTP/SSE) и все необходимые инструменты.

### Состав шаблона (`e2b-template/`)

```
e2b-template/
├── e2b.Dockerfile          # Определение образа (node:24-bookworm based)
├── e2b.toml                # Метаданные: имя, CPU, память, ID шаблона
├── sandbox-server/         # HTTP/SSE-сервер, оборачивающий Claude Code CLI
├── .claude/                # Преднастроенные агенты и команды Claude Code
│   └── agents/             # Субагенты: planner, coder, browser и др.
├── .mcp.json               # Конфигурация MCP-серверов (browser-use)
└── setup.sh                # Скрипт постзагрузки sandbox
```

Что устанавливается в образе:
- Node.js 24, Python 3.12
- Claude Code CLI (`@anthropic-ai/claude-code`)
- Playwright + Chromium
- LibreOffice (Writer, Calc)
- Python data-science стек: pandas, numpy, matplotlib, seaborn, openpyxl, pdfplumber
- socat (обязателен для PTY-режима Claude CLI)
- Sandbox Agent SDK (HTTP/SSE bridge)

### Сборка шаблона

```bash
cd /workspaces/2026-jan-pu-manusim-clone-01/e2b-template

# Первичная сборка
npx e2b template build \
  --name manusru-claude-agent \
  --cpu 2 \
  --memory 4096

# E2B выведет template_id после сборки.
# Сохранить его в e2b.toml и в .env.production (E2B_TEMPLATE_ID).
```

Текущие параметры шаблона (из `e2b.toml`):
- `template_name = "manusru-claude-agent"`
- `template_id = "70gct1blav73hlq5qqqi"`
- `cpu_count = 2`, `memory_mb = 4096`

### Проверка шаблона

```bash
# Запустить тестовый sandbox и выполнить команду
npx e2b sandbox spawn manusru-claude-agent -- echo "Template OK"

# Интерактивный запуск для отладки
npx e2b sandbox spawn manusru-claude-agent
```

### Обновление шаблона

Шаблон пересобирается при изменении `e2b.Dockerfile`, `.claude/`, `.mcp.json` или `sandbox-server/`.

```bash
cd /workspaces/2026-jan-pu-manusim-clone-01/e2b-template

# Пересборка с тем же именем (создаёт новую версию)
npx e2b template build --name manusru-claude-agent --cpu 2 --memory 4096

# Обновить template_id в e2b.toml и переменных окружения
# Передеплоить платформу (см. раздел 9)
```

> Триггер для CI: добавить `[template]` в сообщение коммита при изменениях в `e2b-template/` — CI автоматически пересоберёт шаблон (см. раздел 6).

---

## 5. Продакшн-деплой

### 5.1. Подготовка VPS

```bash
# Подключиться к VPS
ssh root@YOUR_VPS_IP

# Обновить систему
apt update && apt upgrade -y

# Установить Docker
curl -fsSL https://get.docker.com | sh

# Добавить пользователя deploy в группу docker
useradd -m -s /bin/bash deploy
usermod -aG docker deploy

# Настроить SSH-ключ для CI
su - deploy
mkdir -p ~/.ssh
echo "SSH_PUBLIC_KEY" >> ~/.ssh/authorized_keys
chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys
```

### 5.2. Nginx в роли reverse proxy

Установить nginx и certbot:

```bash
apt install -y nginx certbot python3-certbot-nginx
```

Конфигурация `/etc/nginx/sites-available/manusru`:

```nginx
server {
    server_name app.manusru.ru;

    # Frontend
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # API + WebSocket
    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 300s;   # Для долгих задач агента
    }

    listen 80;
}
```

```bash
ln -s /etc/nginx/sites-available/manusru /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```

### 5.3. TLS через Let's Encrypt

```bash
certbot --nginx -d app.manusru.ru
```

Certbot автоматически настроит HTTPS и добавит cron для renewal. Проверить:

```bash
certbot renew --dry-run
```

### 5.4. Деплой платформы через Docker Compose

Создать `docker-compose.prod.yml` на VPS:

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
      - MINIO_ENDPOINT=minio
      - MINIO_PORT=9000
      - MINIO_ACCESS_KEY=${MINIO_ACCESS_KEY}
      - MINIO_SECRET_KEY=${MINIO_SECRET_KEY}
      - JWT_SECRET=${JWT_SECRET}
      - SESSION_SECRET=${SESSION_SECRET}
      - YUKASSA_SHOP_ID=${YUKASSA_SHOP_ID}
      - YUKASSA_SECRET_KEY=${YUKASSA_SECRET_KEY}
      - APP_URL=${APP_URL}
      - LOG_LEVEL=info
    depends_on:
      - postgres
      - redis
      - minio
    restart: unless-stopped

  worker:
    build: ./apps/worker
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${DATABASE_URL}
      - REDIS_URL=${REDIS_URL}
      - E2B_API_KEY=${E2B_API_KEY}
      - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
      - LOG_LEVEL=info
    depends_on:
      - redis
      - postgres
    restart: unless-stopped

  postgres:
    image: postgres:16-alpine
    volumes:
      - pgdata:/var/lib/postgresql/data
    environment:
      POSTGRES_DB: manusru
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    volumes:
      - redisdata:/data
    command: redis-server --appendonly yes --maxmemory 1gb --maxmemory-policy allkeys-lru
    restart: unless-stopped

  minio:
    image: minio/minio
    volumes:
      - miniodata:/data
    environment:
      MINIO_ROOT_USER: ${MINIO_ACCESS_KEY}
      MINIO_ROOT_PASSWORD: ${MINIO_SECRET_KEY}
    command: server /data --console-address ":9001"
    restart: unless-stopped

  prometheus:
    image: prom/prometheus:latest
    volumes:
      - ./monitoring/prometheus.yml:/etc/prometheus/prometheus.yml
      - promdata:/prometheus
    restart: unless-stopped

  grafana:
    image: grafana/grafana:latest
    volumes:
      - grafanadata:/var/lib/grafana
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=${GRAFANA_ADMIN_PASSWORD}
    restart: unless-stopped

volumes:
  pgdata:
  redisdata:
  miniodata:
  promdata:
  grafanadata:
```

### 5.5. Первичный запуск на VPS

```bash
# Войти как deploy
su - deploy

# Клонировать репозиторий
git clone git@github.com:team/manusru.git /opt/manusru
cd /opt/manusru

# Создать файл секретов
cp .env.example .env.production
nano .env.production   # Заполнить все значения

# Сборка и запуск
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build

# Применить миграции
docker compose -f docker-compose.prod.yml exec -T api npx prisma migrate deploy

# Создать bucket в MinIO (первый запуск)
docker compose -f docker-compose.prod.yml exec minio mc alias set local http://localhost:9000 $MINIO_ACCESS_KEY $MINIO_SECRET_KEY
docker compose -f docker-compose.prod.yml exec minio mc mb local/artifacts

# Smoke test
curl https://app.manusru.ru/api/health
```

### 5.6. systemd для автозапуска Docker Compose

Создать `/etc/systemd/system/manusru.service`:

```ini
[Unit]
Description=МанусРУ Platform
Requires=docker.service
After=docker.service network-online.target

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/opt/manusru
EnvironmentFile=/opt/manusru/.env.production
ExecStart=/usr/bin/docker compose -f docker-compose.prod.yml up -d --remove-orphans
ExecStop=/usr/bin/docker compose -f docker-compose.prod.yml down
TimeoutStartSec=300

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload
systemctl enable manusru
systemctl start manusru
systemctl status manusru
```

---

## 6. CI/CD (GitHub Actions)

Создать файл `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [main]

env:
  NODE_VERSION: "20"

jobs:
  # ---------------------------------------------------
  # Шаг 1: Тесты, линтинг, проверка типов
  # ---------------------------------------------------
  test:
    name: Test & Lint
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: "npm"

      - name: Install dependencies
        run: npm ci

      - name: Type check
        run: npm run typecheck

      - name: Lint
        run: npm run lint

      - name: Run tests
        run: npm run test

  # ---------------------------------------------------
  # Шаг 2: Деплой платформы на VPS
  # ---------------------------------------------------
  deploy-platform:
    name: Deploy Platform
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Deploy to VPS via SSH
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.VPS_HOST }}
          username: deploy
          key: ${{ secrets.VPS_SSH_KEY }}
          timeout: 300s
          script: |
            set -e
            cd /opt/manusru

            echo "Pulling latest code..."
            git pull origin main

            echo "Building and restarting services..."
            docker compose -f docker-compose.prod.yml \
              --env-file .env.production \
              up -d --build --remove-orphans

            echo "Running migrations..."
            docker compose -f docker-compose.prod.yml exec -T api \
              npx prisma migrate deploy

            echo "Health check..."
            sleep 5
            curl -f https://app.manusru.ru/api/health || exit 1

            echo "Deploy complete."

  # ---------------------------------------------------
  # Шаг 3: Пересборка E2B шаблона
  # Запускается только если коммит содержит [template]
  # ---------------------------------------------------
  deploy-template:
    name: Build E2B Template
    needs: test
    runs-on: ubuntu-latest
    if: contains(github.event.head_commit.message, '[template]')
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}

      - name: Build E2B template
        run: |
          cd e2b-template
          npx e2b template build \
            --name manusru-claude-agent \
            --cpu 2 \
            --memory 4096
        env:
          E2B_API_KEY: ${{ secrets.E2B_API_KEY }}
```

### Секреты GitHub Actions

Добавить в `Settings → Secrets and variables → Actions`:

| Секрет | Описание |
|---|---|
| `VPS_HOST` | IP-адрес или hostname VPS |
| `VPS_SSH_KEY` | Приватный SSH-ключ для пользователя `deploy` |
| `E2B_API_KEY` | E2B API-ключ для сборки шаблонов |

---

## 7. Мониторинг

### Ключевые метрики и пороги алертов

| Метрика | Порог алерта | Критичность |
|---|---|---|
| `task_completion_rate` | < 70% | CRITICAL |
| `sandbox_create_latency_ms` (p99) | > 2000 мс | WARNING |
| `event_bridge_latency_ms` (p99) | > 500 мс | WARNING |
| `api_error_rate` | > 5% за 5 мин | CRITICAL |
| `e2b_cost_usd_daily` | > $100 | WARNING |
| `anthropic_cost_usd_daily` | > $200 | WARNING |
| `active_sandboxes` | > 80% лимита плана E2B | WARNING |
| CPU VPS | > 85% | WARNING |
| RAM VPS | > 90% | CRITICAL |
| Disk VPS | > 80% | WARNING |

### Grafana дашборды

После запуска Grafana доступна на `http://VPS_IP:3001` (не открывать публично — только через VPN или SSH tunnel).

```bash
# SSH tunnel для доступа к Grafana локально
ssh -L 3001:localhost:3001 deploy@YOUR_VPS_IP
# Открыть http://localhost:3001
```

Рекомендуемые дашборды:
- **Platform Overview** — API latency, error rate, active users
- **Agent Performance** — task duration, completion rate, sandbox latency
- **Costs** — E2B и Anthropic расходы в реальном времени
- **Infrastructure** — CPU, RAM, disk, network

### Telegram-алерты

Настроить Alertmanager (или Grafana Alerts) для отправки критических алертов в Telegram:

```yaml
# monitoring/alertmanager.yml
receivers:
  - name: telegram
    telegram_configs:
      - bot_token: "${TELEGRAM_BOT_TOKEN}"
        chat_id: "${TELEGRAM_ALERT_CHAT_ID}"
        message: |
          *Alert:* {{ .GroupLabels.alertname }}
          *Status:* {{ .Status }}
          *Details:* {{ range .Alerts }}{{ .Annotations.description }}{{ end }}
```

### Просмотр логов (Pino → stdout)

Все сервисы пишут JSON-логи в stdout через Pino. Просмотр в реальном времени:

```bash
# Все сервисы
docker compose -f docker-compose.prod.yml logs -f

# Только API
docker compose -f docker-compose.prod.yml logs -f api

# Только worker
docker compose -f docker-compose.prod.yml logs -f worker

# Красивый вывод через pino-pretty (локально)
docker compose logs -f api | npx pino-pretty

# Фильтровать ошибки
docker compose -f docker-compose.prod.yml logs api | grep '"level":50'
```

Уровни Pino: `10`=trace, `20`=debug, `30`=info, `40`=warn, `50`=error, `60`=fatal.

---

## 8. Бэкапы

### Стратегия бэкапов

| Данные | Метод | Частота | Срок хранения |
|---|---|---|---|
| PostgreSQL | `pg_dump` → MinIO | Каждые 6 часов | 30 дней |
| Redis | RDB-снапшот | Каждый час | 7 дней |
| MinIO (артефакты) | Persistent volume (VPS) | — | По тарифному плану |
| `.env.production` | git (private repo) | При изменении | Постоянно |

### Скрипт бэкапа PostgreSQL

Создать `/opt/manusru/scripts/backup-postgres.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="manusru_pg_${TIMESTAMP}.sql.gz"
BACKUP_PATH="/tmp/${BACKUP_FILE}"
MINIO_BUCKET="backups"

echo "Starting PostgreSQL backup: ${TIMESTAMP}"

# Дамп через docker exec
docker compose -f /opt/manusru/docker-compose.prod.yml exec -T postgres \
  pg_dump -U manusru manusru | gzip > "${BACKUP_PATH}"

# Загрузить в MinIO
docker compose -f /opt/manusru/docker-compose.prod.yml exec -T minio \
  mc cp "${BACKUP_PATH}" "local/${MINIO_BUCKET}/${BACKUP_FILE}"

# Удалить локальный файл
rm -f "${BACKUP_PATH}"

echo "Backup complete: ${BACKUP_FILE}"

# Удалить бэкапы старше 30 дней
docker compose -f /opt/manusru/docker-compose.prod.yml exec -T minio \
  mc rm --recursive --force --older-than 720h "local/${MINIO_BUCKET}/"

echo "Old backups cleaned."
```

```bash
chmod +x /opt/manusru/scripts/backup-postgres.sh

# Добавить в cron (каждые 6 часов)
crontab -e
# 0 */6 * * * /opt/manusru/scripts/backup-postgres.sh >> /var/log/manusru-backup.log 2>&1
```

### Восстановление из бэкапа PostgreSQL

```bash
# Скачать нужный бэкап
docker compose -f docker-compose.prod.yml exec minio \
  mc cp local/backups/manusru_pg_20260219_060000.sql.gz /tmp/restore.sql.gz

# Распаковать
gunzip /tmp/restore.sql.gz

# Остановить API и worker (чтобы не было записей во время restore)
docker compose -f docker-compose.prod.yml stop api worker

# Восстановить
docker compose -f docker-compose.prod.yml exec -T postgres \
  psql -U manusru -d manusru < /tmp/restore.sql

# Запустить сервисы
docker compose -f docker-compose.prod.yml start api worker
```

### Бэкап Redis (RDB)

Redis уже настроен с `--appendonly yes`. Периодические RDB-снапшоты:

```bash
# Принудительный снапшот
docker compose -f docker-compose.prod.yml exec redis redis-cli BGSAVE

# Скопировать dump.rdb
docker cp $(docker compose -f docker-compose.prod.yml ps -q redis):/data/dump.rdb /tmp/redis-backup-$(date +%Y%m%d).rdb
```

---

## 9. Обновление и откат

### Обновление платформы

Стандартный процесс (через CI/CD — см. раздел 6). Ручное обновление:

```bash
ssh deploy@YOUR_VPS_IP
cd /opt/manusru

# Получить последний код
git pull origin main

# Пересобрать и перезапустить
docker compose -f docker-compose.prod.yml \
  --env-file .env.production \
  up -d --build --remove-orphans

# Применить новые миграции (если есть)
docker compose -f docker-compose.prod.yml exec -T api npx prisma migrate deploy

# Проверить
curl https://app.manusru.ru/api/health
docker compose -f docker-compose.prod.yml ps
```

### Обновление E2B шаблона

```bash
# Внести изменения в e2b-template/
# Пересобрать шаблон
cd /workspaces/2026-jan-pu-manusim-clone-01/e2b-template
npx e2b template build --name manusru-claude-agent --cpu 2 --memory 4096

# E2B вернёт новый template_id.
# Обновить в e2b.toml и .env.production (E2B_TEMPLATE_ID=...)
# Задеплоить платформу, чтобы API начал использовать новый шаблон
```

### Откат платформы

```bash
# Откат на конкретный тег
git checkout v0.1.0
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml exec -T api npx prisma migrate deploy
```

Если новая миграция сломала БД — восстановить из бэкапа (см. раздел 8).

### Откат E2B шаблона

E2B хранит историю версий шаблонов. Посмотреть список:

```bash
npx e2b template list
```

Использовать предыдущий `template_id` — прописать в `.env.production` и переразвернуть платформу.

Или откатиться через git и пересобрать:

```bash
git checkout v0.1.0 -- e2b-template/
cd e2b-template
npx e2b template build --name manusru-claude-agent
```

---

## 10. Troubleshooting

### API не отвечает

```bash
# Проверить статус контейнеров
docker compose -f docker-compose.prod.yml ps

# Посмотреть логи
docker compose -f docker-compose.prod.yml logs --tail=100 api

# Рестартовать
docker compose -f docker-compose.prod.yml restart api
```

### Claude CLI не запускается в sandbox (нет stream-json вывода)

**Симптом:** sandbox отправляет задачу, но события не приходят.

**Причина:** Claude CLI v2.1.47+ требует `--verbose` при использовании `--output-format stream-json` в режиме `-p` (print mode). Также CLI требует PTY.

**Решение:** В sandbox-server используется обёртка через socat:

```bash
# Пример wrapper-скрипта (уже в образе как /tmp/run-claude.sh)
#!/bin/bash
HOME=/home/user TERM=dumb CI=1 \
  claude --verbose \
  --output-format stream-json \
  --dangerously-skip-permissions \
  -p "$1"
```

Запуск через socat для эмуляции PTY:

```bash
socat EXEC:"/tmp/run-claude.sh 'task prompt'",pty,ctty,setsid,stderr STDOUT
```

Подробнее: `docs/insights.md`.

### Sandbox не создаётся (E2B SDK ошибка)

```bash
# Проверить E2B_API_KEY
echo $E2B_API_KEY

# Проверить доступность E2B API
curl -H "X-API-Key: $E2B_API_KEY" https://api.e2b.dev/health

# Проверить логи worker
docker compose -f docker-compose.prod.yml logs --tail=50 worker
```

Частые причины:
- Истёк или неверный `E2B_API_KEY`
- Превышен лимит одновременных sandbox на тарифном плане
- Неверный `template_id` — шаблон не существует или не собран

### Ошибки миграции Prisma

```bash
# Посмотреть текущее состояние миграций
docker compose -f docker-compose.prod.yml exec api npx prisma migrate status

# Если миграция зависла — сбросить failed миграцию (ОСТОРОЖНО)
docker compose -f docker-compose.prod.yml exec api \
  npx prisma migrate resolve --rolled-back <migration_name>
```

### WebSocket-соединения обрываются

Проверить таймаут nginx для proxy:

```nginx
proxy_read_timeout 300s;
proxy_send_timeout 300s;
proxy_connect_timeout 75s;
```

Проверить keepalive в конфигурации Fastify (apps/api).

### MinIO не доступен / артефакты не загружаются

```bash
# Статус контейнера
docker compose -f docker-compose.prod.yml ps minio

# Логи
docker compose -f docker-compose.prod.yml logs minio

# Проверить bucket
docker compose -f docker-compose.prod.yml exec minio \
  mc ls local/artifacts
```

### Высокое потребление диска

```bash
# Место на диске
df -h

# Что занимает место
du -sh /var/lib/docker/volumes/*

# Очистить неиспользуемые Docker-слои
docker system prune -f

# Очистить старые образы (с осторожностью)
docker image prune -a --filter "until=720h"
```

### Высокая нагрузка на CPU/RAM

```bash
# Статистика контейнеров в реальном времени
docker stats

# Проверить очередь задач в Redis
docker compose -f docker-compose.prod.yml exec redis \
  redis-cli LLEN bull:tasks:waiting
```

Если очередь растёт — увеличить количество worker-процессов или масштабировать VPS.

### SSL сертификат истёк

```bash
# Принудительное обновление certbot
certbot renew --force-renewal

# Перезагрузить nginx
systemctl reload nginx

# Проверить дату истечения
certbot certificates
```

---

## Полезные команды (шпаргалка)

```bash
# Запуск всех сервисов (dev)
docker compose up -d

# Запуск всех сервисов (prod)
docker compose -f docker-compose.prod.yml --env-file .env.production up -d

# Остановка
docker compose -f docker-compose.prod.yml down

# Пересборка одного сервиса
docker compose -f docker-compose.prod.yml up -d --build api

# Логи в реальном времени
docker compose -f docker-compose.prod.yml logs -f api worker

# Миграции
docker compose -f docker-compose.prod.yml exec -T api npx prisma migrate deploy

# Prisma Studio (только dev)
docker compose exec api npx prisma studio

# Сборка E2B шаблона
cd e2b-template && npx e2b template build --name manusru-claude-agent --cpu 2 --memory 4096

# Health check
curl https://app.manusru.ru/api/health

# Список активных sandbox
npx e2b sandbox list
```
