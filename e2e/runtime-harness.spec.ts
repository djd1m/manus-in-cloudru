import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('ручная библиотека, выбор только для задачи и закреплённый снимок после редактирования', async ({ page, context }) => {
  await page.goto('/register');
  await page.getByLabel('Имя').fill('S1 UI');
  await page.getByLabel('Email').fill(`s1-${randomUUID()}@example.test`);
  await page.getByLabel('Пароль').fill('E2eTestPassword!42');
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await expect(page).toHaveURL(/\/tasks$/);

  await page.goto('/settings');
  await page.getByLabel('ID модели').fill('MiniMaxAI/MiniMax-M2.5');
  await page.getByLabel('API-ключ').fill(`demo-test-only-${randomUUID()}`);
  await page.getByRole('button', { name: 'Сохранить настройки' }).click();
  await expect(page.getByText('Ключ сохранён', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Проверить Claude' }).click();
  await expect(page.getByText('Проверена и доступна для задач')).toBeVisible();
  await page.getByLabel('Название').fill('Мой текст');
  await page.getByLabel('Текст инструкций').fill('Создай краткий CSV.');
  const [savedHarness] = await Promise.all([
    page.waitForResponse((response) => response.request().method() === 'POST' && new URL(response.url()).pathname === '/api/harnesses'),
    page.getByRole('button', { name: 'Добавить', exact: true }).click(),
  ]);
  expect(savedHarness.status()).toBe(201);
  const persisted = await (await page.request.get('/api/harnesses')).json();
  expect(persisted.harnesses.some((h: { name: string; currentRevision: { instructions: string } }) =>
    h.name === 'Мой текст' && h.currentRevision.instructions === 'Создай краткий CSV.')).toBe(true);
  await page.reload();
  await expect(page.getByText('Мой текст')).toBeVisible();

  const otherTab = await context.newPage();
  await otherTab.goto('/settings');
  await page.getByRole('button', { name: 'Изменить' }).last().click();
  await otherTab.getByRole('button', { name: 'Изменить' }).last().click();
  await page.getByLabel('Текст инструкций').fill('Черновик первой вкладки');
  await otherTab.getByLabel('Текст инструкций').fill('Правка второй вкладки');
  const [secondTabSave] = await Promise.all([
    otherTab.waitForResponse((response) => response.request().method() === 'PATCH' && new URL(response.url()).pathname.includes('/api/harnesses/')),
    otherTab.getByRole('button', { name: 'Сохранить изменения' }).click(),
  ]);
  expect(secondTabSave.status()).toBe(200);
  const [staleSave] = await Promise.all([
    page.waitForResponse((response) => response.request().method() === 'PATCH' && new URL(response.url()).pathname.includes('/api/harnesses/')),
    page.getByRole('button', { name: 'Сохранить изменения' }).click(),
  ]);
  expect(staleSave.status()).toBe(409);
  await expect(page.getByText('Инструкции изменились в другой вкладке', { exact: false })).toBeVisible();
  await expect(page.getByLabel('Текст инструкций')).toHaveValue('Черновик первой вкладки');
  await expect(page.getByRole('button', { name: 'Сохранить изменения' })).toBeDisabled();
  await page.getByRole('button', { name: 'Загрузить актуальную версию и заменить черновик' }).click();
  await expect(page.getByLabel('Текст инструкций')).toHaveValue('Правка второй вкладки');
  await page.getByLabel('Текст инструкций').fill('Создай краткий CSV.');
  const [restoredSave] = await Promise.all([
    page.waitForResponse((response) => response.request().method() === 'PATCH' && new URL(response.url()).pathname.includes('/api/harnesses/')),
    page.getByRole('button', { name: 'Сохранить изменения' }).click(),
  ]);
  expect(restoredSave.status()).toBe(200);
  await otherTab.close();

  await page.goto('/tasks');
  await page.getByLabel('Что нужно сделать?').fill('Подготовь отчёт');
  await page.getByLabel('Среда и инструкции для задачи').selectOption({ label: 'Claude · Мой текст' });
  const [createdTask] = await Promise.all([
    page.waitForResponse((response) => response.request().method() === 'POST' && new URL(response.url()).pathname === '/api/tasks'),
    page.getByRole('button', { name: 'Запустить' }).click(),
  ]);
  expect(createdTask.status()).toBe(201);
  await expect(page).toHaveURL(/\/tasks\/[0-9a-f-]+$/);
  const taskId = page.url().split('/').at(-1)!;
  const libraryAfterTask = await (await page.request.get('/api/harnesses')).json();
  expect(libraryAfterTask.harnesses.find((h: { id: string; name: string }) => h.id === libraryAfterTask.preference.harnessId)?.name).toBe('Базовый');
  await expect(page.getByText('Создай краткий CSV.')).toBeVisible();
  await expect(page.getByText('Версия среды не закреплена')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Создай краткий CSV.')).toBeVisible();

  await page.goto('/settings');
  await page.getByRole('button', { name: 'Изменить' }).last().click();
  await page.getByLabel('Текст инструкций').fill('Новый текст.');
  await page.getByRole('button', { name: 'Сохранить изменения' }).click();
  await expect(page.getByText('Новый текст.')).toBeVisible();
  await page.goto(`/tasks/${taskId}`);
  await expect(page.getByText('Создай краткий CSV.')).toBeVisible();
  await expect(page.getByText('Новый текст.')).toHaveCount(0);

  await expect.poll(async () => (await (await page.request.get('http://127.0.0.1:4211/__e2e/pending')).json()).count).toBe(1);
  const release = await page.request.post('http://127.0.0.1:4211/__e2e/release');
  expect((await release.json()).released).toBe(1);
  await expect(page.getByRole('link', { name: /Скачать result.md/ })).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: /Скачать result.md/ }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('result.md');
});

test('сбой загрузки библиотеки и устаревшая ревизия сохраняют набранную задачу', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Имя').fill('S1 retry');
  await page.getByLabel('Email').fill(`s1-retry-${randomUUID()}@example.test`);
  await page.getByLabel('Пароль').fill('E2eTestPassword!42');
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await page.goto('/settings');
  await page.getByLabel('ID модели').fill('MiniMaxAI/MiniMax-M2.5');
  await page.getByLabel('API-ключ').fill(`demo-test-only-${randomUUID()}`);
  await page.getByRole('button', { name: 'Сохранить настройки' }).click();
  await page.getByRole('button', { name: 'Проверить Claude' }).click();
  await expect(page.getByText('Проверена и доступна для задач')).toBeVisible();
  await page.getByLabel('Название').fill('Мой выбор');
  await page.getByLabel('Текст инструкций').fill('Первая версия');
  const [created] = await Promise.all([
    page.waitForResponse((response) => response.request().method() === 'POST' && new URL(response.url()).pathname === '/api/harnesses'),
    page.getByRole('button', { name: 'Добавить', exact: true }).click(),
  ]);
  expect(created.status()).toBe(201);
  const harness = await created.json();

  await page.route('**/api/harnesses', (route) => route.fulfill({ status: 503, body: '{"error":"UNAVAILABLE"}', contentType: 'application/json' }));
  await page.route('**/api/runtimes', (route) => route.fulfill({ status: 503, body: '{"error":"UNAVAILABLE"}', contentType: 'application/json' }));
  await page.reload();
  await expect(page.getByText('Claude · статус неизвестен')).toBeVisible();
  await page.getByLabel('Название').fill('Черновик после сбоя');
  await page.getByLabel('Текст инструкций').fill('Текст не должен пропасть');
  await expect(page.getByRole('button', { name: 'Повторить загрузку настроек среды' })).toBeVisible();
  await page.unroute('**/api/harnesses');
  await page.unroute('**/api/runtimes');
  await page.getByRole('button', { name: 'Повторить загрузку настроек среды' }).click();
  await expect(page.getByText('Мой выбор')).toBeVisible();
  await expect(page.getByLabel('Название')).toHaveValue('Черновик после сбоя');
  await expect(page.getByLabel('Текст инструкций')).toHaveValue('Текст не должен пропасть');

  await page.route('**/api/harnesses', (route) => route.fulfill({ status: 503, body: '{"error":"UNAVAILABLE"}', contentType: 'application/json' }));
  await page.goto('/tasks');
  await page.getByLabel('Что нужно сделать?').fill('Сохрани этот текст задачи');
  await expect(page.getByRole('button', { name: 'Повторить загрузку среды' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Запустить' })).toBeDisabled();
  await page.unroute('**/api/harnesses');
  await page.getByRole('button', { name: 'Повторить загрузку среды' }).click();
  await page.getByLabel('Среда и инструкции для задачи').selectOption({ label: 'Claude · Мой выбор' });
  const changed = await page.request.patch(`/api/harnesses/${harness.id}`, { data: {
    name: 'Мой выбор', instructions: 'Вторая версия', expectedRevisionId: harness.currentRevisionId, expectedName: 'Мой выбор',
  } });
  expect(changed.status()).toBe(200);
  const [staleTask] = await Promise.all([
    page.waitForResponse((response) => response.request().method() === 'POST' && new URL(response.url()).pathname === '/api/tasks'),
    page.getByRole('button', { name: 'Запустить' }).click(),
  ]);
  expect(staleTask.status()).toBe(409);
  await expect(page.getByText('Выбор среды устарел', { exact: false })).toBeVisible();
  await expect(page.getByLabel('Что нужно сделать?')).toHaveValue('Сохрани этот текст задачи');
  await expect(page.getByRole('button', { name: 'Запустить' })).toBeDisabled();
  await page.getByLabel('Среда и инструкции для задачи').selectOption({ label: 'Claude · Мой выбор' });
  await page.getByRole('button', { name: 'Запустить' }).click();
  await expect(page).toHaveURL(/\/tasks\/[0-9a-f-]+$/);
  await expect(page.getByText('Вторая версия')).toBeVisible();
  await expect.poll(async () => (await (await page.request.get('http://127.0.0.1:4211/__e2e/pending')).json()).count).toBe(1);
  const release = await page.request.post('http://127.0.0.1:4211/__e2e/release');
  expect((await release.json()).released).toBe(1);
});
