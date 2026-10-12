/* Standalone interaction prototype. All state and outcomes are local to this page. */
(() => {
  const concept = new URLSearchParams(location.search).get('concept');
  const mode = ['a', 'b', 'c'].includes(concept) ? concept : 'gallery';
  const storageKey = `cloudru-manus-runtime-prototype-v2-${mode}`;
  const names = { claude: 'Claude Code', codex: 'Codex', opencode: 'OpenCode', hermes: 'Hermes' };
  const $app = document.getElementById('app');
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const id = () => Math.random().toString(36).slice(2, 9);
  const baseSet = (otherName, otherSkills) => [
    { id: 'defaultset', name: 'Базовый', skills: ['Поиск', 'Работа с файлами'], instructions: 'Уточняй цель, работай по шагам и показывай результат.', ready: true },
    { id: id(), name: otherName, skills: otherSkills, instructions: `Следуй сценарию «${otherName}» и кратко объясняй выводы.`, ready: true },
  ];
  const freshState = () => ({
    runtimes: [
      { id: 'claude', enabled: true, check: 'valid', checkOutcome: 'success', defaultSetId: 'defaultset', sets: baseSet('Исследование', ['Поиск', 'Источники', 'Конспект']) },
      { id: 'codex', enabled: true, check: 'valid', checkOutcome: 'success', defaultSetId: 'defaultset', sets: baseSet('Разработка', ['Работа с файлами', 'Тесты', 'Git']) },
      { id: 'opencode', enabled: true, check: 'unchecked', checkOutcome: 'success', defaultSetId: 'defaultset', sets: baseSet('Исследование', ['Поиск', 'Источники']) },
      { id: 'hermes', enabled: false, check: 'error', checkOutcome: 'error', defaultSetId: 'defaultset', sets: baseSet('Автоматизация', ['Работа с файлами', 'Планирование']) },
    ],
    defaultRuntimeId: 'claude', selectedRuntimeId: 'claude', selectedSetId: 'defaultset', override: false, repairNotice: '',
    detailRuntimeId: 'claude', editingSetId: null, pendingCreatedSetId: null, setFormError: '', task: '', sendResult: null,
    profiles: [
      { id: 'p1', name: 'Обычные задачи', runtimeId: 'claude', setId: 'defaultset' },
      { id: 'p2', name: 'Разработка', runtimeId: 'codex', setId: 'defaultset' },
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
  const readySet = (item) => !!item && item.ready && item.skills.length > 0;
  const eligible = () => state.runtimes.filter(available);
  const readySets = (item) => item ? item.sets.filter(readySet) : [];
  const chosenSet = () => selectedRuntime()?.sets.find((item) => item.id === state.selectedSetId);
  const profile = (profileId) => state.profiles.find((item) => item.id === profileId);
  const usableProfile = (item) => {
    const agent = runtime(item?.runtimeId);
    return available(agent) && readySet(agent.sets.find((set) => set.id === item?.setId));
  };
  function persist() {
    const saved = JSON.parse(JSON.stringify({ ...state, toast: '', sendResult: null, setFormError: '', profileFormError: '' }));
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
  function configPanel(item = detailRuntime()) {
    const editing = item.sets.find((set) => set.id === state.editingSetId);
    return `<section class="panel panel-pad" id="sets-panel"><div class="config-head"><div><span class="eyebrow">Библиотека среды</span><h3>Наборы · ${names[item.id]}</h3><p>Все ваши наборы доступны в окружении. Для задачи отдельно выбирается один активный набор.</p></div><button class="button small" data-action="add-set" data-runtime="${item.id}" type="button">＋ Набор</button></div><div class="set-list">${item.sets.map((set) => `<div class="set-row"><div><strong>${esc(set.name)} ${item.defaultSetId === set.id ? '<span class="pill neutral">Основной</span>' : ''}</strong><small>${set.skills.length} навыка · ${readySet(set) ? 'Готов' : 'Требует настройки'}</small><div class="skills-list">${set.skills.map((skill) => `<span class="skill-chip">${esc(skill)}</span>`).join('') || '<span class="helper">Добавьте хотя бы один навык</span>'}</div><p class="harness-preview">Инструкции: ${esc(set.instructions || 'Не заданы')}</p></div><div class="inline-actions"><button class="button small" type="button" data-action="select-set" data-runtime="${item.id}" data-set="${set.id}" ${available(item) && readySet(set) ? '' : 'disabled'}>Выбрать</button><button class="button small" type="button" data-action="edit-set" data-runtime="${item.id}" data-set="${set.id}">Изменить</button><button class="button small" type="button" data-action="default-set" data-runtime="${item.id}" data-set="${set.id}" ${readySet(set) ? '' : 'disabled'}>Основной</button></div></div>`).join('')}</div>${editing ? `<form class="editor" id="set-editor" data-runtime="${item.id}" data-set="${editing.id}"><h3>Редактировать набор</h3><div class="field-grid"><label class="field"><span>Название набора</span><input name="setName" value="${esc(editing.name)}" maxlength="50"></label><label class="field"><span>Навыки через запятую</span><input name="skills" value="${esc(editing.skills.join(', '))}"></label></div><label class="field"><span>Инструкции набора</span><textarea name="instructions" rows="3" placeholder="Например: проверяй источники и кратко объясняй выводы">${esc(editing.instructions || '')}</textarea></label><p class="helper">Указанные навыки доступны после сохранения. Пустой список недопустим.</p>${state.setFormError ? `<p class="error-note" role="alert">${esc(state.setFormError)}</p>` : ''}<div class="inline-actions"><button class="button primary small" type="submit">Сохранить набор</button><button class="button small" type="button" data-action="cancel-set">Отмена</button></div></form>` : ''}</section>`;
  }
  function accessSummary() {
    return `<section class="panel panel-pad"><div class="panel-head"><div><h3>Подключения и инструменты</h3><p>Ключи здесь не вводятся и не показываются</p></div><span class="pill good">Личный кабинет</span></div><div class="set-row"><div><strong>Cloud.ru FM</strong><small>Личный ключ пользователя · сводка подключения</small></div><span class="pill good">Подключён · макет</span></div><div class="set-row"><div><strong>Песочница E2B</strong><small>Настраивается оператором; пользовательский ключ не требуется</small></div><span class="pill neutral">Системная</span></div><div class="set-row"><div><strong>Поиск и чтение веба · TinyFish</strong><small>Внешний инструмент; не зависит от среды или набора навыков</small></div><span class="pill neutral">Демо: не подключён</span></div></section>`;
  }
  function composer() {
    const valid = eligible().filter((item) => readySets(item).length);
    const agent = selectedRuntime();
    const sets = readySets(agent);
    const canSend = available(agent) && readySet(chosenSet()) && state.task.trim().length > 0;
    return `<section class="panel composer" id="task-composer"><span class="eyebrow">Новая задача · демо</span><h2>Что нужно сделать?</h2><p class="small-text muted">Среду и набор можно изменить только для этой задачи.</p>${valid.length ? `<label class="field"><span>Среда исполнения</span><select id="task-runtime" data-action="task-runtime" data-testid="task-runtime">${valid.map((item) => `<option value="${item.id}" ${state.selectedRuntimeId === item.id ? 'selected' : ''}>${names[item.id]}</option>`).join('')}</select></label><label class="field"><span>Набор навыков</span><select id="task-set" data-action="task-set" data-testid="task-set">${sets.map((set) => `<option value="${set.id}" ${state.selectedSetId === set.id ? 'selected' : ''}>${esc(set.name)}</option>`).join('')}</select></label><p class="helper">${state.override ? 'Выбор переопределён для этой задачи.' : 'Выбрано по настройке по умолчанию.'} Для этой задачи включён выбранный набор; агент применяет подходящие навыки.</p>${state.repairNotice ? `<p class="success-note" role="status">${esc(state.repairNotice)}</p>` : ''}` : `<div class="empty" role="status"><strong>Нет готовой среды для задачи</strong>Включите среду, выполните макетную проверку доступа и настройте хотя бы один набор с навыками.</div>`}<label class="field"><span>Задача</span><textarea id="task-text" data-testid="task-text" placeholder="Например: исследуй конкурентов и подготовь краткий отчёт">${esc(state.task)}</textarea></label><button class="button primary" id="send-task" type="button" data-action="send-task" data-testid="send-task" ${canSend ? '' : 'disabled'}>Отправить задачу · макет ↗</button>${state.sendResult ? `<div class="composer-result success-note" role="status"><strong>Макет отправки</strong><br>${esc(state.sendResult)}</div>` : ''}</section>`;
  }
  function conceptA() {
    const body = `<div class="concept-a"><div class="a-intro"><section class="panel accent-card"><span class="eyebrow">Вариант A · быстро и прямо</span><h2>Среда сначала.<br>Задача сразу после.</h2><p>Включите нужные среды, проверьте доступ в симуляции и выберите готовый набор навыков для конкретной задачи.</p></section><div class="kpi-row"><div class="kpi"><b>${state.runtimes.filter((item) => item.enabled).length}</b><small>включены</small></div><div class="kpi"><b>${eligible().length}</b><small>проверены*</small></div><div class="kpi"><b>${state.runtimes.reduce((sum, item) => sum + item.sets.length, 0)}</b><small>наборов</small></div></div></div><p class="helper">* Статусы проверки демонстрационные.</p><div class="split"><div class="left-stack"><div class="section-title"><h2>Среды исполнения</h2><small>Основная среда используется для новой задачи</small></div><div class="runtime-grid">${state.runtimes.map((item) => runtimeCard(item)).join('')}</div>${configPanel()}${accessSummary()}</div><div class="right-stack sticky">${composer()}</div></div></div>`;
    return chrome(body, 'Среды и навыки', 'Вариант A показывает настройки и создание задачи на одной странице.');
  }
  function profileRail() {
    return `<div class="panel profile-rail" aria-label="Сохранённые профили">${state.profiles.map((item) => `<button class="profile-item ${state.editingProfileId === item.id ? 'active' : ''}" type="button" data-action="select-profile" data-profile="${item.id}" data-testid="profile-${item.id}"><strong>${esc(item.name)} ${state.defaultProfileId === item.id ? '★' : ''}</strong><small>${names[item.runtimeId] || 'Нет среды'} · ${esc(runtime(item.runtimeId)?.sets.find((set) => set.id === item.setId)?.name || 'Нет набора')}<br>${usableProfile(item) ? 'Готов к задаче' : 'Требует внимания'}</small></button>`).join('')}<button class="button" type="button" data-action="add-profile">＋ Новый профиль</button></div>`;
  }
  function profileEditor() {
    const item = profile(state.editingProfileId);
    if (!item) return '<div class="panel panel-pad empty">Выберите профиль или создайте новый.</div>';
    const agent = runtime(item.runtimeId);
    const options = state.runtimes.filter((r) => available(r) && readySets(r).length);
    return `<div class="panel"><div class="profile-hero"><span class="eyebrow">Сохранённое сочетание</span><h2>${esc(item.name)}</h2><span class="pill ${usableProfile(item) ? 'good' : 'bad'}">${usableProfile(item) ? 'Готов · макет' : 'Нужна настройка'}</span></div><div class="profile-body"><form class="profile-form" id="profile-editor" data-profile="${item.id}"><label class="field"><span>Название профиля</span><input name="profileName" value="${esc(item.name)}" maxlength="50"></label><div class="field-grid"><label class="field"><span>Среда</span><select name="profileRuntime" data-action="profile-runtime" ${options.length ? '' : 'disabled'}>${options.map((r) => `<option value="${r.id}" ${r.id === item.runtimeId ? 'selected' : ''}>${names[r.id]}</option>`).join('')}${agent && !available(agent) ? `<option value="${agent.id}" selected disabled>${names[agent.id]} · недоступна</option>` : ''}</select></label><label class="field"><span>Набор навыков</span><select name="profileSet" id="profile-set" ${options.length ? '' : 'disabled'}>${readySets(available(agent) ? agent : options[0]).map((set) => `<option value="${set.id}" ${set.id === item.setId ? 'selected' : ''}>${esc(set.name)}</option>`).join('')}</select></label></div><p class="helper">В профиле хранится активный набор задачи; навыки применяются по необходимости.</p>${state.profileFormError ? `<p class="error-note" role="alert">${esc(state.profileFormError)}</p>` : ''}<div class="inline-actions"><button class="button primary" type="submit" ${options.length ? '' : 'disabled'}>Сохранить профиль</button><button class="button" type="button" data-action="default-profile" data-profile="${item.id}" ${usableProfile(item) ? '' : 'disabled'}>${state.defaultProfileId === item.id ? '★ Основной профиль' : 'Сделать основным'}</button><button class="button" type="button" data-action="activate-profile" data-profile="${item.id}" ${usableProfile(item) ? '' : 'disabled'}>Применить к задаче</button>${state.pendingCreatedProfileId === item.id ? '<button class="button danger" type="button" data-action="cancel-profile">Отмена</button>' : ''}</div></form></div></div>`;
  }
  function conceptB() {
    const body = `<div class="concept-b"><section class="panel panel-pad" style="margin-bottom:16px"><div class="panel-head"><div><span class="eyebrow">Вариант B · для повторяемой работы</span><h2>Профиль запоминает среду и набор</h2><p>Один профиль задаёт стартовый выбор. В задаче его всегда можно переопределить.</p></div><span class="pill good">${state.profiles.length} профиля</span></div><div class="profile-layout">${profileRail()}${profileEditor()}</div></section><div class="below-profiles"><div class="left-stack"><section class="panel panel-pad"><div class="panel-head"><div><h2>Доступные среды</h2><p>Профиль требует включённую и проверенную в макете среду</p></div></div><div class="runtime-grid">${state.runtimes.map((item) => runtimeCard(item)).join('')}</div></section>${configPanel()}${accessSummary()}</div><div class="right-stack sticky">${composer()}</div></div></div>`;
    return chrome(body, 'Профили задач', 'Вариант B сохраняет часто используемые пары среды и набора навыков.');
  }
  function matrix() {
    const columns = [...new Set(state.runtimes.flatMap((item) => item.sets.map((set) => set.name)))];
    return `<div class="matrix-wrap"><table class="matrix"><thead><tr><th scope="col">Среда ↓ · Набор →</th>${columns.map((name) => `<th scope="col">${esc(name)}</th>`).join('')}</tr></thead><tbody>${state.runtimes.map((item) => `<tr><td class="row-label"><strong>${names[item.id]}</strong><small>${item.enabled ? (item.check === 'valid' ? 'Готова · макет' : item.check === 'error' ? 'Ошибка доступа · макет' : 'Не проверена') : 'Выключена'}</small></td>${columns.map((name) => { const set = item.sets.find((value) => value.name === name); return !set ? '<td class="no-cell">Нет набора</td>' : available(item) && readySet(set) ? `<td><button type="button" data-action="matrix-select" data-runtime="${item.id}" data-set="${set.id}" class="${state.selectedRuntimeId === item.id && state.selectedSetId === set.id ? 'active' : ''}" aria-label="Выбрать ${names[item.id]}, набор ${esc(set.name)}">✓ Выбрать</button></td>` : `<td class="blocked-cell">${!item.enabled ? 'Среда выключена' : item.check !== 'valid' ? 'Нет проверки' : 'Набор не готов'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div><div class="matrix-legend"><span><i class="legend-dot yes"></i>совместимо и готово</span><span><i class="legend-dot no"></i>нет набора или нужна настройка</span></div>`;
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
        if (available(agent)) form.elements.profileSet.innerHTML = readySets(agent).map((set) => `<option value="${set.id}">${esc(set.name)}</option>`).join('');
      }
      Object.entries(draft.values).forEach(([name, value]) => {
        const field = form.elements[name];
        if (field && [...(field.options || [])].some((option) => option.value === value) || (field && !field.options)) field.value = value;
      });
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
    }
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
      if (!available(item) && state.defaultRuntimeId === item.id) state.defaultRuntimeId = eligible()[0]?.id || null;
      repairSelection(); toast(`${names[item.id]}: ${item.check === 'valid' ? 'доступ подтверждён в симуляции' : 'симуляция ошибки доступа'}. Реальный запрос не выполнялся.`);
    } else if (action === 'default-runtime') {
      if (!available(item) || !readySets(item).length) return;
      state.defaultRuntimeId = item.id;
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
      if (state.pendingCreatedSetId) state.runtimes.forEach((r) => { r.sets = r.sets.filter((set) => set.id !== state.pendingCreatedSetId); });
      const newSet = { id: id(), name: 'Новый набор', skills: ['Поиск'], instructions: '', ready: true };
      item.sets.push(newSet); state.detailRuntimeId = item.id; state.editingSetId = newSet.id; state.pendingCreatedSetId = newSet.id; render();
      document.querySelector('#set-editor input[name="setName"]')?.focus();
    } else if (action === 'edit-set') {
      if (state.pendingCreatedSetId && state.pendingCreatedSetId !== button.dataset.set) {
        state.runtimes.forEach((r) => { r.sets = r.sets.filter((set) => set.id !== state.pendingCreatedSetId); });
        state.pendingCreatedSetId = null;
      }
      state.detailRuntimeId = item.id; state.editingSetId = button.dataset.set; state.setFormError = ''; render();
      document.querySelector('#set-editor input[name="setName"]')?.focus();
    } else if (action === 'cancel-set') {
      const canceledSetId = state.editingSetId;
      const wasNew = state.pendingCreatedSetId === canceledSetId;
      if (state.pendingCreatedSetId === state.editingSetId) detailRuntime().sets = detailRuntime().sets.filter((set) => set.id !== state.editingSetId);
      state.pendingCreatedSetId = null;
      state.editingSetId = null; state.setFormError = ''; render();
      const focusTarget = wasNew ? [...$app.querySelectorAll('[data-action="add-set"]')].find((node) => node.dataset.runtime === state.detailRuntimeId) : [...$app.querySelectorAll('[data-action="edit-set"]')].find((node) => node.dataset.set === canceledSetId);
      focusTarget?.focus();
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
      state.sendResult = `${names[state.selectedRuntimeId]} · ${chosenSet().name} · «${state.task.trim().slice(0, 90)}${state.task.trim().length > 90 ? '…' : ''}». Сеть не использовалась.`;
      render();
    } else if (action === 'select-profile') {
      if (state.pendingCreatedProfileId && state.pendingCreatedProfileId !== button.dataset.profile) {
        state.profiles = state.profiles.filter((p) => p.id !== state.pendingCreatedProfileId);
        state.pendingCreatedProfileId = null;
      }
      state.editingProfileId = button.dataset.profile; state.profileFormError = ''; render();
    } else if (action === 'add-profile') {
      const agent = eligible().find((r) => readySets(r).length);
      const newProfile = { id: id(), name: 'Новый профиль', runtimeId: agent?.id || 'claude', setId: agent?.defaultSetId || 'defaultset' };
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
      const skills = [...new Set(form.elements.skills.value.split(',').map((skill) => skill.trim()).filter(Boolean))];
      if (!name || !skills.length) { state.setFormError = 'Укажите название и хотя бы один навык.'; render(); return; }
      set.name = name; set.skills = skills; set.instructions = form.elements.instructions.value.trim(); set.ready = true;
      state.editingSetId = null; state.pendingCreatedSetId = null; state.setFormError = ''; state.sendResult = null; render();
      [...$app.querySelectorAll('[data-action="edit-set"]')].find((node) => node.dataset.set === set.id)?.focus();
    } else if (form.id === 'profile-editor') {
      event.preventDefault();
      const p = profile(form.dataset.profile);
      const name = form.elements.profileName.value.trim();
      const agent = runtime(form.elements.profileRuntime.value);
      const set = agent?.sets.find((entry) => entry.id === form.elements.profileSet.value);
      if (!name || !available(agent) || !readySet(set)) { state.profileFormError = 'Укажите имя, доступную среду и готовый набор.'; render(); return; }
      const wasActive = state.activeProfileId === p.id;
      p.name = name; p.runtimeId = agent.id; p.setId = set.id;
      if (state.defaultProfileId === p.id) state.defaultRuntimeId = agent.id;
      if (wasActive && !state.override) { state.selectedRuntimeId = agent.id; state.selectedSetId = set.id; }
      state.pendingCreatedProfileId = null; state.profileFormError = ''; toast(`Профиль «${name}» сохранён в макете.`);
    }
  });
  Object.defineProperty(window, '__prototypeState', { get: () => JSON.parse(JSON.stringify(state)), configurable: false });
  render();
})();
