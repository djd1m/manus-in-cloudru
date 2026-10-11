# Обзор пользовательского интерфейса МанусРУ

> Документ описывает архитектуру фронтенда, компонентный состав и паттерны реализации
> веб-приложения `apps/web`.

---

## Содержание

1. [Технологии](#1-технологии)
2. [Структура маршрутов](#2-структура-маршрутов)
3. [Иерархия компонентов](#3-иерархия-компонентов)
4. [Компоненты](#4-компоненты)
5. [State management (Zustand)](#5-state-management-zustand)
6. [Работа с API](#6-работа-с-api)
7. [WebSocket-стриминг](#7-websocket-стриминг)
8. [Тёмная тема](#8-тёмная-тема)
9. [Дизайн-система](#9-дизайн-система)

---

## 1. Технологии

| Библиотека | Версия | Назначение |
|---|---|---|
| **Next.js** | 15 (App Router) | Фреймворк: маршрутизация, SSR/RSC, API-прокси |
| **React** | 19 | UI-рендеринг |
| **Tailwind CSS** | v4 | Утилитарные стили |
| **shadcn/ui** | последняя | Готовые компоненты на базе Radix UI |
| **Zustand** | 5 | Глобальный state management |
| **react-markdown** | — | Рендеринг Markdown из ответов агента |
| **remark-gfm** | — | Поддержка GitHub Flavored Markdown (таблицы, чекбоксы) |
| **rehype-highlight** | — | Подсветка синтаксиса в блоках кода |
| **highlight.js** | — | Темы подсветки (`github-dark.min.css`) |
| **sonner** | — | Toast-уведомления |
| **lucide-react** | — | Иконки |
| **Inter (Google Fonts)** | — | Шрифт с поддержкой кириллицы (`subsets: ['latin', 'cyrillic']`) |

### Транспорт и связь

- **REST API**: нативный `fetch` через обёртку `api-client.ts`; все запросы идут на `/api/*`, проксируются Next.js к Fastify на порту 4000
- **WebSocket**: нативный `WebSocket` в `ws-client.ts`; URL выводится из текущего `window.location.origin` (поддержка Codespace/reverse-proxy)

---

## 2. Структура маршрутов

Next.js App Router использует файловую систему для определения маршрутов. Скобки задают группировки без влияния на URL.

```
app/
├── layout.tsx                        # Корневой layout (html, body, Toaster)
├── page.tsx                          # / → redirect /tasks
├── globals.css                       # CSS-переменные дизайн-системы
│
├── (auth)/                           # Группа без авторизации
│   ├── layout.tsx                    # Центрированная форма на muted-фоне
│   ├── login/page.tsx                # /login
│   └── register/page.tsx             # /register
│
└── (dashboard)/                      # Группа под авторизацией
    ├── layout.tsx                    # AuthGuard + NavBar + <main>
    └── tasks/
        ├── page.tsx                  # /tasks — список задач
        └── [id]/page.tsx             # /tasks/:id — детали задачи
```

### Таблица маршрутов

| Путь | Компонент | Доступ | Описание |
|---|---|---|---|
| `/` | `page.tsx` | Публичный | Редирект на `/tasks` |
| `/login` | `(auth)/login/page.tsx` | Публичный | Форма входа |
| `/register` | `(auth)/register/page.tsx` | Публичный | Форма регистрации |
| `/tasks` | `(dashboard)/tasks/page.tsx` | Авторизован | Список задач пользователя |
| `/tasks/:id` | `(dashboard)/tasks/[id]/page.tsx` | Авторизован | Детали задачи + поток событий |

### Защита маршрутов

Все маршруты в группе `(dashboard)` защищены компонентом `AuthGuard`, который вызывает `checkAuth()` при монтировании. Если пользователь не аутентифицирован, происходит `router.replace('/login')`.

---

## 3. Иерархия компонентов

### Mermaid-диаграмма

```mermaid
graph TD
    ROOT["RootLayout\n(layout.tsx)"]
    ROOT --> AUTH_L["AuthLayout\n(auth)/layout.tsx"]
    ROOT --> DASH_L["DashboardLayout\n(dashboard)/layout.tsx"]

    AUTH_L --> LOGIN["LoginPage"]
    AUTH_L --> REGISTER["RegisterPage"]

    DASH_L --> AG["AuthGuard"]
    AG --> NAVBAR["NavBar"]
    AG --> MAIN["main.container"]

    MAIN --> TASKS_PAGE["TasksPage\n/tasks"]
    MAIN --> TASK_DETAIL["TaskDetailPage\n/tasks/:id"]

    TASKS_PAGE --> CREATE_DLG["TaskCreateDialog"]
    TASKS_PAGE --> TASK_CARD["TaskCard (×N)"]
    TASK_CARD --> STATUS_BADGE["TaskStatusBadge"]

    TASK_DETAIL --> STATUS_BADGE2["TaskStatusBadge"]
    TASK_DETAIL --> EVENT_LIST["TaskEventList"]
    EVENT_LIST --> EVENT_ITEM["TaskEventItem (×N)"]
    EVENT_LIST --> CONSOLE_ITEM["ConsoleOutputItem (×N)"]
    EVENT_ITEM --> MD_RENDER["MarkdownRenderer"]
    EVENT_ITEM --> COPY_BTN["CopyButton"]
```

### ASCII-диаграмма (альтернатива)

```
RootLayout
├── AuthLayout  (/login, /register)
│   ├── LoginPage
│   │   └── Card [shadcn]
│   └── RegisterPage
│       └── Card [shadcn]
│
└── DashboardLayout  (/tasks, /tasks/:id)
    ├── AuthGuard
    ├── NavBar
    └── main
        ├── TasksPage  (/tasks)
        │   ├── TaskCreateDialog
        │   │   ├── Dialog [shadcn]
        │   │   ├── Textarea
        │   │   └── Select (шаблоны)
        │   └── TaskCard × N
        │       ├── TaskStatusBadge
        │       └── AlertDialog (удаление)
        │
        └── TaskDetailPage  (/tasks/:id)
            ├── TaskStatusBadge
            ├── Card (описание задачи)
            ├── Card (ошибка, если есть)
            ├── Card (артефакты, если есть)
            └── Card
                └── TaskEventList
                    ├── TaskEventItem × N
                    │   ├── MarkdownRenderer
                    │   └── CopyButton
                    └── ConsoleOutputItem × N
                        └── <pre> (раскрывающийся)
```

---

## 4. Компоненты

### 4.1 Навигация

#### `NavBar`

**Файл:** `apps/web/src/components/nav-bar.tsx`

Липкая шапка (`sticky top-0 z-40`) с логотипом и кнопкой выхода. Использует backdrop-blur для полупрозрачного эффекта при прокрутке.

**Props:** нет (данные из `useAuthStore`)

**Поведение:**
- Отображает имя текущего пользователя (`user.name`) из `useAuthStore`
- При нажатии кнопки выхода вызывает `logout()` и перенаправляет на `/login`
- Иконка `LogOut` из lucide-react

**Где используется:** `(dashboard)/layout.tsx`

---

### 4.2 Аутентификация

#### `AuthGuard`

**Файл:** `apps/web/src/components/auth-guard.tsx`

HOC-обёртка, защищающая дочерние маршруты от неавторизованного доступа.

**Props:**

| Prop | Тип | Описание |
|---|---|---|
| `children` | `React.ReactNode` | Защищаемый контент |

**Поведение:**
1. При монтировании вызывает `checkAuth()` — запрос `GET /api/auth/me`
2. Пока загружается — показывает скелетон (три прямоугольника)
3. Если пользователь не найден — `router.replace('/login')` и `return null`
4. Если авторизован — рендерит `children`

**Где используется:** `(dashboard)/layout.tsx`

---

#### `LoginPage`

**Файл:** `apps/web/src/app/(auth)/login/page.tsx`

Клиентская страница входа.

**Состояние (локальное):** `email`, `password` — строки

**Зависимости store:** `useAuthStore` → `login`, `error`, `isLoading`, `clearError`

**Поведение:**
- `handleSubmit` вызывает `login(email, password)`, при успехе — `router.push('/tasks')`
- При ошибке выводит блок `bg-destructive/10` с текстом ошибки
- Кнопка заблокирована во время загрузки (`disabled={isLoading}`)
- Ссылка на `/register`

---

#### `RegisterPage`

**Файл:** `apps/web/src/app/(auth)/register/page.tsx`

Клиентская страница регистрации.

**Состояние (локальное):** `name`, `email`, `password` — строки

**Зависимости store:** `useAuthStore` → `register`, `error`, `isLoading`, `clearError`

**Поведение:**
- `handleSubmit` вызывает `register(email, password, name)`, при успехе — `router.push('/tasks')`
- Минимальная длина пароля: 8 символов (`minLength={8}` + HTML5 constraint)
- Ссылка на `/login`

---

### 4.3 Задачи

#### `TaskCard`

**Файл:** `apps/web/src/components/task-card.tsx`

Карточка задачи в списке. Является ссылкой на страницу детального просмотра.

**Props:**

| Prop | Тип | Описание |
|---|---|---|
| `task` | `TaskSummary` | Объект задачи из API |

**Состав:**
- `TaskStatusBadge` — статус задачи
- Метка шаблона (если задан) из `TEMPLATE_LABELS`
- Дата создания в формате `ru-RU` (день, месяц, часы, минуты)
- Первые 2 строки описания (`line-clamp-2`)
- Кнопка удаления с подтверждением через `AlertDialog` (только для завершённых/упавших/прерванных задач)

**Логика удаления:**
- Активные статусы `pending`, `creating_sandbox`, `executing` — удаление недоступно
- `onClick` на кнопке и `AlertDialogContent` содержат `e.stopPropagation()` чтобы не навигировать по ссылке карточки

**Где используется:** `TasksPage`

---

#### `TaskCreateDialog`

**Файл:** `apps/web/src/components/task-create-dialog.tsx`

Модальный диалог создания новой задачи.

**Состояние (локальное):** `open`, `text`, `template`, `isSubmitting`

**Зависимости store:** `useTaskStore` → `createTask`

**Props:** нет

**Шаблоны задач:**

| Значение | Метка |
|---|---|
| `research` | Исследование |
| `code` | Код |
| `browse` | Браузер |
| `webapp` | Веб-приложение |
| `document` | Документ |

**Поведение:**
1. Открывается кнопкой «Новая задача»
2. `handleSubmit` вызывает `createTask(text, template)`
3. При успехе: закрывает диалог, показывает toast «Задача создана», переходит на `/tasks/:id`
4. При ошибке: toast «Не удалось создать задачу»
5. Textarea: макс. 10 000 символов (API-ограничение)
6. Кнопка «Создать задачу» неактивна при пустом тексте или во время отправки

**Где используется:** `TasksPage`

---

#### `TaskStatusBadge`

**Файл:** `apps/web/src/components/task-status-badge.tsx`

Цветной бейдж статуса задачи.

**Props:**

| Prop | Тип | Описание |
|---|---|---|
| `status` | `TaskStatus` | Текущий статус задачи |
| `className?` | `string` | Дополнительные классы |

**Цветовая схема статусов:**

| Статус | Цвет | Поведение |
|---|---|---|
| `pending` | Жёлтый | — |
| `creating_sandbox` | Синий | — |
| `executing` | Синий | `animate-pulse` |
| `completed` | Зелёный | — |
| `failed` | Красный | — |
| `interrupted` | Серый | — |

**Метки (ru-RU):** определены в `STATUS_LABELS` из `types/api.ts`

**Где используется:** `TaskCard`, `TaskDetailPage`

---

### 4.4 Мониторинг выполнения

#### `TaskEventList`

**Файл:** `apps/web/src/components/task-event-list.tsx`

Прокручиваемый список событий выполнения задачи. Высота фиксирована: `h-[500px]` через `ScrollArea`.

**Props:**

| Prop | Тип | Описание |
|---|---|---|
| `events` | `TaskEvent[]` | Массив событий из store |

**Алгоритм группировки (`partitionEvents`):**

Смежные события типа `console_output` объединяются в одну группу `ConsoleOutputItem`. Остальные события рендерятся как отдельные `TaskEventItem`. Это предотвращает «спам» интерфейса строками консольного вывода.

```
events = [agent_msg, console×3, tool_call, console×2]
→ runs  = [TaskEventItem, ConsoleOutputItem(3), TaskEventItem, ConsoleOutputItem(2)]
```

**Auto-scroll:** `useEffect` на `events.length` плавно скроллит к `bottomRef` при добавлении событий.

**Пустое состояние:** «Ожидание событий...»

**Где используется:** `TaskDetailPage`

---

#### `TaskEventItem`

**Файл:** `apps/web/src/components/task-event-item.tsx`

Одна строка события в ленте.

**Props:**

| Prop | Тип | Описание |
|---|---|---|
| `event` | `TaskEvent` | Объект события |

**Иконки событий:**

| Тип | Иконка |
|---|---|
| `agent_message` | `MessageSquare` |
| `tool_call` | `Wrench` |
| `tool_result` | `CheckCircle2` |
| `subagent_spawn` | `Bot` |
| `file_created` | `FileText` |
| `error` | `AlertCircle` |
| `task_complete` | `CheckCircle2` |
| `artifacts_ready` | `Package` |

**Цветовое оформление:**
- `error` → `bg-destructive/10`, иконка красная
- `task_complete` → `bg-green-500/10`, иконка зелёная
- остальные → `bg-muted/50`

**Форматирование сообщения (`formatEventMessage`):**
- `task_complete` → поле `data.result` или «Задача завершена»
- `tool_call` → `data.tool + JSON.stringify(data.input)`
- `agent_message` → `data.text`
- остальные → `data.message` или `data.content` или `JSON.stringify(data)`

**Рендеринг:** события типов `agent_message` и `task_complete` рендерятся через `MarkdownRenderer`. Для `task_complete` с результатом отображается `CopyButton`.

**Где используется:** `TaskEventList`

---

#### `ConsoleOutputItem`

**Файл:** `apps/web/src/components/console-output-item.tsx`

Сворачиваемый блок консольного вывода для группы `console_output` событий.

**Props:**

| Prop | Тип | Описание |
|---|---|---|
| `events` | `TaskEvent[]` | Группа консольных событий |

**Состояние:** `open: boolean` — раскрыт/свёрнут (по умолчанию свёрнут)

**Поведение:**
- Заголовок: иконка `Terminal`, текст «Вывод консоли», бейдж с количеством строк (правильное русское склонение: «строка»/«строки»/«строк»), время первого события
- При раскрытии показывает `<pre>` с тёмным фоном (`bg-black`) и зелёным текстом (`text-green-400`)
- Максимальная высота блока кода: `max-h-80` с прокруткой

**Где используется:** `TaskEventList`

---

### 4.5 Отображение результатов

#### `MarkdownRenderer`

**Файл:** `apps/web/src/components/markdown-renderer.tsx`

Рендерер Markdown с подсветкой кода.

**Props:**

| Prop | Тип | Описание |
|---|---|---|
| `content` | `string` | Markdown-строка для рендеринга |

**Плагины:**
- `remarkGfm` — GitHub Flavored Markdown: таблицы, задачи-чекбоксы, зачёркнутый текст, автоссылки
- `rehypeHighlight` — подсветка синтаксиса через highlight.js

**Стили:** класс `prose prose-sm dark:prose-invert max-w-none` из `@tailwindcss/typography`. `prose-invert` активируется автоматически при тёмной теме через `dark:` вариант.

**Где используется:** `TaskEventItem`

---

#### `CopyButton`

**Файл:** `apps/web/src/components/copy-button.tsx`

Кнопка копирования текста в буфер обмена.

**Props:**

| Prop | Тип | Описание |
|---|---|---|
| `text` | `string` | Текст для копирования |
| `className?` | `string` | Дополнительные классы |

**Состояние:** `copied: boolean` — показывает иконку `Check` на 2 секунды после копирования, затем возвращается к `Copy`.

**API:** `navigator.clipboard.writeText(text)` — современный Clipboard API (требует HTTPS или localhost).

**Где используется:** `TaskEventItem` (для результатов `task_complete`)

---

## 5. State management (Zustand)

### 5.1 `useAuthStore`

**Файл:** `apps/web/src/stores/auth-store.ts`

Управляет состоянием аутентификации пользователя.

#### Состояние

| Поле | Тип | Описание |
|---|---|---|
| `user` | `AuthUser \| null` | Текущий авторизованный пользователь |
| `isLoading` | `boolean` | Идёт запрос к API |
| `error` | `string \| null` | Текст последней ошибки |

#### Тип `AuthUser`

```typescript
interface AuthUser {
  id: string;
  email: string;
  name: string;
  plan: PlanTier;      // 'free' | 'starter' | 'pro' | 'business'
  sessionId: string;   // Используется для WebSocket-аутентификации
}
```

#### Actions

| Метод | Описание |
|---|---|
| `checkAuth()` | `GET /api/auth/me` — проверяет сессию при загрузке страницы |
| `login(email, password)` | `POST /api/auth/login` — вход |
| `register(email, password, name)` | `POST /api/auth/register` — регистрация |
| `logout()` | `POST /api/auth/logout` — выход, сбрасывает `user` в `null` |
| `clearError()` | Сбрасывает `error` в `null` |

**Обработка ошибок:** `ApiError` содержит `.message` — используется как текст ошибки в `error`. Для не-`ApiError` используются русские строки по умолчанию.

---

### 5.2 `useTaskStore`

**Файл:** `apps/web/src/stores/task-store.ts`

Управляет списком задач, деталями текущей задачи и потоком событий.

#### Состояние

| Поле | Тип | Описание |
|---|---|---|
| `tasks` | `TaskSummary[]` | Список задач для страницы `/tasks` |
| `isLoadingList` | `boolean` | Загружается список задач |
| `currentTask` | `TaskDetail \| null` | Текущая задача для `/tasks/:id` |
| `events` | `TaskEvent[]` | Накопленные события по текущей задаче |
| `isLoadingDetail` | `boolean` | Загружается детальная информация |
| `wsStatus` | `WsStatus` | Статус WebSocket-соединения |
| `error` | `string \| null` | Последняя ошибка |

#### Типы задач

```typescript
// Сводка задачи (список)
interface TaskSummary {
  id: string;
  text: string;
  template: TaskTemplate | null;
  status: TaskStatus;
  createdAt: string;
  completedAt: string | null;
}

// Детали задачи (страница просмотра)
interface TaskDetail extends TaskSummary {
  error: string | null;
  artifacts: Array<{ path: string; size: number }>;
}
```

#### Actions

| Метод | Описание |
|---|---|
| `fetchTasks(status?)` | `GET /api/tasks[?status=…]` — загружает список |
| `fetchTask(id)` | `GET /api/tasks/:id` — загружает детали и историю событий |
| `connectStream(id)` | Открывает WebSocket для получения событий в реальном времени |
| `disconnectStream()` | Закрывает WebSocket |
| `createTask(text, template)` | `POST /api/tasks` — создаёт задачу, обновляет список |
| `interruptTask(id)` | `POST /api/tasks/:id/interrupt` — прерывает выполнение |
| `deleteTask(id)` | `DELETE /api/tasks/:id` — удаляет задачу из списка |
| `addEvent(event)` | Внутренний: добавляет событие с дедупликацией |
| `setWsStatus(status)` | Внутренний: обновляет статус WS |
| `clearError()` | Сбрасывает ошибку |

#### Логика дедупликации событий (`addEvent`)

`console_output` события не дедуплицируются. Для остальных: если событие с тем же `type` уже существует и разница в `timestamp` менее 2000 мс — дубликат пропускается. Это защищает от получения одного события одновременно из REST-ответа (история) и WebSocket (реальное время).

#### Реактивные обновления статуса

При получении события `task_complete` через WebSocket `currentTask.status` автоматически обновляется до `completed`. При `error` — до `failed`.

---

## 6. Работа с API

**Файл:** `apps/web/src/lib/api-client.ts`

### Базовая функция `apiFetch<T>`

```typescript
async function apiFetch<T>(path: string, options?: RequestInit): Promise<T>
```

- `credentials: 'include'` — cookie-based аутентификация (Lucia Auth)
- Автоматически устанавливает `Content-Type: application/json` при наличии `body`
- При ошибке (`!res.ok`) бросает `ApiError` с сообщением из тела ответа
- HTTP 204 возвращает `undefined`

### Класс `ApiError`

```typescript
class ApiError extends Error {
  status: number;   // HTTP-статус код
  code?: string;    // Код ошибки из API (поле error в теле)
}
```

### Endpoints

#### Аутентификация

| Метод | Путь | Тело запроса | Ответ |
|---|---|---|---|
| `GET` | `/api/auth/me` | — | `AuthUser` |
| `POST` | `/api/auth/login` | `{ email, password }` | `AuthUser` |
| `POST` | `/api/auth/register` | `{ email, password, name }` | `AuthUser` |
| `POST` | `/api/auth/logout` | — | `204 No Content` |

#### Задачи

| Метод | Путь | Тело / Query | Ответ |
|---|---|---|---|
| `GET` | `/api/tasks` | `?status=…` (опц.) | `{ tasks: TaskSummary[] }` |
| `GET` | `/api/tasks/:id` | — | `{ task: TaskDetail, events: TaskEvent[] }` |
| `POST` | `/api/tasks` | `{ text, template }` | `{ taskId, status, createdAt }` |
| `POST` | `/api/tasks/:id/interrupt` | — | `{ taskId, status }` |
| `DELETE` | `/api/tasks/:id` | — | `204 No Content` |

### Обработка ошибок в stores

```typescript
// Паттерн во всех actions
try {
  set({ isLoading: true, error: null });
  const result = await api.tasks.list();
  set({ tasks: result.tasks, isLoading: false });
} catch (err) {
  const message = err instanceof ApiError ? err.message : 'Не удалось загрузить задачи';
  set({ error: message, isLoading: false });
}
```

---

## 7. WebSocket-стриминг

**Файл:** `apps/web/src/lib/ws-client.ts`

### Класс `TaskStreamClient`

Singleton-экземпляр `taskStream` используется по всему приложению.

### Подключение

```typescript
taskStream.connect(taskId, callbacks, sessionId);
```

- URL: `{wss|ws}://{origin}/api/tasks/{taskId}/stream[?session_id={sessionId}]`
- Протокол (`ws:` / `wss:`) определяется из `window.location.protocol`
- `session_id` берётся из `useAuthStore().user.sessionId` — передаётся в query string для аутентификации WS-соединения

### Тип `WsStatus`

```typescript
type WsStatus = 'connecting' | 'connected' | 'disconnected' | 'error';
```

Статус отображается в `TaskDetailPage` через иконки:
- `connected` → `<Wifi className="text-green-500" />`
- иначе → `<WifiOff className="text-red-500" />`

### Коллбеки

| Коллбек | Когда вызывается |
|---|---|
| `onEvent(event)` | При получении сообщения — парсится как `TaskEvent` |
| `onStatusChange(status)` | При изменении состояния соединения |
| `onError(message)` | При исчерпании попыток реконнекта |

### Автоматический реконнект

- Максимум 5 попыток (`maxReconnectAttempts = 5`)
- Экспоненциальная задержка: `baseDelay × 2^attempt` (1с, 2с, 4с, 8с, 16с)
- **Не** реконнектится при:
  - Намеренном закрытии (`intentionalClose = true`)
  - Нормальном закрытии сервером (`code === 1000`)
  - Прикладных кодах ошибок (`code >= 4000`): задача не найдена, доступ запрещён

### Жизненный цикл в `TaskDetailPage`

```typescript
// useEffect при монтировании страницы
fetchTask(params.id);
connectStream(params.id);

// cleanup при размонтировании
return () => disconnectStream();
```

### Формат сообщений WebSocket

```typescript
interface TaskEvent {
  type: SandboxEventType;        // тип события
  data: Record<string, unknown>; // payload (зависит от типа)
  timestamp: number;             // Unix timestamp в мс
}
```

Типы событий (`SandboxEventType`):

| Тип | Описание | Ключевые поля `data` |
|---|---|---|
| `agent_message` | Сообщение агента | `text: string` |
| `tool_call` | Вызов инструмента | `tool: string`, `input: object` |
| `tool_result` | Результат вызова | `content: string` |
| `subagent_spawn` | Запуск подагента | `message: string` |
| `file_created` | Создан файл | `message: string` |
| `error` | Ошибка выполнения | `message: string` |
| `task_complete` | Задача завершена | `result: string` |
| `artifacts_ready` | Артефакты готовы | `message: string` |
| `console_output` | Вывод в консоль | `text: string` |

---

## 8. Тёмная тема

### Реализация

Тёмная тема реализована через CSS-переменные в `globals.css`. Переключение темы происходит добавлением класса `.dark` на корневой элемент (стандартный подход shadcn/ui).

В текущей реализации переключатель темы **не добавлен в UI** — тема определяется системными настройками OS (через `prefers-color-scheme`). Класс `.dark` может быть добавлен программно при необходимости.

### CSS-переменные

Все цвета определены в формате HSL без указания `hsl()`:

```css
/* Светлая тема (:root) */
--background: 0 0% 100%;         /* белый */
--foreground: 240 10% 3.9%;      /* почти чёрный */

/* Тёмная тема (.dark) */
--background: 240 10% 3.9%;      /* почти чёрный */
--foreground: 0 0% 98%;          /* почти белый */
```

### Паттерны использования

| Класс Tailwind | CSS-переменная | Назначение |
|---|---|---|
| `bg-background` | `--background` | Фон страницы |
| `text-foreground` | `--foreground` | Основной текст |
| `bg-muted` | `--muted` | Фон подавленных элементов |
| `text-muted-foreground` | `--muted-foreground` | Вспомогательный текст |
| `bg-destructive` | `--destructive` | Фон ошибок/опасных действий |
| `border-border` | `--border` | Цвет рамок |
| `bg-primary` | `--primary` | Основной акцентный цвет |

### Подсветка кода

Стиль `highlight.js/styles/github-dark.min.css` подключён глобально в `globals.css`. Он применяется к блокам кода внутри `MarkdownRenderer` через `rehypeHighlight`.

### Markdown в тёмной теме

`MarkdownRenderer` использует класс `dark:prose-invert`. Это Tailwind Typography–утилита, которая инвертирует цвета `prose` для тёмного фона: белый текст, светлые ссылки, корректный контраст таблиц и блоков кода.

### Консольный блок

`ConsoleOutputItem` всегда отображается с тёмным фоном (`bg-black`) и зелёным текстом (`text-green-400`) независимо от системной темы — имитация терминального вывода.

### NavBar

Использует `bg-background/95` + `backdrop-blur` + `supports-[backdrop-filter]:bg-background/60` для полупрозрачного эффекта при прокрутке, корректно работающего в обеих темах.

---

## 9. Дизайн-система

### Основа: shadcn/ui

Компоненты shadcn/ui построены на Radix UI (доступность) и Tailwind CSS (стили). Они копируются в `apps/web/src/components/ui/` и могут изменяться под нужды проекта.

Используемые примитивы shadcn/ui:

| Компонент | Где используется |
|---|---|
| `Button` | Повсеместно |
| `Card`, `CardContent`, `CardHeader`, `CardTitle`, `CardDescription`, `CardFooter` | Формы входа, детали задачи |
| `Input` | Формы входа/регистрации |
| `Textarea` | `TaskCreateDialog` |
| `Label` | Формы |
| `Select`, `SelectTrigger`, `SelectContent`, `SelectItem`, `SelectValue` | Выбор шаблона задачи |
| `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogFooter`, `DialogTrigger` | `TaskCreateDialog` |
| `AlertDialog` | Подтверждение удаления задачи |
| `Badge` | `TaskStatusBadge`, `ConsoleOutputItem` |
| `ScrollArea` | `TaskEventList` |
| `Skeleton` | Состояния загрузки |

### Цветовая палитра (CSS custom properties)

#### Светлая тема

| Переменная | Значение HSL | Описание |
|---|---|---|
| `--background` | `0 0% 100%` | Белый фон |
| `--foreground` | `240 10% 3.9%` | Почти чёрный текст |
| `--primary` | `240 5.9% 10%` | Тёмно-синий (кнопки) |
| `--primary-foreground` | `0 0% 98%` | Белый текст на primary |
| `--secondary` | `240 4.8% 95.9%` | Светло-серый |
| `--muted` | `240 4.8% 95.9%` | Фон подавленных элементов |
| `--muted-foreground` | `240 3.8% 46.1%` | Серый вспомогательный текст |
| `--destructive` | `0 84.2% 60.2%` | Красный (ошибки) |
| `--border` | `240 5.9% 90%` | Светло-серые рамки |
| `--radius` | `0.5rem` | Скругление углов (8px) |

#### Тёмная тема

| Переменная | Значение HSL | Описание |
|---|---|---|
| `--background` | `240 10% 3.9%` | Очень тёмно-синий фон |
| `--foreground` | `0 0% 98%` | Почти белый текст |
| `--primary` | `0 0% 98%` | Белый (кнопки) |
| `--primary-foreground` | `240 5.9% 10%` | Тёмный текст на primary |
| `--muted` | `240 3.7% 15.9%` | Тёмный фон подавленных элементов |
| `--muted-foreground` | `240 5% 64.9%` | Средне-серый |
| `--destructive` | `0 62.8% 30.6%` | Тёмно-красный |
| `--border` | `240 3.7% 15.9%` | Тёмные рамки |
| `--ring` | `240 4.9% 83.9%` | Светлый ring для focus |

### Шрифт

`Inter` (Google Fonts) с подмножествами `latin` и `cyrillic`. Подключается в `RootLayout` через `next/font/google` (оптимизация: self-hosted, без FOUT).

### Утилита `cn`

**Файл:** `apps/web/src/lib/utils.ts`

Объединяет `clsx` и `tailwind-merge` для безопасного слияния Tailwind-классов:

```typescript
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

Используется во всех компонентах для условного применения классов.

### Toast-уведомления

**Библиотека:** `sonner`

Конфигурация в `RootLayout`:

```tsx
<Toaster position="top-right" richColors />
```

Используется в:
- `TaskCreateDialog` — `toast.success('Задача создана')`, `toast.error('Не удалось создать задачу')`

### Иконки

`lucide-react` — SVG-иконки в виде React-компонентов. Стандартный размер: `h-4 w-4`.

---

*Документ актуален на 2026-02-19. При изменении компонентов или маршрутов — обновить соответствующие разделы.*
