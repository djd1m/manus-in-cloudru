import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

test.skip(process.env.S4C_OPENCODE_LOCAL !== '1', 'Run the isolated API backed OpenCode browser gate');

test('OpenCode check, defaults, explicit source/recipe, download, reload and cancellation use real API routes', async ({ page }) => {
  const taskIds: string[] = []; const checkIds: string[] = [];
  const task = async (text: string, selection?: { runtimeId: 'opencode'; harnessRevisionId: string; preferenceVersion: number }) => {
    const response = await page.request.post('/api/tasks', { data: { text, template: null, ...selection } });
    expect(response.status()).toBe(201);
    const id = (await response.json()).taskId as string; taskIds.push(id); return id;
  };
  const settled = async (id: string, status: string) => {
    await expect.poll(async () => {
      const body = await (await page.request.get(`/api/tasks/${id}`)).json();
      return `${body.task.status}:${body.task.cleanupState}`;
    }).toBe(`${status}:confirmed`);
    return (await (await page.request.get(`/api/tasks/${id}`)).json()).task;
  };
  try {
    await page.goto('/register');
    await page.getByLabel('Имя').fill('S4c QA');
    await page.getByLabel('Email').fill(`s4c-qa-${randomUUID()}@example.test`);
    await page.getByLabel('Пароль').fill('E2eTestPassword!42');
    await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
    await expect(page).toHaveURL(/\/tasks$/);
    await page.goto('/settings');
    await page.getByLabel('ID модели').fill('MiniMaxAI/MiniMax-M2.5');
    await page.getByLabel('API-ключ').fill('synthetic-s4c-local-credential');
    await page.getByRole('button', { name: 'Сохранить настройки' }).click();
    await expect(page.getByText('Ключ сохранён', { exact: true })).toBeVisible();
    await page.getByLabel('Настраиваемая среда').selectOption('opencode');
    const card = page.getByLabel('Личная среда OpenCode');
    await expect(card).toContainText('Среда отключена');
    await card.getByRole('button', { name: 'Включить' }).click();
    const checkResponse = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/runtime-validations');
    await card.getByRole('button', { name: 'Проверить OpenCode' }).click();
    const admitted = await checkResponse;
    expect(admitted.status()).toBe(202);
    const checkId = (await admitted.json()).id as string; checkIds.push(checkId);
    await expect.poll(async () => {
      const result = await (await page.request.get(`/api/runtime-validations/${checkId}`)).json();
      return `${result.status}:${result.cleanupState}`;
    }).toBe('succeeded:confirmed');
    await expect(card.getByText('Проверена и доступна для задач')).toBeVisible();
    const before = await (await page.request.get('/api/harnesses')).json();
    const claudeDefault = before.preference.harnessId as string;
    const manualResponse = await page.request.post('/api/harnesses', { data: { name: 'S4c manual', instructions: 'S4C_MANUAL' } });
    expect(manualResponse.status()).toBe(201);
    const manual = await manualResponse.json();
    const perRuntime = await page.request.put('/api/runtime-preferences', { data: { runtimeId: 'opencode', harnessId: manual.id,
      expectedVersion: before.preference.version, makeGlobal: false } });
    expect(perRuntime.status()).toBe(200);
    expect((await perRuntime.json()).runtimeId).toBe('claude');
    expect((await (await page.request.get('/api/harnesses')).json()).preference.harnessId).toBe(claudeDefault);
    const current = await (await page.request.get('/api/harnesses')).json();
    const global = await page.request.put('/api/runtime-preferences', { data: { runtimeId: 'opencode', harnessId: null,
      expectedVersion: current.preference.version, makeGlobal: true } });
    expect(global.status()).toBe(200);
    expect(await global.json()).toMatchObject({ runtimeId: 'opencode', harnessId: manual.id });
    await page.reload();
    await page.getByLabel('Настраиваемая среда').selectOption('opencode');
    await expect(page.getByLabel('Личная среда OpenCode')).toContainText('Проверена и доступна для задач');
    const manualId = await task('S4C_MANUAL');
    const manualDone = await settled(manualId, 'completed');
    expect(manualDone.executionSnapshot).toMatchObject({ schemaVersion: 6, runtimeId: 'opencode', outputTokenBudget: 32000,
      material: { harnessRevisionId: manual.currentRevisionId } });
    const manualIndex = manualDone.artifacts.findIndex((item: { path: string }) => item.path === 'opencode-manual.txt');
    expect(manualIndex).toBeGreaterThanOrEqual(0);
    expect(await (await page.request.get(`/api/tasks/${manualId}/artifacts/${manualIndex}`)).body()).toEqual(Buffer.from('s4c-opencode-manual-ok'));

    await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
    const dialog = page.getByRole('dialog', { name: 'Добавить набор' });
    await dialog.getByLabel('Файл SKILL.md или ZIP').setInputFiles({ name: 'SKILL.md', mimeType: 'text/markdown',
      buffer: Buffer.from('---\nname: s4c-selected\ndescription: selected skill\n---\n# S4C_SELECTED\nUse the selected reference and save /artifacts/opencode-source.txt.\n') });
    await expect(dialog.getByText('Можно выбрать для задачи', { exact: false })).toBeVisible();
    await dialog.getByLabel('Название набора').fill('S4c selected');
    await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    const list = await (await page.request.get('/api/harnesses')).json();
    const selected = list.harnesses.find((item: { name: string }) => item.name === 'S4c selected');
    expect(selected?.currentRevision?.id).toBeTruthy();
    await page.goto(`/tasks?runtimeId=opencode&harnessRevisionId=${selected.currentRevision.id}`);
    await expect(page.getByLabel('Среда и инструкции для задачи')).toHaveValue(`opencode:${selected.currentRevision.id}`);
    await page.getByLabel('Что нужно сделать?').fill('S4C_SOURCE');
    const created = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/tasks');
    await page.getByRole('button', { name: 'Запустить' }).click();
    const sourceResponse = await created;
    expect(sourceResponse.status()).toBe(201);
    const sourceId = (await sourceResponse.json()).taskId as string; taskIds.push(sourceId);
    const sourceDone = await settled(sourceId, 'completed');
    expect(sourceDone.executionSnapshot.material.harnessRevisionId).toBe(selected.currentRevision.id);
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Скачать opencode-source.txt' }).click();
    expect(await readFile(await (await download).path())).toEqual(Buffer.from('s4c-opencode-source-ok'));

    const recipeResponse = await page.request.post('/api/harnesses', { data: { name: 'S4c recipe', instructions: 'S4C_RECIPE' } });
    expect(recipeResponse.status()).toBe(201);
    const recipeHarness = await recipeResponse.json();
    const saved = await page.request.put(`/api/harnesses/${recipeHarness.id}/recipe`, { data: {
      expectedRevisionId: recipeHarness.currentRevisionId, expectedName: 'S4c recipe',
      recipe: { schemaVersion: 1, steps: ['export TEST_VALUE=fixture'], cwd: '/workspace', timeoutMs: 300000 } } });
    expect(saved.status()).toBe(200);
    const recipeRevision = await saved.json();
    const validation = await page.request.post(`/api/harnesses/${recipeHarness.id}/validations`, { data: {
      revisionId: recipeRevision.id, kind: 'preparation', runtimeId: 'opencode' } });
    expect(validation.status()).toBe(202);
    const validationId = (await validation.json()).id as string;
    await expect.poll(async () => {
      const result = await (await page.request.get(`/api/harness-validations/${validationId}`)).json();
      return `${result.status}:${result.cleanupState}`;
    }).toBe('succeeded:confirmed');
    const recipeId = await task('S4C_RECIPE', { runtimeId: 'opencode', harnessRevisionId: recipeRevision.id,
      preferenceVersion: (await (await page.request.get('/api/harnesses')).json()).preference.version });
    const recipeDone = await settled(recipeId, 'completed');
    expect(recipeDone.executionSnapshot.material).toMatchObject({ harnessRevisionId: recipeRevision.id, recipe: { steps: ['export TEST_VALUE=fixture'] } });
    const recipeIndex = recipeDone.artifacts.findIndex((item: { path: string }) => item.path === 'opencode-recipe.txt');
    expect(recipeIndex).toBeGreaterThanOrEqual(0);
    expect(await (await page.request.get(`/api/tasks/${recipeId}/artifacts/${recipeIndex}`)).body()).toEqual(Buffer.from('s4c-opencode-recipe-ok'));
    const heldId = await task('S4C_HOLD');
    await expect.poll(async () => (await (await page.request.get('http://127.0.0.1:4211/__e2e/pending')).json()).count).toBeGreaterThan(0);
    expect((await page.request.post(`/api/tasks/${heldId}/interrupt`)).status()).toBe(200);
    await settled(heldId, 'interrupted');
    expect((await (await page.request.get('/api/runtime-settings')).json()).runtimes.find((item: { runtimeId: string }) => item.runtimeId === 'opencode').ready).toBe(true);
  } finally {
    for (const id of taskIds) {
      const response = await page.request.get(`/api/tasks/${id}`);
      if (!response.ok()) continue;
      const row = (await response.json()).task;
      if (['pending', 'creating_sandbox', 'executing'].includes(row.status)) await page.request.post(`/api/tasks/${id}/interrupt`);
      await expect.poll(async () => (await (await page.request.get(`/api/tasks/${id}`)).json()).task.cleanupState).toMatch(/^(confirmed|not_needed)$/);
      expect((await page.request.delete(`/api/tasks/${id}`)).status()).toBe(204);
    }
    for (const id of checkIds) expect((await page.request.get(`/api/runtime-validations/${id}`)).status()).toBe(200);
  }
});

test('stale OpenCode check explains recheck and keeps the task draft and explicit runtime', async ({ page }) => {
  let taskId: string | null = null;
  try {
    await page.goto('/register');
    await page.getByLabel('Имя').fill('S4c stale QA');
    await page.getByLabel('Email').fill(`s4c-stale-${randomUUID()}@example.test`);
    await page.getByLabel('Пароль').fill('E2eTestPassword!42');
    await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
    await expect(page).toHaveURL(/\/tasks$/);
    await page.goto('/settings');
    await page.getByLabel('ID модели').fill('MiniMaxAI/MiniMax-M2.5');
    await page.getByLabel('API-ключ').fill('synthetic-s4c-before-change');
    await page.getByRole('button', { name: 'Сохранить настройки' }).click();
    await expect(page.getByText('Ключ сохранён', { exact: true })).toBeVisible();
    await page.getByLabel('Настраиваемая среда').selectOption('opencode');
    const card = page.getByLabel('Личная среда OpenCode');
    await card.getByRole('button', { name: 'Включить' }).click();
    const firstCheck = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/runtime-validations');
    await card.getByRole('button', { name: 'Проверить OpenCode' }).click();
    const firstCheckResponse = await firstCheck;
    expect(firstCheckResponse.status()).toBe(202);
    const firstCheckId = (await firstCheckResponse.json()).id as string;
    await expect.poll(async () => {
      const result = await (await page.request.get(`/api/runtime-validations/${firstCheckId}`)).json();
      return `${result.status}:${result.cleanupState}`;
    }).toBe('succeeded:confirmed');
    await expect(card.getByText('Проверена и доступна для задач')).toBeVisible();

    const manualResponse = await page.request.post('/api/harnesses', { data: { name: 'S4c stale manual', instructions: 'S4C_STALE_DRAFT' } });
    expect(manualResponse.status()).toBe(201);
    const manual = await manualResponse.json();
    await page.goto('/tasks');
    const picker = page.getByLabel('Среда и инструкции для задачи');
    await expect(picker).toBeVisible();
    await picker.selectOption(`opencode:${manual.currentRevisionId}`);
    await page.getByLabel('Что нужно сделать?').fill('S4C_STALE_DRAFT');
    const before = await (await page.request.get('http://127.0.0.1:4211/__e2e/s3-stats')).json();

    const settingsPage = await page.context().newPage();
    try {
      await settingsPage.goto('/settings');
      await expect(settingsPage.getByLabel('ID модели')).toHaveValue('MiniMaxAI/MiniMax-M2.5');
      await settingsPage.getByLabel('API-ключ').fill('synthetic-s4c-after-change');
      await settingsPage.getByRole('button', { name: 'Сохранить настройки' }).click();
      await expect(settingsPage.getByText('Ключ сохранён', { exact: true })).toBeVisible();
      await expect.poll(async () => {
        const state = await (await page.request.get('/api/runtime-settings')).json();
        return state.runtimes.find((item: { runtimeId: string }) => item.runtimeId === 'opencode')?.ready;
      }).toBe(false);

      await page.bringToFront();
      await expect(page.getByLabel('Что нужно сделать?')).toHaveValue('S4C_STALE_DRAFT');
      await expect(picker).toHaveValue(`opencode:${manual.currentRevisionId}`);
      const taskPosts: string[] = [];
      page.on('request', (request) => {
        if (request.method() === 'POST' && new URL(request.url()).pathname === '/api/tasks') taskPosts.push(request.url());
      });
      const staleRead = page.waitForResponse((response) => response.request().method() === 'GET'
        && new URL(response.url()).pathname === '/api/runtime-settings');
      await page.getByRole('button', { name: 'Запустить' }).click();
      expect((await staleRead).status()).toBe(200);
      await expect(page.getByRole('alert').filter({ hasText: 'Проверьте выбранную личную среду в настройках.' }))
        .toHaveText('Проверьте выбранную личную среду в настройках.');
      await expect(page.getByRole('button', { name: 'Запустить' })).toBeDisabled();
      await expect(picker).toHaveCount(0);
      await expect(page.getByLabel('Что нужно сделать?')).toHaveValue('S4C_STALE_DRAFT');
      expect(taskPosts).toHaveLength(0);
      const afterBlocked = await (await page.request.get('http://127.0.0.1:4211/__e2e/s3-stats')).json();
      expect(afterBlocked.agentRuns).toBe(before.agentRuns);

      await settingsPage.bringToFront();
      await settingsPage.getByLabel('Настраиваемая среда').selectOption('opencode');
      const staleCard = settingsPage.getByLabel('Личная среда OpenCode');
      await expect(staleCard).toContainText('Запустите личную проверку после изменения FM или среды');
      const nextCheck = settingsPage.waitForResponse((response) => response.request().method() === 'POST'
        && new URL(response.url()).pathname === '/api/runtime-validations');
      await staleCard.getByRole('button', { name: 'Проверить OpenCode' }).click();
      const nextCheckResponse = await nextCheck;
      expect(nextCheckResponse.status()).toBe(202);
      const nextCheckId = (await nextCheckResponse.json()).id as string;
      await expect.poll(async () => {
        const result = await (await settingsPage.request.get(`/api/runtime-validations/${nextCheckId}`)).json();
        return `${result.status}:${result.cleanupState}`;
      }).toBe('succeeded:confirmed');
      await expect(staleCard.getByText('Проверена и доступна для задач')).toBeVisible();
      await page.bringToFront();
      const freshRead = page.waitForResponse((response) => response.request().method() === 'GET'
        && new URL(response.url()).pathname === '/api/runtime-settings');
      await page.evaluate(() => {
        if (document.visibilityState !== 'visible') throw new Error('Task page is not visible');
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect((await freshRead).status()).toBe(200);
      await expect(picker).toHaveValue(`opencode:${manual.currentRevisionId}`);
      await expect(page.getByLabel('Что нужно сделать?')).toHaveValue('S4C_STALE_DRAFT');
      const created = page.waitForResponse((response) => response.request().method() === 'POST'
        && new URL(response.url()).pathname === '/api/tasks');
      await page.getByRole('button', { name: 'Запустить' }).click();
      const response = await created;
      expect(response.status()).toBe(201);
      taskId = (await response.json()).taskId as string;
      await expect.poll(async () => (await (await page.request.get(`/api/tasks/${taskId}`)).json()).task.status).toBe('completed');
      const completed = (await (await page.request.get(`/api/tasks/${taskId}`)).json()).task;
      expect(completed.executionSnapshot).toMatchObject({ runtimeId: 'opencode', material: { harnessRevisionId: manual.currentRevisionId } });
    } finally { await settingsPage.close(); }
  } finally {
    if (taskId) {
      await expect.poll(async () => (await (await page.request.get(`/api/tasks/${taskId}`)).json()).task.cleanupState).toBe('confirmed');
      expect((await page.request.delete(`/api/tasks/${taskId}`)).status()).toBe(204);
    }
  }
});
