# Cloud.ru Manus

Русскоязычное рабочее пространство AI-агента на Next.js, Fastify и PostgreSQL. Пользователь создаёт аккаунт, сохраняет свой ключ Cloud.ru Foundation Models, запускает задачу и получает события, результат и скачиваемые файлы. Исполнение в живой среде требует собственной установки E2B и доступного сервиса Cloud.ru FM.

## Локальный запуск

Требуются Node.js 22.19+, npm 11+ и Docker с Compose. Порты проекта: web `3210`, API `4210`, PostgreSQL `55432`.

```bash
cp .env.example .env
openssl rand -hex 32       # вставьте результат в FM_ENCRYPTION_KEY
openssl rand -base64 48    # вставьте результат в SESSION_SECRET
docker compose up -d postgres
npm ci
npm run db:generate
npm run db:migrate
```

В двух терминалах из корня проекта:

```bash
npm run dev:api
npm run dev:web
```

Откройте `http://localhost:3210`. Команда `dev:api` перед запуском собирает пакеты базы, общих типов и sandbox. Настройки FM находятся в личном кабинете. Если частная E2B-конфигурация не задана, API разрешает вход и настройку ключа, но отклоняет запуск задачи с понятной ошибкой. Для живого запуска задайте в `.env` серверный `E2B_API_KEY`, частный `E2B_API_URL`, собственный `E2B_TEMPLATE_ID` и один маршрут к песочнице: `E2B_SANDBOX_URL` для отдельного прокси Embed или `E2B_DOMAIN` для собственного DNS-домена. `SANDBOX_MODE=live` остаётся режимом по умолчанию. Ключ Cloud.ru FM вводит пользователь в интерфейсе; Compute-ключи пользователям и песочницам не передаются.

Для новых задач один операторский `TASK_TIMEOUT_MS` задаёт sandbox TTL, CLI-таймаут и текст ограничения для агента; по умолчанию 60 минут. Это не продлевает уже запущенную задачу и не связано с тарифом аккаунта. Подробности и допустимые значения — в [руководстве разработчика](DEVELOPMENT_GUIDE.md).

Для защищённого SSH-проброса Embed укажите, например, `E2B_API_URL=http://127.0.0.1:4300` для API на VM `3000` и `E2B_SANDBOX_URL=http://127.0.0.1:4302` для прокси на VM `3002`; свободные локальные порты выбирает оператор. Пара URL описывает маршрут, но не подтверждает его доступность. Живая проверка отдельно проходит этапы SSH-туннеля, запроса создания sandbox, команд/файлов через прокси, обращения к FM и очистки. Исторические ID шаблонов и buildId из исследований не становятся текущим селектором без проверки оператором.

## Проверка

```bash
npm run typecheck
npm run test:api
npm run test:sandbox
npx playwright install chromium
npm run test:e2e
npm run build
npm run docs:check
```

Браузерные тесты поднимают отдельные web `3212`, API `4211` и работают только с базой `manusru_e2e` на локальном PostgreSQL. Эту базу нужно создать один раз; fixture самостоятельно применяет миграции:

```bash
docker exec cloudru-manus-postgres psql -U manusru -d postgres -c 'CREATE DATABASE manusru_e2e'
```

E2E запускает явный тестовый demo adapter: результат и файл синтетические. Прохождение этих тестов подтверждает локальные web/API/database потоки, авторизацию и выдачу артефактов. Отдельная [ограниченная живая QA-проверка](docs/delivery-status.md) на собственной E2B VM и Cloud.ru FM прошла через native web/API, защищённый туннель, browser stream и скачивание файла; она не является проверкой production-развёртывания, Docker→E2B исполнения или полной сетевой изоляции.

После успешных тестов используйте `npm run docs:record -- --feature=web-workspace` и `npm run docs:check`. Команда записи сама повторяет проверки, затем фиксирует хэши документации и кода для контроля расхождений. Текущие требования и статус приёмки находятся в [OpenSpec](openspec/changes/cloudru-manus-web/acceptance-map.md).

Описание архитектуры, тестовых режимов и переменных среды — в [DEVELOPMENT_GUIDE.md](DEVELOPMENT_GUIDE.md). Исторические документы в `docs/` относятся к исходному ManusRU и не заменяют текущий OpenSpec.
