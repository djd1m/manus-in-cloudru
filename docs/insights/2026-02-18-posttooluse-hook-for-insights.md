# Claude Code hooks: PostToolUse vs Stop для auto-commit инсайтов

**Date:** 2026-02-18
**Tags:** #claude-code #hooks #dx #automation

## Symptoms

Инсайты, записанные в `docs/insights/` через `/myinsights`, коммитились только
при завершении ответа Claude (Stop hook). Если после записи инсайта Claude
продолжал работать (редактировал код, запускал тесты), коммит откладывался.
В случае сбоя или прерывания сессии инсайт мог быть потерян.

## Diagnostic

Проанализированы доступные типы хуков Claude Code:

| Hook          | Когда срабатывает                | Подходит? |
|---------------|----------------------------------|-----------|
| `Stop`        | Claude закончил отвечать         | Неточно — привязан к ответу, а не к действию |
| `PostToolUse` | После каждого вызова инструмента | Точно — можно отловить момент записи файла |
| `PreToolUse`  | Перед вызовом инструмента        | Слишком рано — файл ещё не записан |
| `SessionEnd`  | При выходе из сессии             | Слишком поздно, нельзя вызывать Claude |

## Root Cause

`Stop` хук семантически неверен для этой задачи. Он привязан к жизненному циклу
ответа Claude, а не к моменту создания инсайта. Инсайт создаётся через `Write`
или `Edit` — значит, хук должен реагировать на эти инструменты.

## Solution

Заменили `Stop` на `PostToolUse` с матчером `Write|Edit` в `.claude/settings.json`:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "command",
            "command": "bash -c 'changed=$(git diff --name-only -- docs/insights.md docs/insights/ 2>/dev/null); untracked=$(git ls-files --others --exclude-standard docs/insights/ 2>/dev/null); if [ -n \"$changed\" ] || [ -n \"$untracked\" ]; then git add docs/insights.md docs/insights/ 2>/dev/null && git commit -m \"docs: auto-capture insights\"; fi'"
          }
        ]
      }
    ]
  }
}
```

Ключевые решения:
- **Матчер `Write|Edit`** — regex, срабатывает на оба инструмента записи
- **`git diff --name-only -- docs/insights.md docs/insights/`** — проверка только файлов инсайтов
- **`git ls-files --others`** — отлов новых (untracked) файлов
- **Быстрый exit** — если изменений в инсайтах нет, команда завершается мгновенно

## Prevention

При выборе типа хука для автоматизации в Claude Code:

1. Определи **событие-триггер** — что именно должно запустить автоматизацию
2. `PostToolUse` с матчером — для реакции на конкретные действия (запись файлов, выполнение команд)
3. `Stop` — для финализации (форматирование, линтинг) после ответа
4. Всегда добавляй guard-условие в команду (проверку `git diff` по конкретному пути), чтобы хук не выполнял лишних действий при срабатывании на нерелевантных файлах
