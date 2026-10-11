# Основные потоки — целевой контракт

```text
save_settings(session, model, optional_key):
  require authenticated session; validate input
  if key supplied: encrypt(key, server_key, fresh_nonce, AAD=user_id)
  else: retain user's existing encrypted key
  upsert user's settings; return {configured, model, updatedAt}

submit_task(session, text):
  require authenticated session and valid own FM configuration
  decrypt only owner's key; create owned task; start configured adapter
  live: require explicit own E2B destination/control credential/template
  demo: record/show explicitly synthetic execution mode
  stream events; buffer incomplete CLI JSON lines
  nonzero/rejected command => failed; never successful fallback
  collect bounded safe artifact bytes to durable owner-scoped storage
  persist artifacts then completed state
  finally destroy only the created sandbox

download(session, task_id, artifact_id):
  require owner; validate artifact reference; read durable bytes
  return attachment with safe filename/content handling
```

Это схема требуемого поведения. Завершение реализации каждого шага подтверждается тестами отдельно.


Контракт: [OpenSpec](../openspec/changes/cloudru-manus-web/proposal.md). Проверяемые сценарии: [acceptance-map](../openspec/changes/cloudru-manus-web/acceptance-map.md). Фактический статус: [delivery-status](delivery-status.md). Историческая версия: [upstream](upstream/README.md).
