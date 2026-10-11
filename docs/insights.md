# Исторические заметки исходного проекта

Этот индекс и связанный каталог insights сохраняют upstream-опыт. Применимость каждой заметки необходимо проверить по текущему коду; действующий контракт находится в OpenSpec, текущий статус — в delivery-status.md. Исходные байты сохранены в docs/upstream.

# Development Insights

Index of insights captured during МанусРУ development.
See individual files in `docs/insights/` for full details.

---

## [2026-02-18] Radix UI transitive dependencies

**Symptoms:** `npm install @radix-ui/react-alert-dialog` reported "up to date" immediately
**Root Cause:** Package already available as transitive dependency of `@radix-ui/react-dialog`
**Tags:** #radix-ui #shadcn #dependencies

→ Full details: [docs/insights/2026-02-18-radix-ui-transitive-deps.md](insights/2026-02-18-radix-ui-transitive-deps.md)

---

## [2026-02-18] preventDefault vs stopPropagation inside Next.js Link with Radix UI portals

**Symptoms:** Clicking delete button inside a task card triggered page navigation and logout instead of opening the confirmation dialog
**Root Cause:** Using only `stopPropagation()` on a button inside `<Link>` (`<a>` tag) stops React synthetic event bubbling but does NOT prevent the browser's native `<a>` click navigation. Radix AlertDialog portals add further complexity — portal content is outside `<a>` in DOM but inside it in React's component tree.
**Tags:** #nextjs #radix-ui #react #event-handling

→ Full details: [docs/insights/2026-02-18-preventdefault-vs-stoppropagation-link-portal.md](insights/2026-02-18-preventdefault-vs-stoppropagation-link-portal.md)

---

## [2026-02-18] Claude Code hooks: PostToolUse vs Stop для auto-commit инсайтов

**Symptoms:** Инсайты коммитились только при завершении ответа Claude (Stop hook), а не в момент их фактического создания
**Root Cause:** `Stop` хук привязан к жизненному циклу ответа, а не к действию записи файла. `PostToolUse` с матчером `Write|Edit` точнее отражает момент фиксации знания
**Tags:** #claude-code #hooks #dx #automation

→ Full details: [docs/insights/2026-02-18-posttooluse-hook-for-insights.md](insights/2026-02-18-posttooluse-hook-for-insights.md)

---

## [2026-02-18] E2B sandbox-server crash: PTY requirement, SSE proxy kill, OOM

**Symptoms:** sandbox-server inside E2B crashed consistently after ~58 seconds. Claude CLI produced zero stdout when spawned directly. E2B proxy terminated SSE connections immediately. Final `result` event from Claude CLI never reached the API.
**Root Cause:** Three separate issues: (1) Claude Code CLI requires a PTY to produce `--output-format stream-json` output — silently hangs without one. (2) E2B routes through Google Cloud LB (`via: 1.1 google`) which kills long-lived SSE connections. (3) 2GB sandbox RAM causes OOM when Claude CLI spawns subagents + bash commands.
**Solution:** (1) Use `socat EXEC:...,pty,ctty,setsid,stderr STDOUT` as PTY wrapper. (2) Replace SSE with HTTP polling (`GET /sessions/:id/poll?after=N`). (3) Increase sandbox memory to 4GB. (4) Add graceful 502 degradation — if polling fails after events received, yield synthetic `session_end` instead of throwing. (5) Add `uncaughtException`/`unhandledRejection` handlers to sandbox-server. (6) Bake `.claude.json` with `hasCompletedOnboarding:true` into Dockerfile.
**Prevention:** Always test CLI tools inside E2B with PTY wrappers. Never assume SSE works through cloud proxies — prefer polling. Size sandbox memory for worst-case (agent + subagents + tools). Add crash protection to all Node.js servers in sandboxes.
**Tags:** #e2b #sandbox #claude-code #pty #sse #polling #oom

→ Full details: [docs/insights/2026-02-18-e2b-sandbox-server-crash-pty-sse-oom.md](insights/2026-02-18-e2b-sandbox-server-crash-pty-sse-oom.md)

---

## [2026-02-19] Claude CLI 2.1.47: --verbose required for stream-json + -p

**Symptoms:** `socat EXEC:claude --output-format stream-json -p "...",pty` exited with code 1 instantly. No stdout/stderr through E2B SDK onStdout callbacks.
**Diagnostic:** Added 3-stage socat diagnostics: (1) `echo` — OK, (2) `claude --version` — OK, (3) full command — revealed error message hidden in PTY output.
**Root Cause:** Claude CLI v2.1.47 changed API: `--output-format stream-json` with `-p` (print mode) now requires `--verbose` flag. Error: "When using --print, --output-format=stream-json requires --verbose".
**Solution:** Add `--verbose` to CLI args. Full working command: `claude --output-format stream-json --verbose --dangerously-skip-permissions --max-turns 200 -p "$PROMPT"`
**Prevention:** Pin Claude CLI version in E2B template Dockerfile. When upgrading, test `claude --output-format stream-json --verbose -p "test"` before deploying.
**Tags:** #claude-code #e2b #sandbox #pty #socat #breaking-change

→ Full details: [docs/insights/2026-02-19-claude-cli-verbose-stream-json.md](insights/2026-02-19-claude-cli-verbose-stream-json.md)

---

## [2026-02-19] CopyButton placement: UI копирования должна быть рядом с контентом, а не в заголовке события

**Symptoms:** Кнопка копирования отображалась в заголовке события рядом с меткой "Завершено" и временем. Пользователь справедливо указал: копировать надпись "Завершено" бессмысленно — нужно копировать сам результат задачи.
**Diagnostic:** Обратная связь от пользователя при UI-тестировании.
**Root Cause:** CopyButton была размещена в `<div className="flex items-center gap-2">` рядом с label и timestamp, вместо того чтобы быть рядом с контентом результата. Также кнопка показывалась даже когда `data.result` отсутствовал (дефолтная строка "Задача завершена").
**Solution:** (1) Перенести CopyButton в блок с контентом результата (`position: absolute, right-0 top-0`). (2) Показывать кнопку только при наличии реального `data.result` (`hasResult = isComplete && Boolean(event.data.result)`).
**Prevention:** Размещать UI-элементы действий (копирование, скачивание) рядом с контентом, к которому они относятся, а не в заголовках. Всегда проверять: есть ли что копировать, прежде чем показывать кнопку.
**Tags:** #ui #ux #react #copy-button #task-events

→ Full details: [docs/insights/2026-02-19-copybutton-placement-near-content.md](insights/2026-02-19-copybutton-placement-near-content.md)
