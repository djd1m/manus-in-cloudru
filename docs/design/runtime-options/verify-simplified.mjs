import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const base = process.env.RUNTIME_PROTOTYPE_URL || 'http://127.0.0.1:3217';
const dir = fileURLToPath(new URL('./evidence/', import.meta.url));
await mkdir(dir, { recursive: true });
const browser = await chromium.launch();
const report = { checkedAt: new Date().toISOString(), browser: browser.version(), scope: 'Simplified local UX prototypes, no real users, commands, providers or E2B execution', concepts: [], errors: [], externalRequests: [] };
report.sourceHashes = Object.fromEntries(await Promise.all(['index.html', 'app.js', 'styles.css', 'verify-simplified.mjs'].map(async name => [name, createHash('sha256').update(await readFile(new URL(name, import.meta.url))).digest('hex')])));

async function verify(concept) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const result = { concept, checks: [], routes: [], layouts: [] };
  report.concepts.push(result);
  let current = '';
  const state = () => page.evaluate(() => window.__prototypeState);
  const sets = async () => (await state()).runtimes.flatMap(runtime => runtime.sets);
  const get = async id => (await sets()).find(set => set.id === id);
  const action = (name, id) => page.locator(`[data-action="${name}"]${id ? `[data-set="${id}"]` : ''}`);
  const step = async (label, fn) => { current = label; await fn(); result.checks.push(label); };
  const reset = () => action('reset').click();
  const done = async id => page.waitForFunction(id => {
    const s = window.__prototypeState.runtimes.flatMap(r => r.sets).find(s => s.id === id);
    return s && s.prepStatus !== 'running';
  }, id, { timeout: 15000 });
  const open = async (runtime = 'claude') => {
    await page.locator(`[data-action="detail-runtime"][data-runtime="${runtime}"]`).click();
    await action('add-set').click();
  };
  const confirm = async () => {
    const old = new Set((await sets()).map(set => set.id));
    await action('confirm-import').click();
    const set = (await sets()).find(set => !old.has(set.id));
    assert(set, 'Add creates exactly one library record');
    await done(set.id);
    return set.id;
  };
  const details = async id => { await action('edit-set', id).click(); };
  const expand = async selector => { if (!(await page.locator(selector).getAttribute('open') !== null)) await page.locator(`${selector} > summary`).click(); };
  const retry = async (id, outcome = 'success') => {
    await details(id);
    await expand('.check-details');
    await page.locator('#demo-outcome').selectOption(outcome);
    await page.locator('#sandbox-check').click();
    await done(id);
  };
  const recipe = async id => { await details(id); await action('edit-recipe', id).click(); };
  const saveRecipe = async (check = false) => page.locator(`#recipe-editor [data-mode="${check ? 'check' : 'save'}"]`).click();
  const changeSource = async (id, value) => {
    await details(id); await action('change-source', id).click();
    await page.locator('#source-ref').fill(value);
    await action('preview-import').click();
    await action('confirm-import').click();
  };
  page.on('pageerror', error => report.errors.push(`${concept}: ${error.message}`));
  page.on('request', request => { if (new URL(request.url()).origin !== new URL(base).origin) report.externalRequests.push(request.url()); });

  try {
    await page.goto(`${base}/?concept=${concept}`);
    await step('Runtime validation, default and task override remain consistent', async () => {
      assert.deepEqual(await page.locator('#task-runtime option').evaluateAll(nodes => nodes.map(node => node.value)), ['claude', 'codex']);
      await page.getByTestId('check-runtime-opencode').click();
      assert.equal(await page.locator('#task-runtime option[value="opencode"]').count(), 1);
      await page.getByTestId('check-outcome-opencode').selectOption('error');
      await page.getByTestId('check-runtime-opencode').click();
      assert.equal(await page.locator('#task-runtime option[value="opencode"]').count(), 0);
      await page.locator('[data-action="default-runtime"][data-runtime="codex"]').click();
      await page.locator('#task-runtime').selectOption('claude');
      await page.locator('[data-action="default-runtime"][data-runtime="codex"]').click();
      assert.equal((await state()).selectedRuntimeId, 'claude');
      await action('new-task').click();
      assert.equal((await state()).selectedRuntimeId, 'codex');
      await reset();
      await page.locator('#task-text').fill('Сохранить черновик при настройке');
      await page.screenshot({ path: `${dir}${concept}-desktop.png`, fullPage: true });
    });

    let id;
    for (const kind of ['catalog', 'link', 'npm', 'file']) await step(`Simple ${kind} source route: measured actions, actual inputs and no metadata questionnaire`, async () => {
      const metric = { kind, actions: [], typedFields: 0, fileSelections: 0 };
      await open(); metric.actions.push('Добавить набор');
      if (kind === 'catalog') {
        await page.locator('[data-action="catalog-pick"][data-catalog="feature"]').click(); metric.actions.push('Карточка каталога');
      } else if (kind === 'file') {
        await page.locator('#source-file').setInputFiles({ name: 'notes.md', mimeType: 'text/markdown', buffer: Buffer.from('# Мои правила\nПроверяй результат\n<img src=x onerror="window.__fileRan=true">') }); metric.fileSelections++;
        await page.locator('[name="md-choice"][value="instructions"]').check(); metric.actions.push('Использовать как инструкции');
        await action('preview-import').click(); metric.actions.push('Продолжить');
      } else {
        await page.locator('#source-ref').fill(kind === 'npm' ? '@dzhechkov/harness-cli@0.8.48' : 'https://github.com/example/research-kit'); metric.typedFields++;
        await action('preview-import').click(); metric.actions.push('Продолжить');
      }
      assert.equal(await page.locator('#source-version,#source-name,#source-kind').count(), 0);
      const before = await state();
      if (kind === 'catalog') await page.locator('#import-panel').screenshot({ path: `${dir}${concept}-import-preview.png` });
      const added = await confirm(); metric.actions.push('Проверить и добавить');
      metric.actionCount = metric.actions.length; metric.finalStatus = (await get(added)).prepStatus;
      result.routes.push(metric);
      assert.equal(metric.finalStatus, 'ready');
      assert(metric.actionCount <= 4);
      assert.equal((await state()).selectedSetId, before.selectedSetId);
      assert.equal((await state()).defaultRuntimeId, before.defaultRuntimeId);
      assert.equal((await state()).task, 'Сохранить черновик при настройке');
      assert.equal(await page.locator('#set-editor').count(), 0, 'Common import must not force a configuration form');
      if (kind === 'catalog') id = added;
      if (kind === 'link' || kind === 'npm') {
        assert.equal((await get(added)).recognition, 'unknown');
        assert.equal((await get(added)).skills.length, 0, 'Remote source must not invent skills');
      }
      if (kind === 'file') {
        assert.match((await get(added)).instructions, /Мои правила/);
        await details(added);
        await page.locator('[name="instructions"]').fill('Мои правила: изменённый локальный текст');
        await page.locator('#set-editor [type="submit"]').click();
        assert.equal((await get(added)).instructions, 'Мои правила: изменённый локальный текст');
        assert.equal(await page.evaluate(() => window.__fileRan), undefined);
      }
    });

    await step('Direct user-authored command source can be added without package metadata', async () => {
      await open(); await page.locator('[data-action="import-route"][data-route="manual"]').click();
      if (!(await page.locator('#command-list textarea').count())) await action('add-command').click();
      const command = 'npx @example/harness@1.2.3 setup';
      await page.locator('#command-list textarea').first().fill(command);
      const before = new Set((await sets()).map(set => set.id));
      await action('confirm-manual').click();
      const added = (await sets()).find(set => !before.has(set.id)); assert(added);
      await done(added.id); assert.equal((await get(added.id)).recipe.steps[0].text, command);
      assert.equal((await get(added.id)).prepStatus, 'ready');
    });

    await step('Friendly editing has two fields, zero backend CSV controls, and preserves preparation', async () => {
      await details(id);
      assert.equal(await page.locator('input[name="skills"],input[name="hooks"],input[name="mcp"],input[name="scripts"],input[name="dependencies"],input[name="requiresWeb"]').count(), 0);
      const fields = await page.locator('#set-editor input,#set-editor textarea,#set-editor select').evaluateAll(nodes => nodes.filter(n => n.checkVisibility()).map(n => n.name));
      assert.deepEqual(fields, ['setName', 'instructions']); result.friendlyEditorFields = fields;
      const before = await get(id);
      await page.locator('[name="setName"]').fill('Мой удобный набор');
      await page.locator('[name="instructions"]').fill('Кратко объясняй результат.');
      await page.locator('#set-editor [type="submit"]').click();
      assert.equal((await get(id)).revision, before.revision);
      assert.equal((await get(id)).preparedRevision, before.preparedRevision);
      assert.equal((await get(id)).prepStatus, 'ready');
      await action('select-set', id).click();
      assert.equal((await state()).selectedSetId, id);
      await page.getByTestId('send-task').click();
      assert.match((await state()).sendResult, /макет|симуляц/i);
    });

    await step('Technical source/package version change invalidates readiness and preserves draft', async () => {
      const before = await get(id);
      await changeSource(id, '@dzhechkov/harness-cli@0.8.49');
      assert((await get(id)).revision > before.revision);
      assert.notEqual((await state()).selectedSetId, id);
      await done(id);
      assert.equal((await get(id)).sourceVersion, '0.8.49');
      assert.equal((await get(id)).instructions, 'Кратко объясняй результат.');
      assert.equal((await state()).task, 'Сохранить черновик при настройке');
    });

    await step('Separate command intent keeps arbitrary ordered recipe and compact settings', async () => {
      await recipe(id);
      if (!(await page.locator('#command-list textarea').count())) await action('add-command').click();
      await page.locator('#command-list textarea').first().fill('export UX_DEMO=hello');
      await action('add-command').click(); await page.locator('#command-list textarea').last().fill('cd /workspace/project');
      await action('add-command').click(); await page.locator('#command-list textarea').last().fill('printf "%s" "$UX_DEMO"');
      await action('move-command-up').last().click();
      assert.equal(await page.locator('#command-list textarea').nth(1).inputValue(), 'printf "%s" "$UX_DEMO"');
      await action('move-command-down').nth(1).click();
      await action('add-command').click(); await action('delete-command').last().click();
      await expand('.advanced-recipe');
      await page.locator('[name="workdir"]').fill('/workspace');
      await page.locator('[name="timeout"]').fill('30');
      assert.equal(await page.locator('[name="stopOnError"]').isChecked(), true);
      await saveRecipe();
      assert.equal((await get(id)).preparedRevision, null);
      await retry(id);
      assert.deepEqual((await get(id)).prepSteps.map(step => step.status), ['passed', 'passed', 'passed']);
      const authored = (await get(id)).recipe.steps.map(step => step.text);
      await changeSource(id, '@dzhechkov/harness-cli@0.8.50'); await done(id);
      assert.deepEqual((await get(id)).recipe.steps.map(step => step.text), authored);
      await expand('.check-details');
      await page.locator('#sets-panel').screenshot({ path: `${dir}${concept}-interaction.png` });
    });

    await step('Per-step failure/continue, timeout/cancel/retry and stale timer guards remain functional', async () => {
      await retry(id, 'failure');
      assert.deepEqual((await get(id)).prepSteps.map(step => step.status), ['passed', 'failed', 'skipped']);
      await recipe(id); await expand('.advanced-recipe'); await page.locator('[name="stopOnError"]').uncheck(); await saveRecipe();
      await retry(id, 'failure');
      assert.deepEqual((await get(id)).prepSteps.map(step => step.status), ['passed', 'failed', 'passed']);
      assert.equal((await get(id)).prepStatus, 'failed');
      await retry(id, 'timeout'); assert.equal((await get(id)).prepStatus, 'timeout');
      await details(id); await expand('.check-details'); await page.locator('#demo-outcome').selectOption('success');
      await page.locator('#sandbox-check').click(); await page.locator('#cancel-check').click();
      await page.waitForTimeout(1800); assert.equal((await get(id)).preparedRevision, null);
      await retry(id); assert.equal((await get(id)).prepStatus, 'ready');
      await details(id); await page.locator('#sandbox-check').click();
      await recipe(id); await page.locator('#command-list textarea').first().fill('printf "Changed while checking"'); await saveRecipe();
      await page.waitForTimeout(1800); assert.equal((await get(id)).preparedRevision, null);
    });

    await step('Form validation and inert command text are retained', async () => {
      await recipe(id); await page.locator('#command-list textarea').first().fill(''); await saveRecipe();
      if (await page.locator('#recipe-editor [role="alert"]').count()) {
        assert.match(await page.locator('#recipe-editor [role="alert"]').innerText(), /команд|пуст/i);
      } else {
        await retry(id); assert.notEqual((await get(id)).prepStatus, 'ready');
      }
      await recipe(id); await page.locator('#command-list textarea').first().fill('printf \'<img src=x onerror="window.__commandRan=true">\''); await saveRecipe();
      await retry(id);
      assert.equal(await page.evaluate(() => window.__commandRan), undefined);
      assert.equal(await page.locator('#prep-panel img').count(), 0);
    });

    await step('File metadata, explicit skill conversion and ZIP drop preserve honest composition', async () => {
      await open();
      await page.locator('#source-file').setInputFiles({ name: 'plain-skill.md', mimeType: 'text/markdown', buffer: Buffer.from('Мой повторяемый процесс') });
      await page.locator('[name="md-choice"][value="skill"]').check();
      await action('preview-import').click(); const converted = await confirm();
      assert((await get(converted)).skills.length > 0);
      await open(); await page.locator('#source-file').setInputFiles({ name: 'SKILL.md', mimeType: 'text/markdown', buffer: Buffer.from('---\nname: actual-demo-skill\ndescription: Local metadata\n---\nActual body') });
      await page.waitForFunction(() => window.__prototypeState.importFlow?.hasFrontmatter === true);
      await action('preview-import').click(); const actual = await confirm(); assert.equal((await get(actual)).name, 'actual-demo-skill');
      await open();
      const transfer = await page.evaluateHandle(() => { const dt = new DataTransfer(); dt.items.add(new File(['demo archive'], 'hermes-skills.zip', { type: 'application/zip' })); return dt; });
      await page.locator('#file-drop-zone').dispatchEvent('drop', { dataTransfer: transfer });
      await page.waitForFunction(() => window.__prototypeState.importFlow?.fileName === 'hermes-skills.zip');
      await action('preview-import').click(); const zip = await confirm();
      assert.equal((await get(zip)).recognition, 'unknown'); assert.equal((await get(zip)).skills.length, 0);
    });

    await step('Native plugin intent preserves original format; compatibility conflict is explicit', async () => {
      await open(); await action('native-intent').click();
      await page.locator('#source-ref').fill('https://github.com/example/native-plugin');
      await action('preview-import').click(); const plugin = await confirm();
      assert.match((await get(plugin)).nativeFormat, /Claude plugin/);
      assert.deepEqual((await get(plugin)).compatibleRuntimes, ['claude']);
      await page.locator('#task-runtime').selectOption('codex');
      await open('codex'); await action('native-intent').click();
      await page.locator('#source-ref').fill('https://github.com/example/conflicting-plugin'); await action('preview-import').click();
      const oldIds = new Set((await sets()).map(set => set.id));
      await page.locator('#import-panel').getByRole('button', { name: /Claude Code/ }).click();
      let added = (await sets()).find(set => !oldIds.has(set.id));
      if (!added) { const nextId = await confirm(); added = await get(nextId); }
      await done(added.id); assert.equal((await get(added.id)).runtimeId, 'claude');
      assert.equal((await state()).selectedRuntimeId, 'codex');
    });

    await step('External web capability stays independent and provider changes invalidate preparation', async () => {
      await open(); await page.locator('[data-action="catalog-pick"][data-catalog="web"]').click(); const web = await confirm();
      assert.notEqual((await get(web)).prepStatus, 'ready');
      await page.locator('#web-demo-outcome').selectOption('success'); await page.locator('#web-check').click(); await retry(web);
      assert.equal((await get(web)).prepStatus, 'ready'); await action('select-set', web).click();
      await page.locator('#web-provider').selectOption('other');
      assert.equal((await get(web)).preparedRevision, null); assert.notEqual((await state()).selectedSetId, web);
    });

    if (concept === 'b') await step('Profiles keep readiness on overlay edits and pin technical changes until explicit refresh', async () => {
      await reset(); await details('defaultset');
      await page.locator('[name="setName"]').fill('Новое имя'); await page.locator('[name="instructions"]').fill('Новый текст'); await page.locator('#set-editor [type="submit"]').click();
      assert.equal(await page.locator('[data-action="activate-profile"][data-profile="p1"]').isEnabled(), true);
      await changeSource('defaultset', '@dzhechkov/harness-cli@0.8.49'); await done('defaultset');
      assert.equal(await page.locator('[data-action="activate-profile"][data-profile="p1"]').isDisabled(), true);
      await page.locator('#profile-editor [type="submit"]').click();
      assert.equal(await page.locator('[data-action="activate-profile"][data-profile="p1"]').isEnabled(), true);
    });
    if (concept === 'c') await step('Matrix keeps overlay edits selectable and tracks technical preparation', async () => {
      await reset(); await details('defaultset'); await page.locator('[name="setName"]').fill('Новое имя'); await page.locator('#set-editor [type="submit"]').click();
      assert.equal(await page.locator('[data-action="matrix-select"][data-runtime="claude"][data-set="defaultset"]').count(), 1);
      await changeSource('defaultset', '@dzhechkov/harness-cli@0.8.49');
      assert.equal(await page.locator('[data-action="matrix-select"][data-runtime="claude"][data-set="defaultset"]').count(), 0);
      await done('defaultset'); assert.equal(await page.locator('[data-action="matrix-select"][data-runtime="claude"][data-set="defaultset"]').count(), 1);
    });

    await step('Keyboard, mobile layout, draft reset and no-ready empty state', async () => {
      await reset(); await page.locator('#task-text').fill('Черновик'); await action('new-task').click(); assert.equal((await state()).task, '');
      await page.getByTestId('runtime-toggle-codex').focus(); await page.keyboard.press('Space'); assert.equal(await page.getByTestId('runtime-toggle-codex').evaluate(el => el === document.activeElement), true);
      await page.locator('#task-runtime').focus(); await page.keyboard.press('Tab'); assert.equal(await page.locator('#task-set').evaluate(el => el === document.activeElement), true);
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        const layout = await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth })); assert(layout.page <= layout.viewport); result.layouts.push(layout);
      }
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({ path: `${dir}${concept}-mobile.png`, fullPage: true }); await page.locator('#task-composer').screenshot({ path: `${dir}${concept}-mobile-composer.png` });
      await details('defaultset'); await page.locator('#bundle-editor').screenshot({ path: `${dir}${concept}-mobile-editor.png` });
      await recipe('defaultset'); assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await action('cancel-recipe').click(); await page.getByTestId('runtime-toggle-claude').uncheck(); await page.getByTestId('runtime-toggle-opencode').uncheck(); assert.equal(await page.getByTestId('send-task').isDisabled(), true);
    });
    result.result = 'PASS';
  } catch (error) {
    result.result = 'FAIL'; result.failedStep = current; result.failure = error.stack;
    await page.screenshot({ path: `${dir}${concept}-failure.png`, fullPage: true }).catch(() => {});
  } finally { await context.close(); }
}
await Promise.all(['a', 'b', 'c'].map(verify));
await browser.close();
report.result = report.concepts.every(concept => concept.result === 'PASS') && !report.errors.length && !report.externalRequests.length ? 'PASS' : 'FAIL';
await writeFile(`${dir}verification-simplified.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
if (report.result !== 'PASS') process.exitCode = 1;
