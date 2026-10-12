# Независимая проверка упрощённых A/B/C

**Функциональные и измеримые критерии упрощения: PASS, 2026-10-12.** Прежняя техническая форма отвергнута владельцем и заменена общим сценарием «источник → короткий preview → проверить и добавить». Исходная причина и решение по девяти модулям `problem-solver-enhanced` записаны **до кода** в [DESIGN-SIMPLIFICATION.md](DESIGN-SIMPLIFICATION.md). Planner/reviewer — GPT-6 Astra; отдельный coder — GPT-6 Sol.

## Измеренное изменение

Сравнение выполнено браузером: прежний committed app.js/styles.css воспроизведён в изолированных Playwright contexts; новый интерфейс проверен на порту 3217. Действие — нажатие кнопки или выбор; текстовые поля и выбор файла считаются отдельно. Ожидание симуляции и чтение необязательных деталей не считаются действиями. Это измерение маршрутов прототипа, **не исследование реальных пользователей и не показатель конверсии**.

| Путь до готового набора | Было действий | Стало в каждом A/B/C | Ручной текст: было → стало |
|---|---:|---:|---|
| Каталог | 5 | 3 | 0 → 0 |
| Ссылка | 6 | 3 | 1 строка → 1 строка |
| npm пакет | 6 | 3 | 2 поля → 1 строка package@version |
| Обычный Markdown | 7 | 4 | 0 → 0; файл и один уточняющий выбор |

После добавления раньше открывался редактор с **11 видимыми редактируемыми контролами**; теперь обязательный этап конфигурации отсутствует. По отдельному действию «Подробнее» доступны только **имя и инструкции**. В старой форме было 0 HTML-required полей — все 11 не выдаются за обязательные. CSV-контролы skills/hooks/MCP/scripts/dependencies удалены полностью; исходный состав и версия доступны read-only. [До](evidence/simplification-before.json) · [Сравнение](evidence/simplification-comparison.json).

## Финальная проверка

`node docs/design/runtime-options/verify.mjs` ведёт в актуальный `verify-simplified.mjs`. Независимый полный прогон **PASS: 47 групп сценариев** — A: 15, B: 16, C: 16; Chromium 156.0.8078.4; старт 2026-10-12T12:48:10Z. [Отчёт](evidence/verification-simplified.json), [основной совместимый адрес](evidence/verification.json). В [receipt.json](evidence/receipt.json) подтверждено совпадение SHA-256 исходников после freeze и зафиксированы hashes **19 актуальных screenshots**.

Проверено:

- Все источники: каталог, URL, package@version, plain Markdown с единственным выбором skill/instructions, SKILL.md с metadata, ZIP drag-and-drop и явный native Claude plugin. У неизвестных удалённых/архивных источников не выдумывается список навыков. Полный локальный Markdown сохраняется и редактируется.
- Импорт и выбор совместимой среды при конфликте не меняют активную задачу/default. Текст задачи сохраняется. В composer доступны только включённые проверенные runtime с подготовленным набором.
- Имя и дополнительные инструкции сохраняются без изменения технической версии и повторной подготовки. Смена исходника/версии снимает готовность, но сохраняет авторские дополнительные инструкции и командный рецепт.
- Отдельный прямой путь собственных команд не требует package metadata. Добавление, удаление, порядок, cwd, таймаут и stop-on-error работают. Форма проверяется перед trial; полный Bash parser не заявляется.
- Поэтапные симуляции: success; failure со stop-on-error (passed/failed/skipped) и без него (passed/failed/passed, общий failed); timeout; cancel; retry; защита от позднего успеха после изменения рецепта. Команды и HTML-подобные строки отображаются инертно.
- Отдельный TinyFish/web dependency: отсутствие подключения блокирует обязательный web-набор; демонстрационный успех разрешает проверку; смена провайдера снимает готовность. Встроенный поиск FM не заявляется.
- B сохраняет доступность профиля после правки имени/инструкций, но требует явного обновления привязки после технических изменений. C сохраняет соответствующую семантику доступности ячеек.
- Клавиатура и focus, widths 320/390/768/1440 px, мобильная карточка и отдельный редактор команд; горизонтального переполнения страницы нет. **0 ошибок JavaScript, 0 внешних запросов** в проверенных сценариях.

`npm run docs:check` — **PASS: 6 feature snapshots, 25 acceptance IDs**. Это согласованность существующего принятого поведения. Новые прототипы не записывались через `docs:record` и не принимались в OpenSpec как runtime feature.

## Screenshots

| Вариант | Desktop | Короткий preview | Команды / результат | Mobile | Простая карточка |
|---|---|---|---|---|---|
| A | [Экран](evidence/a-desktop.png) | [Preview](evidence/a-import-preview.png) | [Сценарий](evidence/a-interaction.png) | [Экран](evidence/a-mobile.png) | [Карточка](evidence/a-mobile-editor.png) |
| B | [Экран](evidence/b-desktop.png) | [Preview](evidence/b-import-preview.png) | [Сценарий](evidence/b-interaction.png) | [Экран](evidence/b-mobile.png) | [Карточка](evidence/b-mobile-editor.png) |
| C | [Экран](evidence/c-desktop.png) | [Preview](evidence/c-import-preview.png) | [Сценарий](evidence/c-interaction.png) | [Экран](evidence/c-mobile.png) | [Карточка](evidence/c-mobile-editor.png) |

[Галерея](evidence/gallery-desktop.png). Мобильная задача: [A](evidence/a-mobile-composer.png), [B](evidence/b-mobile-composer.png), [C](evidence/c-mobile-composer.png).

## Границы результата

Все A/B/C содержат одинаковые функциональные сценарии с разными основными компоновками. Рекомендация A остаётся предложением; окончательный выбор владельца не зафиксирован. Измеренные короткие пути и полнота функций не подменяют пользовательскую оценку удобства.

Это интерактивные mockups: package install, shell, загрузка URL, распаковка ZIP, реальные provider/E2B calls, cleanup и runtime compatibility не проверялись. Один persistent demo-marker и локальные статусы не являются сертификатом безопасности. Future cwd/env handoff, managed runtime profiles и cleanup_pending остаются контрактами из [harness-import](../harness-import/REVIEW.md).

Галерея http://127.0.0.1:3217/; варианты `?concept=a`, `?concept=b`, `?concept=c`. Python server PID 7251, журнал `/tmp/cloudru-manus-runtime-options-3217.log`. Изменения роя ограничены `docs/design/runtime-options`; приложение, backend, БД, .env, ключи, source manifests, инфраструктура и процесс 3210 не менялись. `localStorage` v4 и кнопка «Сбросить демо» дают воспроизводимый старт. Сервер можно остановить `kill 7251` после проверки PID. Реальная реализация ожидает выбора владельца.
