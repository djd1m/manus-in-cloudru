# CopyButton placement: UI копирования должна быть рядом с контентом, а не в заголовке события

**Date:** 2026-02-19
**Tags:** #ui #ux #react #copy-button #task-events

## Symptoms

Кнопка копирования отображалась в заголовке события рядом с меткой "Завершено" и временем. Пользователь справедливо указал: копировать надпись "Завершено" бессмысленно — нужно копировать сам результат задачи.

## Diagnostic

Обратная связь от пользователя при UI-тестировании.

## Root Cause

CopyButton была размещена в `<div className="flex items-center gap-2">` рядом с label и timestamp, вместо того чтобы быть рядом с контентом результата. Также кнопка показывалась даже когда `data.result` отсутствовал (дефолтная строка "Задача завершена").

## Solution

1. Перенести CopyButton в блок с контентом результата (`position: absolute, right-0 top-0`).
2. Показывать кнопку только при наличии реального `data.result` (`hasResult = isComplete && Boolean(event.data.result)`).

```tsx
// Before (wrong — in header)
<div className="flex items-center gap-2">
  <span>{label}</span>
  <time>{time}</time>
  {isComplete && <CopyButton text={message} />}
</div>

// After (correct — near content)
<div className="relative mt-1 text-sm">
  {hasResult && <CopyButton text={message} className="absolute right-0 top-0" />}
  <MarkdownRenderer content={message} />
</div>
```

## Prevention

- Размещать UI-элементы действий (копирование, скачивание) рядом с контентом, к которому они относятся, а не в заголовках.
- Всегда проверять: есть ли что копировать, прежде чем показывать кнопку.
- Принцип: action button proximity = content proximity, не metadata proximity.
