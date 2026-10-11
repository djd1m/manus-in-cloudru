# Контракт текущей итерации

Нормативные сценарии находятся в OpenSpec, а не в историческом PRD.

- AC-101–AC-104: owner-scoped FM-настройки, authenticated encryption, обязательная готовность ключа до запуска, отсутствие платёжных требований и глобального key fallback.
- AC-201–AC-205: явный self-hosted E2B, персональное FM-окружение, корректный stream/error/cleanup, устойчивые артефакты, честное обозначение demo/live.
- AC-301–AC-304: русскоязычный web-flow, личные настройки, Cloud.ru-токены и локальная браузерная приёмка.

Планируемый API настроек: authenticated GET/PUT/DELETE `/api/settings/fm`. GET/PUT возвращают безопасный DTO `{configured, model, updatedAt}`. Поле `configured` означает сохранённый ключ, а не проверенную доступность провайдера. Редактирование модели без нового ключа сохраняет ключ; DELETE удаляет настройку. Контракт статуса удаления сверяется с конкретным API-тестом. Произвольный endpoint от пользователя не принимается.

Список/detail/events/download защищены сессией и ownership. Отсутствие настройки отклоняет запуск до создания sandbox. Ошибка CLI не может считаться успешным окончанием. Артефакты сохраняются до завершения задачи и удаления sandbox. Реальные URL и окончательная форма вспомогательных ответов фиксируются в коде и acceptance-map после теста, а не угадываются в документации.


Контракт: [OpenSpec](../openspec/changes/cloudru-manus-web/proposal.md). Проверяемые сценарии: [acceptance-map](../openspec/changes/cloudru-manus-web/acceptance-map.md). Фактический статус: [delivery-status](delivery-status.md). Историческая версия: [upstream](upstream/README.md).
