# Проверенные локальные источники

Из исходного Manus переиспользуются Next/Fastify/Prisma, session auth, ownership, persisted events, WebSocket и E2B commands-based CLI execution. Исторические описания bridge, платежей, очередей и внешнего storage требуют проверки по текущему runtime; их наличие в старом документе не означает действующую возможность.

Public E2B feasibility commit `8b7abfafe9b8df1044ffb57775f61f3f2ca90c09` описывает исторический private PoC и research-compatible `run-agent` с Cloud.ru FM. Template aliases являются соглашением именования и требуют собственной сборки/развёртывания. Полная network isolation, удаление данных и production-ready безопасность не доказаны этим исследованием.

Дизайн прочитан из локального Copilot globals.css: [source profile](design/source-profile.md). Исходные материалы и точные SHA: [upstream registry](upstream/README.md).


Контракт: [OpenSpec](../openspec/changes/cloudru-manus-web/proposal.md). Проверяемые сценарии: [acceptance-map](../openspec/changes/cloudru-manus-web/acceptance-map.md). Фактический статус: [delivery-status](delivery-status.md). Историческая версия: [upstream](upstream/README.md).
