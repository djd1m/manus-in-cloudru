# Стратегия реализации

Переиспользовать уже существующие auth/task/events/CLI seams; добавить только необходимые FM-настройки, конфигурацию своего E2B и надёжный путь артефактов. Сохранить существующий framework stack. Не создавать новый agent engine или инфраструктурную платформу.

Три ограниченных M-среза: byok-fm, cloudru-e2b, web-workspace. Применение одних visual tokens — S, но полный account/task browser flow шире. Планы находятся в `features/`; каждый прошёл установленную K2-проверку до runtime-изменений. Тесты и независимое review выполняются после реализации, а не подразумеваются прохождением планового gate.


Контракт: [OpenSpec](../openspec/changes/cloudru-manus-web/proposal.md). Проверяемые сценарии: [acceptance-map](../openspec/changes/cloudru-manus-web/acceptance-map.md). Фактический статус: [delivery-status](delivery-status.md). Историческая версия: [upstream](upstream/README.md).
