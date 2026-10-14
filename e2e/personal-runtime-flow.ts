import { expect, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { PrismaClient } from '@manusru/db';

const proof = 's4a-selected-source-ok';
const marker = 'S4A_HARNESS_ONLY_7B781BAC';

function qaDatabaseUrl(local: boolean) {
  const source = local ? process.env.DATABASE_URL : process.env.S4A_PERSONAL_QA_DATABASE_URL;
  if (!source) throw new Error(local ? 'DATABASE_URL is required for the isolated local API test' : 'S4A_PERSONAL_QA_DATABASE_URL is required for owned QA cleanup');
  const url = new URL(source);
  if (local) url.pathname = '/manusru_e2e';
  if (url.pathname !== '/manusru_e2e' || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    throw new Error('Personal browser cleanup is restricted to local manusru_e2e');
  }
  return url.toString();
}

export async function cleanupQaAccount(email: string, local: boolean) {
  if (!/^s4[ab]-qa-[0-9a-f-]+@example\.test$/.test(email)) throw new Error('Refusing cleanup outside owned QA account');
  const db = new PrismaClient({ datasources: { db: { url: qaDatabaseUrl(local) } } });
  try {
    const removed = await db.$transaction(async (tx) => {
      const owner = await tx.user.findUnique({ where: { email } });
      if (!owner) return null;
      const tasks = await tx.task.findMany({ where: { userId: owner.id },
        select: { id: true, purpose: true, status: true, cleanupState: true, createOutcome: true } });
      const unresolved = tasks.filter((task) => !['completed', 'failed', 'interrupted'].includes(task.status)
        || !(task.cleanupState === 'confirmed' || (task.cleanupState === 'not_needed' && task.createOutcome === 'not_started')));
      if (unresolved.length) throw new Error(`Owned QA resources retained: ${unresolved.map((task) =>
        `${task.id}:${task.purpose}:${task.status}/${task.createOutcome}/${task.cleanupState}`).join(', ')}`);
      const ids = tasks.map((task) => task.id);
      await tx.sharedResult.deleteMany({ where: { taskId: { in: ids } } });
      await tx.personalRuntimeValidation.deleteMany({ where: { userId: owner.id, taskId: { in: ids } } });
      const deletedTasks = await tx.task.deleteMany({ where: { userId: owner.id, id: { in: ids },
        status: { in: ['completed', 'failed', 'interrupted'] }, OR: [
          { cleanupState: 'confirmed' }, { cleanupState: 'not_needed', createOutcome: 'not_started' },
        ] } });
      if (deletedTasks.count !== ids.length) throw new Error('Owned QA task changed during cleanup; account retained');
      await tx.harnessValidation.deleteMany({ where: { userId: owner.id } });
      await tx.user.delete({ where: { id: owner.id } });
      return { userId: owner.id, taskIds: ids };
    });
    if (!removed) return;
    const [account, fm, checks, tasks] = await Promise.all([
      db.user.findUnique({ where: { id: removed.userId } }),
      db.fmSettings.findUnique({ where: { userId: removed.userId } }),
      db.personalRuntimeValidation.count({ where: { userId: removed.userId } }),
      db.task.count({ where: { id: { in: removed.taskIds } } }),
    ]);
    if (account || fm || checks || tasks) throw new Error('Owned QA account, FM, check or task cleanup was not confirmed');
  } finally { await db.$disconnect(); }
}

export async function runPersonalRuntimeBrowserFlow(page: Page, key: string, local: boolean) {
  const email = `s4a-qa-${randomUUID()}@example.test`;
  let taskId: string | null = null;
  let checkId: string | null = null;
  try {
    await page.goto('/register');
    await page.getByLabel('Имя').fill('S4a QA');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Пароль').fill('E2eTestPassword!42');
    await page.getByRole('button', { name: 'Зарегистрироваться' }).click();
    await expect(page).toHaveURL(/\/tasks$/);
    await page.goto('/settings');
    await page.getByLabel('ID модели').fill('MiniMaxAI/MiniMax-M2.5');
    await page.getByLabel('API-ключ').fill(key);
    await page.getByRole('button', { name: 'Сохранить настройки' }).click();
    await expect(page.getByText('Ключ сохранён', { exact: true })).toBeVisible();
    const checkResponse = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/runtime-validations');
    await page.getByRole('button', { name: 'Проверить Claude' }).click();
    const admitted = await checkResponse;
    expect(admitted.status()).toBe(202);
    checkId = (await admitted.json()).id as string;
    await expect(page.getByText('Проверена и доступна для задач'), 'personal check and owned cleanup').toBeVisible();
    await expect.poll(async () => {
      const result = await page.request.get(`/api/runtime-validations/${checkId}`);
      const body = await result.json();
      return `${body.status}:${body.cleanupState}`;
    }).toBe('succeeded:confirmed');
    await page.getByRole('button', { name: 'Добавить набор из источника' }).click();
    const dialog = page.getByRole('dialog', { name: 'Добавить набор' });
    await dialog.getByLabel('Файл SKILL.md или ZIP').setInputFiles({ name: 'SKILL.md', mimeType: 'text/markdown',
      buffer: Buffer.from(`# Selected source\n${marker}\nСоздай файл /artifacts/runtime-proof.txt с точными ASCII байтами без завершающего перевода строки: ${proof}`) });
    await expect(dialog.getByText('Можно выбрать для задачи', { exact: false })).toBeVisible();
    await dialog.getByLabel('Название набора').fill('S4a выбранные инструкции');
    await dialog.getByRole('button', { name: 'Добавить', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    const list = await (await page.request.get('/api/harnesses')).json();
    const selected = list.harnesses.find((item: { name: string }) => item.name === 'S4a выбранные инструкции');
    expect(selected?.currentRevision?.id).toBeTruthy();
    await page.goto('/tasks');
    await page.getByLabel('Что нужно сделать?').fill('Выполни инструкции выбранного набора и сохрани результат.');
    await page.getByLabel('Среда и инструкции для задачи').selectOption({ label: 'Claude · S4a выбранные инструкции' });
    const taskResponse = page.waitForResponse((response) => response.request().method() === 'POST'
      && new URL(response.url()).pathname === '/api/tasks');
    await page.getByRole('button', { name: 'Запустить' }).click();
    const created = await taskResponse;
    expect(created.status()).toBe(201);
    taskId = (await created.json()).taskId as string;
    await expect(page).toHaveURL(new RegExp(`/tasks/${taskId}$`));
    await expect.poll(async () => {
      const body = await (await page.request.get(`/api/tasks/${taskId}`)).json();
      expect(body.task.executionSnapshot.schemaVersion).toBe(4);
      expect(body.task.executionSnapshot.executionPlan.harnessRevisionId).toBe(selected.currentRevision.id);
      return `${body.task.status}:${body.task.cleanupState}`;
    }, { timeout: local ? 30000 : 180000 }).toBe('completed:confirmed');
    await expect(page.getByRole('link', { name: 'Скачать runtime-proof.txt' })).toBeVisible();
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Скачать runtime-proof.txt' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('runtime-proof.txt');
    expect(await readFile(await file.path())).toEqual(Buffer.from(proof));
  } finally {
    if (taskId) {
      const response = await page.request.get(`/api/tasks/${taskId}`);
      if (response.ok()) {
        const task = (await response.json()).task;
        if (['pending', 'creating_sandbox', 'executing'].includes(task.status)) await page.request.post(`/api/tasks/${taskId}/interrupt`);
        await expect.poll(async () => {
          const current = await (await page.request.get(`/api/tasks/${taskId}`)).json();
          return `${current.task.status}:${current.task.cleanupState}`;
        }, { timeout: 30000 }).toMatch(/^(completed|failed|interrupted):(confirmed|not_needed)$/);
        expect((await page.request.delete(`/api/tasks/${taskId}`)).status()).toBe(204);
      }
    }
    if (checkId) {
      const check = await page.request.get(`/api/runtime-validations/${checkId}`);
      if (check.ok() && (await check.json()).status === 'pending') await page.request.post(`/api/runtime-validations/${checkId}/cancel`);
      await expect.poll(async () => {
        const current = await (await page.request.get(`/api/runtime-validations/${checkId}`)).json();
        return `${current.status}:${current.cleanupState}`;
      }, { timeout: 30000 }).toMatch(/^(succeeded|failed|cancelled):(confirmed|not_needed)$/);
    }
    await cleanupQaAccount(email, local);
  }
}
