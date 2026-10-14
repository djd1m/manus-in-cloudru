import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import yazl from 'yazl';

async function nativeArchive() {
  const writer = new yazl.ZipFile();
  writer.addBuffer(Buffer.from('# Native fixture'), 'SKILL.md');
  writer.addBuffer(Buffer.from('echo ready'), 'scripts/run.sh');
  writer.end();
  const chunks: Buffer[] = [];
  for await (const chunk of writer.outputStream) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

test.skip(process.env.S4B_CODEX_LOCAL !== '1', 'Run npm run test:e2e:codex against the isolated API fixture');

test('Codex personal check, source, recipe, defaults, override, failure, cancel and reload use real API routes', async ({ page }) => {
  const email = `s4b-qa-${randomUUID()}@example.test`;
  const taskIds: string[] = []; const checkIds: string[] = [];
  const task = async (text: string, selection?: { runtimeId: 'codex'; harnessRevisionId: string; preferenceVersion: number }) => {
    const response = await page.request.post('/api/tasks', { data: { text, template: null, ...selection } });
    expect(response.status()).toBe(201);
    const id = (await response.json()).taskId as string;
    taskIds.push(id);
    return id;
  };
  const settled = async (id: string, status: 'completed' | 'failed' | 'interrupted') => {
    await expect.poll(async () => {
      const body = await (await page.request.get(`/api/tasks/${id}`)).json();
      return `${body.task.status}:${body.task.cleanupState}`;
    }).toBe(`${status}:confirmed`);
    return (await (await page.request.get(`/api/tasks/${id}`)).json()).task;
  };
  const artifact = async (id: string, done: { artifacts: Array<{ path: string }> }, name: string, expected: string) => {
    const index = done.artifacts.findIndex((item) => item.path === name);
    expect(index).toBeGreaterThanOrEqual(0);
    const response = await page.request.get(`/api/tasks/${id}/artifacts/${index}`);
    expect(response.status()).toBe(200);
    expect(await response.body()).toEqual(Buffer.from(expected));
  };
  try {
    await page.goto('/register');
    await page.getByLabel('Имя').fill('S4b QA');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Пароль').fill('E2eTestPassword!42');
    await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
    await expect(page).toHaveURL(/\/tasks$/);
    await page.goto('/settings');
    await page.getByLabel('ID модели').fill('MiniMaxAI/MiniMax-M2.5');
    await page.getByLabel('API-ключ').fill('synthetic-s4b-local-credential');
    await page.getByRole('button', { name: 'Сохранить настройки' }).click();
    await expect(page.getByText('Ключ сохранён', { exact: true })).toBeVisible();
    await page.getByLabel('Настраиваемая среда').selectOption('codex');
    const card = page.getByLabel('Личная среда Codex');
    await card.getByRole('button', { name: 'Включить' }).click();
    const checkResponse = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/runtime-validations');
    await card.getByRole('button', { name: 'Проверить Codex' }).click();
    const admitted = await checkResponse;
    expect(admitted.status()).toBe(202);
    const checkId = (await admitted.json()).id as string;
    checkIds.push(checkId);
    await expect(card.getByText('Проверена и доступна для задач')).toBeVisible();
    await expect.poll(async () => {
      const result = await (await page.request.get(`/api/runtime-validations/${checkId}`)).json();
      return `${result.status}:${result.cleanupState}`;
    }).toBe('succeeded:confirmed');
    await page.getByLabel('Настраиваемая среда').selectOption('claude');
    const claudeResponse = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/runtime-validations');
    await page.getByRole('button', { name: 'Проверить Claude' }).click();
    const claudeAdmitted = await claudeResponse;
    expect(claudeAdmitted.status()).toBe(202);
    const claudeCheckId = (await claudeAdmitted.json()).id as string;
    checkIds.push(claudeCheckId);
    await expect.poll(async () => {
      const result = await (await page.request.get(`/api/runtime-validations/${claudeCheckId}`)).json();
      return `${result.status}:${result.cleanupState}`;
    }).toBe('succeeded:confirmed');
    const beforeDefaults = await (await page.request.get('/api/harnesses')).json();
    const claudeDefault = beforeDefaults.preference.harnessId as string;
    const manualResponse = await page.request.post('/api/harnesses', { data: { name: 'S4b manual', instructions: 'S4B_MANUAL' } });
    expect(manualResponse.status()).toBe(201);
    const manual = await manualResponse.json();
    const codexDefault = await page.request.put('/api/runtime-preferences', { data: { runtimeId: 'codex', harnessId: manual.id,
      expectedVersion: beforeDefaults.preference.version, makeGlobal: false } });
    expect(codexDefault.status()).toBe(200);
    expect((await codexDefault.json()).runtimeId).toBe('claude');
    const independent = await (await page.request.get('/api/harnesses')).json();
    expect(independent.preference.harnessId).toBe(claudeDefault);
    const global = await page.request.put('/api/runtime-preferences', { data: { runtimeId: 'codex', harnessId: null,
      expectedVersion: independent.preference.version, makeGlobal: true } });
    expect(global.status()).toBe(200);
    expect(await global.json()).toMatchObject({ runtimeId: 'codex', harnessId: manual.id });
    await page.reload();
    await page.getByLabel('Настраиваемая среда').selectOption('codex');
    await expect(page.getByLabel('Личная среда Codex')).toContainText('Проверена и доступна для задач');
    const manualTask = await task('S4B_MANUAL');
    const manualDone = await settled(manualTask, 'completed');
    expect(manualDone.executionSnapshot).toMatchObject({ schemaVersion: 5, runtimeId: 'codex', material: { harnessRevisionId: manual.currentRevisionId } });
    await artifact(manualTask, manualDone, 'codex-manual.txt', 's4b-codex-manual-ok');
    await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
    const dialog = page.getByRole('dialog', { name: 'Добавить набор' });
    await dialog.getByLabel('Файл SKILL.md или ZIP').setInputFiles({ name: 'SKILL.md', mimeType: 'text/markdown',
      buffer: Buffer.from('# S4B_CODEX_ONLY\nWrite /artifacts/codex-proof.txt using the selected skill.') });
    await expect(dialog.getByText('Можно выбрать для задачи', { exact: false })).toBeVisible();
    await dialog.getByLabel('Название набора').fill('S4b Codex selected');
    await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    const list = await (await page.request.get('/api/harnesses')).json();
    const selected = list.harnesses.find((item: { name: string }) => item.name === 'S4b Codex selected');
    expect(selected?.currentRevision?.id).toBeTruthy();
    await page.goto('/tasks');
    await page.getByLabel('Что нужно сделать?').fill('S4B_SOURCE: выполни выбранный навык и сохрани результат.');
    await page.getByLabel('Среда и инструкции для задачи').selectOption({ label: 'Codex · S4b Codex selected' });
    const taskResponse = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/tasks');
    await page.getByRole('button', { name: 'Запустить' }).click();
    const created = await taskResponse;
    expect(created.status()).toBe(201);
    const taskId = (await created.json()).taskId as string;
    taskIds.push(taskId);
    await expect.poll(async () => {
      const body = await (await page.request.get(`/api/tasks/${taskId}`)).json();
      expect(body.task.executionSnapshot.schemaVersion).toBe(5);
      expect(body.task.executionSnapshot.runtimeId).toBe('codex');
      expect(body.task.executionSnapshot.material.harnessRevisionId).toBe(selected.currentRevision.id);
      return `${body.task.status}:${body.task.cleanupState}`;
    }).toBe('completed:confirmed');
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Скачать codex-proof.txt' }).click();
    expect(await readFile(await (await download).path())).toEqual(Buffer.from('s4b-codex-selected-source-ok'));
    expect((await (await page.request.get('/api/harnesses')).json()).preference.harnessId).toBe(manual.id);

    const recipeCreated = await page.request.post('/api/harnesses', { data: { name: 'S4b recipe', instructions: 'S4B_RECIPE' } });
    expect(recipeCreated.status()).toBe(201);
    const recipeHarness = await recipeCreated.json();
    const saved = await page.request.put(`/api/harnesses/${recipeHarness.id}/recipe`, { data: {
      expectedRevisionId: recipeHarness.currentRevisionId, expectedName: 'S4b recipe',
      recipe: { schemaVersion: 1, steps: ['export TEST_VALUE=fixture'], cwd: '/workspace', timeoutMs: 300000 },
    } });
    expect(saved.status()).toBe(200);
    const recipeRevision = await saved.json();
    const validationResponse = await page.request.post(`/api/harnesses/${recipeHarness.id}/validations`, { data: {
      revisionId: recipeRevision.id, kind: 'preparation', runtimeId: 'codex',
    } });
    expect(validationResponse.status()).toBe(202);
    const validationId = (await validationResponse.json()).id as string;
    await expect.poll(async () => {
      const result = await (await page.request.get(`/api/harness-validations/${validationId}`)).json();
      return `${result.status}:${result.cleanupState}`;
    }).toBe('succeeded:confirmed');
    await page.goto('/settings');
    await page.getByLabel('Настраиваемая среда').selectOption('codex');
    const recipeCard = page.getByRole('group', { name: 'Набор S4b recipe' });
    await recipeCard.getByText('Дополнительно · команды запуска · Codex').click();
    await expect(recipeCard.getByRole('status')).toContainText('успешно');
    const beforeRecipeDefault = await (await page.request.get('/api/harnesses')).json();
    const changedDefault = await page.request.put('/api/runtime-preferences', { data: { runtimeId: 'codex', harnessId: recipeHarness.id,
      expectedVersion: beforeRecipeDefault.preference.version, makeGlobal: false } });
    expect(changedDefault.status()).toBe(200);
    expect((await (await page.request.get('/api/harnesses')).json()).preference.harnessId).toBe(recipeHarness.id);
    expect((await (await page.request.get('/api/runtime-settings')).json()).runtimes.find((item: { runtimeId: string }) => item.runtimeId === 'claude').defaultHarnessId).toBe(claudeDefault);
    const recipeTask = await task('S4B_RECIPE');
    const recipeDone = await settled(recipeTask, 'completed');
    expect(recipeDone.executionSnapshot.material).toMatchObject({ harnessRevisionId: recipeRevision.id, recipe: { steps: ['export TEST_VALUE=fixture'] } });
    await artifact(recipeTask, recipeDone, 'codex-recipe.txt', 's4b-codex-recipe-ok');
    const removePassiveRecipe = await page.request.put(`/api/harnesses/${recipeHarness.id}/recipe`, { data: {
      expectedRevisionId: recipeRevision.id, expectedName: 'S4b recipe', recipe: null,
    } });
    expect(removePassiveRecipe.status()).toBe(200);
    await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
    const nativeDialog = page.getByRole('dialog', { name: 'Добавить набор' });
    await nativeDialog.getByLabel('Файл SKILL.md или ZIP').setInputFiles({ name: 's4b-native.zip', mimeType: 'application/zip', buffer: await nativeArchive() });
    await expect(nativeDialog.getByText('Требуется подготовка', { exact: false })).toBeVisible();
    await nativeDialog.getByRole('button', { name: 'Сохранить для подготовки' }).click();
    const nativeList = await (await page.request.get('/api/harnesses')).json();
    const nativeHarness = nativeList.harnesses.find((item: { name: string }) => item.name === 's4b-native');
    expect(nativeHarness).toBeTruthy();
    const nativeRecipeResponse = await page.request.put(`/api/harnesses/${nativeHarness.id}/recipe`, { data: {
      expectedRevisionId: nativeHarness.currentRevision.id, expectedName: 's4b-native',
      recipe: { schemaVersion: 1, steps: ['echo ready'], cwd: '/workspace', timeoutMs: 300000 },
    } });
    expect(nativeRecipeResponse.status()).toBe(200);
    const nativeRecipe = await nativeRecipeResponse.json();
    const stagesBeforeNativeValidation = (await (await page.request.get('http://127.0.0.1:4211/__e2e/s3-stats')).json()).codexSkillStages as number;
    const nativeValidationResponse = await page.request.post(`/api/harnesses/${nativeHarness.id}/validations`, { data: {
      revisionId: nativeRecipe.id, kind: 'preparation', runtimeId: 'codex',
    } });
    expect(nativeValidationResponse.status()).toBe(202);
    const nativeValidationId = (await nativeValidationResponse.json()).id as string;
    await expect.poll(async () => {
      const result = await (await page.request.get(`/api/harness-validations/${nativeValidationId}`)).json();
      return `${result.status}:${result.cleanupState}`;
    }).toBe('succeeded:confirmed');
    expect((await (await page.request.get('http://127.0.0.1:4211/__e2e/s3-stats')).json()).codexSkillStages).toBe(stagesBeforeNativeValidation + 1);
    const nativeTask = await task('S4B_NATIVE_SOURCE', { runtimeId: 'codex', harnessRevisionId: nativeRecipe.id,
      preferenceVersion: (await (await page.request.get('/api/harnesses')).json()).preference.version });
    const nativeDone = await settled(nativeTask, 'completed');
    expect(nativeDone.executionSnapshot.material).toMatchObject({ harnessRevisionId: nativeRecipe.id,
      sourceBinding: { selectedSourceEntries: ['SKILL.md'] }, recipe: { steps: ['echo ready'] } });
    await artifact(nativeTask, nativeDone, 'codex-native.txt', 's4b-codex-native-ok');
    expect((await (await page.request.get('http://127.0.0.1:4211/__e2e/s3-stats')).json()).codexSkillStages).toBe(stagesBeforeNativeValidation + 2);
    const nativeDefault = await page.request.put('/api/runtime-preferences', { data: { runtimeId: 'codex', harnessId: nativeHarness.id,
      expectedVersion: (await (await page.request.get('/api/harnesses')).json()).preference.version, makeGlobal: false } });
    expect(nativeDefault.status()).toBe(200);
    const removeRequiredRecipe = await page.request.put(`/api/harnesses/${nativeHarness.id}/recipe`, { data: {
      expectedRevisionId: nativeRecipe.id, expectedName: 's4b-native', recipe: null,
    } });
    expect(removeRequiredRecipe.status()).toBe(409);
    const restoreDefault = await page.request.put('/api/runtime-preferences', { data: { runtimeId: 'codex', harnessId: recipeHarness.id,
      expectedVersion: (await (await page.request.get('/api/harnesses')).json()).preference.version, makeGlobal: false } });
    expect(restoreDefault.status()).toBe(200);

    const shadowCreated = await page.request.post('/api/harnesses', { data: { name: 'S4b shadow', instructions: '' } });
    expect(shadowCreated.status()).toBe(201);
    const shadow = await shadowCreated.json();
    const shadowSaved = await page.request.put(`/api/harnesses/${shadow.id}/recipe`, { data: {
      expectedRevisionId: shadow.currentRevisionId, expectedName: 'S4b shadow',
      recipe: { schemaVersion: 1, steps: ['export PATH=/workspace/bin:$PATH'], cwd: '/workspace', timeoutMs: 300000 },
    } });
    expect(shadowSaved.status()).toBe(200);
    const shadowValidation = await page.request.post(`/api/harnesses/${shadow.id}/validations`, { data: {
      revisionId: (await shadowSaved.json()).id, kind: 'preparation', runtimeId: 'codex',
    } });
    expect(shadowValidation.status()).toBe(202);
    const shadowId = (await shadowValidation.json()).id as string;
    await expect.poll(async () => {
      const result = await (await page.request.get(`/api/harness-validations/${shadowId}`)).json();
      return `${result.status}:${result.cleanupState}`;
    }).toBe('failed:confirmed');
    const noPass = await page.request.put('/api/runtime-preferences', { data: { runtimeId: 'codex', harnessId: shadow.id,
      expectedVersion: (await (await page.request.get('/api/harnesses')).json()).preference.version, makeGlobal: false } });
    expect(noPass.status()).toBe(409);

    const beforeFailure = await (await page.request.get('http://127.0.0.1:4211/__e2e/s3-stats')).json();
    const failedTask = await task('S4B_FAIL');
    const failure = await settled(failedTask, 'failed');
    expect(failure.executionSnapshot.runtimeId).toBe('codex');
    const heldTask = await task('S4B_HOLD');
    await expect.poll(async () => (await (await page.request.get('http://127.0.0.1:4211/__e2e/pending')).json()).count).toBeGreaterThan(0);
    const interrupted = await page.request.post(`/api/tasks/${heldTask}/interrupt`);
    expect(interrupted.status()).toBe(200);
    expect((await settled(heldTask, 'interrupted')).executionSnapshot.runtimeId).toBe('codex');
    const afterFailure = await (await page.request.get('http://127.0.0.1:4211/__e2e/s3-stats')).json();
    expect(afterFailure.claudeAgentRuns).toBe(beforeFailure.claudeAgentRuns);
    expect(afterFailure.codexAgentRuns).toBeGreaterThan(beforeFailure.codexAgentRuns);
    const finalDefaults = await (await page.request.get('/api/harnesses')).json();
    expect(finalDefaults.preference).toMatchObject({ runtimeId: 'codex', harnessId: recipeHarness.id });
  } finally {
    for (const taskId of taskIds) {
      const response = await page.request.get(`/api/tasks/${taskId}`);
      if (response.ok()) {
        const task = (await response.json()).task;
        if (['pending', 'creating_sandbox', 'executing'].includes(task.status)) await page.request.post(`/api/tasks/${taskId}/interrupt`);
        await expect.poll(async () => {
          const current = await (await page.request.get(`/api/tasks/${taskId}`)).json();
          return `${current.task.status}:${current.task.cleanupState}`;
        }).toMatch(/^(completed|failed|interrupted):(confirmed|not_needed)$/);
        expect((await page.request.delete(`/api/tasks/${taskId}`)).status()).toBe(204);
      }
    }
    for (const checkId of checkIds) {
      const check = await page.request.get(`/api/runtime-validations/${checkId}`);
      if (check.ok() && (await check.json()).status === 'pending') await page.request.post(`/api/runtime-validations/${checkId}/cancel`);
      await expect.poll(async () => {
        const current = await (await page.request.get(`/api/runtime-validations/${checkId}`)).json();
        return `${current.status}:${current.cleanupState}`;
      }).toMatch(/^(succeeded|failed|cancelled):(confirmed|not_needed)$/);
    }
    const { cleanupQaAccount } = await import('./personal-runtime-flow.js');
    await cleanupQaAccount(email, true);
  }
});
