import { test, expect } from '@playwright/test';

const base = { id: '11111111-2222-4333-8444-555555555551', name: 'Базовый', currentRevisionId: '11111111-2222-4333-8444-555555555552',
  currentRevision: { id: '11111111-2222-4333-8444-555555555552', instructions: '' } };
const custom = { id: '11111111-2222-4333-8444-555555555553', name: 'Рабочий', currentRevisionId: '11111111-2222-4333-8444-555555555554',
  currentRevision: { id: '11111111-2222-4333-8444-555555555554', instructions: 'Мой текст',
    recipe: { schemaVersion: 1, steps: ['echo ready'], cwd: '/workspace', timeoutMs: 300000 } },
  preparation: { fingerprint: 'fingerprint', eligible: false,
    validation: { id: '11111111-2222-4333-8444-555555555555', status: 'running', cleanupState: 'pending' } } };

test('reloads validation progress, cancels and keeps the default independent', async ({ page }) => {
  let status = 'running'; let cleanupState = 'pending'; let defaultWrites = 0;
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url()); const path = url.pathname;
    const respond = (body: unknown, code = 200) => route.fulfill({ status: code, contentType: 'application/json', body: JSON.stringify(body) });
    if (path === '/api/auth/me') return respond({ id: 'owner', email: 'owner@example.test', name: 'Owner' });
    if (path === '/api/settings/fm') return respond({ configured: false, model: 'model', updatedAt: null });
    if (path === '/api/runtimes') return respond({ runtimes: [{ id: 'claude', label: 'Claude', status: 'available' }] });
    if (path === '/api/runtime-settings') return respond({ runtimes: [{ runtimeId: 'claude', enabled: true, available: true, ready: true, settingsVersion: 1, latestCheck: { id: 'fixture', status: 'succeeded', cleanupState: 'confirmed', checkedAt: null, reason: null, cancellable: false } }] });
    if (path === '/api/tasks') return respond({ tasks: [] });
    if (path === '/api/harnesses') return respond({ preparationConfigured: true,
      preference: { runtimeId: 'claude', harnessId: base.id, version: 1 },
      harnesses: [base, { ...custom, preparation: { ...custom.preparation, validation: { ...custom.preparation.validation, status, cleanupState } } }] });
    if (path === '/api/harness-validations/11111111-2222-4333-8444-555555555555' && route.request().method() === 'GET')
      return respond({ id: custom.preparation.validation.id, kind: 'preparation', status, cleanupState,
        currentStep: 1, exitCode: null, log: ['step one'], logTruncated: false });
    if (path.endsWith('/cancel')) { status = 'cancelled'; cleanupState = 'failed'; return respond({ id: custom.preparation.validation.id, kind: 'preparation', status, cleanupState, currentStep: 1, log: [], logTruncated: false }); }
    if (path.endsWith('/retry-cleanup')) { cleanupState = 'confirmed'; return respond({ id: custom.preparation.validation.id, kind: 'preparation', status, cleanupState, currentStep: 1, log: [], logTruncated: false }); }
    if (path === '/api/runtime-preferences') { defaultWrites++; return respond({}); }
    return respond({ error: 'NOT_FOUND' }, 404);
  });
  await page.goto('/settings');
  const editor = page.getByRole('group', { name: 'Набор Рабочий' });
  await editor.getByText('Дополнительно · команды запуска').click();
  await expect(editor.getByRole('status')).toContainText('выполняется');
  await page.reload();
  const reloaded = page.getByRole('group', { name: 'Набор Рабочий' });
  await reloaded.getByText('Дополнительно · команды запуска').click();
  await expect(reloaded.getByRole('status')).toContainText('выполняется');
  await reloaded.getByRole('button', { name: 'Отменить' }).click();
  await expect(reloaded.getByRole('status')).toContainText('отменена');
  await reloaded.getByRole('button', { name: 'Повторить очистку' }).click();
  await expect(reloaded.getByRole('status')).toContainText('подтверждена');
  expect(defaultWrites).toBe(0);
});

test('requires saving the visible recipe before validation and refreshes eligibility', async ({ page }) => {
  let recipe = custom.currentRevision.recipe;
  let revisionId = custom.currentRevision.id;
  let validationStarted = false;
  let eligible = false;
  let savedStep = '';
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url()); const path = url.pathname;
    const respond = (body: unknown, code = 200) => route.fulfill({ status: code, contentType: 'application/json', body: JSON.stringify(body) });
    if (path === '/api/auth/me') return respond({ id: 'owner', email: 'owner@example.test', name: 'Owner' });
    if (path === '/api/settings/fm') return respond({ configured: false, model: 'model', updatedAt: null });
    if (path === '/api/runtimes') return respond({ runtimes: [{ id: 'claude', label: 'Claude', status: 'available' }] });
    if (path === '/api/runtime-settings') return respond({ runtimes: [{ runtimeId: 'claude', enabled: true, available: true, ready: true, settingsVersion: 1, latestCheck: { id: 'fixture', status: 'succeeded', cleanupState: 'confirmed', checkedAt: null, reason: null, cancellable: false } }] });
    if (path === '/api/harnesses' && route.request().method() === 'GET') return respond({ preparationConfigured: true,
      preference: { runtimeId: 'claude', harnessId: base.id, version: 1 },
      harnesses: [base, { ...custom, currentRevisionId: revisionId, currentRevision: { ...custom.currentRevision, id: revisionId, recipe },
        preparation: { fingerprint: 'fingerprint', eligible, validation: validationStarted ? {
          id: custom.preparation.validation.id, status: 'succeeded', cleanupState: 'confirmed' } : null } }] });
    if (path === `/api/harnesses/${custom.id}/recipe` && route.request().method() === 'PUT') {
      const body = route.request().postDataJSON();
      savedStep = body.recipe.steps[0]; recipe = body.recipe;
      revisionId = '11111111-2222-4333-8444-555555555559';
      return respond({ id: revisionId });
    }
    if (path === `/api/harnesses/${custom.id}/validations` && route.request().method() === 'POST') {
      expect(route.request().postDataJSON().revisionId).toBe(revisionId);
      validationStarted = true;
      return respond({ id: custom.preparation.validation.id, kind: 'preparation', status: 'running', cleanupState: 'pending',
        currentStep: 0, log: [], logTruncated: false }, 202);
    }
    if (path === `/api/harness-validations/${custom.preparation.validation.id}`) {
      eligible = validationStarted;
      return respond({ id: custom.preparation.validation.id, kind: 'preparation', status: 'succeeded', cleanupState: 'confirmed',
        currentStep: 1, exitCode: 0, log: ['ready'], logTruncated: false });
    }
    return respond({ error: 'NOT_FOUND' }, 404);
  });
  await page.goto('/settings');
  const editor = page.getByRole('group', { name: 'Набор Рабочий' });
  await editor.getByText('Дополнительно · команды запуска').click();
  await editor.getByLabel('Команда 1').fill('echo changed  ');
  await expect(editor.getByRole('button', { name: 'Проверить в новой среде' })).toBeDisabled();
  await editor.getByRole('button', { name: 'Сохранить команды' }).click();
  await expect(editor.getByLabel('Команда 1')).toHaveValue('echo changed  ');
  expect(savedStep).toBe('echo changed  ');
  await editor.getByRole('button', { name: 'Проверить в новой среде' }).click();
  await expect(editor.getByRole('status')).toContainText('успешно');
  await expect(editor.getByRole('button', { name: 'По умолчанию' })).toBeEnabled();
});

test('observes late cleanup after cancellation without losing a dirty recipe', async ({ page }) => {
  let cleanupState = 'unknown'; let polls = 0;
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const respond = (body: unknown) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
    if (path === '/api/auth/me') return respond({ id: 'owner', email: 'owner@example.test', name: 'Owner' });
    if (path === '/api/settings/fm') return respond({ configured: false, model: 'model', updatedAt: null });
    if (path === '/api/runtimes') return respond({ runtimes: [{ id: 'claude', label: 'Claude', status: 'available' }] });
    if (path === '/api/runtime-settings') return respond({ runtimes: [{ runtimeId: 'claude', enabled: true, available: true, ready: true, settingsVersion: 1, latestCheck: { id: 'fixture', status: 'succeeded', cleanupState: 'confirmed', checkedAt: null, reason: null, cancellable: false } }] });
    if (path === '/api/tasks') return respond({ tasks: [] });
    if (path === '/api/harnesses') return respond({ preparationConfigured: true,
      preference: { runtimeId: 'claude', harnessId: base.id, version: 1 },
      harnesses: [base, { ...custom, preparation: { ...custom.preparation,
        validation: { id: custom.preparation.validation.id, status: 'cancelled', cleanupState } } }] });
    if (path === `/api/harness-validations/${custom.preparation.validation.id}`) {
      polls++;
      if (polls >= 2) cleanupState = 'confirmed';
      return respond({ id: custom.preparation.validation.id, kind: 'preparation', status: 'cancelled', cleanupState,
        currentStep: 0, log: [], logTruncated: false });
    }
    return respond({ error: 'NOT_FOUND' });
  });
  await page.goto('/settings');
  const editor = page.getByRole('group', { name: 'Набор Рабочий' });
  await editor.getByText('Дополнительно · команды запуска').click();
  await editor.getByLabel('Команда 1').fill('echo unsaved');
  await expect(editor.getByRole('status')).toContainText('подтверждена', { timeout: 10000 });
  await expect(editor.getByLabel('Команда 1')).toHaveValue('echo unsaved');
  expect(polls).toBeGreaterThanOrEqual(2);
});
