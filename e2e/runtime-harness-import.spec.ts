import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import yazl from 'yazl';

async function zip(files: Array<{ path: string; content: string }>) {
  const writer = new yazl.ZipFile();
  files.forEach(({ path, content }) => writer.addBuffer(Buffer.from(content), path));
  writer.end();
  const chunks: Buffer[] = [];
  for await (const chunk of writer.outputStream) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}
async function register(page: import('@playwright/test').Page) {
  await page.goto('/register');
  await page.getByLabel('Имя').fill('S2 importer');
  await page.getByLabel('Email').fill(`s2-${randomUUID()}@example.test`);
  await page.getByLabel('Пароль').fill('E2eTestPassword!42');
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await expect(page).toHaveURL(/\/tasks$/);
}
test('каталог и SKILL.md сохраняются отдельно от default и доступны в выборе задачи', async ({ page }) => {
  await register(page);
  await page.goto('/settings');
  await page.getByLabel('API-ключ').fill(`synthetic-e2e-${randomUUID()}`);
  await page.getByRole('button', { name: 'Сохранить настройки' }).click();
  await page.getByRole('button', { name: 'Проверить Claude' }).click();
  await expect(page.getByText('Проверена и доступна для задач')).toBeVisible();
  const before = await (await page.request.get('/api/runtime-preferences')).json();
  await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
  const dialog = page.getByRole('dialog', { name: 'Добавить набор' });
  await dialog.getByRole('button', { name: 'Структурированный документ' }).click();
  await expect(dialog.getByText('Файлов: 2.', { exact: false })).toBeVisible();
  await expect(dialog.getByLabel('Название')).toBeFocused();
  await expect(dialog.locator('details')).not.toHaveAttribute('open', '');
  await dialog.getByText('Состав и версия').click();
  await expect(dialog.getByText('SHA-256 содержимого:', { exact: false })).toBeVisible();
  await expect(dialog.getByText('Файлы: SKILL.md', { exact: false })).toBeVisible();
  await dialog.getByText('Состав и версия').focus();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Закрыть' })).toBeFocused();
  await expect(dialog.getByText('Можно выбрать для задачи', { exact: false })).toBeVisible();
  await page.reload();
  await expect(dialog.getByText('Файлов: 2.', { exact: false })).toBeVisible();
  await expect(dialog.getByLabel('Название')).toBeFocused();
  await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('Структурированный документ', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Структурированный документ', { exact: true })).toBeVisible();
  expect((await (await page.request.get('/api/runtime-preferences')).json()).harnessId).toBe(before.harnessId);
  await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
  await page.getByLabel('Файл SKILL.md или ZIP').setInputFiles({ name: 'SKILL.md', mimeType: 'text/markdown', buffer: Buffer.from('# Fixture\nRead references\n') });
  await expect(dialog.getByText('Файлов: 1.', { exact: false })).toBeVisible();
  await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
  await expect(page.getByText('Навык', { exact: true })).toBeVisible();
  await page.goto('/tasks');
  await page.getByLabel('Среда и инструкции для задачи').selectOption({ label: 'Claude · Структурированный документ' });
  await expect(page.getByLabel('Среда и инструкции для задачи')).not.toHaveValue('');
});
test('закрытый диалог не восстанавливается после позднего ответа preview', async ({ page }) => {
  await register(page);
  await page.goto('/settings');
  let release: (() => void) | undefined;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/api/harness-imports/preview', async (route) => {
    const response = await route.fetch();
    await gate;
    await route.fulfill({ response });
  });
  await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
  const dialog = page.getByRole('dialog', { name: 'Добавить набор' });
  await dialog.getByRole('button', { name: 'Структурированный документ' }).click();
  await dialog.getByRole('button', { name: 'Закрыть' }).click();
  release?.();
  await expect(dialog).toHaveCount(0);
  await expect(page).not.toHaveURL(/importPreview=/);
  await expect(page.getByRole('button', { name: 'Добавить набор из источника' })).toBeFocused();
});
test('исполняемый ZIP остаётся для подготовки и запрещён в task/default', async ({ page }) => {
  await register(page);
  await page.goto('/settings');
  await page.getByLabel('API-ключ').fill(`synthetic-e2e-${randomUUID()}`);
  await page.getByRole('button', { name: 'Сохранить настройки' }).click();
  await page.getByRole('button', { name: 'Проверить Claude' }).click();
  await expect(page.getByText('Проверена и доступна для задач')).toBeVisible();
  await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
  const dialog = page.getByRole('dialog', { name: 'Добавить набор' });
  const archive = await zip([{ path: 'SKILL.md', content: '# Fixture' }, { path: 'scripts/run.sh', content: 'echo hi' }]);
  await page.getByLabel('Файл SKILL.md или ZIP').setInputFiles({ name: 'native.zip', mimeType: 'application/zip', buffer: archive });
  await expect(dialog.getByText('Требуется подготовка', { exact: false })).toBeVisible();
  await dialog.getByRole('button', { name: 'Сохранить для подготовки' }).click();
  const library = await (await page.request.get('/api/harnesses')).json();
  const native = library.harnesses.find((item: { name: string }) => item.name === 'native');
  expect(native).toBeTruthy();
  const preference = library.preference;
  const denied = await page.request.put('/api/runtime-preferences', { data: { runtimeId: 'claude', harnessId: native.id, expectedVersion: preference.version } });
  expect(denied.status()).toBe(409);
  await page.goto('/tasks');
  await expect(page.getByLabel('Среда и инструкции для задачи').locator('option', { hasText: 'native' })).toHaveCount(0);
});
test('ссылка Использовать в задаче сохраняет выбранную ревизию только в задаче', async ({ page }) => {
  await register(page);
  await page.goto('/settings');
  await page.getByLabel('API-ключ').fill(`synthetic-e2e-${randomUUID()}`);
  await page.getByRole('button', { name: 'Сохранить настройки' }).click();
  await page.getByRole('button', { name: 'Проверить Claude' }).click();
  await expect(page.getByText('Проверена и доступна для задач')).toBeVisible();
  await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
  const dialog = page.getByRole('dialog', { name: 'Добавить набор' });
  await dialog.getByRole('button', { name: 'Структурированный документ' }).click();
  await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  const card = page.getByRole('group', { name: 'Набор Структурированный документ' });
  await expect(card).toBeVisible();
  const before = await (await page.request.get('/api/harnesses')).json();
  const chosen = before.harnesses.find((h: { name: string }) => h.name === 'Структурированный документ');
  expect(chosen).toBeTruthy();
  const useInTask = card.getByRole('link', { name: 'Использовать в задаче · Claude' });
  await expect(useInTask).toHaveAttribute('href', `/tasks?runtimeId=claude&harnessRevisionId=${chosen.currentRevision.id}`);
  await useInTask.click();
  await expect(page.getByLabel('Среда и инструкции для задачи')).toHaveValue(`claude:${chosen.currentRevision.id}`);
  await page.getByLabel('Что нужно сделать?').fill('Используй выбранный источник');
  const [created] = await Promise.all([
    page.waitForResponse((response) => response.request().method() === 'POST' && new URL(response.url()).pathname === '/api/tasks'),
    page.getByRole('button', { name: 'Запустить' }).click(),
  ]);
  expect(created.status()).toBe(201);
  const taskId = (await created.json()).taskId as string;
  let released = false;
  const pendingCount = async () => (await (await page.request.get('http://127.0.0.1:4211/__e2e/pending', { timeout: 2000 })).json()).count as number;
  try {
    await expect(page).toHaveURL(new RegExp(`/tasks/${taskId}$`));
    const task = await (await page.request.get(`/api/tasks/${taskId}`)).json();
    expect(task.task.executionSnapshot.schemaVersion).toBe(4);
    expect(task.task.executionSnapshot.executionPlan.harnessRevisionId).toBe(chosen.currentRevision.id);
    const after = await (await page.request.get('/api/harnesses')).json();
    expect(after.preference.harnessId).toBe(before.preference.harnessId);
    await expect.poll(pendingCount).toBe(1);
    const release = await page.request.post('http://127.0.0.1:4211/__e2e/release', { timeout: 2000 });
    released = true;
    expect((await release.json()).released).toBe(1);
    await expect.poll(async () => (await (await page.request.get(`/api/tasks/${taskId}`)).json()).task.status).toBe('completed');
    await expect(page.getByRole('link', { name: /Скачать result.md/ })).toBeVisible();
    await expect.poll(pendingCount).toBe(0);
  } finally {
    if (!released) {
      await expect.poll(pendingCount, { timeout: 5000 }).toBeGreaterThan(0);
      const cleanup = await page.request.post('http://127.0.0.1:4211/__e2e/release', { timeout: 2000 });
      expect((await cleanup.json()).released).toBe(1);
      await expect.poll(pendingCount).toBe(0);
    }
  }
});
test('preview замены восстанавливается после reload с привязкой к набору', async ({ page }) => {
  await register(page);
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
  const addDialog = page.getByRole('dialog', { name: 'Добавить набор' });
  await addDialog.getByRole('button', { name: 'Структурированный документ' }).click();
  await expect(addDialog.getByText('Файлов: 2.', { exact: false })).toBeVisible();
  await addDialog.getByRole('button', { name: 'Добавить', exact: true }).click();
  await expect(addDialog).toHaveCount(0);
  const card = page.getByRole('group', { name: 'Набор Структурированный документ' });
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Заменить источник' }).click();
  await page.getByRole('dialog', { name: 'Заменить источник' }).getByRole('button', { name: 'Обзор кода' }).click();
  await expect(page.getByRole('dialog', { name: 'Заменить источник' }).getByText('Файлов: 2.', { exact: false })).toBeVisible();
  await expect(page).toHaveURL(/importPreview=/);
  await page.reload();
  const dialog = page.getByRole('dialog', { name: 'Заменить источник' });
  await expect(dialog.getByText('Файлов: 2.', { exact: false })).toBeVisible();
  await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
  await expect(dialog).toHaveCount(0);
});
test('обычная Git URL и ссылка на тег показывают закреплённый commit без поля SHA', async ({ page }) => {
  await register(page);
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
  const dialog = page.getByRole('dialog', { name: 'Добавить набор' });
  await dialog.getByLabel('Ссылка на репозиторий, ветку или тег').fill('https://github.com/fixture/s2-source');
  await dialog.getByRole('button', { name: 'Просмотреть ссылку' }).click();
  await dialog.getByText('Состав и версия').click();
  await expect(dialog.getByText(`Закреплённый commit: ${'a'.repeat(40)}`)).toBeVisible();
  await dialog.getByRole('button', { name: 'Закрыть' }).click();
  await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
  await dialog.getByLabel('Ссылка на репозиторий, ветку или тег').fill('https://github.com/fixture/s2-source/tree/v1/docs');
  await dialog.getByRole('button', { name: 'Просмотреть ссылку' }).click();
  await dialog.getByText('Состав и версия').click();
  await expect(dialog.getByText(`Закреплённый commit: ${'a'.repeat(40)}`)).toBeVisible();
  await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
  const library = await (await page.request.get('/api/harnesses')).json();
  expect(library.harnesses.some((h: { currentRevision: { source?: { resolvedCommit?: string } } }) => h.currentRevision.source?.resolvedCommit === 'a'.repeat(40))).toBe(true);
});
test('ошибка upload оставляет диалог открытым и допускает повторную загрузку', async ({ page }) => {
  await register(page);
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
  const dialog = page.getByRole('dialog', { name: 'Добавить набор' });
  const input = dialog.getByLabel('Файл SKILL.md или ZIP');
  const upload = { name: 'SKILL.md', mimeType: 'text/markdown', buffer: Buffer.from('# Retry fixture') };
  await page.route('**/api/harness-imports/preview', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'TEMPORARY', message: 'Повторите загрузку' }) }), { times: 1 });
  await input.setInputFiles(upload);
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(input).toHaveValue('');
  await input.setInputFiles(upload);
  await expect(dialog.getByText('Файлов: 1.', { exact: false })).toBeVisible();
  await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
  await expect(dialog).toHaveCount(0);
});
test('потерянный ответ confirm восстанавливает уже сохранённые имя и entry', async ({ page }) => {
  await register(page);
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
  const dialog = page.getByRole('dialog', { name: 'Добавить набор' });
  await dialog.getByLabel('Файл SKILL.md или ZIP').setInputFiles({
    name: 'choices.zip', mimeType: 'application/zip',
    buffer: await zip([{ path: 'a.md', content: '# A' }, { path: 'b.md', content: '# B' }]),
  });
  await dialog.getByLabel('Название').fill('Выбранное имя');
  await dialog.getByLabel('Файл инструкции').selectOption('b.md');
  await page.route('**/api/harness-imports/*/confirm', async (route) => {
    const response = await route.fetch();
    expect(response.ok()).toBe(true);
    await route.abort('failed');
  });
  await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
  await expect(dialog.getByRole('alert')).toBeVisible();
  await page.reload();
  await expect(dialog.getByRole('status')).toContainText('Выбранное имя');
  await expect(dialog.getByRole('status')).toContainText('b.md');
  await dialog.getByRole('button', { name: 'Обновить библиотеку' }).click();
  await expect(page.getByText('Выбранное имя', { exact: true })).toBeVisible();
});
test('поздний confirm закрытого просмотра не закрывает следующий просмотр', async ({ page }) => {
  await register(page);
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
  const dialog = page.getByRole('dialog', { name: 'Добавить набор' });
  await dialog.getByRole('button', { name: 'Структурированный документ' }).click();
  let release: (() => void) | undefined;
  let acknowledge: (() => void) | undefined;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const confirmed = new Promise<void>((resolve) => { acknowledge = resolve; });
  await page.route('**/api/harness-imports/*/confirm', async (route) => {
    const response = await route.fetch();
    expect(response.ok()).toBe(true);
    acknowledge?.();
    await gate;
    await route.fulfill({ response });
  }, { times: 1 });
  await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
  await confirmed;
  await dialog.getByRole('button', { name: 'Закрыть' }).click();
  await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
  await dialog.getByRole('button', { name: 'Обзор кода' }).click();
  await expect(dialog.getByLabel('Название набора')).toHaveValue('Обзор кода');
  const ticket = new URL(page.url()).searchParams.get('importPreview');
  release?.();
  await expect(dialog.getByLabel('Название набора')).toHaveValue('Обзор кода');
  expect(new URL(page.url()).searchParams.get('importPreview')).toBe(ticket);
});

test('Назад во время confirm освобождает источник и поздний ответ не меняет новый просмотр', async ({ page }) => {
  await register(page);
  await page.goto('/settings');
  const initialDefault = (await (await page.request.get('/api/runtime-preferences')).json()).harnessId;
  await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
  const dialog = page.getByRole('dialog', { name: 'Добавить набор' });
  await dialog.getByRole('button', { name: 'Структурированный документ' }).click();
  await expect(dialog.getByLabel('Название набора')).toHaveValue('Структурированный документ');
  let release: (() => void) | undefined;
  let acknowledge: (() => void) | undefined;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const confirmed = new Promise<void>((resolve) => { acknowledge = resolve; });
  await page.route('**/api/harness-imports/*/confirm', async (route) => {
    const response = await route.fetch();
    expect(response.ok()).toBe(true);
    acknowledge?.();
    await gate;
    await route.fulfill({ response });
  }, { times: 1 });
  await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
  await confirmed;
  await dialog.getByRole('button', { name: 'Назад' }).click();
  await expect(page).not.toHaveURL(/importPreview=/);
  const nextSource = dialog.getByRole('button', { name: 'Обзор кода' });
  await expect(nextSource).toBeEnabled();
  await nextSource.click();
  await expect(dialog.getByLabel('Название набора')).toHaveValue('Обзор кода');
  await dialog.getByText('Состав и версия').click();
  await expect(dialog.getByText('Источник: review')).toBeVisible();
  const nextTicket = new URL(page.url()).searchParams.get('importPreview');
  expect(nextTicket).toBeTruthy();
  const oldResponse = page.waitForResponse((response) => response.url().includes('/api/harness-imports/') && response.url().endsWith('/confirm'));
  release?.();
  await oldResponse;
  await expect(dialog.getByLabel('Название набора')).toHaveValue('Обзор кода');
  expect(new URL(page.url()).searchParams.get('importPreview')).toBe(nextTicket);
  expect((await (await page.request.get('/api/runtime-preferences')).json()).harnessId).toBe(initialDefault);
});
