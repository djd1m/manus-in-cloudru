# Риски и проверки текущей итерации

Наивысший приоритет: чужой ключ/задача/файл не доступны; plaintext FM-ключ не попадает в DTO, логи или события; повреждённый ciphertext и неверный server key останавливают запуск; отсутствующая live-конфигурация не выбирает публичный E2B или demo автоматически.

Проверки жизненного цикла: JSON на границе chunks, CLI с nonzero после result, rejected command, отмена, cleanup, артефакты после terminal result и сохранность скачивания после kill. Проверки артефактов включают путь, размер, binary integrity и ownership.

UI-приёмка использует настоящий локальный browser/API/PostgreSQL; sandbox допускает явно указанный demo-адаптер. Она покрывает аккаунт, настройки, reload без ключа в браузере, задачу, события, результат, download, logout и узкий экран. Live Cloud.ru проверяется отдельно. Для каждой протестированной фичи обновляется OpenSpec evidence; `npm run docs:check` используется после появления соответствующего скрипта.


Контракт: [OpenSpec](../openspec/changes/cloudru-manus-web/proposal.md). Проверяемые сценарии: [acceptance-map](../openspec/changes/cloudru-manus-web/acceptance-map.md). Фактический статус: [delivery-status](delivery-status.md). Историческая версия: [upstream](upstream/README.md).
