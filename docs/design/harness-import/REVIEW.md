# Независимая проверка исследования

**2026-10-12 · PASS для research/design DRAFT.** Этот статус относится к согласованности предложения и источников. Импорт не реализован; runtime, UI/E2E, Cloud.ru и E2B не принимались.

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
