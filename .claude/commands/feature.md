# /feature — Full Feature Lifecycle

Полный цикл разработки фичи: план → валидация → реализация → ревью.

## Argument
$ARGUMENTS — название фичи (например: "sandbox-lifecycle", "event-streaming", "billing")

## Steps

### 1. PLAN
- Прочитай docs/PRD.md и docs/Specification.md для контекста фичи
- Используй skill `sparc-prd-manual` для создания мини-документации:
  - docs/features/$ARGUMENTS/spec.md — спецификация фичи
  - docs/features/$ARGUMENTS/pseudocode.md — алгоритмы
  - docs/features/$ARGUMENTS/tasks.md — задачи для реализации
- Сверься с docs/Architecture.md для технических решений

### 2. VALIDATE
- Используй skill `requirements-validator` для проверки:
  - User stories из spec.md: INVEST score ≥ 70
  - Acceptance criteria: SMART score ≥ 70
  - Если score < 50: BLOCKED → вернись к PLAN
- Сгенерируй BDD сценарии → docs/features/$ARGUMENTS/tests.feature

### 3. IMPLEMENT
- Создай ветку: `git checkout -b feat/$ARGUMENTS`
- Реализуй по tasks.md, используя parallel Task tool для независимых подзадач
- Коммить после каждого логического изменения
- Пиши тесты параллельно с кодом

### 4. REVIEW
- Используй skill `brutal-honesty-review` для ревью:
  - Security vulnerabilities
  - Performance issues
  - Code quality
  - Test coverage
- Исправь все CRITICAL issues
- `git push origin feat/$ARGUMENTS`
- Покажи summary пользователю

## Output
- docs/features/$ARGUMENTS/ — полная документация фичи
- Рабочий код в соответствующих apps/ и packages/
- Тесты с coverage report
