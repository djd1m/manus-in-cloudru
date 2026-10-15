import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

test.skip(process.env.S4D_HERMES_LOCAL !== '1', 'Run the isolated API backed Hermes browser gate');

test('Hermes check, defaults, source, recipe recovery, disable/re-enable, download and cancellation use real API routes', async ({ page }) => {
  const taskIds: string[] = []; const checkIds: string[] = [];
  const task = async (text: string, selection?: { runtimeId: 'hermes'; harnessRevisionId: string; preferenceVersion: number }) => {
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
    await page.getByLabel('Email').fill(`s4d-qa-${randomUUID()}@example.test`);
    await page.getByLabel('Пароль').fill('E2eTestPassword!42');
    await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
    await expect(page).toHaveURL(/\/tasks$/);
    await page.goto('/settings');
    await page.getByLabel('ID модели').fill('MiniMaxAI/MiniMax-M2.5');
    await page.getByLabel('API-ключ').fill('synthetic-s4d-local-credential');
    await page.getByRole('button', { name: 'Сохранить настройки' }).click();
    await expect(page.getByText('Ключ сохранён', { exact: true })).toBeVisible();
    await page.getByLabel('Настраиваемая среда').selectOption('hermes');
    const card = page.getByLabel('Личная среда Hermes');
    await expect(card).toContainText('Среда отключена');
    await card.getByRole('button', { name: 'Включить' }).click();
    const checkResponse = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/runtime-validations');
    await card.getByRole('button', { name: 'Проверить Hermes' }).click();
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
    const manualResponse = await page.request.post('/api/harnesses', { data: { name: 'S4c manual', instructions: 'S4D_MANUAL' } });
    expect(manualResponse.status()).toBe(201);
    const manual = await manualResponse.json();
    const perRuntime = await page.request.put('/api/runtime-preferences', { data: { runtimeId: 'hermes', harnessId: manual.id,
      expectedVersion: before.preference.version, makeGlobal: false } });
    expect(perRuntime.status()).toBe(200);
    expect((await perRuntime.json()).runtimeId).toBe('claude');
    expect((await (await page.request.get('/api/harnesses')).json()).preference.harnessId).toBe(claudeDefault);
    const current = await (await page.request.get('/api/harnesses')).json();
    const global = await page.request.put('/api/runtime-preferences', { data: { runtimeId: 'hermes', harnessId: null,
      expectedVersion: current.preference.version, makeGlobal: true } });
    expect(global.status()).toBe(200);
    expect(await global.json()).toMatchObject({ runtimeId: 'hermes', harnessId: manual.id });
    await page.reload();
    await page.getByLabel('Настраиваемая среда').selectOption('hermes');
    await expect(page.getByLabel('Личная среда Hermes')).toContainText('Проверена и доступна для задач');
    const manualId = await task('S4D_MANUAL');
    const manualDone = await settled(manualId, 'completed');
    expect(manualDone.executionSnapshot).toMatchObject({ schemaVersion: 7, runtimeId: 'hermes',
      material: { harnessRevisionId: manual.currentRevisionId } });
    const manualIndex = manualDone.artifacts.findIndex((item: { path: string }) => item.path === 'hermes-manual.txt');
    expect(manualIndex).toBeGreaterThanOrEqual(0);
    expect(await (await page.request.get(`/api/tasks/${manualId}/artifacts/${manualIndex}`)).body()).toEqual(Buffer.from('s4d-hermes-manual-ok'));

    await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
    const dialog = page.getByRole('dialog', { name: 'Добавить набор' });
    await dialog.getByLabel('Файл SKILL.md или ZIP').setInputFiles({ name: 'SKILL.md', mimeType: 'text/markdown',
      buffer: Buffer.from('---\nname: s4d-selected\ndescription: selected skill\n---\n# S4D_SELECTED\nUse the selected reference and save /artifacts/hermes-source.txt.\n') });
    await expect(dialog.getByText('Можно выбрать для задачи', { exact: false })).toBeVisible();
    await dialog.getByLabel('Название набора').fill('S4c selected');
    await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    const list = await (await page.request.get('/api/harnesses')).json();
    const selected = list.harnesses.find((item: { name: string }) => item.name === 'S4c selected');
    expect(selected?.currentRevision?.id).toBeTruthy();
    await page.goto(`/tasks?runtimeId=hermes&harnessRevisionId=${selected.currentRevision.id}`);
    await expect(page.getByLabel('Среда и инструкции для задачи')).toHaveValue(`hermes:${selected.currentRevision.id}`);
    await page.getByLabel('Что нужно сделать?').fill('S4D_SOURCE');
    const created = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/tasks');
    await page.getByRole('button', { name: 'Запустить' }).click();
    const sourceResponse = await created;
    expect(sourceResponse.status()).toBe(201);
    const sourceId = (await sourceResponse.json()).taskId as string; taskIds.push(sourceId);
    const sourceDone = await settled(sourceId, 'completed');
    expect(sourceDone.executionSnapshot.material.harnessRevisionId).toBe(selected.currentRevision.id);
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Скачать hermes-source.txt' }).click();
    expect(await readFile(await (await download).path())).toEqual(Buffer.from('s4d-hermes-source-ok'));

    const recipeResponse = await page.request.post('/api/harnesses', { data: { name: 'S4d recipe', instructions: 'S4D_RECIPE' } });
    expect(recipeResponse.status()).toBe(201);
    const recipeHarness = await recipeResponse.json();
    await page.goto('/settings');
    await page.getByLabel('Настраиваемая среда').selectOption('hermes');
    const editor = page.getByRole('group', { name: 'Набор S4d recipe' });
    await editor.getByText('Дополнительно · команды запуска · Hermes').click();
    await editor.getByLabel('Команда 1').fill('exit 17 # S4D_PREP_FAIL');
    await editor.getByRole('button', { name: 'Сохранить команды' }).click();
    await expect(editor.getByRole('button', { name: 'Проверить в новой среде' })).toBeEnabled();
    await editor.getByRole('button', { name: 'Проверить в новой среде' }).click();
    await expect(editor.getByRole('status')).toContainText('ошибка');
    await expect(editor.getByRole('status')).toContainText('подтверждена');
    await page.reload();
    await page.getByLabel('Настраиваемая среда').selectOption('hermes');
    const recovered = page.getByRole('group', { name: 'Набор S4d recipe' });
    await recovered.getByText('Дополнительно · команды запуска · Hermes').click();
    await expect(recovered.getByRole('status')).toContainText('ошибка');
    await recovered.getByLabel('Команда 1').fill('export TEST_VALUE=fixture');
    await recovered.getByRole('button', { name: 'Сохранить команды' }).click();
    await expect(recovered.getByRole('button', { name: 'Проверить в новой среде' })).toBeEnabled();
    await recovered.getByRole('button', { name: 'Проверить в новой среде' }).click();
    await expect(recovered.getByRole('status')).toContainText('успешно');
    await expect(recovered.getByRole('status')).toContainText('подтверждена');
    await page.reload();
    await page.getByLabel('Настраиваемая среда').selectOption('hermes');
    const readyRecipe = page.getByRole('group', { name: 'Набор S4d recipe' });
    await readyRecipe.getByText('Дополнительно · команды запуска · Hermes').click();
    await expect(readyRecipe.getByRole('status')).toContainText('успешно');
    const recipeRevision = (await (await page.request.get('/api/harnesses')).json()).harnesses
      .find((item: { id: string }) => item.id === recipeHarness.id).currentRevision;
    const recipeId = await task('S4D_RECIPE', { runtimeId: 'hermes', harnessRevisionId: recipeRevision.id,
      preferenceVersion: (await (await page.request.get('/api/harnesses')).json()).preference.version });
    const recipeDone = await settled(recipeId, 'completed');
    expect(recipeDone.executionSnapshot.material).toMatchObject({ harnessRevisionId: recipeRevision.id, recipe: { steps: ['export TEST_VALUE=fixture'] } });
    const recipeIndex = recipeDone.artifacts.findIndex((item: { path: string }) => item.path === 'hermes-recipe.txt');
    expect(recipeIndex).toBeGreaterThanOrEqual(0);
    expect(await (await page.request.get(`/api/tasks/${recipeId}/artifacts/${recipeIndex}`)).body()).toEqual(Buffer.from('s4d-hermes-recipe-ok'));
    const heldId = await task('S4D_HOLD');
    await expect.poll(async () => (await (await page.request.get('http://127.0.0.1:4211/__e2e/pending')).json()).count).toBeGreaterThan(0);
    expect((await page.request.post(`/api/tasks/${heldId}/interrupt`)).status()).toBe(200);
    await settled(heldId, 'interrupted');
    await page.goto('/settings');
    await page.getByLabel('Настраиваемая среда').selectOption('hermes');
    const controls = page.getByLabel('Личная среда Hermes');
    await controls.getByRole('button', { name: 'Отключить' }).click();
    await expect(controls).toContainText('Среда отключена');
    expect((await (await page.request.get('/api/runtime-settings')).json()).runtimes.find((item: { runtimeId: string }) => item.runtimeId === 'hermes').ready).toBe(false);
    const enableResponse = page.waitForResponse((response) => response.request().method() === 'PATCH'
      && new URL(response.url()).pathname === '/api/runtime-settings/hermes');
    await controls.getByRole('button', { name: 'Включить' }).click();
    expect((await enableResponse).ok()).toBe(true);
    await expect(controls.getByRole('button', { name: 'Отключить' })).toBeVisible();
    await expect.poll(async () => {
      const runtime = (await (await page.request.get('/api/runtime-settings')).json()).runtimes
        .find((item: { runtimeId: string }) => item.runtimeId === 'hermes');
      return { enabled: runtime.enabled, ready: runtime.ready };
    }).toEqual({ enabled: true, ready: false });
    const recheckResponse = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/runtime-validations');
    await controls.getByRole('button', { name: 'Проверить Hermes' }).click();
    const recheck = await recheckResponse;
    expect(recheck.status()).toBe(202);
    const recheckId = (await recheck.json()).id as string; checkIds.push(recheckId);
    await expect.poll(async () => {
      const result = await (await page.request.get(`/api/runtime-validations/${recheckId}`)).json();
      return `${result.status}:${result.cleanupState}`;
    }).toBe('succeeded:confirmed');
    expect((await (await page.request.get('/api/runtime-settings')).json()).runtimes.find((item: { runtimeId: string }) => item.runtimeId === 'hermes').ready).toBe(true);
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

test('stale Hermes check explains recheck and keeps the task draft and explicit runtime', async ({ page }) => {
  let taskId: string | null = null;
  try {
    await page.goto('/register');
    await page.getByLabel('Имя').fill('S4c stale QA');
    await page.getByLabel('Email').fill(`s4d-stale-${randomUUID()}@example.test`);
    await page.getByLabel('Пароль').fill('E2eTestPassword!42');
    await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
    await expect(page).toHaveURL(/\/tasks$/);
    await page.goto('/settings');
    await page.getByLabel('ID модели').fill('MiniMaxAI/MiniMax-M2.5');
    await page.getByLabel('API-ключ').fill('synthetic-s4d-before-change');
    await page.getByRole('button', { name: 'Сохранить настройки' }).click();
    await expect(page.getByText('Ключ сохранён', { exact: true })).toBeVisible();
    await page.getByLabel('Настраиваемая среда').selectOption('hermes');
    const card = page.getByLabel('Личная среда Hermes');
    await card.getByRole('button', { name: 'Включить' }).click();
    const firstCheck = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/runtime-validations');
    await card.getByRole('button', { name: 'Проверить Hermes' }).click();
    const firstCheckResponse = await firstCheck;
    expect(firstCheckResponse.status()).toBe(202);
    const firstCheckId = (await firstCheckResponse.json()).id as string;
    await expect.poll(async () => {
      const result = await (await page.request.get(`/api/runtime-validations/${firstCheckId}`)).json();
      return `${result.status}:${result.cleanupState}`;
    }).toBe('succeeded:confirmed');
    await expect(card.getByText('Проверена и доступна для задач')).toBeVisible();

    const manualResponse = await page.request.post('/api/harnesses', { data: { name: 'S4c stale manual', instructions: 'S4D_STALE_DRAFT' } });
    expect(manualResponse.status()).toBe(201);
    const manual = await manualResponse.json();
    await page.goto('/tasks');
    const picker = page.getByLabel('Среда и инструкции для задачи');
    await expect(picker).toBeVisible();
    await picker.selectOption(`hermes:${manual.currentRevisionId}`);
    await page.getByLabel('Что нужно сделать?').fill('S4D_STALE_DRAFT');
    const before = await (await page.request.get('http://127.0.0.1:4211/__e2e/s3-stats')).json();

    const settingsPage = await page.context().newPage();
    try {
      await settingsPage.goto('/settings');
      await expect(settingsPage.getByLabel('ID модели')).toHaveValue('MiniMaxAI/MiniMax-M2.5');
      await settingsPage.getByLabel('API-ключ').fill('synthetic-s4d-after-change');
      await settingsPage.getByRole('button', { name: 'Сохранить настройки' }).click();
      await expect(settingsPage.getByText('Ключ сохранён', { exact: true })).toBeVisible();
      await expect.poll(async () => {
        const state = await (await page.request.get('/api/runtime-settings')).json();
        return state.runtimes.find((item: { runtimeId: string }) => item.runtimeId === 'hermes')?.ready;
      }).toBe(false);

      await page.bringToFront();
      await expect(page.getByLabel('Что нужно сделать?')).toHaveValue('S4D_STALE_DRAFT');
      await expect(picker).toHaveValue(`hermes:${manual.currentRevisionId}`);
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
      await expect(page.getByLabel('Что нужно сделать?')).toHaveValue('S4D_STALE_DRAFT');
      expect(taskPosts).toHaveLength(0);
      const afterBlocked = await (await page.request.get('http://127.0.0.1:4211/__e2e/s3-stats')).json();
      expect(afterBlocked.agentRuns).toBe(before.agentRuns);

      await settingsPage.bringToFront();
      await settingsPage.getByLabel('Настраиваемая среда').selectOption('hermes');
      const staleCard = settingsPage.getByLabel('Личная среда Hermes');
      await expect(staleCard).toContainText('Запустите личную проверку после изменения FM или среды');
      const nextCheck = settingsPage.waitForResponse((response) => response.request().method() === 'POST'
        && new URL(response.url()).pathname === '/api/runtime-validations');
      await staleCard.getByRole('button', { name: 'Проверить Hermes' }).click();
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
      await expect(picker).toHaveValue(`hermes:${manual.currentRevisionId}`);
      await expect(page.getByLabel('Что нужно сделать?')).toHaveValue('S4D_STALE_DRAFT');
      const created = page.waitForResponse((response) => response.request().method() === 'POST'
        && new URL(response.url()).pathname === '/api/tasks');
      await page.getByRole('button', { name: 'Запустить' }).click();
      const response = await created;
      expect(response.status()).toBe(201);
      taskId = (await response.json()).taskId as string;
      await expect.poll(async () => (await (await page.request.get(`/api/tasks/${taskId}`)).json()).task.status).toBe('completed');
      const completed = (await (await page.request.get(`/api/tasks/${taskId}`)).json()).task;
      expect(completed.executionSnapshot).toMatchObject({ runtimeId: 'hermes', material: { harnessRevisionId: manual.currentRevisionId } });
    } finally { await settingsPage.close(); }
  } finally {
    if (taskId) {
      await expect.poll(async () => (await (await page.request.get(`/api/tasks/${taskId}`)).json()).task.cleanupState).toBe('confirmed');
      expect((await page.request.delete(`/api/tasks/${taskId}`)).status()).toBe(204);
    }
  }
});

test('failed latest Hermes check revokes readiness without falling back to Claude', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Имя').fill('S4d failed check QA');
  await page.getByLabel('Email').fill(`s4d-failed-${randomUUID()}@example.test`);
  await page.getByLabel('Пароль').fill('E2eTestPassword!42');
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await expect(page).toHaveURL(/\/tasks$/);
  await page.goto('/settings');
  await page.getByLabel('ID модели').fill('MiniMaxAI/MiniMax-M2.5');
  await page.getByLabel('API-ключ').fill('synthetic-s4d-failed-check');
  await page.getByRole('button', { name: 'Сохранить настройки' }).click();
  await expect(page.getByText('Ключ сохранён', { exact: true })).toBeVisible();
  await page.getByLabel('Настраиваемая среда').selectOption('hermes');
  const card = page.getByLabel('Личная среда Hermes');
  await card.getByRole('button', { name: 'Включить' }).click();
  const checked = async () => {
    const response = page.waitForResponse((item) => item.request().method() === 'POST'
      && new URL(item.url()).pathname === '/api/runtime-validations');
    await card.getByRole('button', { name: 'Проверить Hermes' }).click();
    const admitted = await response;
    expect(admitted.status()).toBe(202);
    return (await admitted.json()).id as string;
  };
  const first = await checked();
  await expect.poll(async () => {
    const result = await (await page.request.get(`/api/runtime-validations/${first}`)).json();
    return `${result.status}:${result.cleanupState}`;
  }).toBe('succeeded:confirmed');
  await expect(card.getByText('Проверена и доступна для задач')).toBeVisible();
  expect((await page.request.post('http://127.0.0.1:4211/__e2e/fail-next-hermes-check')).status()).toBe(200);
  const failed = await checked();
  await expect.poll(async () => {
    const result = await (await page.request.get(`/api/runtime-validations/${failed}`)).json();
    return `${result.status}:${result.cleanupState}`;
  }).toBe('failed:confirmed');
  await expect.poll(async () => (await (await page.request.get('/api/runtime-settings')).json()).runtimes
    .find((item: { runtimeId: string }) => item.runtimeId === 'hermes')?.ready).toBe(false);
  const library = await (await page.request.get('/api/harnesses')).json();
  const selection = { runtimeId: 'hermes', harnessRevisionId: library.harnesses[0].currentRevision.id,
    preferenceVersion: library.preference.version };
  const rejected = await page.request.post('/api/tasks', { data: { text: 'S4D_NO_FALLBACK', template: null, ...selection } });
  expect(rejected.status()).toBe(409);
  expect((await rejected.json()).error).toBe('RUNTIME_UNAVAILABLE');
});
