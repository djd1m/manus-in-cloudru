# Разработка Cloud.ru Manus

## Структура

`apps/web` — Next.js интерфейс, `apps/api` — Fastify API, `packages/db` — Prisma/PostgreSQL, `packages/sandbox` — адаптер E2B и обработка событий/артефактов, `packages/shared` — общие типы. Монорепозиторий использует npm workspaces; устанавливайте зависимости и запускайте корневые команды из каталога проекта. Единственный файл блокировки зависимостей — корневой `package-lock.json`; его tarball URL и проектный `.npmrc` указывают на публичный npm registry, чтобы сборка не зависела от корпоративного mirror.

API держит сессию в HttpOnly cookie. Настройки Cloud.ru FM доступны через авторизованные `GET/PUT/DELETE /api/settings/fm`; ответы содержат только `configured`, `model`, `updatedAt`. Пустое поле ключа при обновлении модели сохраняет прежний секрет. Браузер не сохраняет API-ключ. Перед созданием задачи сервер проверяет личные настройки и частную E2B-конфигурацию. Web также объясняет недостающий ключ до отправки задачи. Для событий WebSocket подключается напрямую к Fastify с той же cookie. Артефакты сохраняются до завершения задачи и скачиваются через авторизованный `GET /api/tasks/:id/artifacts/:index`.

## Конфигурация и запуск

Скопируйте `.env.example` в `.env`. Сгенерируйте отдельные случайные значения `SESSION_SECRET` и `FM_ENCRYPTION_KEY`; последний должен содержать 64 шестнадцатеричных символа. Не сохраняйте `.env` в Git. `DATABASE_URL` по умолчанию из примера указывает на Compose PostgreSQL на `127.0.0.1:55432`. `dev:api` перед стартом выполняет генерацию Prisma и сборку пакетов базы, общих типов и sandbox, чтобы Node мог импортировать скомпилированные модули. Команды `npm run db:generate`, `db:migrate`, `dev:api`, `dev:web` загружают корневой `.env`.

При нехватке места в локальном Docker для временной проверки доступен PostgreSQL 17.10 на `127.0.0.1:55433`. Его управление: `/tmp/cloudru-manus-local-pg/pg-control.sh status|start|stop`; для этой проверки укажите порт `55433` в `DATABASE_URL`. Основной Compose остаётся на PostgreSQL 16 и порту `55432`. Перед локальной записью evidence можно задать `NEXT_DISABLE_BUILD_CACHE=1`, чтобы Next.js не создавал webpack cache; обычная сборка использует стандартные настройки.

Для исполнения в собственной E2B укажите серверные `E2B_API_KEY`, `E2B_API_URL`, `E2B_TEMPLATE_ID` и один маршрут к песочнице: `E2B_SANDBOX_URL` для отдельного прокси Embed либо `E2B_DOMAIN` для собственного DNS/TLS-домена. Embed Compose использует отдельные API (`3000`) и sandbox proxy (`3002`); при защищённом SSH-пробросе можно направить их на свободные loopback-порты, например `4300` и `4302`. SDK получает оба URL явно. HTTP разрешён только для loopback; внешний URL должен быть HTTPS. URL с credentials, query, fragment, подкаталогом или hosted-доменом `e2b.app`/`e2b.dev` отклоняется. Отсутствующая транспортная конфигурация в `live` режиме даёт `SANDBOX_NOT_CONFIGURED`, без публичного SDK endpoint и без автоматического demo.

`TASK_TIMEOUT_MS` задаёт единый операторский бюджет для **новых** задач: по умолчанию `3600000` мс (60 минут), допустимо от `60000` до `86400000` мс. Значение должно быть целым десятичным числом; неправильное значение останавливает запуск API. Один resolved budget передаётся в E2B sandbox TTL и таймаут CLI-команды и описывается агенту в `CLAUDE.md`; платный тариф или пользовательский план его не меняют. Это максимумы, а не обещание полного времени работы модели: создание sandbox, подготовка и сбор файлов также занимают время. Изменение `.env` требует безопасного перезапуска API и не продлевает уже открытый SDK stream или уже запущенную задачу. Операционная политика сети по умолчанию разрешает FM/DNS, а не произвольный web research.

`E2B_API_KEY` остаётся только в серверном SDK; пользователь задаёт свой Cloud.ru FM ключ и ID модели в кабинете. Compute/IAM-ключи не являются пользовательской настройкой и не передаются песочнице. `E2B_TEMPLATE_ID` — селектор, выбранный и проверенный оператором: если используется tag, его надо проверить отдельно; buildId в manifest не превращается в tag автоматически. Health показывает полноту настроек, а не работоспособность туннеля или доступность FM. Для живой приёмки нужны раздельные подтверждения SSH-маршрута, create через API, команд/файлов через proxy, вызова FM, получения артефактов и cleanup. Сам сервер контролирует endpoint Cloud.ru FM. При размещении web и API на разных публичных хостах задайте браузерный `NEXT_PUBLIC_API_WS_URL` на этапе сборки web и включите origin web в `CORS_ORIGINS`. Проект не предоставляет публичную E2B установку или ключи Cloud.ru.

SSH-туннель к уже существующей E2B VM поддерживает отдельный принадлежащий этому проекту LaunchAgent `~/Library/LaunchAgents/ru.cloudmanus.e2b-tunnel.plist`. Проверка: `launchctl print gui/$(id -u)/ru.cloudmanus.e2b-tunnel`; остановка: `launchctl bootout gui/$(id -u) "$HOME/Library/LaunchAgents/ru.cloudmanus.e2b-tunnel.plist"`. Он пробрасывает только loopback-порты `4300` (API) и `4302` (sandbox proxy). Локальные SSH identity и pinned `known_hosts` лежат под `~/.ssh/cloudru-manus` с режимами каталога `0700` и файлов `0600`; размещение под `Documents` может запретить чтение службе macOS TCC. Этот tunnel LaunchAgent не запускает web, API или VM и не доказывает FM-доступность. Исторически API/web LaunchAgents обслуживали принятый S4a Library release44470392: [cutover](features/operations/accepted-release-staging/CUTOVER.md), [receipt](features/operations/accepted-release-staging/CUTOVER-RECEIPT.json). Подтверждены health/browser и controlled API respawn, но не reboot readiness. Их Library-конфигурация и release не обновляются изменением Documents checkout; Observed integration baseline на2026-10-15 — S5a54c314 по [CUTOVER_PASS](features/operations/s5a-release-staging/CUTOVER-RECEIPT.json).

Docker Compose содержит только PostgreSQL. `Dockerfile` имеет отдельные цели `api` и `web` для сборки образов; готовой production Compose оркестрации здесь нет. При самостоятельном запуске контейнеров задайте переменные среды и сетевой маршрут между web, API и PostgreSQL. `API_URL` для web в Docker задаётся во время сборки, так как Next.js фиксирует rewrite в build.

## Тестовые режимы

`npm run test:api` и `npm run test:sandbox` проверяют контракты и жизненный цикл без живого Cloud.ru. `npm run test:e2e` поднимает реальный локальный API и web с отдельной базой `manusru_e2e` и явным `NODE_ENV=test`, `SANDBOX_MODE=demo`. Тестовый сервер использует управляемый adapter: тест удерживает завершение до открытия страницы задачи, затем проверяет поток, результат и бинарное скачивание. В результате интерфейс показывает предупреждение о demo. Тесты также проверяют повторный вход, изоляцию пользователей, сохранение/удаление ключа, мобильную навигацию и ошибку API. Скриншоты записываются в `docs/evidence/workspace-desktop.png` и `workspace-mobile.png` после успешных шагов.

Отдельный DB тест запускается корневой командой `npm run test:db` против `manusru_e2e`; она не должна обращаться к рабочей базе `manusru`. Перед выдачей изменения выполните typecheck, unit/API, DB и браузерные тесты, затем build. Для каждого принятого feature `npm run docs:record -- --feature=<slug>` повторяет назначенные проверки и записывает доказательство. `npm run docs:check` сравнивает ID требований, существование тестов и хэши принятой документации/кода; `dz drift-check` проверяет другую область — копии skills.

Отдельная ограниченная живая проверка на существующей частной E2B VM и Cloud.ru FM прошла через native web/API, защищённый SSH-туннель, browser stream, файл, ошибочный ключ и остановку активной задачи; [операционный отчёт](docs/evidence/e2b-live-summary.json) связывает её с [UI](docs/evidence/e2b-live-ui.json) и [проверкой отсутствия оставшихся running sandboxes](docs/evidence/e2b-live-cleanup.json). Локальный demo остаётся отдельным тестовым режимом. Эта проверка не доказывает Docker→E2B исполнение, production-надёжность, полную сетевую изоляцию или forensic-удаление данных.


## S5a: операторская конфигурация Claude web

Source4af6bef принят как S5a54c314 и активирован отдельным cutover. Его штатная Prisma migration `202610150001_web_capability`, собранный managed MCP asset и проверенная конфигурация API вошли в принятый выпуск. Node в guest должен быть>=20; runtime делает preflight. Не подменять его автоматическим обновлением образа.

Фактические переменные из `apps/api/src/services/web-policy.ts`:

| Переменная | Назначение |
| --- | --- |
| `WEB_ENABLED` | `0` по умолчанию; `1` разрешает capability только при наличии account ID и ключа. |
| `WEB_PROVIDER_ACCOUNT_ID` | Стабильный непустой несекретный ID, до128 символов. Сохранить при ротации ключа; не менять для сброса расхода. |
| `WEB_POLICY_REVISION` | Непустая revision до128 символов, default `s5a-v1`; изменение не обнуляет расход. |
| `TINYFISH_API_KEY` | Непустой host-only секрет; имеет приоритет над file-настройкой. Не передавать guest или браузеру. |
| `TINYFISH_API_KEY_FILE` | Альтернативный путь к защищённому файлу; читается при enabled и отсутствии прямого ключа, максимум8192bytes, пробелы по краям удаляются. Не читаемый/пустой файл означает unavailable. Рекомендуемые permissions: parent0700/file0600. |
| `WEB_SEARCH_CAP`, `WEB_FETCH_CAP` | Целые неотрицательные account caps, defaults100/100; это общий накопленный pool без дневного/ключевого reset, не тариф и не billing guarantee. |

Синхронизация policy сохраняет receipts. Лимиты задачи20 searches/30 URL units не задаются пользователем. При исчерпании любого account pool UI показывает недоступность; личная проверка никогда не получает web capability. QA allocation1/1 отдельно сохранён и исчерпан: его нельзя сбрасывать ради новой приёмки. Секреты/config не коммитить, не печатать, не получать запуском CLI. Установить host-настройки и безопасно перезапустить API можно только в отдельной операционной процедуре, сохраняя owner state и receipts.

Локальные проверки: `npm run test:mcp`, `npm run test:e2e:mcp`, `npm run test:db` плюс существующие regression gates из manifest. Автоматический docs:record не вызывает оплачиваемую live QA. [Ledger](docs/evidence/claude-web-access-validation.md) отделяет local fixtures от фактических native/provider receipts.

Поддерживается только текущий доверенный localhost pilot/E2B endpoint.8MiB consumed-traffic guard не ограничивает жёстко SDK retained memory/RSS, а deployed small-chunk maximum не доказан. TinyFish независимо обрабатывает target DNS/redirects, shared внешнее потребление не учитывается этими receipts; upstream stop/no-overage/origin freshness не обещаются. [Operational policy](features/mcp-web-access/OPERATIONAL-POLICY.md) фиксирует эти ограничения.


## S4c OpenCode: integration versus activation

Source ebd3986 is integrated with scoped local/live acceptance; current running main remains S5a54c314 until a separate cutover. Operator descriptor loading uses actual `HARNESS_OPENCODE_RUNTIME_ASSET_FILE` alongside the existing Claude/Codex asset configuration. Descriptor fields are nonsecret observed identities; shared helper e2f8407 requires matching source/dist/operator hashes and truthful affected readiness refresh, never seeded checks. Use the existing release procedure, not an image/CA/egress workaround.

Canonical `npm run test:db` collects OpenCode authority tests; `npm run test:e2e:opencode` executes both real-API browser scenarios. Final integrated docs baseline follows frozen-source gates. [Acceptance ledger](docs/evidence/opencode-runtime-validation.md) preserves original attempt6 FAIL and distinguishes actual immutable source/reference consumption from unproved native skill-tool/discovery use. OpenCode web remains unavailable until S5b.

Verification authority: integrated verification is established only by the generated [feature-hashes record](docs/evidence/feature-hashes.json) and `npm run docs:check`, not this static document. Operational baseline observed at integration on2026-10-15: [S5a54c314 cutover](features/operations/s5a-release-staging/CUTOVER-RECEIPT.json). Subsequent activation is established by the latest applicable operations receipt; this document does not assert an S4c cutover.
