# Независимая проверка исследования

**2026-10-12 · PASS для исходного research/design DRAFT до дополнения startup recipe.** Этот статус относится к согласованности исходного предложения и источников. Импорт не реализован; runtime, UI/E2E, Cloud.ru и E2B не принимались. Новый раздел команд старта описан отдельно ниже и не наследует прежний независимый PASS автоматически.

Работу выполнил выделенный исследовательский рой: два независимых GPT-6 Astra исследователя (native formats и product UX), затем product UX researcher прочитал итоговые README, UX-FLOWS, ACCEPTANCE и runtime matrix. Native researcher отдельно проверил согласованность продуктовой матрицы со своими источниками. Применялась OpenAI Docs skill для Codex; использованы официальные страницы и безопасные локальные исходники, без чтения credentials.

Первый review выявил четыре замечания, исправленные до повторной проверки:

1. Skills со scripts теперь относятся к исполняемому классу, а не автоматически к instruction-only MVP.
2. Предпросмотр показывает нейтральный статус распознанного формата; зелёные ticks не имитируют проверенный запуск четырёх runtime.
3. Сценарий несовместимости Hermes указывает конкретный неподдерживаемый hook/API, сохраняя возможность portable skill subset.
4. Native plugin execution fixture отделён от минимального этапа импорта инструкций и относится к допуску executable adapter.

Повторный reviewer подтвердил закрытие всех четырёх замечаний и отсутствие блокирующих замечаний к исследованию. Дополнительно согласованы npm/archive/session ZIP возможности актуального Claude, отличие `/plugin` UI от headless `-p`, отсутствие доказанного native ZIP-import Hermes, discovery leaks при использовании только отдельного config HOME и реальная передача `FM_API_KEY` в guest существующим Manus launcher.

Проверки агрегирующего агента:

- `npm run docs:check` — **PASS**, 6 feature snapshots и 25 acceptance IDs совпали с существующим passing evidence. Команда запускалась один раз в режиме `check`; `docs:record` не запускался.
- `git diff --check -- docs/design/harness-import` — без замечаний; новые untracked Markdown дополнительно проверены через `git diff --no-index --check /dev/null <file>`.
- Git status после исследования содержит только новый каталог `docs/design/harness-import/` относительно исходного чистого состояния.

Не менялись текущие мокапы `runtime-options`, сервер 3217, приложение, manifests/production evidence, `.next`, зависимости, API, БД, VM или runtime configurations. Команды установки и `npx` не выполнялись. Содержимое proposal acceptance — будущие проверки, не результаты тестов.

## Дополнение по запросу владельца: команды старта

В README, UX-FLOWS, ACCEPTANCE и runtime-compatibility согласован новый `startup_recipe`. Старое ограничение касается автоматического исполнения поля источника; явно заданный advanced рецепт допускается после preview и отдельной проверки. Содержит два уровня validation, same-session cwd/env, порядок/exit codes, stop-on-first-failure, общий лимит, отмену, fresh-instance и stale-result semantics. HI-17…HI-26 остаются предложением приёмки.

Агрегирующий агент выполнил самопроверку согласованности дополнения; отдельного независимого review новых текстов не было. UX flow передан владельцу параллельного роя `runtime_ux_swarm`, который подтвердил согласованность с brief и отдельно обновляет/проверяет интерактивные мокапы. Его будущие результаты не приписываются этому документу.

Статическая проверка и тестовые песочницы описаны как будущая реализация. Shell-команды примеров здесь не запускались. Текущий FM key в guest, необходимость будущего изменения credential timing и ограничение сети FM/DNS отражены явно; успешная keyless подготовка не объявлена решением credential exposure при дальнейшем запуске агента.

После дополнения `npm run docs:check` повторно **PASS** (6 существующих feature snapshots / 25 production acceptance IDs); `git diff --check -- docs/design/harness-import` и локальные ссылки **PASS**. В DRAFT имеется 26 уникальных предложенных HI-сценариев; они не входят в production evidence и не считаются выполненными. Изменения этого дополнения ограничены пятью Markdown-файлами данного каталога; параллельный код мокапов не редактировался этим агентом.

## Точечные исправления после независимого Astra review

Владелец основного потока передал три замечания независимого review. В пяти DRAFT-документах уточнены:

1. Финальные cwd и пользовательские non-secret exports должны явно попасть в actual CLI через будущий adapter handoff; SDK процессы не наследуют их автоматически. Platform/provider/profile поля защищены от override. HI-18 проверяет именно CLI.
2. Keyless runtime profile создаётся до native preparation; install и CLI используют одну config identity/home. Нынешний `run-agent.py` требует FM key перед init, поэтому нужен будущий refactor. Новый HI-27 проверяет загрузку sentinel plugin/skill реальным CLI, а не code 0 install.
3. Cleanup результат отделён от результата шагов. Ошибка kill означает `cleanup_pending` / `not_cleaned`, а не гарантированное удаление sandbox. Новый HI-28 проверяет ошибку и последующее подтверждение очистки.

Это закрытие замечаний в проектном контракте, не evidence реализованной функции. Повторное независимое утверждение исправленного текста этим документом не заявляется. Дополнение не блокирует отдельную работу над демонстрационными A/B/C.

После этих исправлений: `npm run docs:check` — **PASS** (6 snapshots / 25 production acceptance IDs), whitespace и локальные ссылки — **PASS**; в DRAFT теперь 28 уникальных HI-сценариев. Реальные команды startup, sandbox и CLI не запускались.
