# Критерии завершения

Работа локально принята, когда выполнены acceptance IDs OpenSpec, прошли применимые typecheck/build/unit/API/UI проверки, независимый review закрывает существенные дефекты, а документация сверена с кодом после каждой протестированной фичи.

План, наличие файла и успешный build сами по себе не доказывают пользовательский сценарий. Demo E2E не доказывает подключение Cloud.ru. Живая приёмка требует своей инфраструктуры и credentials, создания sandbox, FM-выполнения, наблюдённых событий, корректного download и уничтожения sandbox. Production-ready состояние этой итерацией не заявляется.


Контракт: [OpenSpec](../openspec/changes/cloudru-manus-web/proposal.md). Проверяемые сценарии: [acceptance-map](../openspec/changes/cloudru-manus-web/acceptance-map.md). Фактический статус: [delivery-status](delivery-status.md). Историческая версия: [upstream](upstream/README.md).
