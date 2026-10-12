/* Standalone interaction prototype. All state and outcomes are local to this page. */
(() => {
  const concept = new URLSearchParams(location.search).get('concept');
  const mode = ['a', 'b', 'c'].includes(concept) ? concept : 'gallery';
  const storageKey = `cloudru-manus-runtime-prototype-v3-${mode}`;
  const names = { claude: 'Claude Code', codex: 'Codex', opencode: 'OpenCode', hermes: 'Hermes' };
  const $app = document.getElementById('app');
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const id = () => Math.random().toString(36).slice(2, 9);
  const starterSet = (runtimeId, setId, name, skills, instructions) => ({
    id: setId, runtimeId, name, skills, instructions,
    sourceKind: 'built-in', sourceRef: 'Пример Cloud.ru Manus', sourceVersion: '1.0', nativeFormat: 'Текстовый набор',
    description: 'Демонстрационный набор', hooks: [], mcp: [], scripts: [], dependencies: [], requiresWeb: false,
    compatibleRuntimes: ['claude', 'codex', 'opencode', 'hermes'],
    recipe: { steps: [{ id: id(), text: `printf 'Подготовка ${name}\\n'` }], workdir: '/workspace', timeout: 60, stopOnError: true },
    revision: 1, syntaxValidRevision: 1, preparedRevision: 1, prepStatus: 'ready', prepLog: 'Исходный демонстрационный набор · подготовка не выполнялась.',
  });
  const baseSet = (runtimeId, otherName, otherSkills) => [
    starterSet(runtimeId, 'defaultset', 'Базовый', ['Поиск', 'Работа с файлами'], 'Уточняй цель, работай по шагам и показывай результат.'),
    starterSet(runtimeId, id(), otherName, otherSkills, `Следуй сценарию «${otherName}» и кратко объясняй выводы.`),
  ];
  const freshState = () => ({
    runtimes: [
      { id: 'claude', enabled: true, check: 'valid', checkOutcome: 'success', defaultSetId: 'defaultset', sets: baseSet('claude', 'Исследование', ['Поиск', 'Источники', 'Конспект']) },
      { id: 'codex', enabled: true, check: 'valid', checkOutcome: 'success', defaultSetId: 'defaultset', sets: baseSet('codex', 'Разработка', ['Работа с файлами', 'Тесты', 'Git']) },
      { id: 'opencode', enabled: true, check: 'unchecked', checkOutcome: 'success', defaultSetId: 'defaultset', sets: baseSet('opencode', 'Исследование', ['Поиск', 'Источники']) },
      { id: 'hermes', enabled: false, check: 'error', checkOutcome: 'error', defaultSetId: 'defaultset', sets: baseSet('hermes', 'Автоматизация', ['Работа с файлами', 'Планирование']) },
    ],
    defaultRuntimeId: 'claude', selectedRuntimeId: 'claude', selectedSetId: 'defaultset', override: false, repairNotice: '',
    detailRuntimeId: 'claude', editingSetId: null, pendingCreatedSetId: null, setFormError: '', task: '', sendResult: null,
    importFlow: null, recipeDraft: null, prepSetId: null, prepRun: null, prepDemoOutcome: 'success',
    web: { provider: 'tinyfish', outcome: 'success', status: 'disconnected' },
    profiles: [
      { id: 'p1', name: 'Обычные задачи', runtimeId: 'claude', setId: 'defaultset', setRevision: 1 },
      { id: 'p2', name: 'Разработка', runtimeId: 'codex', setId: 'defaultset', setRevision: 1 },
    ],
    defaultProfileId: 'p1', activeProfileId: 'p1', editingProfileId: 'p1', pendingCreatedProfileId: null, profileFormError: '', toast: '',
  });
  let state;
  try { state = { ...freshState(), ...JSON.parse(localStorage.getItem(storageKey) || '{}') }; }
  catch { state = freshState(); }

  const runtime = (runtimeId) => state.runtimes.find((item) => item.id === runtimeId);
  const selectedRuntime = () => runtime(state.selectedRuntimeId);
  const detailRuntime = () => runtime(state.detailRuntimeId) || state.runtimes[0];
  const available = (item) => !!item && item.enabled && item.check === 'valid';
  function setReadiness(set, agent = runtime(set?.runtimeId)) {
    if (!set) return 'Набор не найден';
    if (!agent || !set.compatibleRuntimes.includes(agent.id)) return set.nativeFormat === 'Claude plugin' ? 'Native Claude plugin: hooks и API работают только в Claude Code; конвертация не выполнялась' : `Исходный формат не подходит для ${names[agent?.id] || 'этой среды'}`;
    if (set.requiresWeb && state.web.status !== 'connected') return 'Требуется отдельный веб-доступ; FM не содержит встроенного поиска';
    if (!set.skills.length && !set.instructions.trim()) return 'Добавьте навык или инструкции';
    if (set.prepStatus === 'running') return 'Подготовка в тестовой песочнице · демо';
    if (set.preparedRevision !== set.revision || set.prepStatus !== 'ready') {
      return ({ failed: 'Демонстрационная подготовка завершилась ошибкой', timeout: 'Демонстрационный таймаут', canceled: 'Демонстрационная подготовка отменена', 'needs-web': 'Нужна повторная проверка после настройки веба' })[set.prepStatus] || 'Набор добавлен, но не подготовлен';
    }
    return '';
  }
  const readySet = (item) => !!item && !setReadiness(item);
  const eligible = () => state.runtimes.filter(available);
  const readySets = (item) => item ? item.sets.filter(readySet) : [];
  const chosenSet = () => selectedRuntime()?.sets.find((item) => item.id === state.selectedSetId);
  const profile = (profileId) => state.profiles.find((item) => item.id === profileId);
  const usableProfile = (item) => {
    const agent = runtime(item?.runtimeId);
    const set = agent?.sets.find((entry) => entry.id === item?.setId);
    return available(agent) && readySet(set) && item.setRevision === set.revision;
  };
  const blankImport = () => ({ stage: 'choose', kind: 'catalog', catalogId: '', sourceRef: '', version: '', name: '', description: '', fileName: '', fileText: '', fileExcerpt: '', hasFrontmatter: false, metadataHint: '', mdChoice: '', error: '' });
  function importCandidate(flow) {
    const common = { hooks: [], mcp: [], scripts: [], dependencies: [], compatibleRuntimes: ['claude', 'codex', 'opencode', 'hermes'], requiresWeb: false };
    if (flow.kind === 'catalog' && flow.catalogId === 'feature') return { ...common, name: 'Feature ADR', description: 'Закреплённый пример исследовательского пакета', skills: ['Планирование фичи', 'Проверка требований'], instructions: 'Строй план по этапам и фиксируй решения.', sourceKind: 'catalog', sourceRef: '@dzhechkov/skills-feature-adr', sourceVersion: '1.5.18', nativeFormat: 'npm skills package · пример', dependencies: ['@dzhechkov/harness-cli@0.8.48'], scripts: ['Подготовка через авторский рецепт'] };
    if (flow.kind === 'catalog' && flow.catalogId === 'web') return { ...common, name: 'Веб-исследование', description: 'Демонстрационный набор с внешней web capability', skills: ['Поиск', 'Чтение страниц', 'Сверка источников'], instructions: 'Проверяй найденные страницы перед выводами.', sourceKind: 'catalog', sourceRef: 'catalog://web-research-demo', sourceVersion: 'demo-1', nativeFormat: 'Переносимый набор инструкций', mcp: ['web.search', 'web.fetch_content'], dependencies: ['Поиск и чтение веба'], requiresWeb: true };
    if (flow.kind === 'file') {
      const isZip = /\.(zip|skill)$/i.test(flow.fileName);
      const plain = !isZip && !flow.hasFrontmatter;
      const name = flow.name.trim() || flow.fileName.replace(/\.[^.]+$/, '') || 'Локальный набор';
      const converted = plain && flow.mdChoice === 'skill';
      return { ...common, name, description: flow.description.trim() || (isZip ? 'Состав архива в макете предполагается; ZIP не распаковывался' : 'Локальный Markdown'), skills: isZip || converted || flow.hasFrontmatter ? [name] : [], instructions: isZip ? 'Содержимое архива не прочитано · состав симулирован.' : flow.fileText, sourceKind: 'file', sourceRef: flow.fileName, sourceVersion: flow.version.trim() || 'local-demo-1', nativeFormat: isZip ? 'ZIP / .skill · состав симулирован, без распаковки' : converted ? 'SKILL.md · явное преобразование' : flow.hasFrontmatter ? 'SKILL.md · metadata из файла' : 'Markdown · инструкции', scripts: isZip ? ['В архиве могут быть scripts · состав не проверен'] : [], dependencies: isZip ? ['Реальная проверка ZIP и путей отсутствует'] : [] };
    }
    if (flow.kind === 'plugin') return { ...common, name: flow.name.trim() || 'Мой Claude plugin', description: flow.description.trim() || 'Нативный plugin, исходный формат сохраняется', skills: ['Навыки plugin'], instructions: 'Используй правила plugin.', sourceKind: 'plugin', sourceRef: flow.sourceRef.trim(), sourceVersion: flow.version.trim(), nativeFormat: 'Claude plugin', compatibleRuntimes: ['claude'], hooks: ['PreToolUse · до вызова инструмента', 'PostToolUse · после вызова инструмента'], mcp: ['MCP declaration · требует отдельного допуска'], scripts: ['plugin installer · описан, не запускался'], dependencies: ['Claude Code plugin API'] };
    if (flow.kind === 'npm') return { ...common, name: flow.name.trim() || flow.sourceRef.trim() || 'Мой npm harness', description: flow.description.trim() || 'Пакет с пользовательским рецептом подготовки', skills: ['Навыки пакета · предположение'], instructions: 'Следуй инструкциям пакета после проверки.', sourceKind: 'npm', sourceRef: flow.sourceRef.trim(), sourceVersion: flow.version.trim(), nativeFormat: 'npm package · исходный формат сохранён', scripts: ['Зависимости и setup определяет пользовательский рецепт'], dependencies: [`${flow.sourceRef.trim()}@${flow.version.trim()}`] };
    if (flow.kind === 'link') return { ...common, name: flow.name.trim() || flow.sourceRef.trim().split('/').filter(Boolean).at(-1)?.replace(/\.git$/, '') || 'Набор по ссылке', description: flow.description.trim() || 'Содержимое ссылки не загружалось', skills: ['Навыки источника · предположение'], instructions: 'Подтверди состав перед использованием.', sourceKind: 'link', sourceRef: flow.sourceRef.trim(), sourceVersion: flow.version.trim() || 'указанная пользователем revision', nativeFormat: 'Git/URL · удалённый состав не получен', dependencies: ['Получение источника · только симуляция'] };
    return { ...common, name: flow.name.trim() || 'Ручной набор', description: flow.description.trim() || 'Создан вручную', skills: ['Новый навык'], instructions: 'Опиши правила работы в редакторе.', sourceKind: 'manual', sourceRef: 'Личный редактор', sourceVersion: flow.version.trim() || '1', nativeFormat: 'Ручной набор' };
  }
  function setStatus(set) {
    const reason = setReadiness(set);
    if (!reason) return '<span class="pill good">Подготовка проверена · демо</span>';
    if (set.prepStatus === 'failed' || set.prepStatus === 'timeout') return `<span class="pill bad">${esc(reason)}</span>`;
    return `<span class="pill warn">${esc(reason)}</span>`;
  }
  function invalidateSet(set) {
    set.revision += 1; set.syntaxValidRevision = null; set.preparedRevision = null; set.prepStatus = 'added'; set.prepLog = 'Состав изменён. Нужна новая проверка формы и тестовой песочницы.';
    state.sendResult = null;
    if (state.selectedSetId === set.id && state.selectedRuntimeId === set.runtimeId) repairSelection();
  }
  function syncRecipeDraft() {
    const form = document.getElementById('set-editor');
    if (!form || !state.recipeDraft) return;
    state.recipeDraft.steps = [...form.querySelectorAll('textarea[data-command-id]')].map((field) => ({ id: field.dataset.commandId, text: field.value }));
    state.recipeDraft.workdir = form.elements.workdir.value.trim() || '/workspace';
    state.recipeDraft.timeout = Number(form.elements.timeout.value);
    state.recipeDraft.stopOnError = form.elements.stopOnError.checked;
  }
  function validateRecipe(set) {
    if (!set.recipe.workdir.startsWith('/')) return 'Рабочая папка должна начинаться с /, например /workspace.';
    if (!Number.isInteger(set.recipe.timeout) || set.recipe.timeout < 10 || set.recipe.timeout > 600) return 'Таймаут демо должен быть от 10 до 600 секунд.';
    for (let index = 0; index < set.recipe.steps.length; index += 1) {
      const command = set.recipe.steps[index].text.trim();
      if (!command) return `Команда ${index + 1} пуста.`;
      if (command.includes('\0')) return `Команда ${index + 1} содержит недопустимый нулевой символ.`;
      if (/(?:&&|\|\||\\)\s*$/.test(command)) return `Команда ${index + 1} обрывается на операторе продолжения.`;
      let quote = '', escaped = false;
      for (const char of command) {
        if (escaped) { escaped = false; continue; }
        if (char === '\\' && quote !== "'") { escaped = true; continue; }
        if (quote && char === quote) quote = '';
        else if (!quote && (char === "'" || char === '"')) quote = char;
      }
      if (quote) return `Команда ${index + 1}: не закрыта кавычка. Это грубая проверка формы, не Bash parser.`;
    }
    return '';
  }
  function formatPrepLog(run, set, finalLine = '') {
    const lines = ['СИМУЛЯЦИЯ · реальные команды, загрузка источника и запросы не выполнялись.', `Свежая тестовая песочница · revision ${set.revision}`];
    if (!run.steps.length) lines.push('Стартовых команд нет · показана только подготовка состава.');
    run.steps.forEach((step, index) => {
      lines.push(`Шаг ${index + 1} [${step.status}] $ ${step.text}`);
      if (step.stdout) lines.push(`  stdout: ${step.stdout}`);
      if (step.stderr) lines.push(`  stderr: ${step.stderr}`);
      if (step.exit !== null) lines.push(`  exit: ${step.exit}`);
    });
    if (finalLine) lines.push(finalLine);
    return lines.join('\n');
  }
  function finalizeRun(run, set, outcome) {
    if (outcome === 'success') { set.prepStatus = 'ready'; set.preparedRevision = set.revision; }
    else { set.prepStatus = outcome; set.preparedRevision = null; }
    set.prepSteps = structuredClone(run.steps);
    const finalLine = outcome === 'success' ? 'Подготовка проверена · демо. Это не доказательство безопасности кода или готовности модели.' : outcome === 'failed' ? 'Итог: демонстрационная ошибка; набор не готов.' : outcome === 'timeout' ? `Итог: демонстрационный таймаут ${set.recipe.timeout} с; набор не готов.` : 'Итог: демонстрационная отмена; набор не готов.';
    set.prepLog = formatPrepLog(run, set, finalLine);
    state.prepRun = null; repairSelection(); render();
  }
  function runIsCurrent(run) {
    const set = runtime(run?.runtimeId)?.sets.find((entry) => entry.id === run?.setId);
    return set && available(runtime(run.runtimeId)) && (!set.requiresWeb || state.web.status === 'connected') && state.prepRun?.token === run.token && run.revision === set.revision && run.provider === state.web.provider && set.prepStatus === 'running' ? set : null;
  }
  function advancePrep(token) {
    const run = state.prepRun;
    if (!run || run.token !== token) return;
    const set = runIsCurrent(run);
    if (!set) return;
    const index = run.cursor;
    if (index >= run.steps.length) {
      window.setTimeout(() => { if (runIsCurrent(run)) finalizeRun(run, set, run.outcome === 'failure' ? 'failed' : run.outcome); }, 280);
      return;
    }
    run.steps[index].status = 'running'; set.prepSteps = structuredClone(run.steps); set.prepLog = formatPrepLog(run, set); render();
    const delay = Math.max(80, Math.min(350, Math.floor(1800 / run.steps.length)));
    window.setTimeout(() => {
      const current = runIsCurrent(run);
      if (!current) return;
      const step = run.steps[index];
      const target = Math.min(1, run.steps.length - 1);
      if (run.outcome === 'timeout' && index === target) {
        step.status = 'timeout'; step.stderr = `демонстрационный таймаут ${set.recipe.timeout} с`; step.exit = 124;
        run.steps.slice(index + 1).forEach((later) => { later.status = 'skipped'; });
        finalizeRun(run, current, 'timeout'); return;
      }
      if (run.outcome === 'failure' && index === target) {
        step.status = 'failed'; step.stderr = 'демонстрационная ошибка команды'; step.exit = 1;
        if (run.stopOnError) {
          run.steps.slice(index + 1).forEach((later) => { later.status = 'skipped'; });
          finalizeRun(run, current, 'failed'); return;
        }
      } else { step.status = 'passed'; step.stdout = `шаг ${index + 1} завершён в симуляции`; step.exit = 0; }
      run.cursor += 1; current.prepSteps = structuredClone(run.steps); current.prepLog = formatPrepLog(run, current);
      advancePrep(token);
    }, delay);
  }
  function interruptPrep(reason) {
    const run = state.prepRun;
    if (!run) return;
    const set = runtime(run.runtimeId)?.sets.find((entry) => entry.id === run.setId);
    if (set) {
      run.steps.forEach((step) => { if (step.status === 'running') { step.status = 'canceled'; step.stderr = reason; step.exit = 130; } else if (step.status === 'pending') step.status = 'skipped'; });
      set.prepStatus = 'canceled'; set.preparedRevision = null; set.prepSteps = structuredClone(run.steps); set.prepLog = formatPrepLog(run, set, `Итог: ${reason}. Частичная подготовка не становится готовой.`);
    }
    state.prepRun = null;
  }
  async function readLocalFile(file) {
    const flow = state.importFlow;
    if (!flow || !file) return;
    flow.fileName = file.name; flow.fileText = ''; flow.fileExcerpt = ''; flow.hasFrontmatter = false; flow.metadataHint = ''; flow.mdChoice = ''; flow.error = '';
    if (!/\.(md|zip|skill)$/i.test(file.name)) { flow.error = 'Выберите .md, .skill или .zip.'; render(); return; }
    if (/\.md$/i.test(file.name)) {
      if (file.size > 524288) { flow.fileName = ''; flow.error = 'Markdown больше 512 КиБ. Выберите файл меньшего размера для локального демо.'; render(); return; }
      const sample = await file.text();
      if (state.importFlow !== flow) return;
      flow.fileText = sample; flow.fileExcerpt = sample.slice(0, 220);
      const frontmatter = sample.match(/^---\s*\n([\s\S]*?)\n---/);
      if (frontmatter) {
        flow.name = frontmatter[1].match(/^name:\s*(.+)$/m)?.[1]?.replace(/^['"]|['"]$/g, '') || '';
        flow.description = frontmatter[1].match(/^description:\s*(.+)$/m)?.[1]?.replace(/^['"]|['"]$/g, '') || '';
        flow.hasFrontmatter = !!flow.name && !!flow.description;
        if (!flow.hasFrontmatter) flow.metadataHint = 'Frontmatter найден, но в нём нет полного name/description. Укажите их для преобразования или выберите инструкции.';
      }
    }
    render();
  }
  function previewImport() {
    const flow = state.importFlow;
    if (!flow) return;
    const value = (selector) => document.querySelector(selector)?.value?.trim() || '';
    flow.sourceRef = value('#source-ref') || flow.sourceRef;
    flow.version = value('#source-version'); flow.name = value('#source-name'); flow.description = value('#source-description');
    flow.mdChoice = document.querySelector('input[name="md-choice"]:checked')?.value || flow.mdChoice;
    flow.error = '';
    if (flow.kind === 'file' && !flow.fileName) flow.error = 'Выберите локальный файл.';
    if (flow.kind === 'file' && /\.md$/i.test(flow.fileName) && !flow.hasFrontmatter && !flow.mdChoice) flow.error = 'Выберите: преобразовать Markdown в навык или использовать как инструкции.';
    if (flow.kind === 'file' && flow.mdChoice === 'skill' && (!flow.name || !flow.description)) flow.error = 'Для преобразования в навык укажите название и описание.';
    if (flow.kind === 'link' && !/^https?:\/\/[^\s]+$/i.test(flow.sourceRef)) flow.error = 'Укажите полную HTTP(S) ссылку. Получение источника здесь не выполняется.';
    if ((flow.kind === 'plugin' || flow.kind === 'npm') && (!flow.sourceRef || !flow.version)) flow.error = 'Укажите источник и закреплённую версию.';
    if (flow.error) { render(); return; }
    flow.stage = 'preview'; render();
  }
  function persist() {
    const saved = JSON.parse(JSON.stringify({ ...state, toast: '', sendResult: null, setFormError: '', profileFormError: '' }));
    saved.importFlow = null; saved.recipeDraft = null; saved.prepRun = null; saved.editingSetId = null;
    saved.runtimes.forEach((agent) => agent.sets.forEach((set) => {
      if (set.prepStatus === 'running') { set.prepStatus = 'added'; set.preparedRevision = null; set.prepLog = 'Демонстрационная подготовка прервана при закрытии страницы.'; }
    }));
    if (saved.pendingCreatedSetId) {
      saved.runtimes.forEach((item) => { item.sets = item.sets.filter((set) => set.id !== saved.pendingCreatedSetId); });
      saved.editingSetId = null; saved.pendingCreatedSetId = null;
    }
    if (saved.pendingCreatedProfileId) {
      saved.profiles = saved.profiles.filter((item) => item.id !== saved.pendingCreatedProfileId);
      saved.editingProfileId = saved.profiles[0]?.id || null; saved.pendingCreatedProfileId = null;
    }
    try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch { /* Page still works with storage disabled. */ }
  }
  function repairSelection() {
    const current = selectedRuntime();
    if (available(current) && readySet(chosenSet())) return;
    const lostChoice = current && state.selectedSetId ? `${names[current.id]} · ${chosenSet()?.name || 'набор'}` : '';
    let next = state.override ? current : runtime(state.defaultRuntimeId);
    if (!available(next)) next = eligible()[0];
    if (!next || !readySets(next).length) next = eligible().find((item) => readySets(item).length);
    state.selectedRuntimeId = next?.id || null;
    state.selectedSetId = next ? (readySet(next.sets.find((set) => set.id === next.defaultSetId)) ? next.defaultSetId : readySets(next)[0]?.id || null) : null;
    if (!next) state.override = false;
    if (lostChoice) state.repairNotice = next ? `«${lostChoice}» больше недоступен; выбран ${names[next.id]} · ${next.sets.find((set) => set.id === state.selectedSetId)?.name}.` : 'Текущий выбор стал недоступен. Включите и проверьте среду, чтобы продолжить.';
  }
  function setRuntime(runtimeId, explicit = true) {
    const next = runtime(runtimeId);
    if (!available(next) || !readySets(next).length) return;
    const previousSetName = chosenSet()?.name;
    state.selectedRuntimeId = next.id;
    const sameName = next.sets.find((item) => item.name === previousSetName && readySet(item));
    const fallback = readySet(next.sets.find((item) => item.id === next.defaultSetId)) ? next.defaultSetId : readySets(next)[0].id;
    state.selectedSetId = explicit && sameName ? sameName.id : fallback;
    state.repairNotice = explicit && previousSetName && !sameName ? `Набор «${previousSetName}» недоступен в ${names[next.id]}; выбран основной набор «${next.sets.find((item) => item.id === state.selectedSetId)?.name}».` : '';
    state.override = explicit;
    if (explicit) state.activeProfileId = null;
  }
  function status(item) {
    if (item.check === 'valid') return '<span class="pill good">● Проверен · макет</span>';
    if (item.check === 'error') return '<span class="pill bad">● Ошибка · макет</span>';
    return '<span class="pill warn">● Не проверен</span>';
  }
  function chrome(content, title, subtitle) {
    return `<div class="shell"><aside class="sidebar" aria-label="Навигация"><a class="brand" href="index.html"><span class="brandmark">C</span>Cloud.ru Manus</a><nav class="nav-stack"><div class="nav-label">Рабочее пространство</div><a class="nav-link" href="index.html?concept=a"><span class="nav-icon">＋</span>Новая задача</a><a class="nav-link" href="index.html"><span class="nav-icon">▤</span>Задачи</a><a class="nav-link active" href="index.html?concept=${mode === 'gallery' ? 'a' : mode}"><span class="nav-icon">◇</span>Среды и навыки</a></nav><div class="sidebar-foot"><div class="account-row"><span class="avatar">И</span><span>Ирина Петрова<small>Личный кабинет</small></span></div></div></aside><main class="workspace"><div class="topline"><div><span class="eyebrow">Личный кабинет / Концепт интерфейса</span><h1>${title}</h1><p class="lead">${subtitle}</p></div><div class="top-actions"><span class="badge demo">ИНТЕРАКТИВНЫЙ МАКЕТ</span>${mode === 'gallery' ? '' : '<button class="button small" data-action="reset" type="button">Сбросить демо</button>'}</div></div>${mode === 'gallery' ? '' : `<nav class="concept-nav" aria-label="Варианты интерфейса"><a href="index.html?concept=a" class="${mode === 'a' ? 'active' : ''}">A · Быстрый выбор</a><a href="index.html?concept=b" class="${mode === 'b' ? 'active' : ''}">B · Профили</a><a href="index.html?concept=c" class="${mode === 'c' ? 'active' : ''}">C · Матрица</a></nav>`}${mode === 'gallery' ? '' : '<div class="banner"><span aria-hidden="true">ⓘ</span><div><strong>Демонстрация без внешних запросов.</strong> Проверка доступа и отправка задачи здесь симулируются. Метка «Проверен · макет» не подтверждает реальный доступ к среде.</div></div>'}${content}${sourcePanel()}</main></div>${state.toast ? `<div class="toast" role="status">${esc(state.toast)}</div>` : ''}`;
  }
  function sourcePanel() {
    return `<details class="source-panel panel"><summary>Источники и границы макета</summary><ul><li><a href="https://www.manus.im/blog/manus-project-skills" target="_blank" rel="noopener noreferrer">Manus: Project Skills</a> — контекст наборов навыков.</li><li><a href="https://open.manus.im/docs/v2/task.create" target="_blank" rel="noopener noreferrer">Manus API: task.create</a> — контекст создания задачи.</li><li><a href="RESEARCH.md">Локальное исследование</a> и <a href="README.md">инструкции к макету</a>.</li><li>Все навыки набора доступны агенту; он применяет подходящие по задаче. Здесь нет реальных ключей, запросов к Cloud.ru, E2B или отправки задач.</li></ul></details>`;
  }
  function gallery() {
    const cards = [
      ['a', 'Быстрый выбор', 'Карточки сред и два выпадающих списка рядом с задачей. Выбор читается с первого взгляда.'],
      ['b', 'Сохранённые профили', 'Именованные сочетания среды и набора навыков для повторяющихся задач.'],
      ['c', 'Матрица совместимости', 'Таблица показывает все доступные сочетания и причины недоступности.'],
    ];
    const body = `<section class="gallery-hero"><span class="eyebrow">Три направления · один набор сценариев</span><h1>Как выбирать среду<br>для новой задачи</h1><p>Кликабельные варианты личного кабинета Cloud.ru Manus. В каждом можно управлять средами, проверять доступ в симуляции, редактировать наборы навыков и пробовать отправку задачи.</p></section><div class="gallery-cards">${cards.map(([key, title, desc]) => `<a class="gallery-card panel" href="index.html?concept=${key}"><span class="letter">${key.toUpperCase()}</span><h2>${title}</h2><p>${desc}</p><span class="view">Открыть концепт ↗</span></a>`).join('')}</div><div class="section-title"><h2>Что можно проверить</h2></div><div class="kpi-row"><div class="kpi"><b>04</b><small>среды исполнения</small></div><div class="kpi"><b>03</b><small>полных UX варианта</small></div><div class="kpi"><b>0</b><small>сетевых действий из макета</small></div></div>`;
    return chrome(body, 'Галерея концептов', 'Выберите вариант и проверьте сценарии на собственных примерах. Состояние каждого варианта хранится отдельно в этом браузере.');
  }
  function runtimeCard(item, compact = false) {
    const isDefault = state.defaultRuntimeId === item.id;
    const button = `<button class="button small" type="button" data-action="detail-runtime" data-runtime="${item.id}">Наборы навыков</button>`;
    return `<article class="runtime-card ${state.detailRuntimeId === item.id ? 'selected' : ''} ${item.enabled ? '' : 'dim'}" data-testid="runtime-card-${item.id}"><div class="runtime-card-head"><div><h3>${names[item.id]}</h3>${status(item)}</div><label class="switchline"><input type="checkbox" data-action="toggle-runtime" data-runtime="${item.id}" data-testid="runtime-toggle-${item.id}" ${item.enabled ? 'checked' : ''}>Включена</label></div><p class="runtime-meta">${item.sets.length} набора · ${isDefault ? 'по умолчанию' : 'можно выбрать для задачи'}</p><div class="inline-actions">${button}<button class="button small" type="button" data-action="default-runtime" data-runtime="${item.id}" ${available(item) && readySets(item).length ? '' : 'disabled'}>${isDefault ? '✓ Основная' : 'Сделать основной'}</button></div>${compact ? '' : `<div class="divider"></div><div class="field-grid"><label class="field"><span>Результат симуляции</span><select data-action="check-outcome" data-runtime="${item.id}" data-testid="check-outcome-${item.id}"><option value="success" ${item.checkOutcome === 'success' ? 'selected' : ''}>Доступ есть</option><option value="error" ${item.checkOutcome === 'error' ? 'selected' : ''}>Ошибка доступа</option></select></label><div class="field"><span>Проверка</span><button class="button" type="button" data-action="check-runtime" data-runtime="${item.id}" data-testid="check-runtime-${item.id}">Проверить доступ</button></div></div><p class="helper">Макетный результат, без реального запроса.</p>`}</article>`;
  }
  function componentLine(label, values) {
    const summary = values.join(' · ');
    return `<div class="component-line"><strong>${label}</strong><span>${values.length ? esc(summary.length > 220 ? `${summary.slice(0, 220)}… (полный текст сохранится)` : summary) : 'Нет'}</span></div>`;
  }
  function importPanel() {
    const flow = state.importFlow;
    if (!flow) return '';
    const candidate = flow.stage === 'preview' ? importCandidate(flow) : null;
    const sourceFields = flow.kind === 'catalog'
      ? `<div class="catalog-grid"><button type="button" class="catalog-card" data-action="catalog-pick" data-catalog="feature"><strong>Feature ADR</strong><small>@dzhechkov/skills-feature-adr@1.5.18 · пример, без установки</small></button><button type="button" class="catalog-card" data-action="catalog-pick" data-catalog="web"><strong>Веб-исследование</strong><small>Пример набора, которому нужен отдельный веб-доступ</small></button></div>`
      : flow.kind === 'file'
        ? `<label class="field"><span>Файл .md, .skill или ZIP</span><input id="source-file" type="file" accept=".md,.skill,.zip" data-action="source-file"></label><div id="file-drop-zone" class="drop-zone" tabindex="0">Перетащите файл сюда или выберите выше. Чтение Markdown локальное; ZIP не распаковывается.</div>${flow.fileName ? `<p class="small-text"><strong>Выбран:</strong> ${esc(flow.fileName)} · ${/\.(zip|skill)$/i.test(flow.fileName) ? 'Состав архива показан как предположение (демо)' : flow.hasFrontmatter ? 'Найдены name/description во frontmatter' : flow.metadataHint || 'Обычный Markdown без frontmatter'}</p>` : ''}${flow.fileExcerpt ? `<div class="file-excerpt"><strong>Первые 220 символов · локальный предпросмотр, не весь файл</strong><br>${esc(flow.fileExcerpt)}</div>` : ''}${flow.fileName && /\.md$/i.test(flow.fileName) && !flow.hasFrontmatter ? `<fieldset class="choice-box"><legend>Как использовать обычный Markdown?</legend><label><input type="radio" name="md-choice" value="skill" ${flow.mdChoice === 'skill' ? 'checked' : ''}> Преобразовать в навык · указать название и описание</label><label><input type="radio" name="md-choice" value="instructions" ${flow.mdChoice === 'instructions' ? 'checked' : ''}> Использовать как инструкции, без создания skill</label></fieldset>` : ''}`
        : flow.kind === 'link' ? `<label class="field"><span>HTTPS ссылка на Git/repo или набор</span><input id="source-ref" type="url" placeholder="https://github.com/org/repo" value="${esc(flow.sourceRef)}"></label>`
          : flow.kind === 'plugin' ? `<label class="field"><span>Источник native Claude plugin</span><input id="source-ref" placeholder="https://github.com/org/plugin" value="${esc(flow.sourceRef)}"></label><p class="helper">Исходный plugin сохраняется. Его hooks и API не становятся переносимым Markdown.</p>`
            : flow.kind === 'npm' ? `<label class="field"><span>Имя npm пакета</span><input id="source-ref" placeholder="@dzhechkov/harness-cli" value="${esc(flow.sourceRef)}"></label><p class="helper">Пример: @dzhechkov/harness-cli@0.8.48. Никакой npm install здесь не запускается.</p>`
              : `<p class="helper">Создайте свой состав и затем опишите команды подготовки в редакторе.</p>`;
    return `<section id="import-panel" class="import-panel" data-testid="import-panel"><div class="panel-head"><div><span class="eyebrow">Добавить набор · 1 / 3</span><h3>${candidate ? 'Предпросмотр источника' : 'Выберите источник'}</h3><p>Источник → состав → библиотека. Добавление не запускает команды и не меняет текущую задачу.</p></div><button class="button small" type="button" data-action="close-import">Закрыть</button></div>${candidate ? `<div class="preview-card"><div class="preview-head"><div><span class="eyebrow">Предпросмотр · без исполнения</span><h3>${esc(candidate.name)}</h3><p>${esc(candidate.description)}</p></div><span class="pill warn">Не подготовлен</span></div><dl class="source-facts"><div><dt>Источник</dt><dd>${esc(candidate.sourceKind)} · ${esc(candidate.sourceRef)}</dd></div><div><dt>Версия</dt><dd>${esc(candidate.sourceVersion)}</dd></div><div><dt>Исходный формат</dt><dd>${esc(candidate.nativeFormat)}</dd></div></dl><div class="composition">${componentLine('Навыки', candidate.skills)}${componentLine('Инструкции', candidate.instructions ? [candidate.instructions] : [])}${componentLine('Hooks', candidate.hooks)}${componentLine('MCP', candidate.mcp)}${componentLine('Scripts', candidate.scripts)}${componentLine('Зависимости', candidate.dependencies)}</div><div class="compat-list"><strong>Совместимость · предположение макета</strong>${state.runtimes.map((agent) => `<span class="${candidate.compatibleRuntimes.includes(agent.id) ? 'compat-yes' : 'compat-no'}">${names[agent.id]}: ${candidate.compatibleRuntimes.includes(agent.id) ? candidate.requiresWeb ? 'нужен отдельный веб-доступ и проверка' : ['npm', 'link', 'file'].includes(candidate.sourceKind) ? 'совместимость не установлена; можно проверить в демо' : 'проверка в демо ещё нужна' : 'native Claude plugin: hooks/API не поддерживаются; формат сохраняется'}</span>`).join('')}</div>${candidate.nativeFormat.includes('ZIP') ? '<p class="error-note">ZIP не распакован и не проверен. Состав и scripts показаны как демонстрационное предположение.</p>' : ''}<div class="inline-actions"><button class="button primary" type="button" data-action="confirm-import">Добавить в библиотеку</button><button class="button" type="button" data-action="back-import">Изменить источник</button></div></div>` : `<label class="field"><span>Способ добавления</span><select id="source-kind" data-action="source-kind"><option value="catalog" ${flow.kind === 'catalog' ? 'selected' : ''}>Из каталога примеров</option><option value="file" ${flow.kind === 'file' ? 'selected' : ''}>Файл .md / .skill / ZIP</option><option value="link" ${flow.kind === 'link' ? 'selected' : ''}>Ссылка / Git репозиторий</option><option value="manual" ${flow.kind === 'manual' ? 'selected' : ''}>Создать вручную</option><option value="plugin" ${flow.kind === 'plugin' ? 'selected' : ''}>Расширенно · native Claude plugin</option><option value="npm" ${flow.kind === 'npm' ? 'selected' : ''}>Расширенно · npm пакет</option></select></label><div class="import-fields">${sourceFields}${flow.kind !== 'catalog' ? `<div class="field-grid"><label class="field"><span>Название набора</span><input id="source-name" value="${esc(flow.name)}" placeholder="Название для библиотеки"></label><label class="field"><span>Версия / revision</span><input id="source-version" value="${esc(flow.version)}" placeholder="Например: 0.8.48 или tag"></label></div><label class="field"><span>Описание</span><input id="source-description" value="${esc(flow.description)}" placeholder="Коротко о составе"></label><button class="button primary" type="button" data-action="preview-import">Показать предпросмотр</button>` : ''}</div>`}${flow.error ? `<p class="error-note" role="alert">${esc(flow.error)}</p>` : ''}</section>`;
  }
  function recipeRows() {
    const steps = state.recipeDraft?.steps || [];
    return `<div id="command-list" class="command-list">${steps.map((step, index) => `<div class="command-row"><span class="step-index">${index + 1}</span><label class="field"><span>Команда ${index + 1} · текст shell, только макет</span><textarea name="command-${step.id}" data-command-id="${step.id}" rows="2" placeholder="Например: cd /workspace/project">${esc(step.text)}</textarea></label><div class="command-actions"><button class="button small" type="button" data-action="move-command-up" data-command-id="${step.id}" aria-label="Поднять команду ${index + 1}" ${index === 0 ? 'disabled' : ''}>↑</button><button class="button small" type="button" data-action="move-command-down" data-command-id="${step.id}" aria-label="Опустить команду ${index + 1}" ${index === steps.length - 1 ? 'disabled' : ''}>↓</button><button class="button small danger" type="button" data-action="delete-command" data-command-id="${step.id}" aria-label="Удалить команду ${index + 1}">×</button></div></div>`).join('')}</div><button class="button small" type="button" data-action="add-command">＋ Команда</button>`;
  }
  function bundleEditor(set, item) {
    const recipe = state.recipeDraft || set.recipe;
    const list = (values) => esc((values || []).join(', '));
    return `<section id="bundle-editor" class="editor"><form id="set-editor" data-runtime="${item.id}" data-set="${set.id}"><div class="panel-head"><div><span class="eyebrow">Редактор набора · revision ${set.revision}</span><h3>${esc(set.name)}</h3><p>Изменения источника, состава, среды или рецепта требуют повторной проверки.</p></div>${setStatus(set)}</div><div class="field-grid"><label class="field"><span>Название набора</span><input name="setName" value="${esc(set.name)}" maxlength="50"></label><label class="field"><span>Целевая среда</span><select id="bundle-runtime" name="bundleRuntime">${state.runtimes.map((agent) => `<option value="${agent.id}" ${agent.id === item.id ? 'selected' : ''}>${names[agent.id]}</option>`).join('')}</select></label><label class="field"><span>Источник</span><input id="bundle-source-ref" name="sourceRef" value="${esc(set.sourceRef)}"></label><label class="field"><span>Закреплённая версия</span><input id="bundle-source-version" name="sourceVersion" value="${esc(set.sourceVersion)}"></label></div><p class="helper">Исходный формат: ${esc(set.nativeFormat)} · тип: ${esc(set.sourceKind)}. Изменение этих полей создаёт новую revision в макете.</p><div class="field-grid"><label class="field"><span>Навыки через запятую</span><input name="skills" value="${list(set.skills)}"></label><label class="field"><span>Hooks через запятую</span><input name="hooks" value="${list(set.hooks)}"></label><label class="field"><span>MCP declarations через запятую</span><input name="mcp" value="${list(set.mcp)}"></label><label class="field"><span>Scripts через запятую</span><input name="scripts" value="${list(set.scripts)}"></label><label class="field"><span>Зависимости через запятую</span><input name="dependencies" value="${list(set.dependencies)}"></label></div><label class="field"><span>Инструкции набора</span><textarea name="instructions" rows="3">${esc(set.instructions)}</textarea></label><label class="switchline web-require"><input name="requiresWeb" type="checkbox" ${set.requiresWeb ? 'checked' : ''}>Нужен внешний поиск и чтение веба</label><div class="divider"></div><details class="recipe-details" open><summary><strong>Команды подготовки · упорядоченный рецепт</strong></summary><p class="small-text muted">Команды выполнялись бы один раз при подготовке/старте, последовательно в одном shell script/session: <code>cd</code> и <code>export</code> сохраняют эффект для следующих строк. В макете текст никогда не запускается. Только активный набор подключает hooks, commands и MCP к задаче.</p>${recipeRows()}<details class="advanced-recipe"><summary>Дополнительные параметры</summary><div class="field-grid"><label class="field"><span>Рабочая папка</span><input name="workdir" value="${esc(recipe.workdir)}" placeholder="/workspace"></label><label class="field"><span>Таймаут демо, секунды (10–600)</span><input name="timeout" type="number" min="10" max="600" value="${Number(recipe.timeout) || 60}"></label></div><label class="switchline"><input name="stopOnError" type="checkbox" ${recipe.stopOnError ? 'checked' : ''}>Остановить при первой ошибке</label></details></details>${state.setFormError ? `<p class="error-note" role="alert">${esc(state.setFormError)}</p>` : ''}<div class="inline-actions"><button class="button primary small" type="submit">Сохранить набор</button><button class="button small" type="button" data-action="cancel-set">Отмена</button></div></form></section>`;
  }
  function prepPanel(set, item) {
    const running = state.prepRun?.setId === set.id && state.prepRun?.status === 'running';
    const reason = setReadiness(set, item);
    const blocked = !available(item) || !set.compatibleRuntimes.includes(item.id) || (set.requiresWeb && state.web.status !== 'connected');
    return `<section class="prep-panel" id="prep-panel"><div class="panel-head"><div><span class="eyebrow">Подготовка · revision ${set.revision}</span><h3>${esc(set.name)}</h3><p>Свежая тестовая песочница без личного FM ключа и E2B ключа. Реальная задача получила бы другую свежую песочницу; cache/template возможен позже.</p></div>${setStatus(set)}</div><p class="small-text muted">${esc(reason || 'Состав проверен в симуляции. Это не подтверждение безопасности кода или готовности модели.')}</p><div class="field-grid"><label class="field"><span>Результат симуляции</span><select id="demo-outcome" data-action="prep-outcome"><option value="success" ${state.prepDemoOutcome === 'success' ? 'selected' : ''}>Успех</option><option value="failure" ${state.prepDemoOutcome === 'failure' ? 'selected' : ''}>Ошибка / stderr / exit 1</option><option value="timeout" ${state.prepDemoOutcome === 'timeout' ? 'selected' : ''}>Таймаут</option></select></label><div class="field"><span>Этапы</span><div class="inline-actions"><button id="syntax-check" class="button" type="button" data-action="syntax-check" data-runtime="${item.id}" data-set="${set.id}" ${running ? 'disabled' : ''}>Проверить форму рецепта</button><button id="sandbox-check" class="button primary" type="button" data-action="sandbox-check" data-runtime="${item.id}" data-set="${set.id}" ${running || blocked || set.syntaxValidRevision !== set.revision ? 'disabled' : ''}>Проверить в тестовой песочнице</button></div></div></div><p class="helper">Проверка формы ищет пустые строки и простые ошибки кавычек. Полная проверка Bash в макете не выполняется; никакие команды не исполняются.</p>${blocked ? `<p class="error-note">${!available(item) ? 'Включите и проверьте среду.' : esc(reason)}</p>` : ''}${set.validationMessage ? `<p class="${set.syntaxValidRevision === set.revision ? 'success-note' : 'error-note'}" role="status">${esc(set.validationMessage)}</p>` : ''}${running ? '<div class="progress-demo" role="status"><span class="spinner"></span> Тестовая песочница · симулируется запуск рецепта… <button id="cancel-check" class="button small" type="button" data-action="cancel-check">Отменить</button></div>' : ''}${set.prepSteps?.length ? `<ol class="step-results" aria-label="Шаги подготовки">${set.prepSteps.map((step, index) => `<li><strong>${index + 1}. ${esc(step.status)}</strong><code>${esc(step.text)}</code>${step.exit !== null ? `<small>exit ${step.exit}</small>` : ''}</li>`).join('')}</ol>` : ''}${set.prepLog ? `<pre class="prep-log" aria-label="Демонстрационный вывод подготовки">${esc(set.prepLog)}</pre>` : ''}</section>`;
  }
  function instructionSummary(set) {
    const value = set.instructions || 'Не заданы';
    return esc(value.length > 160 ? `${value.slice(0, 160)}… (${value.length} символов; полный текст в редакторе)` : value);
  }
  function configPanel(item = detailRuntime()) {
    const editing = item.sets.find((set) => set.id === state.editingSetId);
    const prep = item.sets.find((set) => set.id === state.prepSetId);
    return `<section class="panel panel-pad" id="sets-panel"><div class="config-head"><div><span class="eyebrow">Личная библиотека · ${names[item.id]}</span><h3>Наборы навыков и инструкции</h3><p>Все совместимые подготовленные наборы доступны в окружении. Активным для задачи становится только выбранный.</p></div><button class="button small" data-action="add-set" data-runtime="${item.id}" type="button">＋ Добавить набор</button></div>${importPanel()}<div class="set-list">${item.sets.map((set) => `<div class="set-row"><div><strong>${esc(set.name)} ${item.defaultSetId === set.id ? '<span class="pill neutral">Основной</span>' : ''}</strong><small>${esc(set.sourceKind)} · ${esc(set.sourceVersion)} · revision ${set.revision}</small><div data-testid="set-status-${set.id}">${setStatus(set)}</div><div class="skills-list">${set.skills.map((skill) => `<span class="skill-chip">${esc(skill)}</span>`).join('') || '<span class="helper">Набор инструкций без skill</span>'}</div><p class="harness-preview">Инструкции: ${instructionSummary(set)}</p></div><div class="inline-actions"><button class="button small" type="button" data-action="select-set" data-runtime="${item.id}" data-set="${set.id}" ${available(item) && readySet(set) ? '' : 'disabled'}>Использовать в задаче</button><button class="button small" type="button" data-action="edit-set" data-runtime="${item.id}" data-set="${set.id}">Изменить</button><button class="button small" type="button" data-action="prep-set" data-runtime="${item.id}" data-set="${set.id}">Подготовка</button><button class="button small" type="button" data-action="default-set" data-runtime="${item.id}" data-set="${set.id}" ${readySet(set) ? '' : 'disabled'}>Основной</button></div></div>`).join('')}</div>${editing ? bundleEditor(editing, item) : ''}${prep ? prepPanel(prep, item) : ''}</section>`;
  }
  function accessSummary() {
    const web = state.web;
    const webStatus = web.status === 'connected' ? '<span class="pill good">Подключён · демо</span>' : web.status === 'error' ? '<span class="pill bad">Ошибка · демо</span>' : '<span class="pill neutral">Демо: не подключён</span>';
    return `<section class="panel panel-pad" id="web-capability"><div class="panel-head"><div><h3>Подключения и инструменты</h3><p>Внешний веб-доступ настраивается отдельно от среды, модели и навыков</p></div><span class="pill neutral">Без ключей в макете</span></div><div class="set-row"><div><strong>Cloud.ru FM</strong><small>Личный ключ пользователя · только сводка</small></div><span class="pill good">Подключён · макет</span></div><div class="set-row"><div><strong>Песочница E2B</strong><small>Операторская настройка; пользовательский ключ не требуется</small></div><span class="pill neutral">Системная</span></div><div class="divider"></div><div class="panel-head"><div><h3>Поиск и чтение веба</h3><p>Внешний инструмент. FM не содержит встроенного поиска. Выбор набора сам по себе не подключает интернет.</p></div>${webStatus}</div><div class="field-grid"><label class="field"><span>Провайдер</span><select id="web-provider" data-action="web-provider"><option value="tinyfish" ${web.provider === 'tinyfish' ? 'selected' : ''}>TinyFish · рекомендуемый пример</option><option value="other" ${web.provider === 'other' ? 'selected' : ''}>Другой провайдер · пример</option></select></label><label class="field"><span>Результат симуляции</span><select id="web-demo-outcome" data-action="web-outcome"><option value="success" ${web.outcome === 'success' ? 'selected' : ''}>Подключение успешно</option><option value="error" ${web.outcome === 'error' ? 'selected' : ''}>Ошибка подключения</option></select></label></div><div class="inline-actions web-actions"><button id="web-check" class="button" type="button" data-action="web-check">Проверить веб-доступ · макет</button><span class="helper">Нет реального MCP, запросов или ввода ключей.</span></div>${web.status === 'error' ? '<p class="error-note" role="status">Веб-доступ не подключён в симуляции. Наборы с обязательным вебом требуют повторной проверки.</p>' : ''}</section>`;
  }
  function composer() {
    const valid = eligible().filter((item) => readySets(item).length);
    const agent = selectedRuntime();
    const sets = readySets(agent);
    const canSend = available(agent) && readySet(chosenSet()) && state.task.trim().length > 0;
    return `<section class="panel composer" id="task-composer"><span class="eyebrow">Новая задача · демо</span><h2>Что нужно сделать?</h2><p class="small-text muted">Среду и набор можно изменить только для этой задачи.</p>${valid.length ? `<label class="field"><span>Среда исполнения</span><select id="task-runtime" data-action="task-runtime" data-testid="task-runtime">${valid.map((item) => `<option value="${item.id}" ${state.selectedRuntimeId === item.id ? 'selected' : ''}>${names[item.id]}</option>`).join('')}</select></label><label class="field"><span>Набор навыков</span><select id="task-set" data-action="task-set" data-testid="task-set">${sets.map((set) => `<option value="${set.id}" ${state.selectedSetId === set.id ? 'selected' : ''}>${esc(set.name)}</option>`).join('')}</select></label><p class="helper">${state.override ? 'Выбор переопределён для этой задачи.' : 'Выбрано по настройке по умолчанию.'} Для этой задачи включён выбранный набор; агент применяет подходящие навыки. Hooks, команды и MCP других наборов не подключаются.</p>${state.repairNotice ? `<p class="success-note" role="status">${esc(state.repairNotice)}</p>` : ''}` : `<div class="empty" role="status"><strong>Нет готовой среды для задачи</strong>Включите среду, выполните макетную проверку доступа и подготовьте совместимый набор. При необходимости подключите внешний веб-доступ.</div>`}<label class="field"><span>Задача</span><textarea id="task-text" data-testid="task-text" placeholder="Например: исследуй конкурентов и подготовь краткий отчёт">${esc(state.task)}</textarea></label><button class="button primary" id="send-task" type="button" data-action="send-task" data-testid="send-task" ${canSend ? '' : 'disabled'}>Отправить задачу · макет ↗</button>${state.sendResult ? `<div class="composer-result success-note" role="status"><strong>Макет отправки</strong><br>${esc(state.sendResult)}</div>` : ''}</section>`;
  }
  function conceptA() {
    const body = `<div class="concept-a"><div class="a-intro"><section class="panel accent-card"><span class="eyebrow">Вариант A · быстро и прямо</span><h2>Среда сначала.<br>Задача сразу после.</h2><p>Включите нужные среды, проверьте доступ в симуляции и выберите готовый набор навыков для конкретной задачи.</p></section><div class="kpi-row"><div class="kpi"><b>${state.runtimes.filter((item) => item.enabled).length}</b><small>включены</small></div><div class="kpi"><b>${eligible().length}</b><small>проверены*</small></div><div class="kpi"><b>${state.runtimes.reduce((sum, item) => sum + item.sets.length, 0)}</b><small>наборов</small></div></div></div><p class="helper">* Статусы проверки демонстрационные.</p><div class="split"><div class="left-stack"><div class="section-title"><h2>Среды исполнения</h2><small>Основная среда используется для новой задачи</small></div><div class="runtime-grid">${state.runtimes.map((item) => runtimeCard(item)).join('')}</div>${configPanel()}${accessSummary()}</div><div class="right-stack sticky">${composer()}</div></div></div>`;
    return chrome(body, 'Среды и навыки', 'Вариант A показывает настройки и создание задачи на одной странице.');
  }
  function profileRail() {
    return `<div class="panel profile-rail" aria-label="Сохранённые профили">${state.profiles.map((item) => `<button class="profile-item ${state.editingProfileId === item.id ? 'active' : ''}" type="button" data-action="select-profile" data-profile="${item.id}" data-testid="profile-${item.id}"><strong>${esc(item.name)} ${state.defaultProfileId === item.id ? '★' : ''}</strong><small>${names[item.runtimeId] || 'Нет среды'} · ${esc(runtime(item.runtimeId)?.sets.find((set) => set.id === item.setId)?.name || 'Нет набора')}<br>${usableProfile(item) ? 'Готов к задаче' : 'Требует внимания'}</small></button>`).join('')}<button class="button" type="button" data-action="add-profile">＋ Новый профиль</button></div>`;
  }
  function profileSetOptions(item, agent, options) {
    const target = available(agent) ? agent : options[0];
    const current = agent?.sets.find((set) => set.id === item.setId);
    const choices = readySets(target).map((set) => `<option value="${set.id}" ${target.id === agent?.id && set.id === item.setId ? 'selected' : ''}>${esc(set.name)} · revision ${set.revision}</option>`);
    if (target?.id === agent?.id && current && !readySet(current)) choices.push(`<option value="${current.id}" selected disabled>${esc(current.name)} · требуется подготовка</option>`);
    return choices.join('');
  }
  function profileEditor() {
    const item = profile(state.editingProfileId);
    if (!item) return '<div class="panel panel-pad empty">Выберите профиль или создайте новый.</div>';
    const agent = runtime(item.runtimeId);
    const options = state.runtimes.filter((r) => available(r) && readySets(r).length);
    return `<div class="panel"><div class="profile-hero"><span class="eyebrow">Сохранённое сочетание</span><h2>${esc(item.name)}</h2><span class="pill ${usableProfile(item) ? 'good' : 'bad'}">${usableProfile(item) ? 'Готов · макет' : 'Нужна настройка'}</span></div><div class="profile-body"><form class="profile-form" id="profile-editor" data-profile="${item.id}"><label class="field"><span>Название профиля</span><input name="profileName" value="${esc(item.name)}" maxlength="50"></label><div class="field-grid"><label class="field"><span>Среда</span><select name="profileRuntime" data-action="profile-runtime" ${options.length ? '' : 'disabled'}>${options.map((r) => `<option value="${r.id}" ${r.id === item.runtimeId ? 'selected' : ''}>${names[r.id]}</option>`).join('')}${agent && !available(agent) ? `<option value="${agent.id}" selected disabled>${names[agent.id]} · недоступна</option>` : ''}</select></label><label class="field"><span>Набор навыков</span><select name="profileSet" id="profile-set" ${options.length ? '' : 'disabled'}>${profileSetOptions(item, agent, options)}</select></label></div><p class="helper">В профиле хранится активный набор задачи; навыки применяются по необходимости.</p>${item.setRevision !== agent?.sets.find((set) => set.id === item.setId)?.revision ? `<p class="error-note" role="status">Профиль закреплён за revision ${item.setRevision}; набор изменился. Подготовьте его и сохраните профиль для новой revision.</p>` : ''}${state.profileFormError ? `<p class="error-note" role="alert">${esc(state.profileFormError)}</p>` : ''}<div class="inline-actions"><button class="button primary" type="submit" ${options.length ? '' : 'disabled'}>Сохранить профиль</button><button class="button" type="button" data-action="default-profile" data-profile="${item.id}" ${usableProfile(item) ? '' : 'disabled'}>${state.defaultProfileId === item.id ? '★ Основной профиль' : 'Сделать основным'}</button><button class="button" type="button" data-action="activate-profile" data-profile="${item.id}" ${usableProfile(item) ? '' : 'disabled'}>Применить к задаче</button>${state.pendingCreatedProfileId === item.id ? '<button class="button danger" type="button" data-action="cancel-profile">Отмена</button>' : ''}</div></form></div></div>`;
  }
  function conceptB() {
    const body = `<div class="concept-b"><section class="panel panel-pad" style="margin-bottom:16px"><div class="panel-head"><div><span class="eyebrow">Вариант B · для повторяемой работы</span><h2>Профиль запоминает среду и набор</h2><p>Один профиль задаёт стартовый выбор. В задаче его всегда можно переопределить.</p></div><span class="pill good">${state.profiles.length} профиля</span></div><div class="profile-layout">${profileRail()}${profileEditor()}</div></section><div class="below-profiles"><div class="left-stack"><section class="panel panel-pad"><div class="panel-head"><div><h2>Доступные среды</h2><p>Профиль требует включённую и проверенную в макете среду</p></div></div><div class="runtime-grid">${state.runtimes.map((item) => runtimeCard(item)).join('')}</div></section>${configPanel()}${accessSummary()}</div><div class="right-stack sticky">${composer()}</div></div></div>`;
    return chrome(body, 'Профили задач', 'Вариант B сохраняет часто используемые пары среды и набора навыков.');
  }
  function matrix() {
    const columns = [...new Set(state.runtimes.flatMap((item) => item.sets.map((set) => set.name)))];
    return `<div class="matrix-wrap"><table class="matrix"><thead><tr><th scope="col">Среда ↓ · Набор →</th>${columns.map((name) => `<th scope="col">${esc(name)}</th>`).join('')}</tr></thead><tbody>${state.runtimes.map((item) => `<tr><td class="row-label"><strong>${names[item.id]}</strong><small>${item.enabled ? (item.check === 'valid' ? 'Готова · макет' : item.check === 'error' ? 'Ошибка доступа · макет' : 'Не проверена') : 'Выключена'}</small></td>${columns.map((name) => { const set = item.sets.find((value) => value.name === name); return !set ? '<td class="no-cell">Нет набора</td>' : available(item) && readySet(set) ? `<td><button type="button" data-action="matrix-select" data-runtime="${item.id}" data-set="${set.id}" class="${state.selectedRuntimeId === item.id && state.selectedSetId === set.id ? 'active' : ''}" aria-label="Выбрать ${names[item.id]}, набор ${esc(set.name)}">✓ Выбрать</button></td>` : `<td class="blocked-cell">${!item.enabled ? 'Среда выключена' : item.check !== 'valid' ? 'Нет проверки' : esc(setReadiness(set, item))}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div><div class="matrix-legend"><span><i class="legend-dot yes"></i>совместимо и готово</span><span><i class="legend-dot no"></i>нет набора или нужна настройка</span></div>`;
  }
  function conceptC() {
    const body = `<div class="concept-c"><section class="panel panel-pad" style="margin-bottom:16px"><div class="panel-head"><div><span class="eyebrow">Вариант C · вся карта целиком</span><h2>Совместимость на одном экране</h2><p>Нажмите доступную ячейку, чтобы выбрать пару для задачи. Недоступные сочетания показывают причину.</p></div><span class="pill neutral">Среда × набор</span></div>${matrix()}</section><div class="matrix-layout"><div class="left-stack"><section class="panel panel-pad"><div class="panel-head"><div><h2>Управление средами</h2><p>Выберите среду для настройки в панели справа</p></div></div><div class="runtime-grid">${state.runtimes.map((item) => runtimeCard(item)).join('')}</div></section>${composer()}</div><div class="right-stack"><div class="detail-pane panel"><span class="eyebrow">Детали выбранной среды</span><h2>${names[detailRuntime().id]}</h2><p class="small-text muted">${detailRuntime().enabled ? 'Включена' : 'Выключена'} · ${detailRuntime().sets.length} набора</p>${status(detailRuntime())}</div>${configPanel()}${accessSummary()}</div></div></div>`;
    return chrome(body, 'Карта сред и наборов', 'Вариант C помогает увидеть доступные сочетания перед созданием задачи.');
  }
  function startNewTask() {
    state.task = ''; state.sendResult = null; state.override = false; state.repairNotice = '';
    const initialProfile = mode === 'b' ? profile(state.defaultProfileId) : null;
    if (usableProfile(initialProfile)) {
      state.selectedRuntimeId = initialProfile.runtimeId; state.selectedSetId = initialProfile.setId; state.activeProfileId = initialProfile.id;
    } else {
      const agent = runtime(state.defaultRuntimeId);
      state.selectedRuntimeId = agent?.id || null; state.selectedSetId = agent?.defaultSetId || null; state.activeProfileId = null;
    }
    render(); document.getElementById('task-text')?.focus(); document.getElementById('task-composer')?.scrollIntoView({ block: 'nearest' });
  }
  function render() {
    const active = document.activeElement;
    const activeId = active?.id;
    const activeTestId = active?.dataset?.testid;
    const activeAction = active?.dataset?.action;
    const activeRuntime = active?.dataset?.runtime;
    const activeSet = active?.dataset?.set;
    const activeProfile = active?.dataset?.profile;
    const activeName = active?.name;
    const activeForm = active?.closest?.('form');
    const drafts = [...$app.querySelectorAll('#set-editor, #profile-editor')].map((form) => ({
      id: form.id, recordId: form.dataset.set || form.dataset.profile,
      values: Object.fromEntries([...form.querySelectorAll('input, select, textarea')].map((field) => [field.name, field.value])),
      checks: Object.fromEntries([...form.querySelectorAll('input[type="checkbox"]')].map((field) => [field.name, field.checked])),
    }));
    repairSelection();
    $app.innerHTML = mode === 'gallery' ? gallery() : mode === 'a' ? conceptA() : mode === 'b' ? conceptB() : conceptC();
    if (mode !== 'gallery') document.querySelector('.banner')?.insertAdjacentHTML('afterend', '<nav class="jump-nav" aria-label="Быстрые переходы"><a href="#task-composer">Попробовать задачу ↓</a><a href="#sets-panel">Наборы навыков ↓</a></nav>');
    if (mode !== 'gallery') document.querySelector('.top-actions')?.insertAdjacentHTML('afterbegin', '<button class="button small" type="button" data-action="new-task">＋ Новая задача</button>');
    drafts.forEach((draft) => {
      const form = document.getElementById(draft.id);
      if (!form || (form.dataset.set || form.dataset.profile) !== draft.recordId) return;
      if (draft.id === 'profile-editor' && draft.values.profileRuntime) {
        const agent = runtime(draft.values.profileRuntime);
        if (available(agent)) form.elements.profileSet.innerHTML = profileSetOptions(profile(form.dataset.profile), agent, state.runtimes.filter((item) => available(item) && readySets(item).length));
      }
      Object.entries(draft.values).forEach(([name, value]) => {
        const field = form.elements[name];
        if (field && [...(field.options || [])].some((option) => option.value === value) || (field && !field.options)) field.value = value;
      });
      Object.entries(draft.checks).forEach(([name, checked]) => { if (form.elements[name]) form.elements[name].checked = checked; });
    });
    const matchingAction = activeAction && [...$app.querySelectorAll('[data-action]')].find((node) => node.dataset.action === activeAction && node.dataset.runtime === activeRuntime && node.dataset.set === activeSet && node.dataset.profile === activeProfile);
    const nextFocus = activeId && document.getElementById(activeId) || activeTestId && [...$app.querySelectorAll('[data-testid]')].find((node) => node.dataset.testid === activeTestId) || (activeForm && activeName && document.getElementById(activeForm.id)?.elements[activeName]) || matchingAction;
    nextFocus?.focus?.({ preventScroll: true });
    persist();
  }
  function toast(message) {
    state.toast = message;
    render();
    window.setTimeout(() => { if (state.toast === message) { state.toast = ''; document.querySelector('.toast')?.remove(); } }, 4000);
  }
  $app.addEventListener('input', (event) => {
    if (event.target.id === 'task-text') {
      state.task = event.target.value;
      const send = document.getElementById('send-task');
      if (send) send.disabled = !(available(selectedRuntime()) && readySet(chosenSet()) && state.task.trim());
      persist();
    }
  });
  $app.addEventListener('change', (event) => {
    const target = event.target;
    const action = target.dataset.action;
    if (action === 'toggle-runtime') {
      const item = runtime(target.dataset.runtime);
      item.enabled = target.checked;
      if (!item.enabled && state.prepRun?.runtimeId === item.id) interruptPrep('среда отключена во время проверки');
      if (!item.enabled && state.defaultRuntimeId === item.id) state.defaultRuntimeId = eligible()[0]?.id || null;
      repairSelection(); render();
    } else if (action === 'check-outcome') {
      runtime(target.dataset.runtime).checkOutcome = target.value; persist();
    } else if (action === 'task-runtime') {
      setRuntime(target.value); state.sendResult = null; render();
    } else if (action === 'task-set') {
      state.selectedSetId = target.value; state.override = true; state.activeProfileId = null; state.sendResult = null; state.repairNotice = ''; render();
    } else if (action === 'profile-runtime') {
      const form = target.closest('form');
      const item = runtime(target.value);
      form.elements.profileSet.innerHTML = readySets(item).map((set) => `<option value="${set.id}">${esc(set.name)}</option>`).join('');
    } else if (action === 'source-kind') {
      state.importFlow = { ...blankImport(), kind: target.value }; render();
    } else if (action === 'source-file') {
      void readLocalFile(target.files?.[0]);
    } else if (target.name === 'md-choice') {
      state.importFlow.mdChoice = target.value; persist();
    } else if (action === 'prep-outcome') {
      state.prepDemoOutcome = target.value; persist();
    } else if (action === 'web-outcome') {
      state.web.outcome = target.value; persist();
    } else if (action === 'web-provider') {
      interruptPrep('провайдер изменён во время проверки');
      state.web.provider = target.value; state.web.status = 'disconnected';
      state.runtimes.forEach((agent) => agent.sets.forEach((set) => {
        if (set.requiresWeb) { set.preparedRevision = null; set.prepStatus = 'needs-web'; set.prepLog = 'Провайдер изменён. Нужна новая демонстрационная проверка совместимости.'; }
      }));
      repairSelection(); render();
    }
  });
  $app.addEventListener('dragover', (event) => { if (event.target.closest('#file-drop-zone')) event.preventDefault(); });
  $app.addEventListener('drop', (event) => {
    if (!event.target.closest('#file-drop-zone')) return;
    event.preventDefault(); void readLocalFile(event.dataTransfer?.files?.[0]);
  });
  $app.addEventListener('click', (event) => {
    const newTaskLink = event.target.closest('.nav-stack .nav-link');
    if (newTaskLink?.textContent.includes('Новая задача') && mode !== 'gallery') {
      event.preventDefault();
      startNewTask();
      return;
    }
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    const item = runtime(button.dataset.runtime);
    if (action === 'new-task') {
      startNewTask();
    } else if (action === 'reset') {
      state = freshState(); render();
    } else if (action === 'check-runtime') {
      item.check = item.checkOutcome === 'success' ? 'valid' : 'error';
      if (item.check !== 'valid' && state.prepRun?.runtimeId === item.id) interruptPrep('проверка доступа среды завершилась ошибкой');
      if (!available(item) && state.defaultRuntimeId === item.id) state.defaultRuntimeId = eligible()[0]?.id || null;
      repairSelection(); toast(`${names[item.id]}: ${item.check === 'valid' ? 'доступ подтверждён в симуляции' : 'симуляция ошибки доступа'}. Реальный запрос не выполнялся.`);
    } else if (action === 'default-runtime') {
      if (!available(item) || !readySets(item).length) return;
      state.defaultRuntimeId = item.id;
      if (mode === 'b' && state.defaultProfileId && profile(state.defaultProfileId)?.runtimeId !== item.id) {
        state.defaultProfileId = null;
        state.activeProfileId = null;
      }
      if (!state.override) setRuntime(item.id, false);
      toast(`${names[item.id]} — основная среда в макете.`);
    } else if (action === 'detail-runtime') {
      if (state.pendingCreatedSetId) {
        state.runtimes.forEach((r) => { r.sets = r.sets.filter((set) => set.id !== state.pendingCreatedSetId); });
        state.pendingCreatedSetId = null;
      }
      state.detailRuntimeId = item.id; state.editingSetId = null; render();
      document.getElementById('sets-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else if (action === 'add-set') {
      state.detailRuntimeId = item.id; state.importFlow = blankImport(); state.editingSetId = null; state.recipeDraft = null; state.prepSetId = null; render();
      document.getElementById('source-kind')?.focus();
    } else if (action === 'close-import') {
      state.importFlow = null; render();
      [...$app.querySelectorAll('[data-action="add-set"]')].find((node) => node.dataset.runtime === state.detailRuntimeId)?.focus();
    } else if (action === 'catalog-pick') {
      state.importFlow.catalogId = button.dataset.catalog; state.importFlow.stage = 'preview'; state.importFlow.error = ''; render();
    } else if (action === 'back-import') {
      state.importFlow.stage = 'choose'; render();
    } else if (action === 'preview-import') {
      previewImport();
    } else if (action === 'confirm-import') {
      const candidate = importCandidate(state.importFlow);
      const agent = detailRuntime();
      const set = { ...candidate, id: id(), runtimeId: agent.id,
        recipe: { steps: [], workdir: '/workspace', timeout: 60, stopOnError: true },
        revision: 1, syntaxValidRevision: null, preparedRevision: null, prepStatus: 'added',
        prepLog: 'Источник добавлен в библиотеку. Команды не запускались; подготовка ещё нужна.', validationMessage: '' };
      agent.sets.push(set); state.importFlow = null; state.editingSetId = set.id; state.prepSetId = set.id;
      state.recipeDraft = structuredClone(set.recipe); state.setFormError = ''; render();
      document.querySelector('#set-editor input[name="setName"]')?.focus();
    } else if (action === 'edit-set') {
      if (state.pendingCreatedSetId && state.pendingCreatedSetId !== button.dataset.set) {
        state.runtimes.forEach((r) => { r.sets = r.sets.filter((set) => set.id !== state.pendingCreatedSetId); });
        state.pendingCreatedSetId = null;
      }
      state.detailRuntimeId = item.id; state.editingSetId = button.dataset.set; state.prepSetId = button.dataset.set;
      state.recipeDraft = structuredClone(item.sets.find((set) => set.id === button.dataset.set).recipe);
      state.importFlow = null; state.setFormError = ''; render();
      document.querySelector('#set-editor input[name="setName"]')?.focus();
    } else if (action === 'prep-set') {
      state.detailRuntimeId = item.id; state.prepSetId = button.dataset.set; render();
      document.getElementById('prep-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else if (action === 'cancel-set') {
      const canceledSetId = state.editingSetId;
      const wasNew = state.pendingCreatedSetId === canceledSetId;
      if (state.pendingCreatedSetId === state.editingSetId) detailRuntime().sets = detailRuntime().sets.filter((set) => set.id !== state.editingSetId);
      state.pendingCreatedSetId = null;
      state.editingSetId = null; state.recipeDraft = null; state.setFormError = ''; render();
      const focusTarget = wasNew ? [...$app.querySelectorAll('[data-action="add-set"]')].find((node) => node.dataset.runtime === state.detailRuntimeId) : [...$app.querySelectorAll('[data-action="edit-set"]')].find((node) => node.dataset.set === canceledSetId);
      focusTarget?.focus();
    } else if (['add-command', 'delete-command', 'move-command-up', 'move-command-down'].includes(action)) {
      syncRecipeDraft();
      const steps = state.recipeDraft?.steps;
      if (!steps) return;
      const index = steps.findIndex((step) => step.id === button.dataset.commandId);
      if (action === 'add-command') steps.push({ id: id(), text: '' });
      if (action === 'delete-command' && index >= 0) steps.splice(index, 1);
      if (action === 'move-command-up' && index > 0) [steps[index - 1], steps[index]] = [steps[index], steps[index - 1]];
      if (action === 'move-command-down' && index >= 0 && index < steps.length - 1) [steps[index], steps[index + 1]] = [steps[index + 1], steps[index]];
      render();
      const focusId = action === 'add-command' ? steps.at(-1)?.id : button.dataset.commandId;
      [...$app.querySelectorAll('textarea[data-command-id]')].find((node) => node.dataset.commandId === focusId)?.focus();
    } else if (action === 'syntax-check') {
      const set = item?.sets.find((entry) => entry.id === button.dataset.set);
      if (!set) return;
      const error = validateRecipe(set);
      set.syntaxValidRevision = error ? null : set.revision;
      set.validationMessage = error || (set.recipe.steps.length ? 'Форма рецепта проверена локально · демо. Shell не запускался; полная проверка Bash не выполнялась.' : 'Стартовых команд нет. Форма проверена; можно симулировать подготовку состава без shell шага.');
      render();
    } else if (action === 'sandbox-check') {
      const set = item?.sets.find((entry) => entry.id === button.dataset.set);
      if (!set || !available(item) || !set.compatibleRuntimes.includes(item.id) || set.requiresWeb && state.web.status !== 'connected' || set.syntaxValidRevision !== set.revision || state.prepRun?.status === 'running') return;
      const token = id(); const revision = set.revision; const provider = state.web.provider;
      state.prepRun = { token, setId: set.id, runtimeId: item.id, revision, provider, outcome: state.prepDemoOutcome, stopOnError: set.recipe.stopOnError, steps: set.recipe.steps.map((step) => ({ text: step.text, status: 'pending', stdout: '', stderr: '', exit: null })), cursor: 0, status: 'running' };
      set.prepStatus = 'running'; set.preparedRevision = null;
      set.prepSteps = structuredClone(state.prepRun.steps);
      set.prepLog = formatPrepLog(state.prepRun, set, 'Локальная проверка формы пройдена; выполнение показано только в макете.');
      render();
      window.setTimeout(() => advancePrep(token), 100);
    } else if (action === 'cancel-check') {
      interruptPrep('отменено пользователем');
      repairSelection(); render();
    } else if (action === 'web-check') {
      interruptPrep('доступ к вебу изменён во время проверки');
      state.web.status = state.web.outcome === 'success' ? 'connected' : 'error';
      if (state.web.status === 'error') state.runtimes.forEach((agent) => agent.sets.forEach((set) => {
        if (set.requiresWeb) { set.preparedRevision = null; set.prepStatus = 'needs-web'; set.prepLog = 'Веб-доступ недоступен. Нужна повторная демонстрационная проверка.'; }
      }));
      repairSelection(); render();
    } else if (action === 'select-set' || action === 'matrix-select') {
      const set = item?.sets.find((s) => s.id === button.dataset.set);
      if (!available(item) || !readySet(set)) return;
      state.selectedRuntimeId = item.id; state.selectedSetId = set.id; state.override = true; state.activeProfileId = null; state.detailRuntimeId = item.id; state.sendResult = null; state.repairNotice = ''; render();
    } else if (action === 'default-set') {
      const set = item?.sets.find((s) => s.id === button.dataset.set);
      if (!readySet(set)) return;
      item.defaultSetId = set.id;
      if (!state.override && state.selectedRuntimeId === item.id) state.selectedSetId = set.id;
      toast(`${set.name} — основной набор для ${names[item.id]}.`);
    } else if (action === 'send-task') {
      if (!available(selectedRuntime()) || !readySet(chosenSet()) || !state.task.trim()) return;
      const active = chosenSet();
      state.sendResult = `${names[state.selectedRuntimeId]} · ${active.name} · revision ${active.revision} · ${active.recipe.steps.length} команд(ы) только активного набора. «${state.task.trim().slice(0, 90)}${state.task.trim().length > 90 ? '…' : ''}». Свежая рабочая песочница и отправка показаны только как макет; сеть не использовалась.`;
      render();
    } else if (action === 'select-profile') {
      if (state.pendingCreatedProfileId && state.pendingCreatedProfileId !== button.dataset.profile) {
        state.profiles = state.profiles.filter((p) => p.id !== state.pendingCreatedProfileId);
        state.pendingCreatedProfileId = null;
      }
      state.editingProfileId = button.dataset.profile; state.profileFormError = ''; render();
    } else if (action === 'add-profile') {
      const agent = eligible().find((r) => readySets(r).length);
      const initialSet = agent?.sets.find((set) => set.id === agent.defaultSetId);
      const newProfile = { id: id(), name: 'Новый профиль', runtimeId: agent?.id || 'claude', setId: initialSet?.id || 'defaultset', setRevision: initialSet?.revision || 1 };
      state.profiles.push(newProfile); state.editingProfileId = newProfile.id; state.pendingCreatedProfileId = newProfile.id; render();
      document.querySelector('#profile-editor input[name="profileName"]')?.focus();
    } else if (action === 'cancel-profile') {
      state.profiles = state.profiles.filter((p) => p.id !== state.pendingCreatedProfileId);
      state.pendingCreatedProfileId = null; state.editingProfileId = state.profiles[0]?.id || null; render();
    } else if (action === 'default-profile') {
      const p = profile(button.dataset.profile);
      if (!usableProfile(p)) return;
      state.defaultProfileId = p.id; state.defaultRuntimeId = p.runtimeId;
      if (!state.override) { state.selectedRuntimeId = p.runtimeId; state.selectedSetId = p.setId; state.activeProfileId = p.id; }
      toast(`${p.name} — основной профиль. Последующее переопределение задачи сохранится.`);
    } else if (action === 'activate-profile') {
      const p = profile(button.dataset.profile);
      if (!usableProfile(p)) return;
      state.selectedRuntimeId = p.runtimeId; state.selectedSetId = p.setId; state.activeProfileId = p.id; state.override = false; state.sendResult = null; state.repairNotice = ''; render();
    }
  });
  $app.addEventListener('submit', (event) => {
    const form = event.target;
    if (form.id === 'set-editor') {
      event.preventDefault();
      const item = runtime(form.dataset.runtime);
      const set = item?.sets.find((entry) => entry.id === form.dataset.set);
      if (!set) return;
      syncRecipeDraft();
      const name = form.elements.setName.value.trim();
      const split = (value) => [...new Set(value.split(',').map((part) => part.trim()).filter(Boolean))];
      const skills = split(form.elements.skills.value);
      const instructions = form.elements.instructions.value.trim();
      const target = runtime(form.elements.bundleRuntime.value);
      const sourceRef = form.elements.sourceRef.value.trim();
      const sourceVersion = form.elements.sourceVersion.value.trim();
      const recipe = structuredClone(state.recipeDraft);
      if (!name || (!skills.length && !instructions) || !sourceRef || !sourceVersion || !target) {
        state.setFormError = 'Укажите название, источник, версию и хотя бы навык или инструкции.'; render(); return;
      }
      if (set.id === 'defaultset' && target.id !== item.id) {
        state.setFormError = 'Встроенный базовый набор нельзя перенести. Создайте отдельный набор для другой среды.'; render(); return;
      }
      if (!recipe.workdir.startsWith('/') || !Number.isInteger(recipe.timeout) || recipe.timeout < 10 || recipe.timeout > 600) {
        state.setFormError = 'Рабочая папка должна начинаться с /; таймаут демо — 10–600 секунд.'; render(); return;
      }
      const nextConfig = { name, skills, instructions, sourceRef, sourceVersion, hooks: split(form.elements.hooks.value), mcp: split(form.elements.mcp.value), scripts: split(form.elements.scripts.value), dependencies: split(form.elements.dependencies.value), requiresWeb: form.elements.requiresWeb.checked, recipe, runtimeId: target.id };
      const previousConfig = Object.fromEntries(Object.keys(nextConfig).map((key) => [key, set[key]]));
      const changed = JSON.stringify(previousConfig) !== JSON.stringify(nextConfig);
      Object.assign(set, nextConfig);
      if (target.id !== item.id) {
        item.sets = item.sets.filter((entry) => entry.id !== set.id);
        target.sets.push(set); state.detailRuntimeId = target.id;
        if (item.defaultSetId === set.id) item.defaultSetId = 'defaultset';
      }
      if (changed) {
        if (state.prepRun?.setId === set.id) state.prepRun = null;
        invalidateSet(set);
      }
      state.editingSetId = null; state.recipeDraft = null; state.pendingCreatedSetId = null; state.prepSetId = set.id; state.setFormError = ''; state.sendResult = null; render();
      [...$app.querySelectorAll('[data-action="edit-set"]')].find((node) => node.dataset.set === set.id)?.focus();
    } else if (form.id === 'profile-editor') {
      event.preventDefault();
      const p = profile(form.dataset.profile);
      const name = form.elements.profileName.value.trim();
      const agent = runtime(form.elements.profileRuntime.value);
      const set = agent?.sets.find((entry) => entry.id === form.elements.profileSet.value);
      if (!name || !available(agent) || !readySet(set)) { state.profileFormError = 'Укажите имя, доступную среду и готовый набор.'; render(); return; }
      const wasActive = state.activeProfileId === p.id;
      p.name = name; p.runtimeId = agent.id; p.setId = set.id; p.setRevision = set.revision;
      if (state.defaultProfileId === p.id) state.defaultRuntimeId = agent.id;
      if (wasActive && !state.override) { state.selectedRuntimeId = agent.id; state.selectedSetId = set.id; }
      state.pendingCreatedProfileId = null; state.profileFormError = ''; toast(`Профиль «${name}» сохранён в макете.`);
    }
  });
  Object.defineProperty(window, '__prototypeState', { get: () => JSON.parse(JSON.stringify(state)), configurable: false });
  render();
})();
