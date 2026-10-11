# МанусРУ — Обзор архитектуры

> Версия: 0.1 | Дата: 2026-02-19 | Ветка: `feat/api-core`

---

## Содержание

1. [Философия](#1-философия)
2. [Обзор архитектуры](#2-обзор-архитектуры)
3. [Компоненты системы](#3-компоненты-системы)
4. [Потоки данных](#4-потоки-данных)
5. [Архитектура sandbox](#5-архитектура-sandbox)
6. [Безопасность](#6-безопасность)
7. [Принципы проектирования](#7-принципы-проектирования)

---

## 1. Философия

**Ключевой принцип: Claude Code IS the agent. Мы строим платформу, а не agent engine.**

МанусРУ — это автономный AI-агент для русскоязычного рынка. Пользователь описывает задачу на естественном языке, Claude Code выполняет её в изолированном E2B sandbox, пользователь получает готовый результат — файлы, код, отчёт.

Разграничение ответственности принципиально:

| Что делаем МЫ (платформа) | Что делает Claude Code (агент) |
|---|---|
| Создание и уничтожение sandbox | Планирование шагов выполнения |
| Аутентификация и биллинг | Написание кода, запуск команд |
| Стриминг событий на фронтенд | Работа с браузером через MCP |
| Сбор и хранение артефактов | Декомпозиция задач на подагентов |
| Rate limiting, мониторинг | Взаимодействие с Anthropic API |

**Запрещено:** строить собственный agent engine, управлять Docker-контейнерами sandbox, вызывать Claude API напрямую из платформы для выполнения задач. Весь agent logic живёт внутри E2B sandbox и принадлежит Claude Code.

---

## 2. Обзор архитектуры

Система состоит из трёх слоёв: **Frontend**, **Platform** (API + Worker на VPS) и **Sandbox** (E2B Firecracker microVM в облаке).

```mermaid
graph TB
    User([Пользователь]) -->|HTTPS / WSS| Web

    subgraph "Platform — VPS, Docker Compose"
        Web["Next.js :3000\nSSR + WebSocket клиент"]
        API["Fastify API :4000\nREST + WebSocket"]
        Worker["BullMQ Worker\nLifecycle задач"]
        PG[("PostgreSQL\nПользователи, задачи, биллинг")]
        Redis[("Redis\nСессии, очереди, rate limits")]
        MinIO[("MinIO\nАртефакты пользователей")]
    end

    subgraph "E2B Cloud — Firecracker microVM"
        direction TB
        SB["Sandbox (per task)\nClaude Code CLI\n/workspace/ + /artifacts/"]
    end

    subgraph "Внешние сервисы"
        Claude["Anthropic API\nClaude Opus / Sonnet"]
        YuKassa["ЮKassa\nПлатежи"]
        BU["browser-use MCP\nУправление браузером"]
    end

    Web -->|HTTP| API
    API -->|Prisma| PG
    API -->|ioredis| Redis
    API -->|E2B SDK| SB
    Worker -->|BullMQ| Redis
    SB -->|Anthropic API| Claude
    SB -->|MCP HTTP| BU
    API -->|S3 API| MinIO
    API -->|SDK| YuKassa
```

### Структура монорепозитория

```
manusru/
├── apps/
│   ├── web/               # Next.js 15 — фронтенд
│   ├── api/               # Fastify 5 — REST API + WebSocket
│   └── worker/            # BullMQ — lifecycle задач (будущее)
├── packages/
│   ├── shared/            # Общие типы, константы, Zod-схемы
│   ├── db/                # Prisma schema + миграции (PostgreSQL)
│   ├── sandbox/           # Оркестрация sandbox (E2B SDK wrapper)
│   └── config/            # Конфиги окружения
├── e2b-template/          # Образ E2B sandbox
│   ├── e2b.Dockerfile     # Сборка шаблона
│   ├── sandbox-server/    # HTTP/SSE сервер внутри sandbox
│   ├── .claude/agents/    # Предустановленные субагенты
│   └── .mcp.json          # Конфигурация MCP серверов
└── docs/
```

---

## 3. Компоненты системы

### 3.1 Frontend (Next.js 15)

**Расположение:** `apps/web/`

Фронтенд построен на Next.js 15 с App Router. Серверные компоненты используются для первичной загрузки данных (список задач, детали задачи). Клиентские компоненты подключаются к WebSocket для получения событий в реальном времени.

**Основные подсистемы:**

- **SSR-страницы** — список задач, детали задачи, настройки профиля
- **WebSocket-клиент** — подписка на `wss://api/tasks/:id/stream` для получения `SandboxEvent`
- **Zustand store** — глобальное состояние: активные задачи, буфер событий, статусы
- **Компоненты событий** — рендеринг `agent_message`, `tool_call`, `file_created`, `error`
- **Форма задачи** — ввод текста (до 10 000 символов), выбор шаблона, загрузка файлов

**Технологии:** Next.js 15, Tailwind CSS, shadcn/ui, Zustand, `ws` / `WebSocket API`

### 3.2 API (Fastify 5)

**Расположение:** `apps/api/src/`

Fastify-сервер — центральный узел платформы. Обрабатывает REST-запросы, управляет WebSocket-соединениями, запускает выполнение задач и мостит события от sandbox к браузеру.

**Маршруты:**

| Метод | Путь | Описание |
|---|---|---|
| `GET` | `/api/health` | Healthcheck — статус, uptime, версия |
| `POST` | `/api/auth/register` | Регистрация пользователя |
| `POST` | `/api/auth/login` | Вход (Lucia Auth сессия) |
| `POST` | `/api/auth/logout` | Выход, инвалидация сессии |
| `GET` | `/api/tasks` | Список задач текущего пользователя |
| `POST` | `/api/tasks` | Создание и запуск задачи |
| `GET` | `/api/tasks/:id` | Детали задачи + буфер событий |
| `DELETE` | `/api/tasks/:id` | Прерывание задачи |
| `WS` | `/api/tasks/:id/stream` | WebSocket — стрим событий в реальном времени |

**Ключевые сервисы:**

- **`TaskRepository`** — CRUD задач через Prisma, буфер событий (до 500 на задачу)
- **`WsManager`** — pub/sub для WebSocket-подписчиков (`Map<taskId, Set<WebSocket>>`)
- **`SandboxManager`** — оркестрация E2B sandbox (из `packages/sandbox`)
- **`RateLimiter`** — скользящее окно, 10 задач/мин/пользователь, 5 входов/5мин/IP

**Аутентификация:** Lucia Auth 3, cookie-based сессии, `authPlugin` декорирует `request.user` на защищённых маршрутах.

**Логирование:** Pino с `pino-pretty` в dev-режиме. В production — структурированный JSON.

### 3.3 Worker (BullMQ)

**Расположение:** `apps/worker/` (в разработке)

BullMQ-воркер отвечает за асинхронное управление lifecycle задач. В текущей реализации (MVP) задачи запускаются непосредственно из API-обработчика через `executeTask`. Worker будет введён для надёжного повторного запуска при сбоях, очередей по приоритету и очистки зависших sandbox.

**Планируемые очереди:**

- `sandbox:execute` — запуск Claude Code в sandbox
- `sandbox:cleanup` — уничтожение sandbox после таймаута или сбоя
- `artifacts:upload` — загрузка артефактов в MinIO

### 3.4 Пакет Sandbox (`packages/sandbox`)

Изолированный пакет, инкапсулирующий всю логику работы с E2B sandbox. API не зависит от конкретного SDK — взаимодействие через интерфейсы `E2BSandbox` и `E2BSandboxFactory`.

#### SandboxManager (`sandbox-manager.ts`)

Центральный класс пакета. Реализует метод `createAndExecute` как **async generator** — позволяет стримить события по мере их поступления без буферизации в памяти.

```typescript
async *createAndExecute(
  task: TaskInput,
  plan: PlanTier,
): AsyncGenerator<SandboxEvent>
```

Внутренний алгоритм:
1. Создать E2B sandbox с нужными переменными окружения и таймаутом
2. Залить файлы пользователя в `/workspace/`
3. Сгенерировать и записать `CLAUDE.md` с контекстом задачи
4. Записать промпт в `/tmp/prompt.txt` (избегает проблем с экранированием)
5. Записать wrapper-скрипт `/tmp/run-claude.sh` и запустить Claude CLI через `socat`
6. Стримить `SandboxEvent` из очереди по мере поступления данных из stdout
7. Если `task_complete` не получен — читать `/artifacts/summary.md` как fallback
8. Собрать артефакты из `/artifacts/` через `ArtifactCollector`
9. Гарантированно уничтожить sandbox в блоке `finally`

#### EventNormalizer (`event-normalizer.ts`)

Преобразует сырые события Sandbox Agent SDK в унифицированный формат платформы `SandboxEvent`.

| Сырое событие | Нормализованное | Поля данных |
|---|---|---|
| `assistant_message` | `agent_message` | `{ text }` |
| `tool_use` | `tool_call` | `{ tool, input }` |
| `tool_result` | `tool_result` | `{ output }` (обрезается до 10 000 символов) |
| `subagent_start` | `subagent_spawn` | `{ name }` |
| `file_write` в `/artifacts/` | `file_created` | `{ path, size }` |
| `session_end` | `task_complete` | `{ result? }` |
| `console_output` | `console_output` | `{ text, stream }` |
| `error` | `error` | `{ message, code }` |
| всё остальное | `unknown` | raw-объект |

#### ClaudeMdGenerator (`claude-md-generator.ts`)

Генерирует содержимое файла `CLAUDE.md`, который записывается в sandbox перед запуском агента. Файл задаёт агенту:

- Роль и принципы поведения (действовать автономно, отвечать на русском)
- Текст задачи пользователя и её `taskId`
- Доступные инструменты: Bash, Read, Write, browser-use MCP, Task
- Стратегию выполнения в зависимости от **шаблона задачи** (research, code, browse, webapp, document)
- Правила сохранения результатов в `/artifacts/` и обязательный `summary.md`
- Ограничения сессии: параллельность, таймаут, модель

Шаблоны стратегий задают конкретный рабочий процесс Claude Code под тип задачи.

#### ArtifactCollector (`artifact-collector.ts`)

После завершения Claude CLI обходит директорию `/artifacts/` внутри sandbox командой `find /artifacts -type f -printf '%p\t%s\n'`. Для каждого найденного файла читает содержимое и возвращает массив `Artifact[]` с относительными путями, размерами в байтах и бинарным содержимым (`Buffer`).

### 3.5 E2B Template (`e2b-template/`)

Кастомный образ E2B sandbox. Собирается командой `e2b template build` и публикуется как переиспользуемый шаблон с идентификатором, который задаётся через `E2B_TEMPLATE_ID` в конфиге API.

**Установленное ПО:**

- Node.js 24 + Claude Code CLI (`@anthropic-ai/claude-code`)
- Python 3.12 + pandas, numpy, matplotlib, openpyxl, requests, beautifulsoup4
- Chromium + Playwright (браузерная автоматизация)
- LibreOffice (Calc, Writer)
- socat (PTY-обёртка для Claude CLI)
- Git, curl, wget, jq

**Предустановленные конфиги:**

- `.claude/agents/` — субагенты (researcher, coder, browser-agent)
- `.mcp.json` — подключение browser-use MCP через `BROWSER_USE_KEY`
- `/workspace/` — рабочая директория агента
- `/artifacts/` — директория результатов

**sandbox-server** (`e2b-template/sandbox-server/server.mjs`) — лёгкий HTTP/SSE-сервер внутри sandbox на порту 3000. Реализует REST API для Sandbox Agent SDK:

```
GET  /health                   → { status: "ok" }
POST /sessions                 → { id }
POST /sessions/:id/messages    → { ok: true }
GET  /sessions/:id/events      → SSE stream (text/event-stream)
POST /sessions/:id/interrupt   → { ok: true }
```

Сервер порождает Claude Code CLI, парсит его stdout построчно и транслирует события как SSE.

---

## 4. Потоки данных

### 4.1 Поток отправки задачи (Task Submission)

```mermaid
sequenceDiagram
    actor User as Пользователь
    participant Web as Next.js Frontend
    participant API as Fastify API
    participant DB as PostgreSQL
    participant SM as SandboxManager
    participant E2B as E2B Sandbox
    participant Claude as Claude Code CLI

    User->>Web: Вводит задачу, нажимает "Запустить"
    Web->>API: POST /api/tasks { text, template, files }
    API->>API: Проверка auth, rate limit, Zod-валидация
    API->>DB: Создать запись задачи (status: pending)
    API->>Web: 201 Created { taskId }
    Web->>API: WS /api/tasks/:id/stream (подписка)
    API-->>Web: WebSocket установлен

    API->>SM: createAndExecute(task, plan) [фоново]
    SM->>DB: Обновить статус → creating_sandbox
    SM-->>Web: WS event: status_changed { creating_sandbox }

    SM->>E2B: Создать sandbox (templateId, envs, timeoutMs)
    E2B-->>SM: sandbox ready

    SM->>E2B: files.write /workspace/* (файлы пользователя)
    SM->>E2B: files.write /workspace/CLAUDE.md (контекст)
    SM->>E2B: files.write /tmp/prompt.txt (промпт)
    SM->>E2B: files.write /tmp/run-claude.sh (wrapper)

    SM->>DB: Обновить статус → executing
    SM-->>Web: WS event: status_changed { executing }

    SM->>E2B: commands.run (socat PTY wrapper)
    E2B->>Claude: spawn claude --output-format stream-json --verbose -p ...
    Claude-->>E2B: stdout: stream-json events

    loop Стриминг событий
        E2B-->>SM: onStdout callback (JSON-строки)
        SM->>SM: parseClaudeStreamJson → SandboxEvent
        SM-->>Web: WS broadcast (agent_message / tool_call / ...)
        SM->>DB: addEvent (буфер до 500)
    end

    Claude-->>E2B: session_end
    E2B-->>SM: task_complete event
    SM->>E2B: ArtifactCollector.collect()
    E2B-->>SM: Artifact[]
    SM-->>Web: WS event: artifacts_ready { files }
    SM->>E2B: sandbox.kill()
    SM->>DB: Обновить статус → completed
    API->>Web: WS close
```

### 4.2 Поток стриминга событий (Event Streaming)

Детальный взгляд на путь данных от stdout Claude CLI до браузера пользователя.

```mermaid
sequenceDiagram
    participant CLI as Claude Code CLI<br/>(внутри E2B)
    participant Socat as socat PTY
    participant SM as SandboxManager<br/>onStdout callback
    participant Parser as parseClaudeStreamJson
    participant Queue as eventQueue[]
    participant WS as WsManager.broadcast
    participant Browser as WebSocket клиент

    CLI->>Socat: stream-json строки в stdout
    Socat->>SM: data chunk (может содержать несколько строк)

    loop Для каждой строки в chunk
        SM->>Parser: parseClaudeStreamJson(trimmedLine)
        Parser-->>SM: SandboxEvent[] (или пустой массив)
        SM->>Queue: eventQueue.push(...events)
        SM->>SM: signalReady() (будит async generator)
    end

    loop Async generator loop
        SM->>Queue: eventQueue.shift()
        SM->>WS: broadcast(taskId, event)
        WS->>Browser: ws.send(JSON.stringify(event))
    end
```

**Особенность реализации:** SandboxManager использует promise-based сигнализацию (`notifyReady`) между callback-ом `onStdout` и циклом async generator. Это устраняет busy-polling и гарантирует отсутствие гонок: проверка `hasNewData` перед установкой `notifyReady` предотвращает пропуск сигналов.

### 4.3 Поток сбора артефактов (Artifact Collection)

```mermaid
sequenceDiagram
    participant Claude as Claude Code CLI
    participant FS as /artifacts/ (E2B filesystem)
    participant AC as ArtifactCollector
    participant SM as SandboxManager
    participant API as executeTask
    participant DB as PostgreSQL

    Claude->>FS: Write("summary.md"), Write("report.csv"), ...
    SM->>AC: collect(sandbox)
    AC->>FS: find /artifacts -type f -printf '%p\t%s\n'
    FS-->>AC: /artifacts/summary.md\t1024\n/artifacts/report.csv\t8192\n...

    loop Для каждого файла
        AC->>FS: files.read(absolutePath)
        FS-->>AC: содержимое файла (string)
        AC->>AC: Buffer.from(content), relativePath
    end

    AC-->>SM: Artifact[] [{ path, size, content }]
    SM-->>API: yield artifacts_ready event
    API->>DB: setArtifacts(taskId, files)
    API->>API: broadcast artifacts_ready → WebSocket
```

---

## 5. Архитектура Sandbox

### Изоляция (Firecracker microVM)

Каждая задача выполняется в **отдельной виртуальной машине** Firecracker (KVM). Это аппаратная изоляция — sandbox не может взаимодействовать с другими sandbox или с хост-системой VPS. Сеть внутри sandbox разрешена только для исходящих запросов (Anthropic API, browser-use MCP, HTTP в задачах типа browse).

Флаг `--dangerously-skip-permissions` в Claude Code **безопасен** внутри Firecracker: даже при полных правах в своём namespace агент не может выйти за пределы microVM.

### PTY-обёртка (socat)

Claude CLI требует **PTY (псевдотерминал)** для вывода в формате `stream-json`. Без PTY процесс зависает без вывода. Решение:

```bash
socat 'EXEC:/tmp/run-claude.sh,pty,ctty,setsid,stderr' STDOUT
```

Wrapper-скрипт `/tmp/run-claude.sh`:
```bash
#!/bin/bash
export HOME=/home/user
export TERM=dumb
export CI=1
PROMPT=$(cat /tmp/prompt.txt)
exec claude \
  --output-format stream-json \
  --verbose \
  --dangerously-skip-permissions \
  --max-turns 200 \
  -p "$PROMPT"
```

**Почему wrapper-скрипт:** промпт пользователя может содержать специальные символы. Передача промпта через файл `/tmp/prompt.txt` полностью исключает проблемы с экранированием в shell.

**Флаги Claude CLI:**

| Флаг | Назначение |
|---|---|
| `--output-format stream-json` | Вывод структурированного потока событий построчно |
| `--verbose` | Обязателен с `stream-json` + `-p` начиная с CLI v2.1.47 |
| `--dangerously-skip-permissions` | Отключает интерактивные запросы разрешений |
| `--max-turns 200` | Предел числа ходов агента за сессию |
| `-p "$PROMPT"` | Print-режим: однократный запрос, не интерактивный |

### Жизненный цикл sandbox

```
create → inject files → write CLAUDE.md → run Claude CLI → stream events → collect artifacts → kill
```

Уничтожение sandbox гарантировано блоком `finally` в `SandboxManager.createAndExecute`. Sandbox уничтожается даже при исключении или прерывании задачи.

### Таймауты по тарифному плану

Конфигурация хранится в `PLAN_LIMITS` пакета `@manusru/shared`:

| Тариф | Таймаут | Параллельные агенты | Модель |
|---|---|---|---|
| `free` | 10 мин | 2 | claude-sonnet-4-5 |
| `pro` | 30 мин | 5 | claude-sonnet-4-5 |
| `ultra` | 60 мин | 10 | claude-opus-4-5 |

---

## 6. Безопасность

### Изоляция sandbox

- **KVM/Firecracker** — аппаратная граница между sandbox и хостом
- Нет межсессионной коммуникации (каждый sandbox = отдельное ядро)
- Sandbox создаётся на каждую задачу и уничтожается сразу по завершении
- Пользовательские файлы внутри sandbox недоступны другим пользователям

### Аутентификация и сессии

- **Lucia Auth 3** — cookie-based сессии, хранятся в Redis
- Сессионный cookie `HttpOnly`, `SameSite=Lax`, `Secure` (HTTPS)
- Защищённые маршруты: `authPlugin` декорирует `request.user` или возвращает 401
- Сессия инвалидируется при выходе из системы

### Rate limiting

- **Задачи:** 10 запросов / минуту / пользователь (скользящее окно)
- **Вход:** 5 попыток / 5 минут / IP
- Реализация: `RateLimiter` in-memory (MVP), Redis для multi-instance

### CORS и транспорт

- CORS ограничен доменами из `CORS_ORIGINS` (production: только `manusru.ru`)
- Все соединения только через HTTPS/WSS (TLS 1.3)
- Nginx — TLS-терминация, проксирование на Fastify

### Валидация входных данных

- **Zod** на всех API-эндпоинтах: схемы `body`, `params`, `query`
- Текст задачи: максимум 10 000 символов, HTML-санитизация
- Файлы: whitelist расширений (`.csv`, `.xlsx`, `.pdf`, `.txt`, `.json`, `.zip`, `.png`, `.jpg`)
- Размер файла: максимум 50 МБ
- Пути файлов: запрет path traversal (`../`, абсолютных путей)

### Данные пользователей

```
Email, пароль, биллинг  →  PostgreSQL на VPS в РФ (зашифровано at-rest)
Сессии                  →  Redis (ephemeral, только сервер)
Артефакты задач         →  MinIO на VPS в РФ
Содержимое задач        →  E2B sandbox (уничтожается после задачи)
Вызовы LLM              →  Anthropic API (stateless, без retention)
```

---

## 7. Принципы проектирования

### Модульность и разделение ответственности

Пакет `packages/sandbox` полностью изолирован от деталей HTTP-сервера. `SandboxManager` принимает `E2BSandboxFactory` как зависимость — это позволяет использовать mock-фабрику в тестах без реального E2B SDK.

Аналогично, `ArtifactCollector` и `ClaudeMdGenerator` — независимые классы/функции, тестируемые отдельно.

### Async generators для стриминга

`SandboxManager.createAndExecute` — async generator. Это обеспечивает:
- Lazy evaluation — события обрабатываются по мере поступления
- Back-pressure — потребитель (API) контролирует темп
- Гарантированный cleanup через `finally` при любом выходе из генератора
- Простой API для потребителя: `for await (const event of sandboxManager.createAndExecute(...))`

### Гарантия очистки ресурсов

Sandbox всегда уничтожается через `finally`, независимо от пути завершения:
- Нормальное завершение после `task_complete`
- Исключение внутри генератора
- Прерывание задачи через API (`status === 'interrupted'`)
- Таймаут E2B SDK

### WsManager как pub/sub

`WsManager` реализует in-process pub/sub через `Map<taskId, Set<WebSocket>>`. Подписчики добавляются при открытии WebSocket-соединения и автоматически pruning-уются при сбое отправки. При завершении задачи `wsManager.cleanup(taskId)` закрывает все соединения и освобождает память.

### Интерфейсы вместо конкретных типов

`E2BSandbox`, `E2BSandboxFactory`, `SandboxFilesystem` — минимальные интерфейсы, определённые в `packages/sandbox`. Это разрывает прямую зависимость от типов E2B SDK и упрощает тестирование через фиктивные реализации.

### Fallback-стратегии

`SandboxManager` обрабатывает сценарий, когда Claude CLI завершается без события `task_complete` (например, из-за краша или таймаута). В этом случае читается `/artifacts/summary.md` как содержимое результата — агент всегда должен создавать этот файл согласно инструкции в `CLAUDE.md`.

### Типизация без `any`

Проект работает в TypeScript strict mode. Вместо `any` используются:
- `unknown` для необработанных внешних данных (сырые события от E2B)
- Zod для runtime-валидации с выводом типов
- Типизированные классы ошибок (`SandboxError`) с полями `code` и `taskId`
- Структурированное логирование через Pino с типизированными объектами контекста

---

*Документ актуален для ветки `feat/api-core`. При изменении архитектуры обновляйте вместе с кодом.*
