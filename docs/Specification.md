# Контракт текущей итерации

Нормативные сценарии находятся в OpenSpec, а не в историческом PRD.

- AC-101–AC-104: owner-scoped FM-настройки, authenticated encryption, обязательная готовность ключа до запуска, отсутствие платёжных требований и глобального key fallback.
- AC-201–AC-205: явный self-hosted E2B, персональное FM-окружение, корректный stream/error/cleanup, устойчивые артефакты, честное обозначение demo/live.
- AC-301–AC-304: русскоязычный web-flow, личные настройки, Cloud.ru-токены и локальная браузерная приёмка.
- AC-401–AC-405: отдельные частные E2B API/sandbox-proxy маршруты, безопасная конфигурация, точный селектор шаблона и честная готовность.
- AC-501–AC-503: проверка фиксированных каталогов sandbox, ограниченная noninteractive подготовка прав и безопасный отказ до запуска агента.
- AC-601–AC-604: единый операторский бюджет новой задачи, согласованный TTL/CLI/контекст, отсутствие тарифного выбора в исполнении и безопасная активация после завершения старого запуска.

API настроек: authenticated GET/PUT/DELETE `/api/settings/fm`. GET/PUT возвращают безопасный DTO `{configured, model, updatedAt}`. Поле `configured` означает сохранённый ключ, а не проверенную доступность провайдера. Редактирование модели без нового ключа сохраняет ключ; DELETE удаляет настройку. Контракт статуса удаления сверяется с конкретным API-тестом. Произвольный endpoint от пользователя не принимается.

Список/detail/events/download защищены сессией и ownership. Отсутствие настройки отклоняет запуск до создания sandbox. Ошибка CLI не может считаться успешным окончанием. Артефакты сохраняются до завершения задачи и удаления sandbox. Реальные URL и окончательная форма вспомогательных ответов фиксируются в коде и acceptance-map после теста, а не угадываются в документации.


Контракт: [OpenSpec](../openspec/changes/cloudru-manus-web/proposal.md). Проверяемые сценарии: [acceptance-map](../openspec/changes/cloudru-manus-web/acceptance-map.md). Фактический статус: [delivery-status](delivery-status.md). Историческая версия: [upstream](upstream/README.md).

## Ручные наборы S1

[AC-701–AC-705](../openspec/changes/runtime-harness-a/specs/runtime-harness-manual/spec.md) описывают личную библиотеку ручных инструкций Claude, сохранённый набор по умолчанию, отдельный выбор для задачи, неизменяемый снимок инструкций и восстановление после конфликтов без потери черновика. Commit Автопилота 7b42229 интегрирован как 8ff8c93. Независимый code review и локальные API/DB/sandbox/web/browser проверки прошли; запись общего docs baseline выполняется существующим проверочным скриптом.

GET/POST `/api/harnesses`, PATCH/DELETE `/api/harnesses/:id` и GET/PUT `/api/runtime-preferences` используют сессию и владельца. На этапе S1 GET `/api/runtimes` показывал доступность Claude; последующие S4b/S4c/S4d добавили Codex/OpenCode/Hermes с отдельной личной проверкой. Обновление имени сравнивает исходное имя и ревизию, но само не меняет ревизию инструкций. Конфликт требует явной загрузки актуального текста; повторное сохранение не может молча перезаписать чужие изменения. Выбор для задачи не меняет default или FM-модель.

S1 хранит реальный селектор шаблона как alias, runtime version и image digest остаются неизвестными. Хеш селектора не доказывает неизменяемость образа. Исторические задачи без снимка остаются читаемыми. Свежий live-проход UI → выбранные инструкции → Claude/M2.5 → точный артефакт и подтверждённое удаление sandbox прошёл на снимке 96d89f96. Финальный commit добавил защиту удаления после переименования, CORS PATCH, восстановление UI и синхронизацию тестов; неизменность runtime-пути проверена отдельно. Receipt содержит точную область проверки.

Полный вариант A не завершён: S2 catalogue/SKILL/ZIP/public Git реализован и интегрирован; общий baseline фиксируется проверочным скриптом. S3 выбранные команды старта/keyless-проверка для Claude приняты в исходниках и live QA; main активирован после проверенной резервной копии и миграции. S4a персональная Claude-проверка принята в коде/live QA, её main-активация выполнена после резервной копии и миграции; Codex отдельно принят в S4b ниже; OpenCode отдельно принят в source/scoped QA S4c, Hermes — в scoped S4d ниже; Claude MCP принят в S5a, его активация54c314 — исторический этап. При интеграции S4d main наблюдался на принятом S4c18612ef; последующее развёртывание определяет последний применимый operations receipt. S5b web остальных runtime остаётся открытым. Универсальная поддержка native-наборов не заявляется. B/C остаются макетами для будущих представлений общей модели; production-переключатель между ними не реализован. Статус и границы: [S1 validation](evidence/runtime-harness-s1-validation.md).


## Импорт источников S2

[AC-801–AC-807](../openspec/changes/runtime-harness-a/specs/harness-source-import/spec.md) закрепляют owner-scoped preview/confirm, ограниченный ZIP/public Git transport, сохранение исходных файлов и sibling references, отдельный overlay и неизменяемый snapshotv2. Компактный preview не активирует executable/native источник: такой набор сохраняет classification «требующий подготовки»; в принятом S3 выбранный recipe допускается только после соответствующей успешной проверки и подтверждённой очистки. Наблюдаемый baseline main на 2026-10-15 — принятый S5a54c314 по [cutover receipt](../features/operations/s5a-release-staging/CUTOVER-RECEIPT.json); новые задачи также проходят персональный readiness gate Claude. Текстовые источники выполняются через существующий Claude bridge; импортер не запускает вложенный код.

Код product9b552cf и test-only f4385bd прошёл независимые обзоры и интегрирован через dc87de8; свежая полная browser-проверка15/15 на f4385bd прошла. Live ZIP/reference-сценарий на9b прошёл со второй попытки с точным55-byte download; первая54-byte попытка сохранена отдельно. [S2 validation](evidence/runtime-harness-s2-validation.md) различает локальные проверки, live UI, ограниченный public Git transport и visual QA. Baseline записывает существующий скрипт после выполнения проверок.

## S3: подготовка принята и активирована

[AC-038–AC-044](../openspec/changes/runtime-harness-a/specs/harness-preparation/spec.md): отдельная keyless syntax/preparation-проверка, owner-scoped recipe/revision, реальные шаги/cwd/export/PATH, stale-проверки, отмена/timeout и независимый durable cleanup. Локальные DB/SDK-тесты покрывают поздний create, unknown outcome, backoff и запрет удаления при незавершённой очистке; это не выдано за live chaos. Приёмка и активация S3 сохранены отдельным receipt; наблюдаемый baseline main на 2026-10-15 — S5a54c314 с сохранёнными контрактами подготовки, по [cutover receipt](../features/operations/s5a-release-staging/CUTOVER-RECEIPT.json).

Live attempt3 подтвердил npm install which/isexe, зависимость/CLI, повтор подготовки в новой Claude/M2.5 задаче, bare qa-wrapper без ремонта окружения и точные48bytes скачанного результата с cleanup404. L1/L4–L6 имеют отдельную сохранённую lineage на неизменённых validation/state/helper. [Ledger](evidence/runtime-harness-s3-validation.md) отделяет эти факты от предыдущих неудач. Операторский observed-build fingerprint не криптографическая аттестация образа; разрешённый пользователем startup-код доверенный и после запуска агента может использовать его FM authority. S3 сам по себе не принимал персональную проверку аккаунта; она отдельно принята для Claude в S4a ниже. Остальные runtime, MCP и B/C остаются будущими.

## S4a: персональная Claude-среда принята, main активирован

[AC-045–AC-051](../openspec/changes/runtime-harness-a/specs/personal-runtime/spec.md) задают owner-scoped enabled/latest-check, configuration generation и exact-attempt CAS, короткую транзакцию captured-authority перед network, сохранение check при default-only edit и отдельный task override. Operator available или сохранённый FM-ключ больше не означает личную готовность. Новая задача требует успешного актуального Claude-check с confirmed cleanup; автоматических платных фоновых проверок/TTL нет.

Новый/no-row default — M2.5, context196608; сохранённые модели и шифрование ключей не переписываются. Unknown model metadata даёт явный отказ, не fallback. Исторические snapshotv1–v3 читаются; новый v4 хранит readiness authority и выбранный legacy/source/recipe plan. Внутренний runtime-check task закрыт от обычных task/stream/artifact endpoints.

Source85776d2 интегрирован как0fce092; [ledger](evidence/runtime-personal-validation.md) фиксирует final local gates и live attempt2: native fixed-script personal nonce48bytes, selected SKILL-task download22bytes, cleanup404. Supplement24checks подтверждает default/override, cancel, model-stale409 без выделения sandbox и restore/disable/recheck semantics. Failed attempt1 retained. Main S4a уже активирован после backup/migration; отдельные receipts фиксируют активацию и ограничения запуска сервисов. Позднейшее test-only исправление exact retry-локатора сохранено отдельно; финальный baseline текущего интегрированного дерева записывает root после свежих проверок. Codex/OpenCode/Hermes, S5 и B/C не реализованы этим срезом.

## S4b: Codex принят в заявленном объёме, main активирован

[AC-052–AC-058](../openspec/changes/runtime-harness-a/specs/codex-runtime/spec.md) описывают product74f3f153: отдельные личные Claude/Codex readiness/defaults, нейтральный v5 material, keyless Codex profile/recipe, managed native context/shell controls, ограниченные native events и source/recipe в одном поддерживаемом multi-skill root. [Ledger](evidence/runtime-codex-validation.md) фиксирует actual E2B personal48bytes, bare wrapper с точным51-byte download и независимую отмену/cleanup404. Exactly-one-call supplement остаётся FAIL:9 вызовов; parser не сохраняет отдельные workdir/env arguments; наличие SKILL-файлов не доказывает семантическое использование всех skills. Integrated-source проверки и docs baseline прошли перед публикацией принятого f297958; новые хеши документации root записывает только после свежих проверок. Полный S4 PASS не заявляется.

Исторический operational reference S4b — [S4b CUTOVER_PASS](../features/operations/s4b-release-staging/CUTOVER-RECEIPT.json): API/web LaunchAgents работают из Library release f297958403ebe2998fd89d6bb837da2ae4603739, health200 и повторные readbacks подтверждены, активных работ до/после0. Protected owner state сохранён; provider-вызовов, seeded readiness, миграции или DB restore при переключении не было. Login smoke не означает новый персональный readiness PASS. Предыдущий S4a release44470392 и Documents startup failure — история; reboot readiness не доказана. S5a54c314 впоследствии активирован; этот S4b cutover — исторический.


## S5a: Claude web — принятый source/live и активация54c314

[AC-059–AC-064](../openspec/changes/runtime-harness-a/specs/claude-web-access/spec.md) закрепляют host-owned managed MCP search/fetch, строгие аргументы и ответы, durable лимиты/dedupe, отмену и bounded relay. Source4af6bef принят в опубликованном S5a54c314; исходный integrated baseline подтверждён s5a-integrated-verification.json, последующие проверки — generated evidence/docs:check. [Ledger](evidence/claude-web-access-validation.md) и [live receipt](evidence/s5a-live-acceptance.json) подтверждают personal nonce48bytes без web, enabled-relay cancel с0 provider calls, native search/fetch1/1 с completed receipts и1268-byte browser artifact, цитирующий возвращённый fetch URL. Search-description не является точной цитатой URL из search-выдачи. Все3sandbox404, postflight0. Live cancel был до provider dispatch; in-flight abort проверен локальными fixtures.

Только доверенный operator-controlled localhost pilot/E2B endpoint:8MiB — порог потреблённого трафика, не hard SDK RSS/retained-memory limit; малый максимальный chunk не установлен. TinyFish самостоятельно выполняет target DNS/redirects; caps не гарантируют billing/free tier, отмена не доказывает остановку upstream work. Другие runtime web не приняты. S5a54c314 активирован по отдельному cutover receipt; это observed integration baseline на2026-10-15. Настройки оператора: [development guide](../DEVELOPMENT_GUIDE.md).

## S4c: OpenCode принят в ограниченном объёме; активация подтверждается отдельным receipt

[AC-065–AC-072](../openspec/changes/runtime-harness-a/specs/opencode-runtime/spec.md): exactebd3986 интегрирован, локальные проверки и scoped live приняты. [Ledger](evidence/opencode-runtime-validation.md) фиксирует personal48, keyless3-step recipe, реальные reads immutable SKILL/reference, bare wrapper/result0 и точный51-byte download. Исходный attempt6 FAIL сохранён: отдельный review принимает заранее согласованную OR-ветвь source/reference, а не объявляет native skill-tool/discovery доказанным. Native workdir явно равен проверенному cwd; не заявляется отсутствие cwd override. Отдельная отмена после native-written marker завершилась interrupted/cleanup404; zero web receipts.

Integrated verification подтверждается только generated evidence и docs:check. На момент интеграции S4d source2026-10-16 main наблюдался на принятом S4c18612ef по [cutover receipt](../features/operations/s4c-release-staging/CUTOVER-RECEIPT.json); OpenCode не включается изменением checkout. Полный A/B/C не завершён: Hermes принят в отдельном ограниченном объёме S4d; S5b web остальных runtime и layout switch остаются открытыми.

Verification authority: integrated verification is established only by the generated [feature-hashes record](evidence/feature-hashes.json) and `npm run docs:check`, not this static document. Operational baseline observed at integration on2026-10-15: [S5a54c314 cutover](../features/operations/s5a-release-staging/CUTOVER-RECEIPT.json). Subsequent activation is established by the latest applicable operations receipt; the observed S4c baseline is separately established by features/operations/s4c-release-staging/CUTOVER-RECEIPT.json and subsequent deployment by the latest applicable operations receipt.


## S4d Hermes — scoped source/local/native acceptance

Candidate `62d9a9d91d989034816d57c057a50f31b4693cbf` has independent source GO; all20 exact-final local gates PASS and supplement2 scoped native acceptance is recorded; [candidate ledger](evidence/hermes-runtime-validation.md) distinguishes local checks from the separately accepted native scope. At S4d source integration on2026-10-16, main was observed on accepted S4c `18612efbf064f2aff49850bd4048fc72d1c77390`, per the [S4c operations receipt](../features/operations/s4c-release-staging/CUTOVER-RECEIPT.json). Later activation is governed by the latest applicable ops receipt. Web remains Claude-only; S5b and layout switching remain open.
