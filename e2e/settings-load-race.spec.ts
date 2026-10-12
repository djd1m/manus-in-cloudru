import { expect, test } from '@playwright/test';

test('a delayed older settings response cannot erase an entered FM key or model', async ({ page }) => {
  let settingsGets = 0;
  let releaseOlder!: () => void;
  let reachedSecond!: () => void;
  const older = new Promise<void>((resolve) => { releaseOlder = resolve; });
  const second = new Promise<void>((resolve) => { reachedSecond = resolve; });
  let saved: { model: string; apiKey?: string } | undefined;
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const respond = (body: unknown) => route.fulfill({ contentType: 'application/json', body: JSON.stringify(body) });
    if (path === '/api/auth/me') return respond({ id: 'owner', email: 'owner@example.test', name: 'Owner' });
    if (path === '/api/settings/fm' && route.request().method() === 'GET') {
      settingsGets++;
      if (settingsGets === 1) { await older; return respond({ configured: false, model: 'obsolete-model', updatedAt: null }); }
      reachedSecond();
      return respond({ configured: false, model: 'current-model', updatedAt: null });
    }
    if (path === '/api/settings/fm' && route.request().method() === 'PUT') {
      saved = route.request().postDataJSON();
      return respond({ configured: true, model: saved?.model, updatedAt: new Date().toISOString() });
    }
    if (path === '/api/runtimes') return respond({ runtimes: [{ id: 'claude', label: 'Claude', status: 'available' }] });
    if (path === '/api/runtime-settings') return respond({ runtimes: [{ runtimeId: 'claude', enabled: true, available: true, ready: true, settingsVersion: 1, latestCheck: { id: 'fixture', status: 'succeeded', cleanupState: 'confirmed', checkedAt: null, reason: null, cancellable: false } }] });
    if (path === '/api/tasks') return respond({ tasks: [] });
    if (path === '/api/harnesses') return respond({ preparationConfigured: false,
      preference: { runtimeId: 'claude', harnessId: 'base', version: 1 }, harnesses: [] });
    return respond({ error: 'NOT_FOUND' });
  });
  try {
    await page.goto('/settings');
    await second;
    await expect(page.getByLabel('ID модели')).toHaveValue('current-model');
    await page.getByLabel('ID модели').fill('entered-model');
    await page.getByLabel('API-ключ').fill('synthetic-key');
    const staleResponse = page.waitForResponse((response) => response.url().endsWith('/api/settings/fm')
      && response.request().method() === 'GET' && response.status() === 200);
    releaseOlder();
    await staleResponse;
    await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    await expect(page.getByLabel('ID модели')).toHaveValue('entered-model');
    await expect(page.getByLabel('API-ключ')).toHaveValue('synthetic-key');
    await page.getByRole('button', { name: 'Сохранить настройки' }).click();
    await expect(page.getByText('Ключ сохранён', { exact: true })).toBeVisible();
    expect(saved).toEqual({ model: 'entered-model', apiKey: 'synthetic-key' });
  } finally { releaseOlder(); }
});
