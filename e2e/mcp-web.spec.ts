import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

test.skip(process.env.S5A_MCP_E2E !== '1', 'Use the explicit local MCP browser gate');

// Both tests share the fixture API's per-IP task admission limit (10 per 60 seconds).
// Count actual browser requests plus the few direct API refusals/Claude regression calls.
const taskPostStarts: number[] = [];
test.beforeEach(({ page }) => {
  page.on('request', (request) => {
    if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/tasks') taskPostStarts.push(Date.now());
  });
});
let nativeCleanup: (() => Promise<void>) | null = null;
test.afterEach(async () => {
  const cleanup = nativeCleanup;
  nativeCleanup = null;
  if (!cleanup) return;
  // Cleanup has its own finite hook budget, even when the matrix assertion fails.
  test.setTimeout(60_000);
  await cleanup();
});
async function waitForTaskPostSlot() {
  const started = performance.now();
  for (let attempt = 0; attempt < 200; attempt++) {
    const now = Date.now();
    while (taskPostStarts.length && taskPostStarts[0]! <= now - 62_000) taskPostStarts.shift();
    if (taskPostStarts.length < 10) return;
    const remaining = 70_000 - (performance.now() - started);
    if (remaining <= 0) break;
    const untilSlot = taskPostStarts[0]! + 62_000 - now;
    await new Promise<void>((resolve) => setTimeout(resolve, Math.ceil(Math.min(remaining, Math.max(5, untilSlot + 5)))));
  }
  throw new Error(`Task admission slot did not open within 70 seconds (${taskPostStarts.length} recent POSTs)`);
}

test('owned Claude task uses real local MCP, records native events, cites and downloads source, and cancels', async ({ page, browser }) => {
  const email = `s4a-qa-${randomUUID()}@example.test`;
  const taskIds: string[] = [];
  try {
    await page.goto('/register');
    await page.getByLabel('Имя').fill('S5a QA');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Пароль').fill('E2eTestPassword!42');
    await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
    await expect(page).toHaveURL(/\/tasks$/);
    await page.goto('/settings');
    await page.getByLabel('ID модели').fill('MiniMaxAI/MiniMax-M2.5');
    await page.getByLabel('API-ключ').fill('synthetic-s5a-local-fm');
    await page.getByRole('button', { name: 'Сохранить настройки' }).click();
    await page.getByRole('button', { name: 'Проверить Claude' }).click();
    await expect(page.getByText('Проверена и доступна для задач')).toBeVisible();
    const settings = await (await page.request.get('/api/runtime-settings')).json();
    expect(settings.runtimes.find((item: { runtimeId: string }) => item.runtimeId === 'claude').web.available).toBe(true);
    expect(settings.runtimes.find((item: { runtimeId: string }) => item.runtimeId === 'codex').web.available).toBe(true);
    await page.goto('/tasks');
    await expect(page.getByText('Веб-доступ: доступен')).toBeVisible();
    await page.getByLabel('Что нужно сделать?').fill('S5A_WEB_REPORT: найди и процитируй источник.');
    await waitForTaskPostSlot();
    const createdResponse = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/tasks');
    await page.getByRole('button', { name: 'Запустить' }).click();
    const created = await createdResponse;
    expect(created.status()).toBe(201);
    const id = (await created.json()).taskId as string;
    taskIds.push(id);
    await expect.poll(async () => {
      const body = await (await page.request.get(`/api/tasks/${id}`)).json();
      return `${body.task.status}:${body.task.cleanupState}`;
    }).toBe('completed:confirmed');
    const details = await (await page.request.get(`/api/tasks/${id}`)).json();
    expect(details.task.executionSnapshot.web).toMatchObject({ version: 1 });
    const calls = details.events.filter((event: { type: string }) => event.type === 'tool_call');
    const results = details.events.filter((event: { type: string }) => event.type === 'tool_result');
    expect(calls.map((event: { data: { tool: string } }) => event.data.tool)).toEqual(['mcp__manus_web__search', 'mcp__manus_web__fetch_content']);
    expect(results.map((event: { data: { toolUseId: string } }) => event.data.toolUseId)).toEqual(['search-1', 'fetch-1']);
    expect(JSON.stringify(results)).toContain('https://example.com/');
    await expect(page.getByText('Источники:').first()).toBeVisible();
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Скачать web-report.md' }).click();
    expect(await readFile(await (await download).path(), 'utf8')).toContain('https://example.com/');
    await waitForTaskPostSlot();
    taskPostStarts.push(Date.now());
    const fetchOnly = await page.request.post('/api/tasks', { data: { text: 'S5A_WEB_FETCH_ONLY: cite the long page', template: null } });
    expect(fetchOnly.status()).toBe(201);
    const fetchOnlyId = (await fetchOnly.json()).taskId as string;
    taskIds.push(fetchOnlyId);
    await expect.poll(async () => (await (await page.request.get(`/api/tasks/${fetchOnlyId}`)).json()).task.status).toBe('completed');
    const fetchOnlyEvents = (await (await page.request.get(`/api/tasks/${fetchOnlyId}`)).json()).events;
    expect(fetchOnlyEvents.filter((event: { type: string }) => event.type === 'tool_call')
      .map((event: { data: { tool: string } }) => event.data.tool)).toEqual(['mcp__manus_web__fetch_content']);
    expect(fetchOnlyEvents.find((event: { type: string }) => event.type === 'tool_result').data.sources)
      .toContain('https://example.com/');
    await page.goto(`/tasks/${fetchOnlyId}`);
    await expect(page.getByRole('link', { name: 'https://example.com/' }).first()).toBeVisible();
    const other = await browser.newContext();
    const otherPage = await other.newPage();
    const otherEmail = `s4a-qa-${randomUUID()}@example.test`;
    try {
      await otherPage.goto('/register');
      await otherPage.getByLabel('Имя').fill('Other');
      await otherPage.getByLabel('Email').fill(otherEmail);
      await otherPage.getByLabel('Пароль').fill('E2eTestPassword!42');
      await otherPage.getByRole('button', { name: 'Зарегистрироваться' }).click();
      await expect(otherPage).toHaveURL(/\/tasks$/);
      expect((await otherPage.request.get(`/api/tasks/${id}`)).status()).toBe(403);
      expect((await otherPage.request.get(`/api/tasks/${id}/artifacts/0`)).status()).toBe(403);
    } finally { await other.close(); await (await import('./personal-runtime-flow.js')).cleanupQaAccount(otherEmail, true); }
    await waitForTaskPostSlot();
    taskPostStarts.push(Date.now());
    const held = await page.request.post('/api/tasks', { data: { text: 'S5A_WEB_HOLD: cancel after tool calls', template: null } });
    expect(held.status()).toBe(201);
    const heldId = (await held.json()).taskId as string;
    taskIds.push(heldId);
    await expect.poll(async () => (await (await page.request.get(`/api/tasks/${heldId}`)).json()).events
      .filter((event: { type: string }) => event.type === 'tool_result').length).toBe(2);
    expect((await page.request.post(`/api/tasks/${heldId}/interrupt`)).status()).toBe(200);
    await expect.poll(async () => (await (await page.request.get(`/api/tasks/${heldId}`)).json()).task.status).toBe('interrupted');
  } finally {
    for (const id of taskIds) {
      const response = await page.request.get(`/api/tasks/${id}`);
      if (!response.ok()) continue;
      const task = (await response.json()).task;
      if (['pending', 'creating_sandbox', 'executing'].includes(task.status)) await page.request.post(`/api/tasks/${id}/interrupt`);
      await expect.poll(async () => `${(await (await page.request.get(`/api/tasks/${id}`)).json()).task.cleanupState}`).toBe('confirmed');
      await page.request.delete(`/api/tasks/${id}`);
    }
    await (await import('./personal-runtime-flow.js')).cleanupQaAccount(email, true);
  }
});

test('keeps native web availability capture and launch consistent in the local API fixture', async ({ page }) => {
  // The complete UI matrix has more than ten task submissions; the production
  // per-IP admission window makes two bounded pauses unavoidable.
  test.setTimeout(300_000);
  const email = `s4a-qa-${randomUUID()}@example.test`;
  const taskIds: string[] = [];
  const checkIds: string[] = [];
  const runtimes = ['codex', 'opencode', 'hermes'] as const;
  const control = async (enabled: boolean) => {
    const response = await page.request.post('http://127.0.0.1:4211/__e2e/s5b-web-account', { data: { enabled } });
    expect(response.status()).toBe(200);
    return response.json() as Promise<{ enabled: boolean; receipts: number }>;
  };
  const qualification = async (qualified: boolean) => {
    const response = await page.request.post('http://127.0.0.1:4211/__e2e/s5b-hermes-qualification', { data: { qualified } });
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ qualified });
  };
  const submit = async (text: string, selection?: { runtimeId: string; harnessRevisionId: string; preferenceVersion: number }) => {
    await page.goto('/tasks');
    const picker = page.getByLabel('Среда и инструкции для задачи');
    if (selection) {
      const wanted = `${selection.runtimeId}:${selection.harnessRevisionId}`;
      const optionIndex = () => picker.locator('option').evaluateAll((options, value) =>
        options.findIndex((option) => (option as HTMLOptionElement).value === value), wanted);
      await expect.poll(optionIndex).toBeGreaterThan(0);
      await picker.focus();
      await expect(picker).toBeFocused();
      await picker.selectOption(wanted);
      await expect(picker).toHaveValue(wanted);
    } else await expect(picker).toHaveValue('');
    await page.getByLabel('Что нужно сделать?').fill(text);
    await waitForTaskPostSlot();
    const submitted = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/tasks');
    const launch = page.getByRole('button', { name: 'Запустить' });
    await launch.focus();
    await expect(launch).toBeFocused();
    await launch.press('Enter');
    const response = await submitted;
    expect(response.status()).toBe(201);
    const id = (await response.json()).taskId as string;
    taskIds.push(id);
    return id;
  };
  const finished = async (id: string) => {
    await expect.poll(async () => {
      const body = await (await page.request.get(`/api/tasks/${id}`)).json();
      return `${body.task.status}:${body.task.cleanupState}`;
    }).toBe('completed:confirmed');
    return (await (await page.request.get(`/api/tasks/${id}`)).json()) as { task: { executionSnapshot: Record<string, unknown>;
      artifacts: Array<{ path: string }> }; events: Array<{ type: string; data: Record<string, unknown> }> };
  };
  const fmRoute = { completion: null as Promise<void> | null };
  nativeCleanup = async () => {
    if (fmRoute.completion) await fmRoute.completion;
    await page.unroute('**/api/settings/fm');
    await control(true).catch(() => {});
    await qualification(true).catch(() => {});
    for (const id of taskIds) {
      const response = await page.request.get(`/api/tasks/${id}`);
      if (!response.ok()) continue;
      const task = (await response.json()).task;
      if (['pending', 'creating_sandbox', 'executing'].includes(task.status)) await page.request.post(`/api/tasks/${id}/interrupt`);
      await expect.poll(async () => {
        const current = (await (await page.request.get(`/api/tasks/${id}`)).json()).task;
        return `${current.status}:${current.cleanupState}`;
      }).toMatch(/^(completed|failed|interrupted):(confirmed|not_needed)$/);
      await page.request.delete(`/api/tasks/${id}`);
    }
    for (const id of checkIds) {
      const response = await page.request.get(`/api/runtime-validations/${id}`);
      if (response.ok() && (await response.json()).status === 'pending') await page.request.post(`/api/runtime-validations/${id}/cancel`);
      await expect.poll(async () => {
        const current = await (await page.request.get(`/api/runtime-validations/${id}`)).json();
        return `${current.status}:${current.cleanupState}`;
      }).toMatch(/^(succeeded|failed|cancelled):(confirmed|not_needed)$/);
    }
    await (await import('./personal-runtime-flow.js')).cleanupQaAccount(email, true);
  };
  {
    await page.goto('/register');
    await page.getByLabel('Имя').fill('S5b local fixture');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Пароль').fill('E2eTestPassword!42');
    await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
    await expect(page).toHaveURL(/\/tasks$/);
    await page.goto('/settings');
    await page.getByLabel('ID модели').fill('MiniMaxAI/MiniMax-M2.5');
    await page.getByLabel('API-ключ').fill('synthetic-s5b-local-fm');
    await page.getByRole('button', { name: 'Сохранить настройки' }).click();
    const created = await page.request.post('/api/harnesses', { data: { name: 'S5b local selected', instructions: 'Use selected source.' } });
    expect(created.status()).toBe(201);
    const harness = await created.json() as { id: string; currentRevisionId: string };
    const before = await (await page.request.get('/api/harnesses')).json();
    await waitForTaskPostSlot();
    taskPostStarts.push(Date.now());
    const beforeDenied = (await (await page.request.get('/api/tasks')).json()).tasks;
    const receiptsBeforeDenied = (await control(true)).receipts;
    const denied = await page.request.post('/api/tasks', { data: { text: 'S5B_WEB_SEARCH', template: null,
      runtimeId: 'codex', harnessRevisionId: harness.currentRevisionId, preferenceVersion: before.preference.version } });
    expect(denied.status()).toBe(409);
    expect(await denied.json()).toMatchObject({ error: 'RUNTIME_UNAVAILABLE', message: 'Проверьте личную среду codex в настройках' });
    expect((await (await page.request.get('/api/tasks')).json()).tasks).toEqual(beforeDenied);
    expect((await control(true)).receipts).toBe(receiptsBeforeDenied);
    for (const runtimeId of runtimes) {
      await page.getByLabel('Настраиваемая среда').selectOption(runtimeId);
      const card = page.getByLabel(`Личная среда ${runtimeId === 'codex' ? 'Codex' : runtimeId === 'opencode' ? 'OpenCode' : 'Hermes'}`);
      await card.getByRole('button', { name: 'Включить' }).click();
      const check = page.waitForResponse((response) => response.request().method() === 'POST'
        && new URL(response.url()).pathname === '/api/runtime-validations');
      await card.getByRole('button', { name: `Проверить ${runtimeId === 'codex' ? 'Codex' : runtimeId === 'opencode' ? 'OpenCode' : 'Hermes'}` }).click();
      const admitted = await check;
      expect(admitted.status()).toBe(202);
      checkIds.push((await admitted.json()).id as string);
      await expect(card.getByText('Проверена и доступна для задач')).toBeVisible();
    }
    await page.reload();
    const settings = await (await page.request.get('/api/runtime-settings')).json();
    for (const runtimeId of runtimes) expect(settings.runtimes.find((item: { runtimeId: string }) => item.runtimeId === runtimeId).web.available).toBe(true);
    for (const runtimeId of runtimes) {
      const preference = await (await page.request.get('/api/harnesses')).json();
      const changed = await page.request.put('/api/runtime-preferences', { data: { runtimeId, harnessId: harness.id,
        expectedVersion: preference.preference.version, makeGlobal: true } });
      expect(changed.status()).toBe(200);
      const defaultId = await submit('S5B_WEB_SEARCH default');
      const done = await finished(defaultId);
      expect(done.task.executionSnapshot).toMatchObject({ runtimeId, purpose: 'user', web: { version: 1, runtimeId } });
      expect(done.events.filter((event) => event.type === 'tool_result').some((event) =>
        JSON.stringify(event.data).includes('https://example.com/'))).toBe(true);
      const artifactIndex = done.task.artifacts.findIndex((item) => item.path === 'web-report.md');
      expect(artifactIndex).toBeGreaterThanOrEqual(0);
      const artifact = await page.request.get(`/api/tasks/${defaultId}/artifacts/${artifactIndex}`);
      expect(artifact.status()).toBe(200);
      expect(await artifact.text()).toContain('https://example.com/');
      await page.goto(`/tasks/${defaultId}`);
      await expect(page.getByRole('link', { name: 'https://example.com/' }).first()).toBeVisible();
      const current = await (await page.request.get('/api/harnesses')).json();
      const explicitId = await submit('S5B_WEB_SEARCH explicit', { runtimeId,
        harnessRevisionId: harness.currentRevisionId, preferenceVersion: current.preference.version });
      expect((await finished(explicitId)).task.executionSnapshot).toMatchObject({ runtimeId, web: { runtimeId } });
      const heldId = await submit('S5B_WEB_HOLD cancel after callbacks');
      await expect.poll(async () => (await (await page.request.get('http://127.0.0.1:4211/__e2e/pending')).json()).count).toBe(1);
      expect((await page.request.post(`/api/tasks/${heldId}/interrupt`)).status()).toBe(200);
      await expect.poll(async () => (await (await page.request.get(`/api/tasks/${heldId}`)).json()).task.status).toBe('interrupted');
      await expect.poll(async () => (await (await page.request.get(`/api/tasks/${heldId}`)).json()).task.cleanupState).toBe('confirmed');
      const receiptsBeforeError = (await control(true)).receipts;
      const errorId = await submit('S5B_WEB_ERROR');
      const errored = await finished(errorId);
      expect(errored.events.some((event) => event.type === 'tool_result' && event.data.toolError === true)).toBe(true);
      expect((await control(true)).receipts).toBe(receiptsBeforeError);
      await page.goto(`/tasks/${errorId}`);
      await expect(page.getByText('invalid_arguments', { exact: false }).first()).toBeVisible();
      if (runtimeId === 'codex') {
        const beforeStale = (await control(true)).receipts;
        const staleId = await submit('S5B_WEB_STALE captured capability');
        await expect.poll(async () => (await (await page.request.get('http://127.0.0.1:4211/__e2e/pending')).json()).count).toBe(1);
        await control(false);
        expect((await page.request.post('http://127.0.0.1:4211/__e2e/release')).status()).toBe(200);
        const staleTask = await finished(staleId);
        expect(staleTask.task.executionSnapshot).toMatchObject({ web: { runtimeId: 'codex' } });
        expect(staleTask.events.some((event) => event.type === 'tool_result' && event.data.toolError === true)).toBe(true);
        expect((await control(false)).receipts).toBe(beforeStale);
        await control(true);
      }
      await page.goto('/tasks');
      await expect(page.getByText('Веб-доступ: доступен')).toBeVisible();
      await page.getByLabel('Что нужно сделать?').fill('Offline local fixture');
      await control(false);
      await waitForTaskPostSlot();
      const offlineResponse = page.waitForResponse((response) => response.request().method() === 'POST'
        && new URL(response.url()).pathname === '/api/tasks');
      await page.getByRole('button', { name: 'Запустить' }).click();
      const offlineCreated = await offlineResponse;
      expect(offlineCreated.status()).toBe(201);
      const offline = (await offlineCreated.json()).taskId as string;
      taskIds.push(offline);
      expect((await finished(offline)).task.executionSnapshot).not.toHaveProperty('web');
      const unavailable = await (await page.request.get('/api/runtime-settings')).json();
      expect(unavailable.runtimes.find((item: { runtimeId: string }) => item.runtimeId === runtimeId).web.available).toBe(false);
      await page.goto('/tasks');
      await expect(page.getByText('Веб-доступ: Веб-доступ отключён оператором', { exact: true })).toBeVisible();
      await control(true);
    }
    // A current qualified Hermes check becomes stale when the observed client
    // qualification disappears. Recheck through the real personal API to prove
    // the same runtime can then launch an ordinary offline default task.
    const beforeUnqualified = (await (await page.request.get('/api/tasks')).json()).tasks;
    const receiptsBeforeUnqualified = (await control(true)).receipts;
    const statsBeforeUnqualified = await (await page.request.get('http://127.0.0.1:4211/__e2e/s3-stats')).json();
    await qualification(false);
    const unqualified = (await (await page.request.get('/api/runtime-settings')).json()).runtimes
      .find((item: { runtimeId: string }) => item.runtimeId === 'hermes');
    expect(unqualified).toMatchObject({ ready: false,
      web: { available: false, reason: 'Hermes MCP client не подтверждён для наблюдаемой сборки' } });
    expect(JSON.stringify(unqualified)).not.toContain('synthetic-s5b-local-fm');
    await page.goto('/settings');
    await page.getByLabel('Настраиваемая среда').selectOption('hermes');
    await expect(page.getByText('Веб-доступ: Hermes MCP client не подтверждён для наблюдаемой сборки')).toBeVisible();
    await page.goto('/tasks');
    await page.getByLabel('Что нужно сделать?').fill('S5b unqualified Hermes draft');
    await expect(page.getByRole('button', { name: 'Запустить' })).toBeDisabled();
    await expect(page.getByLabel('Что нужно сделать?')).toHaveValue('S5b unqualified Hermes draft');
    await waitForTaskPostSlot();
    taskPostStarts.push(Date.now());
    const refused = await page.request.post('/api/tasks', { data: { text: 'S5b unqualified Hermes refusal', template: null } });
    expect(refused.status()).toBe(409);
    expect(await refused.json()).toMatchObject({ error: 'RUNTIME_UNAVAILABLE',
      message: 'Последняя личная проверка hermes не соответствует текущей среде' });
    expect((await (await page.request.get('/api/tasks')).json()).tasks).toEqual(beforeUnqualified);
    expect((await control(true)).receipts).toBe(receiptsBeforeUnqualified);
    expect(await (await page.request.get('http://127.0.0.1:4211/__e2e/s3-stats')).json()).toEqual(statsBeforeUnqualified);
    await expect(page.getByLabel('Что нужно сделать?')).toHaveValue('S5b unqualified Hermes draft');
    await page.goto('/settings');
    await page.getByLabel('Настраиваемая среда').selectOption('hermes');
    const offlineCheck = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/runtime-validations');
    await page.getByRole('button', { name: 'Проверить Hermes' }).click();
    expect((await offlineCheck).status()).toBe(202);
    checkIds.push((await (await offlineCheck).json()).id as string);
    await expect(page.getByText('Проверена и доступна для задач')).toBeVisible();
    const offlineSettings = (await (await page.request.get('/api/runtime-settings')).json()).runtimes
      .find((item: { runtimeId: string }) => item.runtimeId === 'hermes');
    expect(offlineSettings).toMatchObject({ ready: true,
      web: { available: false, reason: 'Hermes MCP client не подтверждён для наблюдаемой сборки' } });
    await page.goto('/tasks');
    await expect(page.getByText('Веб-доступ: Hermes MCP client не подтверждён для наблюдаемой сборки')).toBeVisible();
    await expect(page.getByLabel('Среда и инструкции для задачи')).toHaveValue('');
    const unqualifiedTaskId = await submit('Offline unqualified Hermes default');
    const unqualifiedTask = await finished(unqualifiedTaskId);
    expect(unqualifiedTask.task.executionSnapshot).toMatchObject({ runtimeId: 'hermes', purpose: 'user' });
    expect(unqualifiedTask.task.executionSnapshot).not.toHaveProperty('web');
    expect(JSON.stringify(unqualifiedTask)).not.toContain('synthetic-s5b-local-fm');
    expect((await control(true)).receipts).toBe(receiptsBeforeUnqualified);
    await qualification(true);
    await page.goto('/settings');
    await page.getByLabel('Настраиваемая среда').selectOption('hermes');
    const restoredCheck = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/runtime-validations');
    await page.getByRole('button', { name: 'Проверить Hermes' }).click();
    expect((await restoredCheck).status()).toBe(202);
    checkIds.push((await (await restoredCheck).json()).id as string);
    await expect(page.getByText('Проверена и доступна для задач')).toBeVisible();
    await page.goto('/tasks');
    await page.getByLabel('Среда и инструкции для задачи').selectOption(`hermes:${harness.currentRevisionId}`);
    await page.getByLabel('Что нужно сделать?').fill('S5b draft survives library refresh');
    const oldLibrary = await (await page.request.get('/api/harnesses')).json();
    expect((await page.request.put('/api/runtime-preferences', { data: { runtimeId: 'hermes', harnessId: harness.id,
      expectedVersion: oldLibrary.preference.version, makeGlobal: true } })).status()).toBe(200);
    await waitForTaskPostSlot();
    const staleSelection = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/tasks');
    await page.getByRole('button', { name: 'Запустить' }).click();
    expect((await staleSelection).status()).toBe(409);
    await expect(page.locator('form#compose').getByRole('alert').filter({ hasText: 'Выбор среды устарел' }))
      .toContainText('Выбор среды устарел');
    await expect(page.getByLabel('Что нужно сделать?')).toHaveValue('S5b draft survives library refresh');
    await expect(page.locator('form#compose').getByText('Выберите актуальные инструкции')).toBeVisible();
    await page.goto('/tasks');
    await page.getByLabel('Что нужно сделать?').fill('S5b draft survives stale readiness');
    const currentReadiness = await page.request.get('/api/runtime-settings');
    expect(currentReadiness.status()).toBe(200);
    expect((await currentReadiness.json()).runtimes.find((item: { runtimeId: string }) => item.runtimeId === 'hermes'))
      .toMatchObject({ ready: true, web: { available: true } });
    await expect(page.getByLabel('Среда и инструкции для задачи')).toHaveValue('');
    const launch = page.getByRole('button', { name: 'Запустить' });
    await expect(launch).toBeEnabled();
    let rejectedTaskPosts = 0;
    page.on('request', (request) => {
      if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/tasks') rejectedTaskPosts++;
    });
    let rotated = false;
    await page.route('**/api/settings/fm', async (route) => {
      if (route.request().method() === 'GET' && !rotated) {
        rotated = true;
        fmRoute.completion = (async () => {
          expect((await page.request.put('/api/settings/fm', { data: {
            apiKey: 'synthetic-s5b-rotated-local-fm', model: 'MiniMaxAI/MiniMax-M2.5' } })).status()).toBe(200);
          await route.continue();
        })();
        await fmRoute.completion;
      } else await route.continue();
    });
    await launch.click({ timeout: 5_000 });
    expect(rotated).toBe(true);
    const completion = fmRoute.completion;
    if (!completion) throw new Error('FM refresh route was not started');
    let completionTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([completion, new Promise<never>((_, reject) => {
        completionTimer = setTimeout(() => reject(new Error('FM refresh route did not complete')), 5_000);
      })]);
    } finally { clearTimeout(completionTimer); }
    await page.unroute('**/api/settings/fm');
    await expect(page.locator('form#compose').getByRole('alert').filter({ hasText: 'Проверьте выбранную личную среду' }))
      .toContainText('Проверьте выбранную личную среду');
    await expect(page.getByLabel('Что нужно сделать?')).toHaveValue('S5b draft survives stale readiness');
    expect(rejectedTaskPosts).toBe(0);
    const stale = await (await page.request.get('/api/runtime-settings')).json();
    const hermes = stale.runtimes.find((item: { runtimeId: string }) => item.runtimeId === 'hermes');
    expect(hermes.ready).toBe(false);
    const disabled = await page.request.patch('/api/runtime-settings/hermes', { data: {
      enabled: false, expectedSettingsVersion: hermes.settingsVersion } });
    expect(disabled.status()).toBe(200);
    const disabledState = await disabled.json() as { settingsVersion: number };
    expect((await page.request.patch('/api/runtime-settings/hermes', { data: {
      enabled: true, expectedSettingsVersion: disabledState.settingsVersion } })).status()).toBe(200);
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(page.getByRole('button', { name: 'Запустить' })).toBeDisabled();
    await expect(page.getByLabel('Что нужно сделать?')).toHaveValue('S5b draft survives stale readiness');
  }
});
