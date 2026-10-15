import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

test.skip(process.env.S5A_MCP_E2E !== '1', 'Use the explicit local MCP browser gate');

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
    expect(settings.runtimes.find((item: { runtimeId: string }) => item.runtimeId === 'codex').web.available).toBe(false);
    await page.goto('/tasks');
    await expect(page.getByText('Веб-доступ: доступен для обычной задачи Claude')).toBeVisible();
    await page.getByLabel('Что нужно сделать?').fill('S5A_WEB_REPORT: найди и процитируй источник.');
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
