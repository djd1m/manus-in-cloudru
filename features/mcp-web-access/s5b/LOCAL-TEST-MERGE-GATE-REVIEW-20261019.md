# Независимый план test/merge gates S5b

2026-10-19. **GO на подготовку и dispatch необходимых test-harness исправлений через Автопилот Sol; запуск тестов, ресурсов и merge этим review не выполнялись.** Владелец разрешил local main merge и позднее явно разрешил новую ограниченную TinyFish-приёмку. Activation/publish остаются отдельными операциями. dz recall выполнен.

Проверенные исходные точки: integration `/tmp/cloudru-manus-s5b-release-integration-prep` **28c4f30651d340561bbee9ad8ce006f0c54b2e42**, local main **7cb3264e95d66dcf7c920050c0628e9f08cdc1bc**. `scripts/test-db.mjs` SHA f92ecf3d… принимает только localhost/127.0.0.1:55432/55433 и принудительно заменяет database на manusru_e2e. `playwright.config.ts` SHA f8d2a876… тоже заменяет pathname; fixture-server применяет migrations; personal-runtime-flow также переписывает target. `docs:record` запускает verify scripts заново с process.env. Поэтому подстановка другого имени DB в исходный DATABASE_URL не изолирует тесты.

## 1. Изоляция до любой migration/test-команды

Предпочтительный путь без изменения кода: **если55432 действительно свободен**, создать отдельный disposable PostgreSQL cluster с уникальным private datadir/владельцем, слушающий строго127.0.0.1:55432, и пустой manusru_e2e внутри него. Использовать отдельный test role и синтетический .env в изолированном checkout. Совпадение имени DB допустимо только потому, что сервер/cluster другой. Не подключать существующий retained cluster55433 и не считать новый schema в общей DB достаточным без полного аудита всех cleanup/rawSQL/migration путей.

До запуска подтвердить endpoint→PID/start-time→datadir и уникальный run marker/DB owner, пустой test target и отдельность от main/retained22. Не останавливать занятый55432, не использовать чужой cluster и не перенаправлять порт поверх существующей службы. Неизвестная принадлежность любого target — STOP.

Если разрешённый порт занят или чистый отдельный cluster невозможно доказать, нужен **узкий новый Autopilot test-harness change**. Он должен передавать один явно выбранный disposable target без переписывания имени/порта и проверять его до migrate/cleanup во всех consumers: DB runner, базовый Playwright и наследующие configs, fixture-server, personal-runtime-flow и соответствующие DB helpers. Не ослаблять guard до произвольного DATABASE_URL. Нужны отрицательные тесты main/retained targets, неверных marker/owner/schema/endpoint, пропавшей переменной и отсутствия fallback. Local coder не заменяет Автопилот. После этого — независимое source review до DB/E2E запуска.

## 2. Нулевые provider/E2B операции локальных gates

Запускать из очищенного allowlisted окружения и синтетического test .env; штатные команды используют и dotenv/config, и node --env-file, поэтому существующий личный .env копировать нельзя. Не менять HOME. Не наследовать реальные E2B/FM/TinyFish keys, live descriptors, private key-file paths или paid-test flags. NODE_ENV=test/SANDBOX_MODE=demo, dummy encryption/session values и только локальные fake transports. Native fixture output не считается live acceptance.

Зафиксировать отсутствие реального provider/E2B dispatch в используемых fixtures; неожиданный внешний запрос/попытка SDK create — STOP, не повод дать настоящие credentials. Полный paid `test:e2e:personal` исключён из local gates; используется personal:local. API4211/UI3212 и остальные test ports должны быть свободны/owned, reuseExistingServer=false; не использовать main4210/3210 или retained4234/3234. Suites с общей DB/портами выполнять последовательно. Cleanup ограничить созданными test resources, без drop/truncate общей базы и без убийства чужих процессов.

## 3. Необходимое покрытие и docs:record

На точном итоговом source: typecheck, API/sandbox/MCP/web tests, полный test:db, default browser suite, preparation, personal:local, Codex/OpenCode/Hermes local и MCP browser suites; отдельный MR15 hermes-source-browser config запускать явно, если он не входит default discovery. Skips не заменяют dedicated suites. Build обязателен. Дополнительные команды — по затронутым feature.verify/source-review gates, без новых платных сценариев.

Сначала привести OpenSpec/feature manifest в честное соответствие проверяемому scope; затем можно использовать docs:record как авторитетный deduplicated запуск перечисленных verify scripts **в том же изолированном окружении**, а недостающие suites выполнить отдельно. Не делать бессмысленный второй полный прогон только ради записи, но и не обходить recorder. После успешной записи — docs:check. Любой generated tracked drift, mid-run source change, пропуск обязательного suite или ошибка — STOP; evidence нельзя обновлять до прохождения тестов. Сохранить исходные failures и последующие исправления отдельно.

## 4. Новая разрешённая live-приёмка

Новое явное разрешение владельца снимает прежний запрет дополнительной TinyFish-попытки, но **не обнуляет**8receipts/spend4/4/user15. После isolated gates подготовить отдельно reviewed allowance ровно+1search/+1fetch и один новый POST без retry. Если меняются caps/policy revision, документировать только этот разрешённый переход относительно immutable stable22; не объявлять изменённую policy равной старому reference и не создавать новый аккаунт для сокрытия расхода.

До POST нужны exact new source/build/asset/observer binding, свежая personal/runtime readiness, owned startup, сохранность22исторических задач и budget/ownership checks. Wrapper witness, реальные native результаты, report/source и authenticated UI report/audit downloads, byte equality, cleanup404 остаются обязательными. Диагностический Docker/fixture успех их не заменяет. Unknown/failed attempt сохраняется и останавливает операцию; новый personal check, retry или расширение allowance автоматически не следуют. При успехе новые фактические totals фиксируются; при неуспехе N2 остаётся pending/NO-GO.

## 5. Source gate и local-main merge

Владелец явно разрешил **merge в local main**, поэтому недостающую live assurance нельзя превращать в неоговорённый запрет безопасной интеграции tested source. Gate merge: независимое source review всех Autopilot deltas, зелёные изолированные local gates/docs:check, clean measured commit, отсутствие секретов/QA artifacts в Git и сохранённый root work. Перед merge заново прочитать main/integration HEAD и diff; изменившийся main/конфликт/source delta требуют пересогласования технического результата, без reset/force. Product conflicts — Автопилоту.

Local merge может содержать честно отмеченное pending live acceptance; нельзя назвать его полностью принятой S5b release. Если новая live-приёмка завершится до freeze, включить только проверенные actual evidence. После merge проверить exact tree/commit и docs consistency; source-changing resolution требует соответствующих повторных tests. Операция не разрешает remote push/MR merge/tag, Library stage, migrations на main, LaunchAgent cutover или activation. Активный main release и retained QA должны остаться неизменными независимо от результата local merge.
