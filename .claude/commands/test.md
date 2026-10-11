# /test — Run Tests

## Argument
$ARGUMENTS — scope: "all", "unit", "integration", "e2e", или конкретный путь

## Steps

1. Определи scope тестирования
2. Запусти тесты параллельно где возможно:
   ```bash
   # Unit + lint + typecheck параллельно
   npm run test:unit &
   npm run lint &
   npm run typecheck &
   wait
   ```
3. Для integration: проверь что Docker Compose запущен
4. Для e2e: проверь что E2B API key доступен
5. Покажи результаты: passed/failed/coverage
6. Если coverage < 70%: предложи написать недостающие тесты
