import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

// Only drives the local standalone mock. Shell recipe strings are never executed.
const base = process.env.RUNTIME_PROTOTYPE_URL || 'http://127.0.0.1:3217';
const evidence = fileURLToPath(new URL('./evidence/', import.meta.url));
await mkdir(evidence, { recursive: true });
const browser = await chromium.launch();
const report = { checkedAt: new Date().toISOString(), browser: browser.version(), scope: 'Expanded A/B/C mock UX only; no shell, provider or E2B execution', concepts: [], errors: [], externalRequests: [] };
report.sourceHashes = Object.fromEntries(await Promise.all(['index.html', 'app.js', 'styles.css', 'verify-expanded.mjs'].map(async file => [file, createHash('sha256').update(await readFile(new URL(file, import.meta.url))).digest('hex')])));

async function verify(concept) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  const result = { concept, checks: [], layouts: [] };
  report.concepts.push(result);
  let currentStep = '';
  const state = () => page.evaluate(() => window.__prototypeState);
  const allSets = async () => (await state()).runtimes.flatMap(runtime => runtime.sets);
  const bundle = async id => (await allSets()).find(set => set.id === id);
  const byAction = (action, id) => page.locator(`[data-action="${action}"]${id ? `[data-set="${id}"]` : ''}`);
  const step = async (name, action) => { currentStep = name; await action(); result.checks.push(name); };
  const reset = () => byAction('reset').click();
  const openImport = async (kind = 'manual') => {
    await page.locator('[data-action="detail-runtime"][data-runtime="claude"]').click();
    await page.locator('[data-action="add-set"][data-runtime="claude"]').click();
    await page.locator('#source-kind').selectOption(kind);
  };
  const finishImport = async () => {
    const oldIds = new Set((await allSets()).map(set => set.id));
    await byAction('confirm-import').click();
    const added = (await allSets()).find(set => !oldIds.has(set.id));
    assert(added, 'Import must add one library record');
    return added.id;
  };
  const edit = async id => { await byAction('edit-set', id).click(); };
  const save = async () => { await page.locator('#set-editor [type="submit"]').click(); };
  const prep = async (id, outcome = 'success') => {
    await byAction('prep-set', id).click();
    await page.locator('#demo-outcome').selectOption(outcome);
    await page.locator('#syntax-check').click();
    assert.equal(await page.locator('#sandbox-check').isEnabled(), true, `Ready to simulate preparation of ${id}`);
    await page.locator('#sandbox-check').click();
    await page.waitForFunction(id => {
      const set = window.__prototypeState.runtimes.flatMap(runtime => runtime.sets).find(set => set.id === id);
      return set && set.prepStatus !== 'running';
    }, id, { timeout: 15000 });
  };
  page.on('pageerror', error => report.errors.push(`${concept}: ${error.message}`));
  page.on('request', request => {
    if (new URL(request.url()).origin !== new URL(base).origin) report.externalRequests.push(request.url());
  });
  try {
    await page.goto(`${base}/?concept=${concept}`);
    await step('Initial runtime filtering, defaults and independent capability state', async () => {
      assert.deepEqual(await page.locator('#task-runtime option').evaluateAll(options => options.map(option => option.value)), ['claude', 'codex']);
      assert.equal((await state()).web.status, 'disconnected');
      await page.getByTestId('check-runtime-opencode').click();
      assert.equal(await page.locator('#task-runtime option[value="opencode"]').count(), 1);
      await page.getByTestId('check-outcome-opencode').selectOption('error');
      await page.getByTestId('check-runtime-opencode').click();
      assert.equal(await page.locator('#task-runtime option[value="opencode"]').count(), 0);
      await page.locator('[data-action="default-runtime"][data-runtime="codex"]').click();
      assert.equal((await state()).selectedRuntimeId, 'codex');
      await page.locator('#task-runtime').selectOption('claude');
      await page.locator('[data-action="default-runtime"][data-runtime="codex"]').click();
      assert.equal((await state()).selectedRuntimeId, 'claude');
      await byAction('new-task').click();
      assert.equal((await state()).selectedRuntimeId, 'codex');
      await reset();
      await page.locator('#task-text').fill('Сохранить этот черновик при настройке набора');
      await page.screenshot({ path: `${evidence}${concept}-desktop.png`, fullPage: true });
    });

    let id;
    await step('Catalog → preview → added source does not activate or change default', async () => {
      await openImport('catalog');
      await page.locator('[data-action="catalog-pick"][data-catalog="feature"]').click();
      assert.match(await page.locator('#import-panel').innerText(), /1\.5\.18/);
      await page.locator('#import-panel').screenshot({ path: `${evidence}${concept}-import-preview.png` });
      const before = await state();
      id = await finishImport();
      assert.equal((await bundle(id)).prepStatus, 'added');
      assert.equal((await state()).selectedSetId, before.selectedSetId);
      assert.equal((await state()).runtimes[0].defaultSetId, before.runtimes[0].defaultSetId);
      assert.equal(await byAction('select-set', id).isDisabled(), true);
      assert.equal((await state()).task, 'Сохранить этот черновик при настройке набора');
    });

    await step('Ordered arbitrary shell recipe: add, reorder, remove; cwd/timeout/stop policy', async () => {
      await edit(id);
      if (!(await page.locator('#command-list textarea').count())) await byAction('add-command').click();
      await page.locator('#command-list textarea').first().fill('export UX_DEMO=hello');
      await byAction('add-command').click();
      await page.locator('#command-list textarea').last().fill('cd /workspace/project');
      await byAction('add-command').click();
      await page.locator('#command-list textarea').last().fill('printf "%s" "$UX_DEMO"');
      await byAction('move-command-up').last().click();
      assert.deepEqual(await page.locator('#command-list textarea').evaluateAll(nodes => nodes.map(node => node.value)), ['export UX_DEMO=hello', 'printf "%s" "$UX_DEMO"', 'cd /workspace/project']);
      await byAction('move-command-down').nth(1).click();
      await byAction('add-command').click();
      await byAction('delete-command').last().click();
      await page.locator('.advanced-recipe summary').click();
      await page.locator('[name="workdir"]').fill('/workspace');
      await page.locator('[name="timeout"]').fill('30');
      assert.equal(await page.locator('[name="stopOnError"]').isChecked(), true);
      await save();
      const saved = await bundle(id);
      assert.deepEqual(saved.recipe.steps.map(step => step.text), ['export UX_DEMO=hello', 'cd /workspace/project', 'printf "%s" "$UX_DEMO"']);
      assert.equal(saved.recipe.workdir, '/workspace');
      assert.equal(Number(saved.recipe.timeout), 30);
      assert.equal(saved.preparedRevision, null);
    });

    await step('Form validation is separate from simulated sandbox, success logs and explicit activation', async () => {
      await byAction('prep-set', id).click();
      assert.equal(await page.locator('#sandbox-check').isDisabled(), true);
      await page.locator('#syntax-check').click();
      assert.equal((await bundle(id)).syntaxValidRevision, (await bundle(id)).revision);
      assert.equal((await bundle(id)).preparedRevision, null);
      await prep(id);
      assert.equal((await bundle(id)).prepStatus, 'ready');
      assert.equal((await bundle(id)).preparedRevision, (await bundle(id)).revision);
      assert.match((await bundle(id)).prepLog, /stdout|exit/i);
      assert.deepEqual((await bundle(id)).prepSteps.map(step => step.status), ['passed', 'passed', 'passed']);
      await byAction('select-set', id).click();
      assert.equal((await state()).selectedSetId, id);
      assert.equal((await state()).task, 'Сохранить этот черновик при настройке набора');
      await page.getByTestId('send-task').click();
      assert.match((await state()).sendResult, /макет|Сеть не использовалась|симуляц/i);
      await page.locator('#sets-panel').screenshot({ path: `${evidence}${concept}-interaction.png` });
    });

    await step('Editing source/version/recipe invalidates ready revision and repairs active composer', async () => {
      const previous = await bundle(id);
      await edit(id);
      await page.locator('#bundle-source-version').fill('1.5.19-demo');
      await page.locator('#command-list textarea').first().fill('printf "Updated recipe"');
      await save();
      const updated = await bundle(id);
      assert(updated.revision > previous.revision);
      assert.equal(updated.preparedRevision, null);
      assert.notEqual((await state()).selectedSetId, id);
      assert.equal(await byAction('select-set', id).isDisabled(), true);
      assert.equal((await state()).task, 'Сохранить этот черновик при настройке набора');
    });

    await step('Failure, timeout, cancellation, retry never leave stale readiness', async () => {
      await prep(id, 'failure');
      assert.equal((await bundle(id)).prepStatus, 'failed');
      assert.equal((await bundle(id)).preparedRevision, null);
      assert.match((await bundle(id)).prepLog, /stderr|exit 1|exit: 1/i);
      assert.deepEqual((await bundle(id)).prepSteps.map(step => step.status), ['passed', 'failed', 'skipped']);
      await edit(id);
      await page.locator('.advanced-recipe summary').click();
      await page.locator('[name="stopOnError"]').uncheck();
      await save();
      await prep(id, 'failure');
      assert.deepEqual((await bundle(id)).prepSteps.map(step => step.status), ['passed', 'failed', 'passed']);
      assert.equal((await bundle(id)).prepStatus, 'failed');
      await prep(id, 'timeout');
      assert.equal((await bundle(id)).prepStatus, 'timeout');
      await byAction('prep-set', id).click();
      await page.locator('#demo-outcome').selectOption('success');
      await page.locator('#syntax-check').click();
      await page.locator('#sandbox-check').click();
      await page.locator('#cancel-check').click();
      assert.equal((await bundle(id)).prepStatus, 'canceled');
      await page.waitForTimeout(2600);
      assert.equal((await bundle(id)).preparedRevision, null);
      await prep(id, 'success');
      assert.equal((await bundle(id)).prepStatus, 'ready');
    });

    await step('Editing during a running trial prevents delayed stale success', async () => {
      await byAction('prep-set', id).click();
      await page.locator('#demo-outcome').selectOption('success');
      await page.locator('#syntax-check').click();
      await page.locator('#sandbox-check').click();
      await edit(id);
      await page.locator('#bundle-source-ref').fill('changed-during-trial-demo');
      await save();
      await page.waitForTimeout(2000);
      assert.equal((await bundle(id)).preparedRevision, null);
      assert.notEqual((await bundle(id)).prepStatus, 'ready');
      await byAction('prep-set', id).click();
      await page.locator('#syntax-check').click();
      await page.locator('#sandbox-check').click();
      await page.getByTestId('runtime-toggle-claude').uncheck();
      await page.waitForTimeout(1500);
      assert.equal((await bundle(id)).preparedRevision, null);
      assert.notEqual((await bundle(id)).prepStatus, 'ready');
      await page.getByTestId('runtime-toggle-claude').check();
    });

    await step('Recipe text and file preview render inertly; form rejects an empty command', async () => {
      await edit(id);
      await page.locator('#command-list textarea').first().fill('');
      await save();
      if (await page.locator('#set-editor').count()) {
        assert.equal(await page.locator('#set-editor [role="alert"]').count(), 1);
        await page.locator('#command-list textarea').first().fill('printf \'<img src=x onerror="window.__recipeExecuted=true">\'');
        await save();
      } else {
        await byAction('prep-set', id).click();
        await page.locator('#syntax-check').click();
        assert.equal(await page.locator('#sandbox-check').isDisabled(), true);
        await edit(id);
        await page.locator('#command-list textarea').first().fill('printf \'<img src=x onerror="window.__recipeExecuted=true">\'');
        await save();
      }
      await prep(id);
      assert.equal(await page.evaluate(() => window.__recipeExecuted), undefined);
      assert.equal(await page.locator('#prep-panel img').count(), 0);
    });

    await step('Plain Markdown requires explicit instructions-or-skill choice; uploaded preview is local and inert', async () => {
      await openImport('file');
      await page.locator('#source-file').setInputFiles({ name: 'my-notes.md', mimeType: 'text/markdown', buffer: Buffer.from('# Мои правила\n<img src=x onerror="window.__fileExecuted=true">\nПроверяй источники.') });
      await page.locator('input[name="md-choice"]').first().waitFor();
      assert.match(await page.locator('#import-panel').innerText(), /Мои правила/);
      await byAction('preview-import').click();
      assert.equal(await page.locator('#import-panel [role="alert"]').count(), 1);
      await page.locator('[name="md-choice"][value="instructions"]').check();
      await byAction('preview-import').click();
      const fileId = await finishImport();
      assert.equal((await bundle(fileId)).sourceKind, 'file');
      assert.deepEqual((await bundle(fileId)).skills, []);
      assert.match((await bundle(fileId)).nativeFormat, /Markdown.*инструкции/);
      assert.match((await bundle(fileId)).instructions, /Мои правила/);
      await edit(fileId);
      assert.match(await page.locator('[name="instructions"]').inputValue(), /Проверяй источники/);
      await page.locator('[name="instructions"]').fill('Мои правила: обновлённый локальный текст');
      await save();
      assert.equal((await bundle(fileId)).instructions, 'Мои правила: обновлённый локальный текст');
      assert.equal(await page.evaluate(() => window.__fileExecuted), undefined);
      await openImport('file');
      await page.locator('#source-file').setInputFiles({ name: 'skill-notes.md', mimeType: 'text/markdown', buffer: Buffer.from('Повторяемая процедура') });
      await page.locator('[name="md-choice"][value="skill"]').check();
      await page.locator('#source-name').fill('Мой преобразованный навык');
      await page.locator('#source-description').fill('Повторяемая проверка');
      await byAction('preview-import').click();
      const skillId = await finishImport();
      assert.deepEqual((await bundle(skillId)).skills, ['Мой преобразованный навык']);
      await openImport('file');
      await page.locator('#source-file').setInputFiles({ name: 'SKILL.md', mimeType: 'text/markdown', buffer: Buffer.from('---\nname: actual-skill-demo\ndescription: Metadata from a local file\n---\nTest instructions') });
      await page.waitForFunction(() => window.__prototypeState.importFlow?.hasFrontmatter === true);
      assert.equal(await page.locator('#source-name').inputValue(), 'actual-skill-demo');
      await byAction('preview-import').click();
      const frontmatterId = await finishImport();
      assert.deepEqual((await bundle(frontmatterId)).skills, ['actual-skill-demo']);
    });

    await step('ZIP drop, repository and pinned npm sources all provide preview without network', async () => {
      await openImport('file');
      const transfer = await page.evaluateHandle(() => { const transfer = new DataTransfer(); transfer.items.add(new File(['mock archive, intentionally not a real zip'], 'hermes-skills.zip', { type: 'application/zip' })); return transfer; });
      await page.locator('#file-drop-zone').dispatchEvent('drop', { dataTransfer: transfer });
      await page.waitForFunction(() => window.__prototypeState.importFlow?.fileName === 'hermes-skills.zip');
      await byAction('preview-import').click();
      assert.match(await page.locator('#import-panel').innerText(), /не распакован|не распаковывал|симулирован/i);
      await finishImport();
      await openImport('link');
      await page.locator('#source-ref').fill('https://github.com/example/research-kit');
      await page.locator('#source-version').fill('demo-commit-a1b2c3');
      await byAction('preview-import').click();
      const repoId = await finishImport();
      assert.equal((await bundle(repoId)).sourceVersion, 'demo-commit-a1b2c3');
      await openImport('npm');
      await page.locator('#source-ref').fill('@dzhechkov/harness-cli');
      await page.locator('#source-version').fill('0.8.48');
      await byAction('preview-import').click();
      const npmId = await finishImport();
      assert.equal((await bundle(npmId)).sourceKind, 'npm');
      assert.equal((await bundle(npmId)).sourceVersion, '0.8.48');
      assert.equal((await bundle(npmId)).preparedRevision, null);
    });

    await step('Native Claude plugin retains components and explains incompatible runtime without conversion', async () => {
      await openImport('plugin');
      await page.locator('#source-ref').fill('https://github.com/example/claude-native-plugin');
      await page.locator('#source-version').fill('1.2.3');
      await byAction('preview-import').click();
      assert.match(await page.locator('#import-panel').innerText(), /hooks\/API|hooks.*не поддерж/i);
      const pluginId = await finishImport();
      const plugin = await bundle(pluginId);
      assert(plugin.hooks.length > 0 && plugin.mcp.length > 0 && plugin.scripts.length > 0);
      await edit(pluginId);
      await page.locator('#bundle-runtime').selectOption('codex');
      await save();
      await byAction('prep-set', pluginId).click();
      assert.equal(await page.locator('#sandbox-check').isDisabled(), true);
      assert.match(await page.locator('#prep-panel').innerText(), /только в Claude|не подходит|не поддерж/i);
      assert.equal((await bundle(pluginId)).nativeFormat, 'Claude plugin');
    });

    await step('External web dependency is independent; provider change invalidates preparation', async () => {
      await openImport('catalog');
      await page.locator('[data-action="catalog-pick"][data-catalog="web"]').click();
      const webId = await finishImport();
      await byAction('prep-set', webId).click();
      await page.locator('#syntax-check').click();
      assert.equal(await page.locator('#sandbox-check').isDisabled(), true);
      await page.locator('#web-demo-outcome').selectOption('error');
      await page.locator('#web-check').click();
      assert.equal((await state()).web.status, 'error');
      await page.locator('#web-demo-outcome').selectOption('success');
      await page.locator('#web-check').click();
      assert.equal((await state()).web.status, 'connected');
      await prep(webId);
      assert.equal((await bundle(webId)).prepStatus, 'ready');
      await byAction('select-set', webId).click();
      await page.locator('#web-provider').selectOption('other');
      assert.equal((await state()).web.status, 'disconnected');
      assert.equal((await bundle(webId)).preparedRevision, null);
      assert.notEqual((await state()).selectedSetId, webId);
    });

    if (concept === 'b') await step('B profile pins bundle revision and becomes unavailable after bundle edit', async () => {
      await reset();
      const before = (await state()).profiles[0];
      assert.equal(before.setRevision, 1);
      await edit('defaultset');
      await page.locator('#bundle-source-version').fill('2-demo');
      await save();
      assert.equal((await state()).profiles[0].setRevision, 1);
      assert.equal(await page.locator('[data-action="activate-profile"][data-profile="p1"]').isDisabled(), true);
      await prep('defaultset');
      assert.equal(await page.locator('[data-action="activate-profile"][data-profile="p1"]').isDisabled(), true);
      await page.locator('#profile-editor [type="submit"]').click();
      assert.equal((await state()).profiles[0].setRevision, (await state()).runtimes[0].sets[0].revision);
      await page.locator('[data-action="activate-profile"][data-profile="p1"]').click();
      assert.equal((await state()).selectedSetId, 'defaultset');
    });
    if (concept === 'c') await step('C only prepared combinations selectable; bundle change removes stale matrix cell', async () => {
      await reset();
      await page.locator('[data-action="matrix-select"][data-runtime="claude"][data-set="defaultset"]').click();
      await edit('defaultset');
      await page.locator('#bundle-source-version').fill('2-demo');
      await save();
      assert.equal(await page.locator('[data-action="matrix-select"][data-runtime="claude"][data-set="defaultset"]').count(), 0);
      await prep('defaultset');
      await page.locator('[data-action="matrix-select"][data-runtime="claude"][data-set="defaultset"]').click();
      assert.equal((await state()).selectedSetId, 'defaultset');
    });

    await step('Keyboard, mobile layout and fresh-task defaults remain usable', async () => {
      await reset();
      await byAction('prep-set', 'defaultset').click();
      await page.locator('#syntax-check').click();
      await page.locator('#sandbox-check').click();
      await reset();
      await page.waitForTimeout(800);
      assert.equal((await state()).prepRun, null);
      assert.equal((await state()).runtimes[0].sets.length, 2);
      await page.locator('#task-text').fill('Черновик для сброса');
      await page.locator('#task-runtime').selectOption('codex');
      await byAction('new-task').click();
      assert.equal((await state()).selectedRuntimeId, 'claude');
      assert.equal((await state()).task, '');
      await page.getByTestId('runtime-toggle-codex').focus();
      await page.keyboard.press('Space');
      assert.equal(await page.getByTestId('runtime-toggle-codex').evaluate(el => document.activeElement === el), true);
      await page.locator('#task-runtime').focus();
      await page.keyboard.press('Tab');
      assert.equal(await page.locator('#task-set').evaluate(el => document.activeElement === el), true);
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        const layout = await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth }));
        assert(layout.page <= layout.viewport, JSON.stringify(layout));
        result.layouts.push(layout);
      }
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({ path: `${evidence}${concept}-mobile.png`, fullPage: true });
      await page.locator('#task-composer').screenshot({ path: `${evidence}${concept}-mobile-composer.png` });
      await edit('defaultset');
      const layout = await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth }));
      assert(layout.page <= layout.viewport, `Mobile editor overflow ${JSON.stringify(layout)}`);
      await page.locator('#bundle-editor').screenshot({ path: `${evidence}${concept}-mobile-editor.png` });
      await byAction('cancel-set').click();
      await page.getByTestId('runtime-toggle-claude').uncheck();
      await page.getByTestId('runtime-toggle-opencode').uncheck();
      assert.equal(await page.getByTestId('send-task').isDisabled(), true);
    });
    result.result = 'PASS';
  } catch (error) {
    result.result = 'FAIL';
    result.failedStep = currentStep;
    result.failure = error.stack;
    await page.screenshot({ path: `${evidence}${concept}-failure.png`, fullPage: true }).catch(() => {});
  } finally { await context.close(); }
}

await Promise.all(['a', 'b', 'c'].map(verify));
await browser.close();
report.result = report.concepts.every(result => result.result === 'PASS') && !report.errors.length && !report.externalRequests.length ? 'PASS' : 'FAIL';
await writeFile(`${evidence}verification-expanded.json`, JSON.stringify(report, null, 2) + '\n');
await writeFile(`${evidence}verification.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
if (report.result !== 'PASS') process.exitCode = 1;
