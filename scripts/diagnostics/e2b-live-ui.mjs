#!/usr/bin/env node
// Reviewed local diagnostic only. Do not run until the owner completes live preflight.
import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createInterface } from 'node:readline';
import { createRequire } from 'node:module';
import { randomBytes, randomUUID } from 'node:crypto';

const projectRoot = '/Users/dpzhechkov/Documents/cloudru-manus';
const approvedFmSource = '/Users/dpzhechkov/Downloads/Copilot/workspace/.env';
const require = createRequire(`${projectRoot}/package.json`);
const { chromium } = require('@playwright/test');
const { PrismaClient } = require('@prisma/client');
const uiBase = 'http://localhost:3210';
const model = process.env.DIAGNOSTIC_FM_MODEL || 'MiniMaxAI/MiniMax-M2.5';
const includeInvalidKey = process.argv.includes('--include-invalid-key');
const includeCancel = process.argv.includes('--include-cancel');
const unknownArgs = process.argv.slice(2).filter((arg) => !['--include-invalid-key', '--include-cancel'].includes(arg));
if (unknownArgs.length) throw new Error('Unsupported diagnostic option');

function checkLocalDatabaseUrl(value) {
  if (!value) throw new Error('DIAGNOSTIC_DATABASE_URL is required for owned QA cleanup');
  const url = new URL(value);
  if (!['postgresql:', 'postgres:'].includes(url.protocol)
    || url.hostname !== '127.0.0.1' || url.port !== '55433' || url.pathname !== '/manusru') {
    throw new Error('Diagnostic cleanup must target the local project database on 127.0.0.1:55433');
  }
  return value;
}

async function readApprovedFmKey() {
  const lines = createInterface({ input: createReadStream(approvedFmSource, { encoding: 'utf8' }), crlfDelay: Infinity });
  let key;
  for await (const line of lines) {
    const match = line.match(/^\s*(?:export\s+)?FM_API_KEY\s*=\s*(.*)$/);
    if (!match) continue;
    if (key !== undefined) throw new Error('Multiple FM_API_KEY entries in approved source');
    const raw = match[1].trim();
    if (raw.startsWith('"') || raw.startsWith("'")) {
      const quote = raw[0];
      const end = raw.lastIndexOf(quote);
      if (end <= 0 || raw.slice(end + 1).trim()) throw new Error('Invalid quoted FM_API_KEY entry');
      key = raw.slice(1, end);
    } else {
      key = raw.replace(/\s+#.*$/, '');
    }
  }
  if (!key || key.length > 4096 || /[\x00-\x1f\x7f]/.test(key)) throw new Error('Approved FM_API_KEY is absent or invalid');
  return key;
}

async function waitForTask(page, id, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const response = await page.request.get(`/api/tasks/${id}`);
    if (response.ok()) {
      const { task } = await response.json();
      if (['completed', 'failed', 'interrupted'].includes(task.status)) return task;
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  throw new Error('Task did not reach a terminal status within the diagnostic limit');
}

async function submitTask(page, text) {
  await page.goto(`${uiBase}/tasks`);
  await page.getByLabel('Что нужно сделать?').fill(text);
  await page.getByRole('button', { name: 'Запустить' }).click();
  await page.waitForURL(/\/tasks\/[0-9a-f-]+$/, { timeout: 15_000 });
  const id = page.url().split('/').at(-1);
  if (!/^[0-9a-f-]{36}$/i.test(id ?? '')) throw new Error('Task navigation did not contain an ID');
  return id;
}

async function saveFmSettings(page, key, onStage = () => {}) {
  onStage('settings-open');
  await page.goto(`${uiBase}/settings`);
  onStage('settings-model');
  await page.getByLabel('ID модели').fill(model);
  onStage('settings-key');
  await page.getByLabel('API-ключ').fill(key);
  onStage('settings-form-validity');
  if (!await page.locator('form:has(#fm-model)').evaluate((form) => form.checkValidity())) {
    throw new Error('Settings form did not pass browser validation');
  }
  onStage('settings-click');
  const [saved] = await Promise.all([
    page.waitForResponse((response) => response.request().method() === 'PUT'
      && new URL(response.url()).pathname === '/api/settings/fm', { timeout: 15_000 }),
    (async () => {
      await page.getByRole('button', { name: 'Сохранить настройки' }).click();
      onStage('settings-put-response');
    })(),
  ]);
  if (saved.status() !== 200) throw new Error('FM settings PUT did not succeed');
  onStage('settings-badge');
  await page.getByText('Ключ сохранён', { exact: true }).waitFor({ state: 'visible', timeout: 10_000 });
  onStage('settings-field-cleared');
  await page.waitForFunction(() => document.querySelector('#fm-api-key')?.value === '', undefined, { timeout: 10_000 });
  onStage('settings-reload');
  await page.reload();
  onStage('settings-field-hidden');
  if (await page.getByLabel('API-ключ').inputValue()) throw new Error('FM key remained visible after settings reload');
  onStage('settings-metadata');
  const metadata = await page.request.get('/api/settings/fm');
  if (!metadata.ok() || (await metadata.text()).includes(key)) throw new Error('FM settings metadata failed the secret check');
}

async function cleanupOwnedQa(prisma, page, email, knownUserId, knownTaskIds) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return 'no-user';
  if (knownUserId && user.id !== knownUserId) throw new Error('QA user identity changed; cleanup refused');
  const tasks = await prisma.task.findMany({ where: { userId: user.id }, select: { id: true } });
  const ownedIds = tasks.map((task) => task.id);
  if (knownTaskIds.some((id) => !ownedIds.includes(id))) throw new Error('QA task ownership changed; cleanup refused');
  for (const task of tasks) {
    const deadline = Date.now() + 45_000;
    while (Date.now() < deadline) {
      const current = await prisma.task.findUnique({ where: { id: task.id }, select: { status: true } });
      if (!current || ['completed', 'failed', 'interrupted'].includes(current.status)) break;
      if (current.status === 'pending') {
        await new Promise((resolve) => setTimeout(resolve, 500));
        continue;
      }
      if (!page) throw new Error('Cannot interrupt active QA task without authenticated page');
      const response = await page.request.post(`/api/tasks/${task.id}/interrupt`);
      if (response.status() !== 200 && response.status() !== 409) {
        throw new Error('Active QA task interrupt failed; cleanup left for operator');
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    const settled = await prisma.task.findUnique({ where: { id: task.id }, select: { status: true } });
    if (settled && !['completed', 'failed', 'interrupted'].includes(settled.status)) {
      throw new Error('Active QA task remains; cleanup left for operator');
    }
  }
  await prisma.$transaction(async (tx) => {
    if (ownedIds.length) await tx.sharedResult.deleteMany({ where: { taskId: { in: ownedIds } } });
    await tx.task.deleteMany({ where: { userId: user.id } });
    await tx.fmSettings.deleteMany({ where: { userId: user.id } });
    await tx.user.delete({ where: { id: user.id } });
  });
  return 'deleted';
}

const summary = { schema: 'cloudru-manus-live-ui-diagnostic/1', stages: [], databaseCleanup: 'pending', sandboxCleanup: 'not-independently-verified' };
let stage = 'preflight';
let browser;
let context;
let page;
let fmKey;
let qaUserId;
const qaEmail = `live-qa-${randomUUID()}@example.test`;
const qaPassword = randomBytes(24).toString('base64url');
const knownTaskIds = [];
const settingsHttp = [];
const prisma = new PrismaClient({ datasources: { db: { url: checkLocalDatabaseUrl(process.env.DIAGNOSTIC_DATABASE_URL) } } });

try {
  const healthResponse = await fetch('http://127.0.0.1:4210/api/health');
  const health = await healthResponse.json();
  if (!healthResponse.ok || health.sandboxMode !== 'live' || health.sandboxConfigured !== true) {
    throw new Error('Live API configuration preflight failed');
  }
  summary.stages.push({ name: 'api-config', status: 'complete' });

  fmKey = await readApprovedFmKey();
  browser = await chromium.launch({ headless: true });
  context = await browser.newContext({ baseURL: uiBase, acceptDownloads: true });
  page = await context.newPage();
  page.on('response', (response) => {
    if (new URL(response.url()).pathname !== '/api/settings/fm') return;
    settingsHttp.push({ method: response.request().method(), status: response.status() });
    if (settingsHttp.length > 8) settingsHttp.shift();
  });

  stage = 'register';
  await page.goto(`${uiBase}/register`);
  await page.getByLabel('Имя').fill('Live QA diagnostic');
  await page.getByLabel('Email').fill(qaEmail);
  await page.getByLabel('Пароль').fill(qaPassword);
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await page.waitForURL(/\/tasks$/, { timeout: 15_000 });
  const me = await page.request.get('/api/auth/me');
  if (!me.ok()) throw new Error('QA registration did not produce a session');
  qaUserId = (await me.json()).id;
  summary.stages.push({ name: 'register', status: 'complete' });

  stage = 'fm-settings';
  await saveFmSettings(page, fmKey, (substage) => { stage = `fm-settings:${substage}`; });
  summary.stages.push({ name: 'fm-settings', status: 'complete' });

  stage = 'tiny-task';
  const streamedTypes = new Set();
  page.on('websocket', (socket) => {
    if (!socket.url().includes('/api/tasks/')) return;
    socket.on('framereceived', ({ payload }) => {
      try {
        const type = JSON.parse(payload).type;
        if (typeof type === 'string') streamedTypes.add(type);
      } catch { /* keep frame payload out of diagnostic output */ }
    });
  });
  const taskId = await submitTask(page, 'Короткая проверка. Создай только файл /artifacts/summary.md с одной строкой: Проверка выполнена. Ответь одним словом: Готово. Не используй браузер, сеть, подагентов и другие файлы.');
  knownTaskIds.push(taskId);
  const task = await waitForTask(page, taskId, 360_000);
  if (task.status !== 'completed') throw new Error('Tiny live task did not complete');
  if (!Array.isArray(task.artifacts) || !task.artifacts.length) throw new Error('Tiny live task created no artifact');
  const detailResponse = await page.request.get(`/api/tasks/${taskId}`);
  if (!detailResponse.ok()) throw new Error('Completed task detail unavailable');
  const detail = await detailResponse.json();
  const finalResult = detail.events?.find((event) => event.type === 'task_complete')?.data?.result;
  if (typeof finalResult !== 'string' || !finalResult.trim() || finalResult.includes(fmKey)) {
    throw new Error('Final task result missing or failed secret check');
  }
  const streamDeadline = Date.now() + 10_000;
  while (!streamedTypes.has('task_complete') && Date.now() < streamDeadline) {
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!streamedTypes.has('task_complete')) throw new Error('Final event was not observed over browser WebSocket');
  await page.getByRole('log', { name: 'События задачи' }).getByText('Завершено', { exact: true })
    .waitFor({ state: 'visible', timeout: 10_000 });
  await page.reload();
  const downloadLink = page.getByRole('link', { name: /Скачать/ }).first();
  await downloadLink.waitFor({ state: 'visible', timeout: 10_000 });
  const [download] = await Promise.all([page.waitForEvent('download'), downloadLink.click()]);
  const content = await readFile(await download.path());
  if (!content.toString('utf8').includes('Проверка выполнена') || content.includes(Buffer.from(fmKey))) {
    throw new Error('Downloaded artifact failed requested marker or secret check');
  }
  summary.stages.push({ name: 'tiny-task', status: 'completed', artifactBytes: content.length, wsEventTypes: [...streamedTypes].sort() });

  if (includeInvalidKey) {
    stage = 'invalid-key';
    await saveFmSettings(page, `qa-invalid-${randomUUID()}`, (substage) => { stage = `invalid-key:${substage}`; });
    const badId = await submitTask(page, 'Ответь одним словом: проверка. Не создавай файлы.');
    knownTaskIds.push(badId);
    const badTask = await waitForTask(page, badId, 90_000);
    if (badTask.status !== 'failed') throw new Error('Invalid FM key task did not fail');
    summary.stages.push({ name: 'invalid-key', status: 'failed-as-expected' });
  }

  if (includeCancel) {
    stage = 'cancel';
    await saveFmSettings(page, fmKey, (substage) => { stage = `cancel-settings:${substage}`; });
    const cancelId = await submitTask(page, 'Проверка остановки. Подожди 30 секунд перед любым ответом; затем создай /artifacts/summary.md со словом Готово.');
    knownTaskIds.push(cancelId);
    const deadline = Date.now() + 90_000;
    let guestEventObserved = false;
    while (Date.now() < deadline) {
      const response = await page.request.get(`/api/tasks/${cancelId}`);
      const body = await response.json();
      const status = body.task?.status;
      if (body.events?.some((event) => ['agent_message', 'tool_call', 'tool_result'].includes(event.type))) {
        guestEventObserved = true;
        break;
      }
      if (['completed', 'failed', 'interrupted'].includes(status)) break;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    if (!guestEventObserved) throw new Error('No guest event observed before cancellation; live cancellation not checked');
    stage = 'cancel:interrupt-click';
    const [interrupted] = await Promise.all([
      page.waitForResponse((response) => response.request().method() === 'POST'
        && new URL(response.url()).pathname === `/api/tasks/${cancelId}/interrupt`, { timeout: 15_000 }),
      (async () => {
        await page.getByRole('button', { name: 'Прервать' }).click();
        stage = 'cancel:interrupt-response';
      })(),
    ]);
    if (interrupted.status() !== 200) throw new Error('UI interrupt request did not succeed');
    const stopped = await waitForTask(page, cancelId, 30_000);
    if (stopped.status !== 'interrupted') throw new Error('Cancellation task did not stop');
    summary.stages.push({ name: 'cancel', status: 'interrupted' });
  }
} catch (error) {
  summary.stages.push({ name: stage, status: 'failed', kind: error instanceof Error ? error.name : 'unknown' });
  if (stage.includes('settings')) summary.settingsHttp = settingsHttp;
  process.exitCode = 1;
} finally {
  fmKey = undefined;
  try {
    summary.databaseCleanup = await cleanupOwnedQa(prisma, page, qaEmail, qaUserId, knownTaskIds);
  } catch {
    summary.databaseCleanup = 'manual-action-required';
    summary.qaEmail = qaEmail;
    summary.qaTaskIds = knownTaskIds;
    process.exitCode = 1;
  }
  await context?.close().catch(() => {});
  await browser?.close().catch(() => {});
  await prisma.$disconnect().catch(() => {});
  process.stdout.write(`${JSON.stringify(summary)}\n`);
}
