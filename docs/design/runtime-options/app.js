/* Standalone interaction prototype. All state and outcomes are local to this page. */
(() => {
  const concept = new URLSearchParams(location.search).get('concept');
  const mode = ['a', 'b', 'c'].includes(concept) ? concept : 'gallery';
  const storageKey = `cloudru-manus-runtime-prototype-v4-${mode}`;
  const names = { claude: 'Claude Code', codex: 'Codex', opencode: 'OpenCode', hermes: 'Hermes' };
  const $app = document.getElementById('app');
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const id = () => Math.random().toString(36).slice(2, 9);
  const starterSet = (runtimeId, setId, name, skills, instructions) => ({
    id: setId, runtimeId, name, skills, instructions,
    sourceKind: 'built-in', sourceRef: 'Пример Cloud.ru Manus', sourceVersion: '1.0', nativeFormat: 'Текстовый набор',
    description: 'Демонстрационный набор', recognition: 'known', sourceRevision: '1.0', overlayEdited: false, hooks: [], mcp: [], scripts: [], dependencies: [], requiresWeb: false,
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
    importFlow: null, recipeDraft: null, editingRecipeSetId: null, prepSetId: null, prepRun: null, prepDemoOutcome: 'success',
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
    if (!agent || !set.compatibleRuntimes.includes(agent.id)) return set.sourceKind === 'plugin' ? 'Native Claude plugin: hooks и API работают только в Claude Code; конвертация не выполнялась' : `Исходный формат не подходит для ${names[agent?.id] || 'этой среды'}`;
    if (set.requiresWeb && state.web.status !== 'connected') return 'Требуется отдельный веб-доступ; FM не содержит встроенного поиска';
    if (!set.skills.length && !set.instructions.trim() && !set.recipe.steps.length && !['unknown', 'local-text'].includes(set.recognition)) return 'Добавьте инструкции или команды подготовки';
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
  const blankImport = (targetSetId = null) => ({ stage: 'choose', route: 'source', catalogId: '', sourceText: '', nativePlugin: false, targetSetId, fileName: '', fileSize: 0, fileRevision: '', fileText: '', fileExcerpt: '', hasFrontmatter: false, metadataHint: '', mdChoice: '', name: '', description: '', error: '' });
  function importCandidate(flow) {
    const common = { hooks: [], mcp: [], scripts: [], dependencies: [], sourceContent: '', compatibleRuntimes: ['claude', 'codex', 'opencode', 'hermes'], requiresWeb: false };
    if (flow.route === 'catalog' && flow.catalogId === 'feature') return { ...common, name: 'Feature ADR', description: 'Пример из каталога · состав показан для UX демо', recognition: 'catalog-demo', skills: ['Планирование фичи', 'Проверка требований'], instructions: 'Строй план по этапам и фиксируй решения.', sourceKind: 'catalog', sourceRef: '@dzhechkov/skills-feature-adr', sourceVersion: '1.5.18', sourceRevision: '@dzhechkov/skills-feature-adr@1.5.18', nativeFormat: 'Каталожный npm skills package · пример', dependencies: ['@dzhechkov/harness-cli@0.8.48'] };
    if (flow.route === 'catalog' && flow.catalogId === 'web') return { ...common, name: 'Веб-исследование', description: 'Пример из каталога с отдельной web capability', recognition: 'catalog-demo', skills: ['Поиск', 'Чтение страниц', 'Сверка источников'], instructions: 'Проверяй найденные страницы перед выводами.', sourceKind: 'catalog', sourceRef: 'catalog://web-research-demo', sourceVersion: 'demo-1', sourceRevision: 'catalog-web-demo-1', nativeFormat: 'Каталожные инструкции · пример', mcp: ['web.search', 'web.fetch_content'], dependencies: ['Поиск и чтение веба'], requiresWeb: true };
    if (flow.route === 'file') {
      const archive = /\.(zip|skill)$/i.test(flow.fileName);
      const name = flow.name || flow.fileName.replace(/\.[^.]+$/, '') || 'Локальный набор';
      const useSkill = !archive && (flow.hasFrontmatter || flow.mdChoice === 'skill');
      return { ...common, name, description: flow.description || (archive ? 'Состав архива неизвестен до реальной распаковки' : 'Локальный Markdown'), recognition: archive ? 'unknown' : 'local-text', skills: useSkill ? [name] : [], instructions: archive ? '' : flow.fileText, sourceContent: archive ? '' : flow.fileText, sourceKind: 'file', sourceRef: flow.fileName, sourceVersion: 'локальный файл', sourceRevision: flow.fileRevision, nativeFormat: archive ? 'ZIP / .skill · исходный архив сохранён' : useSkill ? 'SKILL.md · локальный текст' : 'Markdown · инструкции' };
    }
    if (flow.route === 'manual') return { ...common, name: 'Мой набор команд', description: 'Авторский рецепт подготовки', recognition: 'manual', skills: [], instructions: '', sourceKind: 'manual', sourceRef: 'Личный рецепт', sourceVersion: '1', sourceRevision: 'manual-1', nativeFormat: 'Авторский рецепт' };
    const input = flow.sourceText.trim();
    const npm = input.match(/^(@[^/\s]+\/[^@\s]+|[^@/\s]+)@([^@\s]+)$/);
    const url = /^https?:\/\/[^\s]+$/i.test(input);
    const packageName = npm?.[1] || '';
    const version = npm?.[2] || '';
    const displayName = packageName || (url ? input.split('/').filter(Boolean).at(-1)?.replace(/\.git(?:[?#].*)?$/, '') : '') || 'Новый источник';
    return { ...common, name: flow.nativePlugin ? `${displayName} · Claude plugin` : displayName, description: 'Удалённый состав неизвестен: ссылка или пакет не загружались', recognition: 'unknown', skills: [], instructions: '', sourceKind: flow.nativePlugin ? 'plugin' : npm ? 'npm' : 'link', sourceRef: npm ? packageName : input, sourceVersion: npm ? version : 'не разрешена · демо', sourceRevision: input, nativeFormat: flow.nativePlugin ? 'Native Claude plugin · исходный формат сохранён' : npm ? 'npm package · формат источника сохранён' : 'Git/URL · формат источника неизвестен', compatibleRuntimes: flow.nativePlugin ? ['claude'] : common.compatibleRuntimes, dependencies: npm ? [`${packageName}@${version}`] : [] };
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
    const form = document.getElementById('recipe-editor') || document.getElementById('import-recipe-form');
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
  function startPrep(set, item) {
    const error = validateRecipe(set);
    set.syntaxValidRevision = error ? null : set.revision;
    set.validationMessage = error || (set.recipe.steps.length ? 'Форма команд проверена локально · демо.' : 'Стартовых команд нет; подготовка состава будет показана без shell шага.');
    if (error) { set.prepStatus = 'added'; set.preparedRevision = null; set.prepLog = 'Демо-проверка остановлена на форме рецепта. Команды не запускались.'; render(); return; }
    if (!available(item) || !set.compatibleRuntimes.includes(item.id) || set.requiresWeb && state.web.status !== 'connected') {
      set.prepStatus = set.requiresWeb && state.web.status !== 'connected' ? 'needs-web' : 'added';
      set.preparedRevision = null; set.prepLog = 'Источник сохранён. Для демонстрационной подготовки устраните указанную зависимость.';
      render(); return;
    }
    if (state.prepRun?.status === 'running') interruptPrep('запущена новая проверка');
    const token = id(); const revision = set.revision; const provider = state.web.provider;
    state.prepRun = { token, setId: set.id, runtimeId: item.id, revision, provider, outcome: state.prepDemoOutcome, stopOnError: set.recipe.stopOnError, steps: set.recipe.steps.map((step) => ({ text: step.text, status: 'pending', stdout: '', stderr: '', exit: null })), cursor: 0, status: 'running' };
    set.prepStatus = 'running'; set.preparedRevision = null;
    set.prepSteps = structuredClone(state.prepRun.steps);
    set.prepLog = formatPrepLog(state.prepRun, set, 'Проверка формы пройдена; выполнение показано только в макете.');
    render(); window.setTimeout(() => advancePrep(token), 100);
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
    flow.route = 'file'; flow.stage = 'choose'; flow.fileName = file.name; flow.fileSize = file.size; flow.fileRevision = `${file.name}:${file.size}:${file.lastModified || 0}`;
    flow.fileText = ''; flow.fileExcerpt = ''; flow.hasFrontmatter = false; flow.metadataHint = ''; flow.mdChoice = ''; flow.error = '';
    if (!/\.(md|zip|skill)$/i.test(file.name)) { flow.error = 'Выберите .md, .skill или .zip.'; render(); return; }
    if (/\.md$/i.test(file.name)) {
      if (file.size > 524288) { flow.fileName = ''; flow.error = 'Markdown больше 512 КиБ. Выберите файл меньшего размера для локального демо.'; render(); return; }
      const sample = await file.text();
      if (state.importFlow !== flow) return;
      flow.fileText = sample; flow.fileExcerpt = sample.slice(0, 220);
      let fingerprint = 2166136261;
      for (let index = 0; index < sample.length; index += 1) fingerprint = Math.imul(fingerprint ^ sample.charCodeAt(index), 16777619);
      flow.fileRevision = `${file.name}:${file.size}:${(fingerprint >>> 0).toString(16)}`;
      const frontmatter = sample.match(/^---\s*\n([\s\S]*?)\n---/);
      if (frontmatter) {
        flow.name = frontmatter[1].match(/^name:\s*(.+)$/m)?.[1]?.replace(/^['"]|['"]$/g, '') || '';
        flow.description = frontmatter[1].match(/^description:\s*(.+)$/m)?.[1]?.replace(/^['"]|['"]$/g, '') || '';
        flow.hasFrontmatter = !!flow.name && !!flow.description;
        if (!flow.hasFrontmatter) flow.metadataHint = 'Метаданные неполные; выберите способ использования.';
      }
      flow.name ||= sample.match(/^#\s+(.+)$/m)?.[1]?.trim() || file.name.replace(/\.[^.]+$/, '');
      flow.description ||= sample.split('\n').map((line) => line.trim()).find((line) => line && !line.startsWith('#') && line !== '---' && !/^(name|description):/.test(line))?.slice(0, 120) || 'Локальный Markdown';
    } else {
      flow.name = file.name.replace(/\.[^.]+$/, '');
      flow.description = 'Состав архива неизвестен до реальной распаковки';
    }
    render();
  }
  function previewImport() {
    const flow = state.importFlow;
    if (!flow) return;
    flow.sourceText = document.getElementById('source-ref')?.value?.trim() || flow.sourceText;
    flow.mdChoice = document.querySelector('input[name="md-choice"]:checked')?.value || flow.mdChoice;
    flow.error = '';
    if (flow.route === 'file' && !flow.fileName) flow.error = 'Выберите локальный файл.';
    if (flow.route === 'file' && /\.md$/i.test(flow.fileName) && !flow.hasFrontmatter && !flow.mdChoice) flow.error = 'Выберите один вариант: навык или инструкции.';
    if (flow.route === 'source' && !/^https?:\/\/[^\s]+$/i.test(flow.sourceText) && !/^(@[^/\s]+\/[^@\s]+|[^@/\s]+)@([^@\s]+)$/.test(flow.sourceText)) flow.error = 'Вставьте полную HTTP(S) ссылку или пакет@закреплённая-версия.';
    if (flow.error) { render(); return; }
    flow.stage = 'preview'; render();
  }
  function confirmImport() {
    const flow = state.importFlow;
    if (!flow) return;
    const agent = detailRuntime();
    if (flow.route === 'manual') {
      syncRecipeDraft();
      if (!state.recipeDraft?.steps.length) { flow.error = 'Добавьте хотя бы одну команду для авторского рецепта.'; render(); return; }
    }
    const candidate = importCandidate(flow);
    const newRecipe = flow.route === 'manual' ? structuredClone(state.recipeDraft) : { steps: [], workdir: '/workspace', timeout: 60, stopOnError: true };
    let set = flow.targetSetId ? agent.sets.find((entry) => entry.id === flow.targetSetId) : null;
    if (set) {
      const recipe = flow.route === 'manual' ? newRecipe : set.recipe;
      const changed = flow.runtimeChanged || set.sourceRevision !== candidate.sourceRevision || set.sourceKind !== candidate.sourceKind || JSON.stringify(set.recipe) !== JSON.stringify(recipe);
      const name = set.name; const instructions = set.overlayEdited ? set.instructions : candidate.instructions;
      const overlayEdited = set.overlayEdited;
      Object.assign(set, candidate, { name, instructions, recipe, overlayEdited });
      if (changed) { if (state.prepRun?.setId === set.id) interruptPrep('источник изменён'); invalidateSet(set); }
    } else {
      set = { ...candidate, id: id(), runtimeId: agent.id, recipe: newRecipe, overlayEdited: false, revision: 1, syntaxValidRevision: null, preparedRevision: null, prepStatus: 'added', prepLog: 'Источник добавлен. Проверка начнётся в демо.', validationMessage: '' };
      agent.sets.push(set);
    }
    state.importFlow = null; state.recipeDraft = null; state.editingSetId = null; state.editingRecipeSetId = null; state.prepSetId = set.id; state.setFormError = '';
    startPrep(set, agent);
  }
  function persist() {
    const saved = JSON.parse(JSON.stringify({ ...state, toast: '', sendResult: null, setFormError: '', profileFormError: '' }));
    saved.importFlow = null; saved.recipeDraft = null; saved.prepRun = null; saved.editingSetId = null; saved.editingRecipeSetId = null;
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
    return `<div class="component-line"><strong>${label}</strong><span>${values.length ? esc(summary.length > 180 ? `${summary.slice(0, 180)}…` : summary) : 'Не найдено в демо'}</span></div>`;
  }
  function sourceLabel(set) {
    return ({ catalog: 'Из каталога', link: 'По ссылке', npm: 'Пакет', plugin: 'Плагин Claude Code', manual: 'Мои команды', 'built-in': 'Встроенный пример' })[set.sourceKind] || (set.nativeFormat.includes('ZIP') ? 'Архив' : 'Файл Markdown');
  }
  function sourceDetails(set) {
    return `<details class="source-details" data-detail-key="source-${set.id || 'preview'}"><summary>Что известно об источнике и составе</summary><dl class="source-facts"><div><dt>Источник</dt><dd>${esc(set.sourceRef)}</dd></div><div><dt>Версия</dt><dd>${esc(set.sourceVersion)}</dd></div><div><dt>Формат</dt><dd>${esc(set.nativeFormat)}</dd></div><div><dt>Проверка</dt><dd>${set.recognition === 'unknown' ? 'Состав неизвестен: ссылка/архив не загружались и не разбирались' : set.recognition === 'catalog-demo' ? 'Состав из демонстрационного каталога' : 'Локальный текст или встроенный пример'}</dd></div></dl>${set.recognition === 'unknown' ? '<p class="helper">Навыки, hooks, MCP и scripts неизвестны. Макет не выдаёт предположения за распознанный состав.</p>' : `<div class="composition">${componentLine('Навыки', set.skills)}${set.sourceContent ? componentLine('Текст файла', [set.sourceContent]) : ''}${componentLine('Инструкции', set.instructions ? [set.instructions] : [])}${componentLine('Hooks', set.hooks)}${componentLine('MCP', set.mcp)}${componentLine('Scripts', set.scripts)}${componentLine('Зависимости', set.dependencies)}</div>`}</details>`;
  }
  function recipeRows() {
    const steps = state.recipeDraft?.steps || [];
    return `<div id="command-list" class="command-list">${steps.map((step, index) => `<div class="command-row"><span class="step-index">${index + 1}</span><label class="field"><span>Команда ${index + 1} · только макет</span><textarea name="command-${step.id}" data-command-id="${step.id}" rows="2" placeholder="Например: cd /workspace/project">${esc(step.text)}</textarea></label><div class="command-actions"><button class="button small" type="button" data-action="move-command-up" data-command-id="${step.id}" aria-label="Поднять команду ${index + 1}" ${index === 0 ? 'disabled' : ''}>↑</button><button class="button small" type="button" data-action="move-command-down" data-command-id="${step.id}" aria-label="Опустить команду ${index + 1}" ${index === steps.length - 1 ? 'disabled' : ''}>↓</button><button class="button small danger" type="button" data-action="delete-command" data-command-id="${step.id}" aria-label="Удалить команду ${index + 1}">×</button></div></div>`).join('')}</div><button class="button small" type="button" data-action="add-command">＋ Команда</button>`;
  }
  function recipeAdvanced(recipe) {
    return `<details class="advanced-recipe" data-detail-key="recipe-advanced"><summary>Рабочая папка, таймаут и ошибки</summary><div class="field-grid"><label class="field"><span>Рабочая папка</span><input name="workdir" value="${esc(recipe.workdir)}" placeholder="/workspace"></label><label class="field"><span>Таймаут демо, секунды (10–600)</span><input name="timeout" type="number" min="10" max="600" value="${Number(recipe.timeout) || 60}"></label></div><label class="switchline"><input name="stopOnError" type="checkbox" ${recipe.stopOnError ? 'checked' : ''}>Остановить при первой ошибке</label></details>`;
  }
  function importPanel() {
    const flow = state.importFlow;
    if (!flow) return '';
    const candidate = flow.stage === 'preview' ? importCandidate(flow) : null;
    const target = flow.targetSetId ? detailRuntime().sets.find((set) => set.id === flow.targetSetId) : null;
    const title = target ? `Изменить источник · ${esc(target.name)}` : 'Добавить набор';
    const sourceInput = `<div class="one-source"><label class="field"><span>Вставьте ссылку или пакет@версия</span><input id="source-ref" value="${esc(flow.sourceText)}" placeholder="https://github.com/org/repo или @scope/package@1.2.3"></label><button class="button" type="button" data-action="preview-import">Продолжить</button></div><div class="native-intent"><button class="button small ${flow.nativePlugin ? 'selected-intent' : ''}" type="button" data-action="native-intent">${flow.nativePlugin ? '✓ Плагин Claude Code · выбран' : 'У меня плагин Claude Code'}</button></div>`;
    const fileInput = `<div class="file-entry"><label class="field"><span>Или выберите файл .md, .skill, ZIP</span><input id="source-file" type="file" accept=".md,.skill,.zip" data-action="source-file"></label><div id="file-drop-zone" class="drop-zone" tabindex="0">Перетащите файл сюда. Markdown читается локально; ZIP не распаковывается.</div></div>`;
    const fileChoice = flow.fileName ? `<div class="file-picked"><strong>${esc(flow.fileName)}</strong><span>${flow.hasFrontmatter ? 'Найдены name/description' : flow.metadataHint || (/\.md$/i.test(flow.fileName) ? 'Обычный Markdown' : 'Состав архива неизвестен')}</span>${flow.fileExcerpt ? `<div class="file-excerpt"><strong>Начало файла · 220 символов</strong><br>${esc(flow.fileExcerpt)}</div>` : ''}${/\.md$/i.test(flow.fileName) && !flow.hasFrontmatter ? `<fieldset class="choice-box"><legend>Это навык или инструкции?</legend><label><input type="radio" name="md-choice" value="skill" ${flow.mdChoice === 'skill' ? 'checked' : ''}> Сделать навыком</label><label><input type="radio" name="md-choice" value="instructions" ${flow.mdChoice === 'instructions' ? 'checked' : ''}> Использовать как инструкции</label></fieldset>` : ''}<button class="button" type="button" data-action="preview-import">Продолжить</button></div>` : '';
    const catalog = `<div class="catalog-grid"><button type="button" class="catalog-card" data-action="catalog-pick" data-catalog="feature"><strong>Feature ADR</strong><small>Готовый пример · @dzhechkov/skills-feature-adr@1.5.18</small></button><button type="button" class="catalog-card" data-action="catalog-pick" data-catalog="web"><strong>Веб-исследование</strong><small>Пример с отдельным веб-доступом</small></button></div>`;
    const preview = candidate ? `<div class="preview-card"><span class="eyebrow">Короткий предпросмотр</span><h3>${esc(candidate.name)}</h3><p>${esc(candidate.description)}</p><div class="preview-facts"><span>${sourceLabel(candidate)}</span><span>${names[detailRuntime().id]} · ${candidate.compatibleRuntimes.includes(detailRuntime().id) ? candidate.requiresWeb && state.web.status !== 'connected' ? 'нужен веб-доступ' : 'демо-проверка возможна' : 'формат не подходит; Claude Code доступен как альтернатива'}</span></div>${sourceDetails(candidate)}<div class="inline-actions">${candidate.sourceKind === 'plugin' && detailRuntime().id !== 'claude' ? `<button class="button primary" type="button" data-action="import-to-claude">Проверить и добавить для Claude Code</button><button id="confirm-import" class="button" type="button" data-action="confirm-import">Сохранить здесь без подготовки</button>` : `<button id="confirm-import" class="button primary" type="button" data-action="confirm-import">${target ? 'Проверить и обновить источник' : 'Проверить и добавить'}</button>`}<button class="button" type="button" data-action="back-import">Назад</button></div></div>` : '';
    return `<section id="import-panel" class="import-panel" data-testid="import-panel"><div class="panel-head"><div><span class="eyebrow">Источник → проверка → библиотека</span><h3>${title}</h3><p>Состав определяется из источника. Добавление не выбирает набор для задачи.</p></div><button class="button small" type="button" data-action="close-import">Закрыть</button></div>${candidate ? preview : `<div class="intent-tabs"><button class="${flow.route !== 'manual' ? 'active' : ''}" type="button" data-action="import-route" data-route="source">У меня есть набор</button><button class="${flow.route === 'manual' ? 'active' : ''}" type="button" data-action="import-route" data-route="manual">Задать команды подготовки</button></div>${flow.route === 'manual' ? `<form id="import-recipe-form" class="recipe-intent"><p class="small-text muted">Авторский рецепт можно задать без пакета. Команды не исполняются в макете.</p>${recipeRows()}${recipeAdvanced(state.recipeDraft || { workdir: '/workspace', timeout: 60, stopOnError: true })}<button class="button primary" type="button" data-action="confirm-manual">Проверить и добавить</button></form>` : `${flow.route === 'file' ? fileChoice : `<p class="small-text muted">Выберите пример, вставьте свой источник или загрузите файл.</p>${catalog}${sourceInput}`}${fileInput}`}`}${flow.error ? `<p class="error-note" role="alert">${esc(flow.error)}</p>` : ''}</section>`;
  }
  function bundleEditor(set, item) {
    return `<section id="bundle-editor" class="editor simple-editor"><div class="panel-head"><div><span class="eyebrow">Личная карточка набора</span><h3>${esc(set.name)}</h3><p>Название и дополнительные инструкции можно менять без повторной подготовки.</p></div>${setStatus(set)}</div><form id="set-editor" data-runtime="${item.id}" data-set="${set.id}"><label class="field"><span>Как назвать набор</span><input name="setName" value="${esc(set.name)}" maxlength="50"></label><label class="field"><span>Инструкции для агента</span><textarea name="instructions" rows="4" placeholder="Дополнительные правила для этого набора">${esc(set.instructions || '')}</textarea></label>${state.setFormError ? `<p class="error-note" role="alert">${esc(state.setFormError)}</p>` : ''}<div class="inline-actions"><button class="button primary small" type="submit">Сохранить</button><button class="button small" type="button" data-action="cancel-set">Закрыть</button></div></form>${sourceDetails(set)}<div class="inline-actions detail-actions"><button class="button small" type="button" data-action="change-source" data-runtime="${item.id}" data-set="${set.id}">Изменить источник</button><button class="button small" type="button" data-action="edit-recipe" data-runtime="${item.id}" data-set="${set.id}">Задать команды подготовки</button>${!set.compatibleRuntimes.includes(item.id) ? '<button class="button small" type="button" data-action="move-to-claude">Перенести в Claude Code</button>' : ''}</div></section>`;
  }
  function recipeEditor(set, item) {
    if (state.editingRecipeSetId !== set.id) return '';
    return `<section class="editor recipe-editor"><div class="panel-head"><div><span class="eyebrow">Отдельный шаг · ${esc(set.name)}</span><h3>Команды подготовки</h3><p>Порядок важен: один shell script/session при подготовке. Профиль агента задаётся отдельно.</p></div></div><form id="recipe-editor" data-runtime="${item.id}" data-set="${set.id}">${recipeRows()}${recipeAdvanced(state.recipeDraft || set.recipe)}<p class="helper">Произвольный текст сохраняется, но никогда не выполняется в макете. Не вводите реальные секреты.</p>${state.setFormError ? `<p class="error-note" role="alert">${esc(state.setFormError)}</p>` : ''}<div class="inline-actions"><button class="button primary" type="submit" data-mode="check">Сохранить и проверить</button><button class="button" type="submit" data-mode="save">Сохранить без проверки</button><button class="button" type="button" data-action="cancel-recipe">Отмена</button></div></form></section>`;
  }
  function prepPanel(set, item) {
    const running = state.prepRun?.setId === set.id && state.prepRun?.status === 'running';
    const reason = setReadiness(set, item);
    const blocked = !available(item) || !set.compatibleRuntimes.includes(item.id) || (set.requiresWeb && state.web.status !== 'connected');
    return `<section class="prep-panel compact-prep" id="prep-panel"><div class="panel-head"><div><span class="eyebrow">Проверка набора</span><h3>${esc(set.name)}</h3><p>${reason || 'Совместимость показана только в демо.'}</p></div>${setStatus(set)}</div>${blocked ? `<p class="error-note">${!available(item) ? 'Включите и проверьте среду.' : esc(reason)}</p>` : ''}${running ? '<div class="progress-demo" role="status"><span class="spinner"></span> Тестовая песочница · симуляция… <button id="cancel-check" class="button small" type="button" data-action="cancel-check">Отменить</button></div>' : `<div class="inline-actions"><button id="sandbox-check" class="button primary" type="button" data-action="sandbox-check" data-runtime="${item.id}" data-set="${set.id}" ${blocked ? 'disabled' : ''}>${set.prepStatus === 'ready' ? 'Проверить снова' : 'Повторить проверку'}</button><span class="helper">Свежая тестовая песочница · без реального исполнения</span></div>`}<details class="check-details" data-detail-key="prep-${set.id}"><summary>Как проходила проверка</summary><p class="helper">Форма рецепта проверяется первым этапом автоматически. Это не полный Bash parser. Успех демо не подтверждает безопасность кода или работу модели.</p><label class="field"><span>Результат следующей симуляции</span><select id="demo-outcome" data-action="prep-outcome"><option value="success" ${state.prepDemoOutcome === 'success' ? 'selected' : ''}>Успех</option><option value="failure" ${state.prepDemoOutcome === 'failure' ? 'selected' : ''}>Ошибка / stderr / exit 1</option><option value="timeout" ${state.prepDemoOutcome === 'timeout' ? 'selected' : ''}>Таймаут</option></select></label><button id="syntax-check" class="button small" type="button" data-action="syntax-check" data-runtime="${item.id}" data-set="${set.id}" ${running ? 'disabled' : ''}>Проверить только форму</button>${set.validationMessage ? `<p class="${set.syntaxValidRevision === set.revision ? 'success-note' : 'error-note'}" role="status">${esc(set.validationMessage)}</p>` : ''}${set.prepSteps?.length ? `<ol class="step-results" aria-label="Шаги подготовки">${set.prepSteps.map((step, index) => `<li><strong>${index + 1}. ${esc(step.status)}</strong><code>${esc(step.text)}</code>${step.exit !== null ? `<small>exit ${step.exit}</small>` : ''}</li>`).join('')}</ol>` : ''}${set.prepLog ? `<pre class="prep-log" aria-label="Демонстрационный вывод подготовки">${esc(set.prepLog)}</pre>` : ''}</details></section>`;
  }
  function instructionSummary(set) {
    const value = set.instructions || (set.recognition === 'unknown' ? 'Состав неизвестен' : 'Не заданы');
    return esc(value.length > 100 ? `${value.slice(0, 100)}…` : value);
  }
  function configPanel(item = detailRuntime()) {
    const editing = item.sets.find((set) => set.id === state.editingSetId);
    const recipe = item.sets.find((set) => set.id === state.editingRecipeSetId);
    const prep = item.sets.find((set) => set.id === state.prepSetId);
    return `<section class="panel panel-pad" id="sets-panel"><div class="config-head"><div><span class="eyebrow">Личная библиотека · ${names[item.id]}</span><h3>Наборы для задачи</h3><p>Подготовленные наборы доступны в окружении. Активным становится только выбранный.</p></div><button class="button small" data-action="add-set" data-runtime="${item.id}" type="button">＋ Добавить набор</button></div>${importPanel()}<div class="set-list">${item.sets.map((set) => `<div class="set-row compact-set"><div><strong>${esc(set.name)} ${item.defaultSetId === set.id ? '<span class="pill neutral">Основной</span>' : ''}</strong><small>${sourceLabel(set)}</small><div data-testid="set-status-${set.id}">${setStatus(set)}</div><p class="harness-preview">${instructionSummary(set)}</p></div><div class="inline-actions"><button class="button small" type="button" data-action="select-set" data-runtime="${item.id}" data-set="${set.id}" ${available(item) && readySet(set) ? '' : 'disabled'}>Использовать в задаче</button><button class="button small" type="button" data-action="edit-set" data-runtime="${item.id}" data-set="${set.id}">Подробнее</button><button class="button small" type="button" data-action="default-set" data-runtime="${item.id}" data-set="${set.id}" ${readySet(set) ? '' : 'disabled'}>Основной</button></div></div>`).join('')}</div>${editing ? bundleEditor(editing, item) : ''}${recipe ? recipeEditor(recipe, item) : ''}${prep ? prepPanel(prep, item) : ''}</section>`;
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
    const choices = readySets(target).map((set) => `<option value="${set.id}" ${target.id === agent?.id && set.id === item.setId ? 'selected' : ''}>${esc(set.name)}</option>`);
    if (target?.id === agent?.id && current && !readySet(current)) choices.push(`<option value="${current.id}" selected disabled>${esc(current.name)} · требуется подготовка</option>`);
    return choices.join('');
  }
  function profileEditor() {
    const item = profile(state.editingProfileId);
    if (!item) return '<div class="panel panel-pad empty">Выберите профиль или создайте новый.</div>';
    const agent = runtime(item.runtimeId);
    const options = state.runtimes.filter((r) => available(r) && readySets(r).length);
    return `<div class="panel"><div class="profile-hero"><span class="eyebrow">Сохранённое сочетание</span><h2>${esc(item.name)}</h2><span class="pill ${usableProfile(item) ? 'good' : 'bad'}">${usableProfile(item) ? 'Готов · макет' : 'Нужна настройка'}</span></div><div class="profile-body"><form class="profile-form" id="profile-editor" data-profile="${item.id}"><label class="field"><span>Название профиля</span><input name="profileName" value="${esc(item.name)}" maxlength="50"></label><div class="field-grid"><label class="field"><span>Среда</span><select name="profileRuntime" data-action="profile-runtime" ${options.length ? '' : 'disabled'}>${options.map((r) => `<option value="${r.id}" ${r.id === item.runtimeId ? 'selected' : ''}>${names[r.id]}</option>`).join('')}${agent && !available(agent) ? `<option value="${agent.id}" selected disabled>${names[agent.id]} · недоступна</option>` : ''}</select></label><label class="field"><span>Набор навыков</span><select name="profileSet" id="profile-set" ${options.length ? '' : 'disabled'}>${profileSetOptions(item, agent, options)}</select></label></div><p class="helper">В профиле хранится активный набор задачи; навыки применяются по необходимости.</p>${item.setRevision !== agent?.sets.find((set) => set.id === item.setId)?.revision ? `<p class="error-note" role="status">Набор изменён — проверьте его заново и сохраните профиль.</p>` : ''}${state.profileFormError ? `<p class="error-note" role="alert">${esc(state.profileFormError)}</p>` : ''}<div class="inline-actions"><button class="button primary" type="submit" ${options.length ? '' : 'disabled'}>Сохранить профиль</button><button class="button" type="button" data-action="default-profile" data-profile="${item.id}" ${usableProfile(item) ? '' : 'disabled'}>${state.defaultProfileId === item.id ? '★ Основной профиль' : 'Сделать основным'}</button><button class="button" type="button" data-action="activate-profile" data-profile="${item.id}" ${usableProfile(item) ? '' : 'disabled'}>Применить к задаче</button>${state.pendingCreatedProfileId === item.id ? '<button class="button danger" type="button" data-action="cancel-profile">Отмена</button>' : ''}</div></form></div></div>`;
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
    const drafts = [...$app.querySelectorAll('#set-editor, #recipe-editor, #import-recipe-form, #profile-editor')].map((form) => ({
      id: form.id, recordId: form.dataset.set || form.dataset.profile,
      values: Object.fromEntries([...form.querySelectorAll('input, select, textarea')].map((field) => [field.name, field.value])),
      checks: Object.fromEntries([...form.querySelectorAll('input[type="checkbox"]')].map((field) => [field.name, field.checked])),
    }));
    const openDetails = new Set([...$app.querySelectorAll('details[data-detail-key][open]')].map((node) => node.dataset.detailKey));
    repairSelection();
    $app.innerHTML = mode === 'gallery' ? gallery() : mode === 'a' ? conceptA() : mode === 'b' ? conceptB() : conceptC();
    [...$app.querySelectorAll('details[data-detail-key]')].forEach((node) => { if (openDetails.has(node.dataset.detailKey)) node.open = true; });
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
      state.detailRuntimeId = item.id; state.importFlow = blankImport(); state.editingSetId = null; state.editingRecipeSetId = null; state.recipeDraft = null; state.prepSetId = null; render();
      document.getElementById('source-ref')?.focus();
    } else if (action === 'close-import') {
      state.importFlow = null; state.recipeDraft = null; render();
      [...$app.querySelectorAll('[data-action="add-set"]')].find((node) => node.dataset.runtime === state.detailRuntimeId)?.focus();
    } else if (action === 'import-route') {
      const flow = state.importFlow;
      if (!flow) return;
      if (button.dataset.route === 'manual') {
        flow.route = 'manual'; flow.stage = 'choose'; state.recipeDraft = { steps: [], workdir: '/workspace', timeout: 60, stopOnError: true };
      } else { flow.route = 'source'; flow.stage = 'choose'; state.recipeDraft = null; }
      flow.error = ''; render();
    } else if (action === 'native-intent') {
      const flow = state.importFlow;
      if (!flow) return;
      flow.sourceText = document.getElementById('source-ref')?.value || flow.sourceText;
      flow.nativePlugin = !flow.nativePlugin; render();
    } else if (action === 'catalog-pick') {
      state.importFlow.route = 'catalog'; state.importFlow.catalogId = button.dataset.catalog; state.importFlow.stage = 'preview'; state.importFlow.error = ''; render();
    } else if (action === 'back-import') {
      state.importFlow.stage = 'choose'; if (state.importFlow.route === 'catalog') state.importFlow.route = 'source'; render();
    } else if (action === 'preview-import') {
      previewImport();
    } else if (action === 'import-to-claude') {
      const flow = state.importFlow;
      const current = detailRuntime();
      if (flow?.targetSetId) {
        const existing = current.sets.find((set) => set.id === flow.targetSetId);
        if (existing) {
          current.sets = current.sets.filter((set) => set.id !== existing.id);
          existing.runtimeId = 'claude'; runtime('claude').sets.push(existing);
          if (current.defaultSetId === existing.id) current.defaultSetId = 'defaultset';
          flow.runtimeChanged = true;
        }
      }
      state.detailRuntimeId = 'claude'; confirmImport();
    } else if (action === 'confirm-import' || action === 'confirm-manual') {
      confirmImport();
    } else if (action === 'edit-set') {
      state.detailRuntimeId = item.id; state.editingSetId = button.dataset.set; state.prepSetId = button.dataset.set;
      state.editingRecipeSetId = null; state.recipeDraft = null;
      state.importFlow = null; state.setFormError = ''; render();
      document.querySelector('#set-editor input[name="setName"]')?.focus();
    } else if (action === 'change-source') {
      state.detailRuntimeId = item.id; state.importFlow = blankImport(button.dataset.set); state.editingRecipeSetId = null; state.recipeDraft = null; render();
      document.getElementById('source-ref')?.focus();
    } else if (action === 'edit-recipe') {
      const set = item?.sets.find((entry) => entry.id === button.dataset.set);
      if (!set) return;
      state.detailRuntimeId = item.id; state.editingRecipeSetId = set.id; state.prepSetId = set.id;
      state.recipeDraft = structuredClone(set.recipe); state.setFormError = ''; render();
      document.querySelector('#recipe-editor textarea[data-command-id]')?.focus();
    } else if (action === 'cancel-recipe') {
      state.editingRecipeSetId = null; state.recipeDraft = null; state.setFormError = ''; render();
      [...$app.querySelectorAll('[data-action="edit-recipe"]')].find((node) => node.dataset.set === state.prepSetId)?.focus();
    } else if (action === 'move-to-claude') {
      const set = detailRuntime().sets.find((entry) => entry.id === state.editingSetId);
      const target = runtime('claude');
      if (!set || !target || set.id === 'defaultset') return;
      detailRuntime().sets = detailRuntime().sets.filter((entry) => entry.id !== set.id);
      set.runtimeId = target.id; target.sets.push(set); state.detailRuntimeId = target.id;
      state.editingSetId = set.id; state.prepSetId = set.id; invalidateSet(set); render();
    } else if (action === 'prep-set') {
      state.detailRuntimeId = item.id; state.prepSetId = button.dataset.set; render();
      document.getElementById('prep-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else if (action === 'cancel-set') {
      const canceledSetId = state.editingSetId;
      state.editingSetId = null; state.setFormError = ''; render();
      const focusTarget = [...$app.querySelectorAll('[data-action="edit-set"]')].find((node) => node.dataset.set === canceledSetId);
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
      if (set) startPrep(set, item);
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
      state.sendResult = `${names[state.selectedRuntimeId]} · ${active.name} · ${active.recipe.steps.length} команд(ы) только активного набора. «${state.task.trim().slice(0, 90)}${state.task.trim().length > 90 ? '…' : ''}». Свежая рабочая песочница и отправка показаны только как макет; сеть не использовалась.`;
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
      const name = form.elements.setName.value.trim();
      if (!name) { state.setFormError = 'Укажите понятное название набора.'; render(); return; }
      set.name = name;
      if (set.instructions !== form.elements.instructions.value) set.overlayEdited = true;
      set.instructions = form.elements.instructions.value;
      state.editingSetId = null; state.setFormError = ''; render();
      [...$app.querySelectorAll('[data-action="edit-set"]')].find((node) => node.dataset.set === set.id)?.focus();
    } else if (form.id === 'recipe-editor') {
      event.preventDefault();
      const item = runtime(form.dataset.runtime);
      const set = item?.sets.find((entry) => entry.id === form.dataset.set);
      if (!set) return;
      syncRecipeDraft();
      const recipe = structuredClone(state.recipeDraft);
      const validation = validateRecipe({ ...set, recipe });
      if (validation) { state.setFormError = validation; render(); return; }
      if (JSON.stringify(set.recipe) !== JSON.stringify(recipe)) {
        if (state.prepRun?.setId === set.id) interruptPrep('команды изменены');
        set.recipe = recipe; invalidateSet(set);
      }
      state.editingRecipeSetId = null; state.recipeDraft = null; state.setFormError = ''; state.prepSetId = set.id;
      if (event.submitter?.dataset.mode === 'save') render(); else startPrep(set, item);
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
