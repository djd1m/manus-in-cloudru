import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const testPassword = 'E2eTestPassword!42';

async function register(page: Page, email: string, name: string) {
  await page.goto('/register');
  await page.getByLabel('Имя').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Пароль').fill(testPassword);
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await expect(page).toHaveURL(/\/tasks$/);
  await expect(page.getByRole('heading', { name: 'С чего начнём?' })).toBeVisible();
}

test('registration, FM key lifecycle, task stream, result, artifact, logout and login', async ({ page, request }) => {
  const email = `workspace-${randomUUID()}@example.test`;
  const key = `e2e-cloudru-key-${randomUUID()}`;
  await register(page, email, 'Тестовый пользователь');

  await page.getByLabel('Что нужно сделать?').fill('Подготовь краткий отчёт');
  await expect(page.getByRole('button', { name: 'Запустить' })).toBeDisabled();
  await expect(page.getByText('Нет проверенной личной среды.', { exact: false })).toBeVisible();
  const before = await page.request.get('/api/tasks');
  expect((await before.json()).tasks).toHaveLength(0);

  await page.goto('/settings');
  await expect(page.getByText('Ключ не задан')).toBeVisible();
  await page.getByLabel('ID модели').fill('MiniMaxAI/MiniMax-M3');
  await page.getByLabel('API-ключ').fill(key);
  await page.getByRole('button', { name: 'Сохранить настройки' }).click();
  await expect(page.getByText('Ключ сохранён', { exact: true })).toBeVisible();
  await expect(page.getByLabel('API-ключ')).toHaveValue('');
  await page.reload();
  await expect(page.getByText('Ключ сохранён', { exact: true })).toBeVisible();
  await expect(page.getByLabel('API-ключ')).toHaveValue('');
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(key);
  const metadata = await page.request.get('/api/settings/fm');
  expect(await metadata.text()).not.toContain(key);

  await page.getByLabel('ID модели').fill('MiniMaxAI/MiniMax-M3.1');
  await page.getByRole('button', { name: 'Сохранить настройки' }).click();
  await expect(page.getByText('Ключ сохранён', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('ID модели')).toHaveValue('MiniMaxAI/MiniMax-M3.1');
  await page.getByLabel('ID модели').fill('MiniMaxAI/MiniMax-M2.5');
  await page.getByRole('button', { name: 'Сохранить настройки' }).click();
  await page.getByRole('button', { name: 'Проверить Claude' }).click();
  await expect(page.getByText('Проверена и доступна для задач')).toBeVisible();

  await page.goto('/tasks');
  await page.getByLabel('Что нужно сделать?').fill('Подготовь краткий отчёт');
  await page.getByRole('button', { name: 'Запустить' }).click();
  await expect(page).toHaveURL(/\/tasks\/[0-9a-f-]+$/);
  const taskId = page.url().split('/').pop()!;
  await expect(page.getByText('Артефакты')).toHaveCount(0);
  await expect.poll(async () => (await (await page.request.get('http://127.0.0.1:4211/__e2e/pending')).json()).count).toBe(1);
  const release = await page.request.post('http://127.0.0.1:4211/__e2e/release');
  expect((await release.json()).released).toBe(1);
  await expect(page.getByText('Демо-результат для задачи', { exact: false })).toBeVisible();
  await expect(page.getByRole('link', { name: /Скачать result.md/ })).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: /Скачать result.md/ }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('result.md');
  expect(await readFile(await download.path(), 'utf8')).toContain('Демо-результат');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'docs/evidence/workspace-desktop.png', fullPage: true });

  await page.goto('/settings');
  await page.getByRole('button', { name: 'Удалить ключ' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Удалить' }).click();
  await expect(page.getByText('Ключ не задан')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Ключ не задан')).toBeVisible();
  await page.goto('/tasks');
  await page.getByLabel('Что нужно сделать?').fill('Ещё одна задача');
  await expect(page.getByRole('button', { name: 'Запустить' })).toBeDisabled();
  const after = await page.request.get('/api/tasks');
  expect((await after.json()).tasks).toHaveLength(1);

  await page.getByRole('button', { name: 'Выйти' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole('link', { name: 'Зарегистрироваться' }).click();
  await page.getByLabel('Имя').fill('Второй пользователь');
  await page.getByLabel('Email').fill(`second-${randomUUID()}@example.test`);
  await page.getByLabel('Пароль').fill(testPassword);
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await expect(page.getByText('История появится после первой задачи.')).toBeVisible();
  await expect(page.getByText('Подготовь краткий отчёт')).toHaveCount(0);
  await page.goto(`/tasks/${taskId}`);
  await expect(page.getByText('Нет доступа к этой задаче')).toBeVisible();
  await page.getByRole('button', { name: 'Выйти' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Пароль').fill(testPassword);
  await page.getByRole('button', { name: 'Войти' }).click();
  await expect(page.getByRole('link', { name: `Открыть задачу: Подготовь краткий отчёт` })).toBeVisible();
  await page.goto(`/tasks/${taskId}`);
  await expect(page.getByText('Демо-результат для задачи', { exact: false })).toBeVisible();
});

test('another user cannot read a task or artifact', async ({ browser }) => {
  const owner = await browser.newContext();
  const other = await browser.newContext();
  try {
    const ownerPage = await owner.newPage();
    await register(ownerPage, `owner-${randomUUID()}@example.test`, 'Владелец');
    await ownerPage.goto('/settings');
    await ownerPage.getByLabel('API-ключ').fill(`key-${randomUUID()}`);
    await ownerPage.getByRole('button', { name: 'Сохранить настройки' }).click();
    await expect(ownerPage.getByText('Ключ сохранён', { exact: true })).toBeVisible();
    await ownerPage.getByRole('button', { name: 'Проверить Claude' }).click();
    await expect(ownerPage.getByText('Проверена и доступна для задач')).toBeVisible();
    await ownerPage.goto('/tasks');
    await ownerPage.getByLabel('Что нужно сделать?').fill('Личный отчёт');
    await ownerPage.getByRole('button', { name: 'Запустить' }).click();
    await expect(ownerPage).toHaveURL(/\/tasks\/[0-9a-f-]+$/);
    const taskId = ownerPage.url().split('/').pop()!;
    await expect.poll(async () => (await (await ownerPage.request.get('http://127.0.0.1:4211/__e2e/pending')).json()).count).toBe(1);
    const release = await ownerPage.request.post('http://127.0.0.1:4211/__e2e/release');
    expect((await release.json()).released).toBe(1);
    await expect(ownerPage.getByRole('link', { name: /Скачать/ })).toBeVisible();

    const otherPage = await other.newPage();
    await register(otherPage, `other-${randomUUID()}@example.test`, 'Другой пользователь');
    expect((await other.request.get(`http://localhost:3212/api/tasks/${taskId}`)).status()).toBe(403);
    expect((await other.request.get(`http://localhost:3212/api/tasks/${taskId}/artifacts/0`)).status()).toBe(403);
    await otherPage.goto(`/tasks/${taskId}`);
    await expect(otherPage.getByText('Нет доступа к этой задаче')).toBeVisible();
  } finally {
    await owner.close();
    await other.close();
  }
});

test('mobile navigation and API error state remain usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await register(page, `mobile-${randomUUID()}@example.test`, 'Мобильный пользователь');
  await expect(page.getByRole('button', { name: 'Открыть меню' })).toBeVisible();
  await page.getByRole('button', { name: 'Открыть меню' }).click();
  await page.getByRole('link', { name: 'Личный кабинет' }).click();
  await expect(page.getByRole('heading', { name: 'Настройки' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'docs/evidence/workspace-mobile.png', fullPage: true });
  await page.route('**/api/settings/fm', async (route) => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'Сервис временно недоступен' }) }));
  await page.reload();
  await expect(page.getByText('Сервис временно недоступен')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Повторить', exact: true })).toBeVisible();
  await page.unrouteAll();
  await page.getByRole('button', { name: 'Повторить', exact: true }).click();
  await expect(page.getByLabel('ID модели')).toBeVisible();
});
