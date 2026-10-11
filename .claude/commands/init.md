# /init — Project Initialization

Первоначальная настройка проекта. Запусти один раз после unzip.

## Steps

1. Прочитай CLAUDE.md — главный контекст
2. Прочитай DEVELOPMENT_GUIDE.md — этапы разработки
3. Прочитай docs/validation-report.md — ограничения и решения
4. Если существует docs/insights.md — прочитай известные проблемы и решения
5. Инициализируй git:
   ```bash
   git init
   git add .
   git commit -m "chore: initial project setup from SPARC documentation"
   ```
6. Покажи пользователю:
   - Краткое описание проекта (из docs/PRD.md)
   - Список команд: /plan, /test, /deploy, /feature, /myinsights
   - Список агентов: @planner, @coder, @code-reviewer, @tdd-guide
   - Рекомендуемый первый шаг: создание E2B template (e2b-template/)
7. Спроси: "Готов начать? Какую фичу реализуем первой?"
