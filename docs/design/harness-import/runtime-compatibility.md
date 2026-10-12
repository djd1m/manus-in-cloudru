# Runtime-native import: совместимость и границы

Статус: research/design proposal, наблюдения 2026-10-12. Официальные страницы ниже открыты при исследовании; это изменяемая документация, а не проверка поведения закреплённых CLI. Команды приведены как примеры, не исполнялись. Образы, VM, API и пакеты не запускались и не устанавливались. Live Cloud.ru/E2B acceptance этим документом не подтверждается.

## Матрица официальных форматов

| Runtime | Инструкции | Исполняемые расширения и MCP | Install / update / remove |
|---|---|---|---|
| Claude Code | `.claude/skills/<name>/SKILL.md`, пользовательские `~/.claude/skills/`; внутри plugin — `skills/<name>/SKILL.md`. Сохранять frontmatter, scripts, references и относительные ссылки. [Skills](https://code.claude.com/docs/en/skills) | `.claude-plugin/plugin.json`; рядом skills, agents, hooks, `.mcp.json` и другие компоненты. Manifest может объявлять зависимости от других plugins. [Manifest](https://code.claude.com/docs/en/plugins-reference) | Marketplace/local development path; `claude plugin install name@marketplace`, `claude plugin update name@marketplace`, disable/uninstall через `/plugin`. Обновление каталога CLI не равнозначно обновлению установленного plugin. [Lifecycle](https://code.claude.com/docs/en/discover-plugins) |
| Codex | `.agents/skills/<name>/SKILL.md` в дереве repository и `$HOME/.agents/skills`; `agents/openai.yaml` несёт UI/invocation policy/tool dependencies. Изменения обнаруживаются автоматически; disable — `skills.config`, при необходимости restart. [Skills](https://learn.chatgpt.com/docs/build-skills) | Актуальный portable пакет: корневой `plugin.json`, `skills/`, `mcp.json`, `extensions.com.openai`; `.codex-plugin/plugin.json` — compatibility fallback. Hooks требуют доступного скрипта и поддерживаемой поверхности установки. [Packaging](https://developers.openai.com/plugins/build/plugins) | `/plugins`: install/uninstall, enable/disable marketplace plugin. Отдельное MCP-подключение может пережить удаление bundle. Публичный универсальный headless update CLI на открытой странице не установлен: не изобретать команду. Для нашего deploy — заменить pinned bundle через adapter и проверить загрузку. [Management](https://learn.chatgpt.com/docs/plugins) |
| OpenCode V1 | `.opencode/skills/<name>/SKILL.md`, `~/.config/opencode/skills/`; также Claude/Agent-compatible каталоги. Skill tool читает инструкции по запросу; `permission.skill` поддерживает allow/ask/deny. [Skills](https://opencode.ai/docs/skills/) | JS/TS plugin module в `.opencode/plugins/` или npm package в `plugin` списка config; экспортирует plugin functions/hooks. MCP — отдельный `mcp` config. [Plugins](https://opencode.ai/docs/plugins/), [MCP](https://opencode.ai/docs/mcp-servers/) | npm plugins/dependencies устанавливаются на startup; локальные dependencies задаются в `.opencode/package.json`, runtime запускает Bun install. Предлагаемый lifecycle: фиксировать version/content, обновлять запись/файлы, удалять owned запись/файлы и перезапускать; отдельного plugin-manager CLI здесь не подтверждено. [Plugins](https://opencode.ai/docs/plugins/) |
| Hermes | `<HERMES_HOME>/skills/<name>/SKILL.md`; hub/repository/URL installation. `hermes skills inspect`, `install`, `check`, `update`, `uninstall`; hub scan и происхождение учитываются. Изменённые пользователем skills при обычном update пропускаются. [Skills](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills) | Native `plugin.yaml` + Python `register(ctx)` под `<HERMES_HOME>/plugins`; pip entry points — отдельный способ discovery. Есть ограниченный adapter Agent Plugins v1: root `plugin.json`, immediate skills, `mcp.json`; stdio/Streamable HTTP, без legacy SSE. Это не полный перенос произвольного чужого plugin API. [Native plugins](https://hermes-agent.nousresearch.com/docs/user-guide/features/plugins), [Portable subset](https://hermes-agent.nousresearch.com/docs/developer-guide/plugins) | `hermes plugins install`, `enable`, `disable`, `update`, `remove`. Git install может фиксировать полный commit; pinned plugin не перемещается обычным update. Для native ZIP-import skills/plugins подтверждения в открытых страницах нет. [Plugins](https://hermes-agent.nousresearch.com/docs/user-guide/features/plugins) |

OpenCode V2 имеет другую permission schema (`permissions`, `shell`, `subagent`). Нельзя переносить её в образ 1.18.35 по совпадению названия продукта. [V2 permissions](https://opencode.ai/v2/docs/permissions)

## Permissions и dependencies не являются текстом skill

| Runtime | Что обязан сохранить или явно отклонить adapter |
|---|---|
| Claude | Tool permission rules не изолируют собственный код plugin: hooks, monitors и server processes исполняются вне Claude sandbox с правами пользователя. Следовательно, разрешение загрузить текст не означает разрешение запустить plugin. [Security](https://code.claude.com/docs/en/plugins/security) |
| Codex | MCP connection конфигурируется отдельно (`mcp_servers` в runtime config); sandbox/approval задаются runtime policy. Manifest и skill не заменяют эти политики. [MCP](https://learn.chatgpt.com/docs/extend/mcp?surface=cli), [Security](https://learn.chatgpt.com/docs/agent-approvals-security) |
| OpenCode | Разрешение `skill` относится к загрузке инструкции. JS/TS plugin имеет runtime context, включая shell API; нельзя считать permission на skill границей для plugin code. Startup dependency installation — исполняемый lifecycle, требующий отдельной admission-проверки. Последнее — наш вывод из документированного plugin API. [Plugins](https://opencode.ai/docs/plugins/) |
| Hermes | General plugins opt-in; capabilities — consent/audit, не Python sandbox. Gateway hooks с `HOOK.yaml`/`handler.py` доверяются по placement, независимо от plugin enable list. Dependencies managed plugins проходят PM admission; ad-hoc pip install не гарантирует сохранность после смены environment. [Plugin trust](https://hermes-agent.nousresearch.com/docs/user-guide/features/plugins), [Dependencies](https://hermes-agent.nousresearch.com/docs/developer-guide/plugins) |

## Что реально видно в исходниках образов

Локальная база исследования: `/Users/dpzhechkov/Documents/2026 AI DEV/e2b-cloudru-feasibility/agent-images`. Это отдельный feasibility source tree, не доказательство наличия этих образов в текущем deployment Manus.

| Runtime | Pin в `versions.json` | Статически наблюдаемая интеграция |
|---|---|---|
| Claude Code | `@anthropic-ai/claude-code@2.1.296` | `configure.py` задаёт отдельный `CLAUDE_CONFIG_DIR` и provider env; launcher запускает `claude` с переданными args. Специального plugin install/import в этих файлах нет. |
| Codex | `@openai/codex@0.162.1` | Генерируется отдельный runtime config и локальный Responses gateway, launcher получает runtime home; специального bundle import нет. Изоляцию skills/plugin discovery нельзя выводить лишь из отдельного config home. |
| OpenCode | `opencode-ai@1.18.35` | Генерируется `opencode.json` с Cloud.ru provider, передаётся `OPENCODE_CONFIG`. Import pipeline и dependency policy здесь не реализованы. |
| Hermes | `v0.21.6`, commit `818c13be1dc4fd28987e1e881a9408224afd4535` | `HERMES_HOME` указывает на managed profile. Только для Hermes `E2B_SKILLS_DIR` копируется в profile `skills/`; source directory проверяется на symlinks внутри дерева. Это copy directory, не ZIP parser, plugin installer или полный lifecycle manager. |

`Dockerfile.cli`/`Dockerfile.ready` используют npm lock install; `Dockerfile.hermes` проверяет SHA256 исходного архива; `Dockerfile.base` содержит Node/npm/npx. Наличие `npx` не делает любую команду поддерживаемым import artifact. `versions.json` также перечисляет optional `@dzhechkov/harness-cli@0.8.48` и `@dzhechkov/skills-feature-adr@1.5.18`, но эта запись не доказывает их установку, запуск, совместимость и принятие в deployment.

`run-agent.py` использует merge copy `dirs_exist_ok=True`: удалённые из новой версии skill файлы могут остаться в profile. Это не атомарный update/remove. Для продукта нужен собственный owned-file manifest и замена immutable revision, а не объявление существующего copytree готовым менеджером пакетов.

До acceptance неизвестны: совпадение pinned CLI с текущими docs, фактические installed image digest/CLI version, native discovery в выделенном HOME/workspace, перезагрузка plugin, конфликт имён, removal MCP/hook processes и зависимости в headless execution. Требуются version-specific contract tests, затем отдельная live приёмка.

## Рекомендуемая модель импорта

Сохранять исходный native bundle без потери файлов; тонкий adapter выбирает deployment paths, проверяет manifest/schema/runtime version и формирует native config patch. Общий каталог Manus хранит source, immutable revision/hash, owner, component inventory, dependency lock и declared capabilities. Это проектное предложение, не описание уже реализованного поведения.

1. Instruction-only skill: переносить folder tree и проверять поддерживаемые frontmatter fields; даже без scripts инструкции могут попросить агента выполнить опасную операцию, поэтому runtime permissions остаются обязательными.
2. Plugin/harness: сохранять hooks, agents, tools, scripts, schemas, dependencies и MCP отдельно. Unsupported component блокирует активацию либо показывается как явно исключённый пользователем компонент; не обозначать частичный перенос как полную совместимость.
3. npm/Git/archive — способы доставки. `npx ...` — запрос исполнения команды, а не файл или декларативный manifest. Не запускать строку из UI для «определения формата». Resolver получает конкретный package/version или repository/commit и готовит reviewable installation plan. По последующему запросу владельца допускается отдельный `startup_recipe`: пользователь сознательно задаёт команды и запускает проверку после preview. Это не автоматическое исполнение импортированной ссылки.
4. MCP — исполняемый локальный server или внешнее подключение. Сохранить transport, args, env-reference, auth и policy; не преобразовывать их в абзац SKILL.md. Native MCP schemas различаются.
5. ZIP — внешний транспорт нашего import service. Admission проверяет paths, symlinks, unpacked sizes, вложенность и inventory до помещения в discovery directory. Выбор runtime не разрешает выполнение archive scripts.

Универсальный SKILL.md пригоден только для общего instruction subset. Преобразование hooks/JS/Python/plugins в текст уничтожает lifecycle и enforcement. Даже общий Agent Plugins manifest требует capability negotiation: Hermes явно документирует subset, а pinned-runtime parity пока неизвестна.

## Профиль загрузки только выбранного набора задачи

Это предлагаемый контракт Manus, не подтверждённый режим текущих образов: все исходные bundles и dependency cache остаются доступными как файлы, но native discovery, enabled plugins, hooks, MCP и команды получают только зафиксированный task selection и его явно показанные зависимости. Cache хранится вне discovery roots. Чтение исходника из cache не должно автоматически разрешать его активацию; если нужен запрет исполнения произвольного файла, требуется отдельная граница процесса/прав, а не только список skills. Системные компоненты образа учитываются отдельным видимым baseline inventory.

| Runtime | Предлагаемая сборка task profile | Какие источники надо исключить или проверить |
|---|---|---|
| Claude Code | Для headless `claude -p` не использовать `/plugin` UI. Подготовить shell install/enable с явным `--scope user/project/local` в принадлежащем задаче profile либо передать проверенные выбранные каталоги через повторяемый `--plugin-dir`. CLI также документирует session ZIP loading. [Plugin CLI](https://code.claude.com/docs/en/plugins/cli-reference), [CLI flags](https://code.claude.com/docs/en/cli-reference) | `--plugin-dir` не является обещанием выключить остальные источники. Контролировать settings scopes, глобальные/project skills и enabled plugins. `--setting-sources` ограничивает источники settings; `--settings` сохраняет неуказанные file-based значения. Для MCP есть `--strict-mcp-config` + `--mcp-config`; взаимодействие с plugin MCP и managed policy проверить на pin. [CLI flags](https://code.claude.com/docs/en/cli-reference) |
| Codex | Materialize только выбранные skills в task discovery tree; task config включает только выбранные plugins/MCP и явные disable entries для остальных обнаруживаемых skills. Пакетный cache хранить отдельно. Это adapter design, не новая документированная команда Codex. | Отдельный `CODEX_HOME` не доказывает отсутствие `$HOME/.agents/skills`, ancestor `.agents/skills`, `/etc/codex/skills` и system skills. Проверить все discovery tiers и effective loaded inventory; базовые system skills учитывать явно. [Discovery](https://learn.chatgpt.com/docs/build-skills) |
| OpenCode V1 | Task `opencode.json` и discovery directories содержат выбранные plugins/commands/skills/MCP. Для остальных skills применить deny. Не помещать все cached JS/TS plugins в `.opencode/plugins/`. | `OPENCODE_CONFIG` — слой merge, а не замена global/project config. `OPENCODE_CONFIG_DIR` также загружается после других каталогов. Проверить remote/global/project/managed sources и Claude/Agent-compatible skill roots в workspace/ancestors. Само изменение config directory не обеспечивает selected-only режим. [Config merge](https://opencode.ai/docs/config/), [Skill roots](https://opencode.ai/docs/skills/) |
| Hermes | Свежий task `HERMES_HOME`: выбранные skills и явный plugin enable list/MCP config. Отключить `skills.project_discovery`, не включать cache в `external_dirs`/`create_dir`. [Skill discovery](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills) | Copy/upload skills не активирует plugin/hooks. Проверить Python entry-point discovery, project plugins, bundled baseline и gateway hooks: размещение `HOOK.yaml`/`handler.py` может импортировать код независимо от plugin enable list. [Plugin discovery](https://hermes-agent.nousresearch.com/docs/user-guide/features/plugins) |

Для всех четырёх acceptance должен добавить невыбранный sentinel skill, command, hook и MCP в каждый возможный discovery источник и проверить, что они не загрузились/не запустились; выбранные аналоги должны работать. Проверять старт новой задачи, resume, update и удаление selection. Такое доказательство отсутствия лишних компонентов пока не получено ни для одного pin. Общий исходный repository с собственными native config требует контролируемого task workspace view или подтверждённого runtime exclusion; переименование config home само по себе недостаточно.

## Startup recipe: новый собственный слой Manus

Дополнение по запросу владельца, **проект, не установленная функция**. `startup_recipe` хранит явно введённый список команд старта для выбранного runtime/template. Он не выдается за native Claude/Codex/OpenCode/Hermes package и не преобразует их plugins в текст. Рецепт может разместить native файлы или зависимости; итоговый runtime adapter всё равно проверяет полученный состав, effective discovery и только выбранные компоненты.

Минимальный lifecycle единый для четырёх сред:

1. Без выполнения проверить структуру и Bash syntax каждого законченного шага. Не делать `source`, `eval`, substitutions или пробный fetch как часть статического анализа.
2. После preview запустить проверку в новой одноразовой sandbox с выбранным template и согласованной сетью, без FM/control/shared-provider secrets и без task prompt. Отсутствие этих credentials проверяется и в базовом template; одной очистки команд недостаточно. **До native install** материализовать профиль без секретов и зафиксировать config identity/home: `CLAUDE_CONFIG_DIR`, `CODEX_HOME`, `HERMES_HOME` или `OPENCODE_CONFIG`. Установка и последующий actual CLI используют одну identity, а не global install и другой launch home. Нынешний `run-agent.py` требует FM key до profile init: нужен будущий refactor, keyless initialization сейчас не готова.
3. Выполнить шаги последовательно в одной Bash-сессии, сохраняя cwd/env. Supervisor фиксирует границы шагов, stdout/stderr с лимитом, exit code и длительность. Default — остановка на первом ненулевом статусе шага; завершение shell до всех ожидаемых шагов не считается полным успехом. Общий startup deadline не продлевается активным выводом.
4. Success/error/timeout/cancel завершает шаги проверки и инициирует удаление её sandbox. Cleanup имеет отдельный статус: `cleanup_pending` до подтверждения, `not_cleaned` при ошибке kill; заявлять «удалена» до подтверждения нельзя. Сохраняется owned sandbox identity для повторной очистки, чужие sandbox не затрагиваются. Результат «Подготовка проверена» содержит fingerprint recipe/source revision/runtime/template/network policy. Изменение параметров, команд, порядка или этих зависимостей требует новой проверки. Если shell сам скачивает unpinned bytes, результат не обещает повторяемость будущей загрузки.
5. Реальная задача использует новую sandbox: один запуск активного recipe, затем controlled запуск runtime в той же config identity. Будущий адаптер явно передаёт **финальный cwd и экспортированные пользовательские non-secret env actual CLI**; отдельный `commands.run` запускает другой процесс и не наследует их из предыдущего вызова. Platform/provider fields, credential references и профильные переменные защищены от пользовательского override; конфликт нельзя молча передавать CLI. Конкретный механизм handoff ещё проектируется, прототип его не реализует. Только после startup выдаётся credential задачи. Это будущая обязанность адаптера, **нынешний SandboxManager выдаёт FM_API_KEY при create**, до любых команд. При отмене/ошибке запрашивается подтверждаемый cleanup; retry начинается с чистого экземпляра. Установка неактивных компонентов в auto-discovery остаётся недопустимой.

Не добавлять UI build/runtime фаз в этот сценарий. Подготовка зависимостей — работа рецепта перед каждой новой задачей; задача не переиспользует изменённый проверочный экземпляр. Последующая optional prebuild optimization может выполнять установочные шаги в отдельной сборке и сохранять частный immutable результат, но тогда launch явно использует digest этого результата и не выполняет тот же install повторно. Свободный startup shell может быть неидемпотентным; fresh-instance правило и явная семантика cache предотвращают скрытый двойной запуск, а не делают любой script идемпотентным. Проверочный sandbox не публикуется как общий template, особенно после credential/task data; секреты и prompt в build не входят.

Успех shell не подтверждает tool-calling с FM или переносимость plugin. До утверждения интеграции acceptance проверяет фактические cwd/env у запущенного CLI и загрузку контрольного native plugin/skill из подготовленного профиля; code 0 установщика этого не доказывает. Рецепт остаётся исполняемым кодом с полномочиями guest. Даже keyless подготовка может оставить процесс/файлы, читающие FM env после запуска агента; поздняя выдача ключа не заменяет модель доверия либо task-scoped proxy из [README](README.md). Inline secrets исключаются из source; отдельные private registry credentials потребуют специального контракта и не обещаны минимальным вариантом.

Исходный сетевой профиль допускает только FM/DNS; обычная npm/Git установка может быть недоступна. Startup validation использует согласованный профиль и не открывает egress автоматически. Control key E2B нужен серверу для create/kill и не передаётся командам; TinyFish остаётся отдельной DRAFT capability. Контрольные сценарии [HI-17…HI-28](ACCEPTANCE.md) проверяют эти границы; сейчас они не выполнены.

## Безопасные минимальные примеры без запуска

Claude native plugin directory:

```text
demo-harness/
  .claude-plugin/plugin.json
  skills/explain-layout/SKILL.md
```

```json
{"name":"demo-harness","version":"1.0.0","description":"Explain a repository layout"}
```

Для registry package, который уже содержит этот layout, marketplace entry может иметь следующую форму. Имя фиктивное: пример не утверждает существование пакета.

```json
{
  "name": "demo-harness",
  "source": {
    "source": "npm",
    "package": "@example/demo-harness",
    "version": "1.0.0"
  }
}
```

Актуальная документация Claude поддерживает npm source: package fetch не запускает install scripts и не устанавливает dependencies на этом шаге; при поддерживаемом lockfile зависимости устанавливаются отдельно, также без scripts. Это не эквивалент `npx @example/demo-harness`. Поддержку именно в 2.1.296 ещё необходимо проверить. [Marketplace sources](https://code.claude.com/docs/en/plugins/marketplace-reference)

Hermes ZIP transport, предлагаемый для Manus:

```text
explain-layout.zip
  explain-layout/
    SKILL.md
    references/layout-checklist.md
```

```markdown
---
name: explain-layout
description: Explain the supplied repository layout using its documentation.
---
Read references/layout-checklist.md and summarize the supplied directory tree.
```

Наш adapter после admission размещает проверенный folder в `<HERMES_HOME>/skills/explain-layout/`. Он не вызывает вымышленное `hermes skills import file.zip`. Update/remove этого uploaded bundle принадлежат Manus; hub uninstall не следует использовать без корректного hub ownership. Native Python plugin требует отдельного `plugin.yaml`/code import flow, а не помещения кода в skills и объявления его активированным plugin.
