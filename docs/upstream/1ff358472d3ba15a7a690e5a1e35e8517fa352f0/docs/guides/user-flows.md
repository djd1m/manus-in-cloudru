# МанусРУ — Документация пользовательских и административных потоков

> **Версия:** 1.0
> **Дата:** 2026-02-19
> **Аудитория:** Разработчики, DevOps, технические менеджеры

---

## Содержание

### Пользовательские потоки
1. [Регистрация и вход](#1-регистрация-и-вход)
2. [Создание задачи](#2-создание-задачи)
3. [Мониторинг выполнения](#3-мониторинг-выполнения)
4. [Получение результата](#4-получение-результата)
5. [Управление задачами](#5-управление-задачами)
6. [Повторное создание задачи](#6-повторное-создание-задачи)

### Административные потоки
7. [Деплой новой версии](#7-деплой-новой-версии)
8. [Мониторинг здоровья системы](#8-мониторинг-здоровья-системы)
9. [Реагирование на инциденты](#9-реагирование-на-инциденты)
10. [Управление пользователями](#10-управление-пользователями)
11. [Обновление E2B шаблона](#11-обновление-e2b-шаблона)
12. [Бэкап и восстановление](#12-бэкап-и-восстановление)

### Системные потоки
13. [Жизненный цикл sandbox](#13-жизненный-цикл-sandbox)
14. [Event streaming pipeline](#14-event-streaming-pipeline)
15. [Обработка ошибок](#15-обработка-ошибок)

---

## Персоны пользователей

| Персона | Роль | Типичные задачи | Тарифный план |
|---------|------|-----------------|---------------|
| **Анна** — фрилансер | Автоматизирует рутину | Исследования рынка, отчёты, парсинг данных | Starter (990₽/мес) |
| **Дмитрий** — предприниматель | Экономит время | Анализ конкурентов, создание лендингов | Pro (2,990₽/мес) |
| **Мария** — аналитик | Агрегирует данные | Сбор из 10 источников, сводные таблицы | Pro (2,990₽/мес) |
| **Алексей** — разработчик | Прототипирует быстро | Генерация и запуск кода, API-интеграции | Pro (2,990₽/мес) |

---

# Пользовательские потоки

## 1. Регистрация и вход

### 1.1 Регистрация нового пользователя

```mermaid
sequenceDiagram
    actor User as Пользователь
    participant Browser as Браузер (Next.js)
    participant API as Fastify API
    participant DB as PostgreSQL

    User->>Browser: Открывает /register
    Browser->>User: Форма: email, имя, пароль

    User->>Browser: Заполняет и отправляет форму
    Browser->>API: POST /api/auth/register\n{ email, name, password }

    API->>API: Zod-валидация (RegisterBodySchema)
    alt Ошибка валидации
        API-->>Browser: 400 VALIDATION_ERROR\n{ details: [...] }
        Browser-->>User: "Неверные данные регистрации"
    end

    API->>DB: SELECT user WHERE email = ?
    alt Email уже занят
        DB-->>API: Найден существующий пользователь
        API-->>Browser: 409 EMAIL_TAKEN
        Browser-->>User: "Пользователь с таким email уже существует"
    end

    API->>API: argon2id hash(password)\n{ memoryCost: 19456, timeCost: 2 }
    API->>DB: INSERT user\n{ email, name, passwordHash, plan: 'free' }
    DB-->>API: { id, email, name, plan }

    API->>API: Lucia Auth: createSession(userId)
    API->>API: createSessionCookie(sessionId)
    API-->>Browser: 201 { id, email, name, plan }\nSet-Cookie: auth_session=...

    Browser->>Browser: Сохранить пользователя в состояние
    Browser-->>User: Редирект на /tasks\n"Добро пожаловать!"
```

**Ограничения:**
- Скорость регистрации: не ограничена (только login rate-limited)
- Пароль: минимум 8 символов (Zod schema)
- Email: уникальный, строчные буквы
- Начальный план: `free` (3 задачи/день, Sonnet, таймаут 10 мин)

---

### 1.2 Вход в аккаунт

```mermaid
sequenceDiagram
    actor User as Пользователь
    participant Browser as Браузер (Next.js)
    participant API as Fastify API
    participant Limiter as Rate Limiter (in-memory)
    participant DB as PostgreSQL

    User->>Browser: Открывает /login
    User->>Browser: Вводит email + пароль

    Browser->>API: POST /api/auth/login\n{ email, password }

    API->>Limiter: isExceeded(ip)?
    alt Превышен лимит (5 попыток / 5 мин)
        Limiter-->>API: true
        API-->>Browser: 429 RATE_LIMIT_EXCEEDED\nRetry-After: N сек
        Browser-->>User: "Слишком много попыток входа.\nПовторите через N сек."
    end

    API->>DB: SELECT user WHERE email = ?
    alt Пользователь не найден
        API->>API: hash(password) — защита от timing attack
        API->>Limiter: increment(ip)
        API-->>Browser: 401 INVALID_CREDENTIALS
        Browser-->>User: "Неверный email или пароль"
    end

    API->>API: argon2.verify(passwordHash, password)
    alt Неверный пароль
        API->>Limiter: increment(ip)
        API-->>Browser: 401 INVALID_CREDENTIALS
        Browser-->>User: "Неверный email или пароль"
    end

    API->>API: Lucia Auth: createSession(userId)
    API-->>Browser: 200 { id, email, name, plan }\nSet-Cookie: auth_session=...

    Browser-->>User: Редирект на /tasks
```

**Безопасность:**
- Rate limiting: 5 попыток с одного IP за 5 минут
- Constant-time comparison: hash вычисляется даже при отсутствии пользователя
- Session cookie: HttpOnly, Secure, SameSite=Lax
- Пароли: argon2id (PHC format, params хранятся в хэше)

---

### 1.3 Выход из аккаунта

```mermaid
sequenceDiagram
    actor User as Пользователь
    participant Browser as Браузер
    participant API as Fastify API
    participant DB as PostgreSQL (sessions)

    User->>Browser: Нажимает "Выйти"
    Browser->>API: POST /api/auth/logout\nCookie: auth_session=...

    API->>API: authenticate middleware\nvalidateSession(sessionId)
    API->>DB: DELETE session WHERE id = sessionId
    API-->>Browser: 200 { success: true }\nSet-Cookie: auth_session="" (blank, expires past)

    Browser->>Browser: Очистить состояние пользователя
    Browser-->>User: Редирект на /login
```

---

## 2. Создание задачи

### 2.1 Полный поток создания задачи

```mermaid
sequenceDiagram
    actor User as Пользователь
    participant Dialog as TaskCreateDialog (React)
    participant Store as TaskStore (Zustand)
    participant API as POST /api/tasks
    participant Limiter as Rate Limiter
    participant DB as PostgreSQL
    participant Executor as executeTask (async)

    User->>Dialog: Открывает диалог "Новая задача"
    Dialog-->>User: Форма: Textarea (до 10000 символов)\n+ Select шаблона (необязательно)

    User->>Dialog: Вводит описание задачи
    Note over Dialog: Примеры шаблонов:\n• Исследование и анализ\n• Генерация кода\n• Браузерный сбор данных\n• Создание веб-приложения\n• Генерация документов

    User->>Dialog: (опционально) Выбирает шаблон
    User->>Dialog: Нажимает "Создать задачу"

    Dialog->>Dialog: Валидация: text.trim() не пустой
    Dialog->>Store: createTask(text, template)
    Store->>API: POST /api/tasks\n{ text, template? }

    API->>API: authenticate middleware\n(проверка session cookie)
    alt Не авторизован
        API-->>Store: 401 Unauthorized
        Store-->>Dialog: throw Error
        Dialog-->>User: toast.error("Не удалось создать задачу")
    end

    API->>API: Zod валидация (CreateTaskBodySchema)\ntext: max 10000 символов
    API->>Limiter: isExceeded(ip)?
    alt Rate limit превышен (10 задач/мин)
        API-->>Store: 429 RATE_LIMIT_EXCEEDED\nRetry-After: N сек
        Store-->>Dialog: throw Error
        Dialog-->>User: toast.error("Слишком много запросов")
    end

    API->>Limiter: increment(ip)
    API->>DB: INSERT task\n{ userId, text, template, status: 'pending' }
    DB-->>API: { id, createdAt }

    API->>API: setImmediate(() => executeTask(...))
    Note over API: Запуск в фоне — не блокирует ответ

    API-->>Store: 201 { taskId, status: 'pending', createdAt }
    Store-->>Dialog: taskId
    Dialog->>Dialog: setOpen(false), reset form
    Dialog-->>User: toast.success("Задача создана")
    Dialog->>Dialog: router.push(`/tasks/${taskId}`)
```

---

### 2.2 Шаблоны задач

| Шаблон | Значение | Описание | Subagents |
|--------|----------|----------|-----------|
| `research` | Исследование и анализ | Параллельный поиск + синтез | researcher x N |
| `code` | Генерация кода | Написание + тесты + запуск | coder, reviewer |
| `browse` | Браузерный сбор | Навигация + парсинг + структура | browser-agent |
| `webapp` | Создание веб-приложения | HTML/CSS/JS + preview URL | coder, reviewer |
| `document` | Генерация документов | Отчёты, таблицы, презентации | writer |

**Без шаблона:** Claude Code получает задачу без специфической конфигурации subagents.

---

### 2.3 Валидация при создании задачи

```
CreateTaskBodySchema (Zod):
  text: string
    .min(1, "Описание не может быть пустым")
    .max(10000, "Максимум 10000 символов")
  template: enum(['research','code','browse','webapp','document'])
    .optional()
    .nullable()
```

---

## 3. Мониторинг выполнения

### 3.1 Real-time мониторинг через WebSocket

```mermaid
sequenceDiagram
    actor User as Пользователь
    participant Page as TaskDetailPage (React)
    participant Store as TaskStore (Zustand)
    participant API as GET /api/tasks/:id
    participant WS as WebSocket /api/tasks/:id/stream
    participant DB as PostgreSQL

    User->>Page: Открывает /tasks/{id}
    Page->>Store: fetchTask(id)
    Store->>API: GET /api/tasks/:id

    API->>API: authenticate + ownership check
    API->>DB: SELECT task + events WHERE id = ?
    DB-->>API: { task, events[] }
    API-->>Store: 200 { task, events }
    Store-->>Page: currentTask, events (история)

    Page->>Store: connectStream(id)
    Store->>WS: new WebSocket(`/api/tasks/${id}/stream`)
    WS-->>Store: onopen: wsStatus = 'connected'
    Store-->>Page: Иконка Wifi (зелёная)

    loop Пока задача выполняется
        WS->>Store: onmessage: SandboxEvent (JSON)
        Store->>Store: addEvent(event)
        Store-->>Page: Обновление events[]
        Page-->>User: Новое событие в ленте
    end

    alt Задача завершена
        WS->>Store: { type: 'task_complete', ... }
        Store->>Store: currentTask.status = 'completed'
        Store-->>Page: Отображение артефактов
    end

    alt Ошибка соединения
        WS-->>Store: onclose / onerror
        Store-->>Page: wsStatus = 'disconnected'\nИконка WifiOff (красная)
    end

    Page->>Store: disconnectStream() (при unmount)
    Store->>WS: ws.close()
```

---

### 3.2 Типы событий (SandboxEvent)

| Тип события | Отображение в UI | Описание |
|-------------|-----------------|----------|
| `status_changed` | Бейдж статуса | Смена статуса задачи |
| `agent_message` | "Claude думает: ..." | Рассуждения и планирование агента |
| `tool_call` | "Запускаю: pip install pandas" | Вызов инструмента (Bash, Read, Write) |
| `tool_result` | Вывод команды | Результат выполнения инструмента |
| `subagent_spawn` | "Запущен агент: researcher" | Создание параллельного subagent |
| `file_created` | "Создан файл: report.md" | Новый файл в /artifacts/ |
| `console_output` | Консольный лог (stdout/stderr) | Прямой вывод из sandbox |
| `task_complete` | "Задача завершена" | Финальное событие |
| `artifacts_ready` | Список файлов | Артефакты собраны из /artifacts/ |
| `error` | Красная карточка с описанием | Ошибка выполнения |

---

### 3.3 Управление выполнением: прерывание задачи

```mermaid
sequenceDiagram
    actor User as Пользователь
    participant Page as TaskDetailPage
    participant Store as TaskStore
    participant API as POST /api/tasks/:id/interrupt
    participant DB as PostgreSQL
    participant WS as WebSocket broadcast
    participant Executor as executeTask loop

    User->>Page: Нажимает "Прервать" (кнопка видна при статусе executing/creating_sandbox)
    Page->>Store: interruptTask(taskId)
    Store->>API: POST /api/tasks/:id/interrupt

    API->>API: authenticate + ownership check
    API->>DB: SELECT task WHERE id = ?

    alt Задача не активна
        API-->>Store: 409 TASK_NOT_RUNNING
        Store-->>Page: Показать сообщение об ошибке
    end

    API->>DB: UPDATE task SET status = 'interrupted'
    API->>WS: broadcast({ type: 'status_changed', data: { status: 'interrupted' } })

    API-->>Store: 200 { taskId, status: 'interrupted' }
    Store-->>Page: Обновить статус задачи

    Note over Executor: На следующей итерации цикла:\ntask = await taskRepository.getById(taskId)\nif task.status === 'interrupted' → break

    Executor->>Executor: break из цикла событий
    Note over Executor: finally блок:\nwsManager.cleanup(taskId)\nsandbox.kill()
```

---

## 4. Получение результата

### 4.1 Просмотр и скачивание артефактов

```
Поток получения артефактов:

1. Claude Code сохраняет файлы в /artifacts/ в sandbox
2. ArtifactCollector.collect(sandbox) читает /artifacts/
3. Событие artifacts_ready отправляется через WebSocket
4. taskRepository.setArtifacts(taskId, files) сохраняет пути в DB
5. Пользователь видит список файлов в TaskDetailPage
```

**Страница деталей задачи — секция артефактов:**

```
┌─────────────────────────────────────────────┐
│ Артефакты                                   │
├─────────────────────────────────────────────┤
│ report.md                        12.3 КБ    │
│ data.csv                          3.1 КБ    │
│ charts/market_share.png           45.2 КБ   │
└─────────────────────────────────────────────┘
```

**Правила хранения:**
- Платные планы: 30 дней
- Бесплатный план: 7 дней
- Максимальный размер файла: 50 МБ
- Файлы >10 МБ: только скачивание (без инлайн-превью)

**Поддерживаемые форматы для превью:**
- Markdown (.md) — рендеринг
- HTML (.html) — iframe preview
- Изображения (.png, .jpg, .gif) — встроенный просмотр
- Код (.py, .js, .ts, .json) — подсветка синтаксиса
- CSV — таблица

---

### 4.2 Поделиться результатом (публичная ссылка)

```mermaid
sequenceDiagram
    actor User as Пользователь
    participant Browser as Браузер
    participant API as API
    participant DB as PostgreSQL

    User->>Browser: Нажимает "Поделиться"
    Browser->>API: POST /api/tasks/:id/share

    API->>DB: INSERT shared_result\n{ taskId, publicToken: uuid(), expiresAt: now()+30d }
    DB-->>API: { publicToken }

    API-->>Browser: 201 { url: "https://manusru.ru/s/{publicToken}" }
    Browser-->>User: Ссылка скопирована в буфер обмена\n"Ссылка действительна 30 дней"

    Note over Browser: Публичная ссылка — только чтение\nДоступна без авторизации
```

---

## 5. Управление задачами

### 5.1 Список задач (фильтрация и просмотр)

```
GET /api/tasks?status={status}

Параметры фильтрации (TaskListQuerySchema):
  status?: 'pending' | 'creating_sandbox' | 'executing' | 'completed' | 'failed' | 'interrupted'
  (без параметра — все задачи пользователя)

Ответ:
  { tasks: [{ id, text, template, status, createdAt, completedAt }] }
```

**Страница /tasks — разметка:**

```
┌──────────────────────────────────────────────────┐
│ Мои задачи                    [+ Новая задача]   │
├──────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────────┐ │
│ │ [Анализ рынка CRM]              executing    │ │
│ │ Шаблон: Исследование    3 мин назад    [--]  │ │
│ └──────────────────────────────────────────────┘ │
│ ┌──────────────────────────────────────────────┐ │
│ │ [Лендинг для цветочного магазина]  completed │ │
│ │ Шаблон: Веб-приложение  вчера      [-->]     │ │
│ └──────────────────────────────────────────────┘ │
│                                                   │
│ (пусто — нет задач)                              │
│   [иконка] Нет задач                             │
│   Создайте первую задачу...                      │
└──────────────────────────────────────────────────┘
```

---

### 5.2 Удаление задачи

```mermaid
flowchart TD
    A[Пользователь нажимает Delete] --> B{Задача принадлежит пользователю?}
    B -- Нет --> C[403 Forbidden\n'Нет доступа к этой задаче']
    B -- Да --> D{Статус задачи}
    D -- executing или creating_sandbox --> E[409 TASK_ACTIVE\n'Нельзя удалить активную задачу']
    D -- completed / failed / interrupted / pending --> F[DELETE /api/tasks/:id]
    F --> G[taskRepository.delete\nУдалить из DB]
    G --> H[204 No Content]
    H --> I[Обновить список задач в UI]
    E --> J[Сначала прервите задачу]
    J --> K[POST /api/tasks/:id/interrupt]
    K --> L[Статус: interrupted]
    L --> F
```

**Примечание:** Удалить можно только неактивную задачу. Для удаления активной задачи сначала нужно её прервать.

---

## 6. Повторное создание задачи

### 6.1 Поток "на основе предыдущей"

```mermaid
sequenceDiagram
    actor User as Пользователь
    participant Page as TaskDetailPage
    participant Dialog as TaskCreateDialog
    participant Store as TaskStore

    User->>Page: Просматривает завершённую задачу
    User->>Page: Нажимает "Повторить / Создать похожую"

    Page->>Dialog: Открыть диалог с prefilled текстом\n(text = task.text, template = task.template)
    Dialog-->>User: Диалог открыт с заполненными полями

    User->>Dialog: Редактирует описание (при необходимости)
    User->>Dialog: Нажимает "Создать задачу"

    Dialog->>Store: createTask(newText, template)
    Note over Store: Далее — стандартный поток создания задачи
```

**UX-паттерн:** Кнопка "Повторить" доступна только для задач со статусом `completed`, `failed`, или `interrupted`.

---

# Административные потоки

## 7. Деплой новой версии

### 7.1 CI/CD Pipeline (zero-downtime)

```mermaid
flowchart TD
    A[git push to main] --> B[GitHub Actions: CI]
    B --> C[pnpm install + build]
    C --> D[vitest run\nВсе тесты]
    D --> E{Тесты прошли?}
    E -- Нет --> F[Fail: notify Slack\nСтоп деплой]
    E -- Да --> G[tsc --noEmit\nType check]
    G --> H{Types OK?}
    H -- Нет --> F
    H -- Да --> I[docker buildx build\n--tag manusru/api:sha]
    I --> J[docker push to Registry]
    J --> K[SSH на VPS]

    K --> L[docker pull manusru/api:sha]
    L --> M[docker-compose up -d\n--no-deps api]
    M --> N{Health check\nGET /health → 200?}
    N -- Timeout 30s --> O[Rollback:\ndocker-compose up -d --no-deps api:prev]
    N -- OK --> P[Деплой завершён]
    P --> Q[Notify Slack: OK]
    O --> R[Notify Slack: ROLLED BACK]
```

### 7.2 Команды деплоя вручную

```bash
# На VPS (от имени деплой-пользователя)
cd /opt/manusru

# 1. Получить новые образы
docker compose pull api web worker

# 2. Применить миграции БД ПЕРЕД рестартом
docker compose run --rm api npx prisma migrate deploy

# 3. Rolling restart (web → api → worker)
docker compose up -d --no-deps web
sleep 5
docker compose up -d --no-deps api
sleep 5
docker compose up -d --no-deps worker

# 4. Проверить здоровье
curl -f http://localhost:3001/health || echo "API DOWN!"
```

### 7.3 Откат версии

```bash
# Быстрый откат к предыдущему образу
docker compose up -d --no-deps \
  -e IMAGE_TAG=sha256:previous_sha \
  api

# Откат миграции (при необходимости)
docker compose run --rm api npx prisma migrate resolve --rolled-back 20250219_migration_name
```

---

## 8. Мониторинг здоровья системы

### 8.1 Health checks и метрики

```mermaid
flowchart LR
    subgraph Services
        API[Fastify API\n:3001/health]
        WEB[Next.js\n:3000]
        WORKER[BullMQ Worker]
        DB[(PostgreSQL)]
        REDIS[(Redis)]
        MINIO[(MinIO)]
    end

    subgraph Monitoring
        PROMETHEUS[Prometheus\n:9090]
        GRAFANA[Grafana\n:3000]
        ALERTMANAGER[AlertManager]
    end

    API -- /metrics --> PROMETHEUS
    WORKER -- /metrics --> PROMETHEUS
    DB -- pg_exporter --> PROMETHEUS
    REDIS -- redis_exporter --> PROMETHEUS

    PROMETHEUS --> GRAFANA
    PROMETHEUS --> ALERTMANAGER
    ALERTMANAGER -- webhook --> TELEGRAM[Telegram Bot\nАлерты]
    ALERTMANAGER -- webhook --> EMAIL[Email]
```

### 8.2 Ключевые метрики для отслеживания

| Метрика | Порог WARN | Порог CRIT | Действие |
|---------|-----------|------------|---------|
| API latency P95 | >500ms | >2000ms | Проверить DB queries |
| Task completion rate | <80% | <70% | Проверить E2B + Claude API |
| Active sandboxes | >80% лимита | >95% лимита | Масштабировать / throttle |
| DB connection pool | >70% | >90% | Увеличить pool size |
| Redis memory | >60% | >85% | Очистить очереди |
| Error rate (5xx) | >1% | >5% | Проверить логи |
| Sandbox boot time | >1s | >3s | E2B incidents |

### 8.3 Просмотр логов

```bash
# Логи API в реальном времени (Pino JSON → jq)
docker compose logs -f api | npx pino-pretty

# Фильтровать только ошибки
docker compose logs api | grep '"level":50' | npx pino-pretty

# Логи конкретной задачи
docker compose logs api | grep '"taskId":"task_uuid_here"'

# Логи worker
docker compose logs -f worker | npx pino-pretty
```

---

## 9. Реагирование на инциденты

### 9.1 Sandbox Timeout (задача завис)

```mermaid
flowchart TD
    A[Алерт: задача выполняется >timeout] --> B[Определить taskId из логов]
    B --> C[curl POST /api/tasks/taskId/interrupt]
    C --> D{Interrupt успешен?}
    D -- Да --> E[Статус: interrupted\nSandbox уничтожен]
    D -- Нет: sandbox завис --> F[Принудительно убить sandbox]
    F --> G[e2b sandbox kill --id sandboxId]
    G --> H[UPDATE task SET status='failed', error='Timeout' WHERE id=?]
    H --> I[wsManager.broadcast: error event]
    I --> J[Уведомить пользователя через WebSocket]

    E --> K[Постмортем:\nПроверить Claude CLI logs в sandbox]
    J --> K
    K --> L[Увеличить timeout для этого типа задач?]
    L --> M[Обновить PLAN_LIMITS в @manusru/shared]
```

**Команды:**

```bash
# Найти зависшие задачи (executing > X минут)
psql $DATABASE_URL -c "
  SELECT id, user_id, template, status, created_at,
         EXTRACT(EPOCH FROM (NOW() - created_at))/60 as minutes_running
  FROM tasks
  WHERE status IN ('executing', 'creating_sandbox')
    AND created_at < NOW() - INTERVAL '35 minutes'
  ORDER BY created_at;
"

# Принудительное завершение
psql $DATABASE_URL -c "
  UPDATE tasks
  SET status = 'failed',
      error = 'Принудительно завершено: превышение таймаута',
      completed_at = NOW()
  WHERE id = 'task_uuid_here';
"
```

---

### 9.2 E2B Quota Exceeded

```mermaid
flowchart TD
    A[Ошибка: E2B quota exceeded] --> B[Проверить dashboard.e2b.dev\nТекущее использование]
    B --> C{Тип квоты}
    C -- Concurrent sandboxes --> D[Throttle новые задачи\nОчередь в BullMQ]
    C -- Monthly budget --> E[Связаться с E2B\nили переключить API key]
    C -- Rate limit API calls --> F[Добавить retry с exponential backoff]

    D --> G[Установить MAX_CONCURRENT_SANDBOXES в .env]
    E --> H[Обновить E2B_API_KEY в .env\ndocker compose up -d api worker]
    F --> I[Уже реализовано в SandboxManager:\nSandboxError → retry 3x]
```

**Быстрый фикс — временное throttling:**

```bash
# Ограничить параллельные задачи
echo "MAX_CONCURRENT_SANDBOXES=5" >> /opt/manusru/.env
docker compose up -d api
```

---

### 9.3 База данных недоступна

```mermaid
flowchart TD
    A[Алерт: DB connection failed] --> B[Проверить статус PostgreSQL]
    B --> C[docker compose ps postgres]
    C --> D{Контейнер запущен?}
    D -- Нет --> E[docker compose up -d postgres]
    D -- Да --> F[Проверить логи:\ndocker compose logs postgres]
    E --> G{Данные целы?}
    G -- Да --> H[Сервис восстановлен\nAPI переподключится автоматически]
    G -- Нет, corruption --> I[Восстановить из бэкапа]
    I --> J[Скачать последний бэкап из MinIO]
    J --> K[pg_restore -d manusru latest_backup.dump]
    K --> H
    F --> L[OOM / диск заполнен?]
    L -- OOM --> M[Увеличить memory limit\nили добавить RAM]
    L -- Диск --> N[Очистить старые WAL файлы\nили расширить диск]
```

---

## 10. Управление пользователями

### 10.1 Просмотр информации о пользователе

```sql
-- Найти пользователя по email
SELECT
  u.id,
  u.email,
  u.name,
  u.plan,
  u.created_at,
  COUNT(t.id) AS total_tasks,
  COUNT(t.id) FILTER (WHERE t.status = 'completed') AS completed_tasks,
  COUNT(t.id) FILTER (WHERE t.created_at > NOW() - INTERVAL '30 days') AS tasks_this_month
FROM users u
LEFT JOIN tasks t ON t.user_id = u.id
WHERE u.email = 'user@example.com'
GROUP BY u.id;

-- Последние задачи пользователя
SELECT id, template, status, created_at, completed_at, error
FROM tasks
WHERE user_id = 'user_uuid_here'
ORDER BY created_at DESC
LIMIT 10;
```

### 10.2 Смена тарифного плана

```sql
-- Повысить план пользователя (например, после ручной оплаты)
UPDATE users
SET plan = 'pro'
WHERE id = 'user_uuid_here';

-- Проверить подписку
SELECT * FROM subscriptions WHERE user_id = 'user_uuid_here';
```

### 10.3 Блокировка пользователя

```sql
-- Блокировка (установить план free с нулевым лимитом или удалить сессии)
-- Вариант 1: Инвалидировать все сессии (Lucia Auth)
DELETE FROM sessions WHERE user_id = 'user_uuid_here';

-- Вариант 2: Заблокировать создание задач (добавить поле blocked в схему)
-- (требует миграции: ALTER TABLE users ADD COLUMN blocked BOOLEAN DEFAULT FALSE)
UPDATE users SET blocked = true WHERE id = 'user_uuid_here';
```

### 10.4 Статистика платформы

```sql
-- Ежедневная статистика
SELECT
  DATE(created_at) AS date,
  COUNT(*) AS total_tasks,
  COUNT(*) FILTER (WHERE status = 'completed') AS completed,
  COUNT(*) FILTER (WHERE status = 'failed') AS failed,
  ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'completed') / COUNT(*), 1) AS completion_rate
FROM tasks
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY DATE(created_at)
ORDER BY date DESC;

-- Активные пользователи
SELECT COUNT(DISTINCT user_id) AS dau
FROM tasks
WHERE created_at > NOW() - INTERVAL '1 day';
```

---

## 11. Обновление E2B шаблона

### 11.1 Поток обновления E2B template

```mermaid
flowchart TD
    A[Изменение в e2b-template/] --> B[Тестовая сборка локально]
    B --> C[e2b template build\n--name manusru-sandbox-v2]
    C --> D{Сборка успешна?}
    D -- Нет --> E[Исправить e2b.Dockerfile\nили setup.sh]
    E --> C
    D -- Да --> F[Тест нового шаблона]
    F --> G[e2b sandbox create\n--template manusru-sandbox-v2]
    G --> H[Запустить тестовый скрипт:\n./e2b-template/test-sandbox.sh]
    H --> I{Тесты прошли?}
    I -- Нет --> E
    I -- Да --> J[e2b template publish\n--template manusru-sandbox-v2]
    J --> K[Обновить .env:\nE2B_TEMPLATE_ID=new_template_id]
    K --> L[Деплой API с новым template ID]
    L --> M[Smoke test: создать тестовую задачу]
    M --> N{OK?}
    N -- Да --> O[Удалить старый шаблон через 24ч]
    N -- Нет --> P[Откат: вернуть старый template ID]
```

### 11.2 Что входит в E2B template

```
e2b-template/
├── e2b.Dockerfile        # Base image + Claude CLI + зависимости
├── setup.sh              # Инициализация: MCP servers, claude config
├── .claude/
│   └── agents/           # Предконфигурированные subagents
│       ├── researcher.md
│       ├── coder.md
│       ├── reviewer.md
│       ├── browser-agent.md
│       └── writer.md
└── .mcp.json             # MCP server конфигурация (browser-use, web-search)
```

**Важные переменные окружения в sandbox:**
- `ANTHROPIC_API_KEY` — передаётся при создании sandbox
- `HOME=/home/user` — требуется для Claude CLI
- `TERM=dumb`, `CI=1` — для корректного вывода stream-json

---

## 12. Бэкап и восстановление

### 12.1 Автоматические бэкапы

```mermaid
flowchart LR
    subgraph Cron["Расписание (cron на VPS)"]
        DAILY["0 2 * * *\n(ежедневно в 02:00)"]
        WEEKLY["0 3 * * 0\n(воскресенье в 03:00)"]
    end

    subgraph Backup["Процесс бэкапа"]
        PG_DUMP["pg_dump manusru\n→ /tmp/backup-{date}.dump"]
        COMPRESS["gzip → backup-{date}.dump.gz"]
        UPLOAD["mc cp → minio/backups/"]
        CLEANUP["Удалить локальный файл\nHранить в MinIO 90 дней"]
    end

    DAILY --> PG_DUMP
    PG_DUMP --> COMPRESS
    COMPRESS --> UPLOAD
    UPLOAD --> CLEANUP

    WEEKLY --> PG_DUMP
```

**Скрипт бэкапа `/opt/manusru/scripts/backup.sh`:**

```bash
#!/bin/bash
set -e

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="/tmp/manusru_backup_${DATE}.dump"

echo "Starting backup: ${DATE}"

# Дамп PostgreSQL
docker compose exec -T postgres \
  pg_dump -U manusru -Fc manusru > "${BACKUP_FILE}"

# Сжать
gzip "${BACKUP_FILE}"

# Загрузить в MinIO
mc cp "${BACKUP_FILE}.gz" minio/backups/postgres/

# Удалить локально
rm -f "${BACKUP_FILE}.gz"

echo "Backup completed: manusru_backup_${DATE}.dump.gz"

# Чистка старых бэкапов (>90 дней)
mc rm --recursive --force \
  --older-than 90d \
  minio/backups/postgres/
```

### 12.2 Восстановление из бэкапа

```mermaid
sequenceDiagram
    participant Admin as Администратор
    participant VPS as VPS Shell
    participant MinIO as MinIO
    participant DB as PostgreSQL

    Admin->>VPS: Список доступных бэкапов
    VPS->>MinIO: mc ls minio/backups/postgres/
    MinIO-->>VPS: backup_20260215_020000.dump.gz\nbackup_20260216_020000.dump.gz\n...

    Admin->>VPS: Выбрать нужный бэкап
    VPS->>MinIO: mc cp minio/backups/postgres/backup_{date}.dump.gz /tmp/
    MinIO-->>VPS: Файл скачан

    Admin->>VPS: Остановить API + worker
    VPS->>VPS: docker compose stop api worker

    VPS->>VPS: gunzip /tmp/backup_{date}.dump.gz

    Admin->>DB: Восстановить БД
    VPS->>DB: docker compose exec -T postgres\npg_restore -U manusru -d manusru\n--clean /tmp/backup_{date}.dump

    DB-->>VPS: Restore complete

    Admin->>VPS: Запустить сервисы
    VPS->>VPS: docker compose up -d api worker

    Admin->>VPS: Проверить здоровье
    VPS->>VPS: curl http://localhost:3001/health
```

---

# Системные потоки

## 13. Жизненный цикл Sandbox

### 13.1 Полный цикл: create → configure → execute → collect → destroy

```mermaid
sequenceDiagram
    participant EX as executeTask
    participant SM as SandboxManager
    participant E2B as E2B Cloud (Firecracker)
    participant FS as Sandbox FS
    participant CLI as Claude CLI (socat+PTY)
    participant AC as ArtifactCollector
    participant WS as WebSocket broadcast

    EX->>SM: createAndExecute(taskInput, plan)

    rect rgb(230, 240, 255)
        Note over SM,E2B: Фаза 1: Создание sandbox
        SM->>E2B: sandboxFactory.create(templateId, { envs, timeoutMs })
        Note over E2B: Firecracker microVM boot\n< 200ms
        E2B-->>SM: sandbox (E2BSandbox interface)
    end

    rect rgb(230, 255, 230)
        Note over SM,FS: Фаза 2: Конфигурация
        loop Для каждого файла пользователя
            SM->>FS: sandbox.files.write('/workspace/{name}', content)
        end
        SM->>FS: sandbox.files.write('/workspace/CLAUDE.md', claudeMd)
        Note over FS: CLAUDE.md: system prompt,\ntask description, plan limits
        SM->>FS: sandbox.files.write('/tmp/prompt.txt', prompt)
        SM->>FS: sandbox.files.write('/tmp/run-claude.sh', wrapper)
        SM->>CLI: sandbox.commands.run('chmod +x /tmp/run-claude.sh')
    end

    rect rgb(255, 245, 220)
        Note over SM,CLI: Фаза 3: Выполнение (streaming)
        SM->>CLI: socat 'EXEC:/tmp/run-claude.sh,pty,ctty,setsid,stderr' STDOUT
        Note over CLI: Claude CLI: --output-format stream-json\n--verbose --dangerously-skip-permissions\n--max-turns 200 -p "$PROMPT"

        loop Stream events
            CLI-->>SM: onStdout: JSON line
            SM->>SM: parseClaudeStreamJson(line)
            SM->>WS: yield SandboxEvent
            WS-->>EX: event
            EX->>EX: taskRepository.addEvent\nwsManager.broadcast
        end

        alt task_complete event получен
            SM->>SM: gotTaskComplete = true; break
        else CLI завершился без task_complete
            SM->>FS: sandbox.files.read('/artifacts/summary.md')
            SM->>SM: yield synthetic task_complete event
        end
    end

    rect rgb(255, 230, 230)
        Note over SM,AC: Фаза 4: Сбор артефактов
        SM->>AC: artifactCollector.collect(sandbox)
        AC->>FS: Читать /artifacts/** рекурсивно
        FS-->>AC: files[]
        AC-->>SM: Artifact[] { path, size, content }
        SM->>WS: yield artifacts_ready event
    end

    rect rgb(245, 230, 255)
        Note over SM,E2B: Фаза 5: Уничтожение (finally block)
        SM->>E2B: sandbox.kill()
        Note over E2B: Firecracker VM уничтожена\nВсе данные внутри удалены
    end
```

### 13.2 Таймауты по планам

| План | Таймаут | Concurrent | Модель |
|------|---------|------------|--------|
| `free` | 10 мин | 1 | Sonnet |
| `starter` | 20 мин | 2 | Sonnet |
| `pro` | 30 мин | 5 | Opus + Sonnet |
| `business` | 60 мин | 10 | Opus + Sonnet |

Значения определены в `PLAN_LIMITS` в `packages/shared`.

---

## 14. Event Streaming Pipeline

### 14.1 Полный поток данных: Claude CLI → UI

```mermaid
flowchart LR
    subgraph sandbox["E2B Sandbox (Firecracker VM)"]
        CLAUDE["Claude CLI\n--output-format stream-json\n--verbose"]
        PTY["socat PTY wrapper\n/tmp/run-claude.sh"]
        CLAUDE --> PTY
    end

    subgraph api["Fastify API (Node.js)"]
        STDOUT["onStdout callback\n(raw string chunks)"]
        PARSER["parseClaudeStreamJson\n(per line JSON parse)"]
        QUEUE["eventQueue: SandboxEvent[]"]
        GENERATOR["AsyncGenerator\nyield event"]
        WSMGR["WsManager\nbroadcast(taskId, event)"]
    end

    subgraph db["PostgreSQL"]
        EVENTS["task_events table\n(sequence, type, data)"]
    end

    subgraph ws["WebSocket (per task)"]
        WS_CONN["ws.send(JSON.stringify(event))"]
    end

    subgraph frontend["Next.js Frontend"]
        STORE["TaskStore (Zustand)\nonmessage handler"]
        UI["TaskEventList\nreact component"]
    end

    PTY -->|"stdout chunks"| STDOUT
    STDOUT --> PARSER
    PARSER --> QUEUE
    QUEUE --> GENERATOR
    GENERATOR -->|"yield"| WSMGR
    GENERATOR -->|"addEvent"| EVENTS
    WSMGR --> WS_CONN
    WS_CONN -->|"JSON message"| STORE
    STORE --> UI
```

### 14.2 Формат Claude stream-json событий

```
Claude CLI --output-format stream-json выдаёт NDJSON (newline-delimited JSON):

{ "type": "system", "subtype": "init", ... }
{ "type": "assistant", "message": { "content": [...] }, ... }
{ "type": "tool_use", "name": "Bash", "input": { "command": "..." }, ... }
{ "type": "tool_result", "content": [...], ... }
{ "type": "result", "subtype": "success", "result": "...", ... }

parseClaudeStreamJson() нормализует их в SandboxEvent:
{
  type: 'agent_message' | 'tool_call' | 'tool_result' | 'task_complete' | 'error',
  data: { ... },
  timestamp: number
}
```

### 14.3 Формат WebSocket сообщений

```typescript
// SandboxEvent — общий тип для всех событий
interface SandboxEvent {
  type:
    | 'status_changed'
    | 'agent_message'
    | 'tool_call'
    | 'tool_result'
    | 'subagent_spawn'
    | 'file_created'
    | 'console_output'
    | 'task_complete'
    | 'artifacts_ready'
    | 'error';
  data: Record<string, unknown>;
  timestamp: number; // Unix ms
}

// Пример события tool_call:
{
  "type": "tool_call",
  "data": {
    "tool": "Bash",
    "input": { "command": "pip install pandas" },
    "toolUseId": "toolu_01..."
  },
  "timestamp": 1740000000000
}
```

---

## 15. Обработка ошибок

### 15.1 Иерархия ошибок и политика retry

```mermaid
flowchart TD
    A[Ошибка в executeTask] --> B{Тип ошибки}

    B -- SandboxError\ncode: SANDBOX_CREATE_FAILED --> C[E2B недоступен\nили quota exceeded]
    C --> D{Попытка retry?}
    D -- < 3 попыток --> E[Exponential backoff:\n1s → 2s → 4s]
    E --> F[Повторить sandbox.create]
    F --> D
    D -- 3 попытки исчерпаны --> G[task.status = 'failed'\ntask.error = 'Failed to create sandbox: ...']

    B -- SandboxError\ncode: SANDBOX_EXECUTE_FAILED --> H[Claude CLI завершился с ошибкой]
    H --> I[Попытаться прочитать\n/artifacts/summary.md]
    I --> J{summary.md существует?}
    J -- Да --> K[Использовать как частичный результат\ntask.status = 'completed']
    J -- Нет --> G

    B -- Неизвестная ошибка --> L[logger.error + 'Internal error']
    L --> G

    G --> M[wsManager.broadcast:\nerror event → UI]
    G --> N[wsManager.cleanup\n(закрыть все WS соединения)]

    B -- task.status === 'interrupted' --> O[Штатное прерывание\nbreak из генератора]
    O --> P[task.status остаётся 'interrupted']
    O --> N
```

### 15.2 Гарантия очистки sandbox (finally block)

```
Независимо от исхода (success / error / interrupt):

1. SandboxManager.createAndExecute() — finally блок:
   - sandbox.kill()  → E2B Firecracker VM уничтожен
   - Данные пользователя внутри VM удалены

2. executeTask() — finally блок:
   - wsManager.cleanup(taskId)  → WebSocket соединения закрыты

Утечки sandbox невозможны при штатной работе кода.
```

### 15.3 HTTP коды ошибок API

| Код | Error code | Причина | Действие пользователя |
|-----|-----------|---------|----------------------|
| 400 | `VALIDATION_ERROR` | Неверные данные запроса | Проверить поля формы |
| 401 | `INVALID_CREDENTIALS` | Неверный email/пароль | Повторить вход |
| 403 | `FORBIDDEN` | Задача не принадлежит пользователю | — |
| 404 | `NOT_FOUND` | Задача не найдена | — |
| 409 | `TASK_ACTIVE` | Нельзя удалить активную задачу | Сначала прервать |
| 409 | `TASK_NOT_RUNNING` | Задача уже не выполняется | Обновить страницу |
| 409 | `EMAIL_TAKEN` | Email уже зарегистрирован | Войти или сбросить пароль |
| 409 | `SESSION_NOT_READY` | Сессия агента ещё не готова | Подождать |
| 429 | `RATE_LIMIT_EXCEEDED` | Слишком много запросов | Ждать Retry-After секунд |
| 501 | `NOT_IMPLEMENTED` | Функция ещё не реализована | — |

### 15.4 Стратегия fallback при частичном выполнении

```mermaid
flowchart TD
    A[Claude CLI завершился\nбез task_complete события] --> B[Проверить exitCode]
    B --> C{exitCode == 0?}
    C -- Да --> D[Попытаться прочитать\n/artifacts/summary.md]
    C -- Нет --> E[Сформировать error event\nс кодом выхода]
    D --> F{summary.md есть?}
    F -- Да --> G[yield task_complete\n{ result: summary_content }]
    G --> H[ArtifactCollector.collect()\nСобрать все файлы из /artifacts/]
    F -- Нет --> I[yield task_complete\n{ } — пустой результат]
    I --> H
    H --> J[yield artifacts_ready\n{ files: [...] }]
    E --> K[task.status = 'failed']
```

---

## Приложения

### A. Статусы задачи и переходы

```mermaid
stateDiagram-v2
    [*] --> pending: POST /api/tasks
    pending --> creating_sandbox: executeTask запущен
    creating_sandbox --> executing: sandbox готов, Claude запущен
    executing --> completed: task_complete event
    executing --> failed: SandboxError
    executing --> interrupted: POST /interrupt
    creating_sandbox --> failed: E2B недоступен
    completed --> [*]
    failed --> [*]
    interrupted --> [*]
```

### B. Тарифные планы — быстрый справочник

| Параметр | Free | Starter | Pro | Business |
|----------|------|---------|-----|---------|
| Цена | 0₽ | 990₽/мес | 2,990₽/мес | 9,990₽/мес |
| Задач в день/месяц | 3/день | 100/мес | 500/мес | 2000/мес |
| Параллельных | 1 | 2 | 5 | 10 |
| Таймаут | 10 мин | 20 мин | 30 мин | 60 мин |
| Модель | Sonnet | Sonnet | Opus+Sonnet | Opus+Sonnet |
| Хранение артефактов | 7 дней | 30 дней | 30 дней | 30 дней |

### C. API Endpoints — сводная таблица

| Метод | Путь | Auth | Описание |
|-------|------|------|----------|
| POST | `/api/auth/register` | — | Регистрация |
| POST | `/api/auth/login` | — | Вход |
| POST | `/api/auth/logout` | Session | Выход |
| GET | `/api/auth/me` | Session | Профиль пользователя |
| GET | `/api/tasks` | Session | Список задач (с фильтром) |
| POST | `/api/tasks` | Session | Создать задачу |
| GET | `/api/tasks/:id` | Session | Детали задачи + события |
| DELETE | `/api/tasks/:id` | Session | Удалить задачу |
| POST | `/api/tasks/:id/interrupt` | Session | Прервать задачу |
| POST | `/api/tasks/:id/message` | Session | Сообщение агенту (501 Not Implemented) |
| WS | `/api/tasks/:id/stream` | Session cookie | WebSocket стрим событий |
| GET | `/api/billing/usage` | Session | Использование лимитов |
| POST | `/api/billing/subscribe` | Session | Создать подписку |
| POST | `/api/billing/webhook` | HMAC sig | ЮKassa callback |
| GET | `/health` | — | Health check |
