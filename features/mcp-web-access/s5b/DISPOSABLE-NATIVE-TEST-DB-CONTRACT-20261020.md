# Контракт disposable test DB на native PG17

2026-10-20. **GO на узкий test-harness dispatch через Автопилот Sol; не GO на DB creation, тестовый прогон или merge.** Независимый Astra review: только чтение исходников/памяти, без code/DB/resource операций. База кандидата28c4f30651d340561bbee9ad8ce006f0c54b2e42. Два failed full MCP runs сохраняются; одиночные retries не считаются full PASS.

## Явный target, без fallback

Ввести test-only переменные **MANUS_TEST_DATABASE_URL** и **MANUS_TEST_RUN_ID**. Run ID — ровно24lowercase hex, новый для каждого provisioned run. DB и login role — точно `manus_test_<run_id>` (длина меньше PostgreSQL63bytes). URL: postgres/postgresql, hostname строго127.0.0.1, port55433, pathname точно этой DB, username точно этого role, непустой пароль. Запретить fragment, неоднозначное/повторное schema, неизвестные query options; исходный профиль query — schema=public, connection_limit=3, pool_timeout=20. Не печатать URL/пароль.

Отсутствующий/неверный MANUS_TEST_* — отказ. **Никогда не брать target из DATABASE_URL или S4A_PERSONAL_QA_DATABASE_URL, не менять pathname на manusru_e2e, не угадывать DB по порту.** manusru/manusru_e2e/template0/template1/postgres и любые retained schemas запрещены независимо от marker. Для исполняемых test children DATABASE_URL задаётся только проверенным URL; конфликтующий inherited DATABASE_URL не должен достигать Prisma/app.

## Один общий guard

Один test-only helper, переиспользуемый JS/TS harness, с двумя фазами:

1. Pure URL/name/run/role/query validation до соединения или запуска child. Не создавать marker/DB автоматически при отказе.
2. Бounded READ ONLY проверка целевого сервера до migration/fixture writes/cleanup: current_database/current_user/inet_server_addr/port совпадают; role не superuser/createdb/createrole/replication/bypassrls и без посторонних memberships; database owner совпадает с выделенным role. Проверить существующий marker из отдельной `_manus_test_guard` schema: версия1, run ID, DB name и OID, role name/OID совпадают с provisioning receipt. Marker создаёт только отдельный provisioner; test role получает SELECT/USAGE, не право изменять marker schema/table.

`packages/db/src/index.ts` создаёт Prisma singleton при import; DB specs также имеют top-level clients. Поэтому проверенный DATABASE_URL должен быть установлен в child environment **до загрузки** приложения/DB modules. Нельзя импортировать приложение с main URL, затем поздно переприсвоить переменную. Общий verifier не должен импортировать production singleton; использовать явный datasource для своего ограниченного read-only подключения и закрывать его до дальнейших steps.

## Точные consumers

- `scripts/test-db.mjs`: заменить legacy port/path rewriting общим guard; установить проверенный URL и RUN_DB_TESTS=1/NODE_ENV=test в child env; только после проверки marker — generate/build/migrate и последовательные spec files.
- `playwright.config.ts`: взять только новый explicit target; сохранить one worker/reuseExistingServer=false. Конфигурация/`--list` может делать pure validation без DB; actual fixture обязан проверить marker до первой mutation. Наследующие MCP/Codex/OpenCode/Hermes configs получают тот же target.
- `e2e/fixture-server.ts`: независимо проверить target/marker перед migrate и createApp; прямой запуск с legacy DATABASE_URL или несовпадающими MANUS_TEST_* отказывает. Сохранить NODE_ENV=test/SANDBOX_MODE=demo.
- `e2e/personal-runtime-flow.ts`, ветка local=true: тот же guard до owner cleanup, без pathname rewrite; сохранить ограничения owned email/task cleanup. Local=false остаётся отдельным реальным QA контрактом. Не переносить его retained URL в local tests.
- `playwright.personal.config.ts`: **не расширять paid mode ради local suite**. Изменять только если нужен явный отказ смешанного disposable/real режима; реальные ключи/реальный запуск этот patch не разрешает. DB-free isolated source-browser config остаётся DB-free.

Провести sibling search всех migrations/Prisma constructors/cleanup/DATABASE_URL consumers. Не менять production config, runtime admission, DB schema/migrations, provider policy или таймауты UI, чтобы замаскировать инфраструктурный сбой.

## Provisioning и capacity — отдельная reviewed операция

Native PG17/55433 общий: создать **новые** DB/role, не новый schema внутри manusru_e2e. Отдельный provisioner использует admin credential только сам; не передаёт его tests. До creation — точная принадлежность PG/datadir/endpoint, новые свободные имена, owner run receipt, stable22/main сохранность и свободная connection capacity. Никакого reuse существующих объектов по совпавшему prefix.

Выделенный role: LOGIN, NOSUPERUSER/NOCREATEDB/NOCREATEROLE/NOREPLICATION/NOBYPASSRLS, owner только новой DB; никаких grants/memberships на main/QA. Проверить отрицательные права на защищённые таблицы; найденный доступ — STOP, не менять защищённые grants ради теста. Не менять global max_connections или существующие roles/databases.

По parent readback max_connections20, около6client sessions. Для начального профиля: pool≤3 на Prisma client, pool_timeout20, role CONNECTION LIMIT≤6, один suite/worker одновременно; guard соединение закрывается до migrations/API/tests. Перед запуском пересчитать реальные процессы/pools и оставить резерв main/admin; текущие6 не постоянная гарантия. Не сериализовать внутренние race tests до одного запроса и не повышать connection limits/timeouts ради зелёного результата. При starvation/нехватке headroom — STOP.

Teardown только после выхода всех owned workers/docs processes: повторить DB OID/name/owner/run marker, отсутствие чужих/непонятных sessions и сохранность protected DB. Затем удалить только эту DB/role, с отдельного maintenance connection. Запретить DROP DATABASE FORCE, массовое pg_terminate_backend, DROP SCHEMA protected или подбор имён по одному prefix. Неизвестная принадлежность/изменённый OID — оставить объекты и сообщить, не удалять. Сохранить sanitized failure evidence.

## Обязательные tests и delivery

Негативы pure guard: missing run/URL, legacy fallback, main/retained/name mismatch, wrong role/host/port/schema, duplicate/unknown options, encoded/traversal variants. Негативы actual preflight: marker отсутствует/чужой, OID/owner mismatch, privileged role/membership, неверный endpoint. Каждая ошибка доказывает **0migration/fixture/cleanup child calls**. Позитив: один явно owned target неизменно проходит DB runner→Playwright→fixture→personal cleanup; исходный URL не превращается в manusru_e2e. Проверить import-order и попытку запуска напрямую с protected DATABASE_URL. Не требовать доступ к настоящим protected данным для fixture-тестов; реальный guard acceptance — только на созданной disposable DB.

Автопилот возвращает минимальный test-only diff/shared helper/tests и точный SHA; независимый source review до любых DB mutations. После provisioning — fresh full DB/default browser/full MCP matrix и остальные требуемые gates; не только failed scenario standalone. Синтетический .env, отсутствие live credentials и mock/demo transports сохраняются. `docs:record` повторно вызывает verify scripts: все children должны использовать тот же validated target/capacity, затем docs:check. Новая full green evidence не стирает старые failures. Source/harness change и tests могут войти в owner-authorized local main merge после gates; activation/publication остаются отдельными.
