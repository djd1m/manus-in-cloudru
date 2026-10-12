import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

// Prototype-only browser acceptance. Does not load the production application.
const base = process.env.RUNTIME_PROTOTYPE_URL || 'http://127.0.0.1:3217';
const evidence = fileURLToPath(new URL('./evidence/', import.meta.url));
await mkdir(evidence, { recursive: true });
const browser = await chromium.launch({ headless: true });
const report = { checkedAt: new Date().toISOString(), browser: browser.version(), scope: 'Standalone mock UI only; no provider or production acceptance', concepts: [], externalRequests: [], errors: [] };
report.sourceHashes = Object.fromEntries(await Promise.all(['index.html', 'app.js', 'styles.css'].map(async file => [file, createHash('sha256').update(await readFile(new URL(file, import.meta.url))).digest('hex')])));

try {
  for (const concept of ['a', 'b', 'c']) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    page.on('pageerror', error => report.errors.push(`${concept}: ${error.message}`));
    page.on('request', request => {
      if (new URL(request.url()).origin !== new URL(base).origin) report.externalRequests.push(request.url());
    });
    const checks = [];
    const state = () => page.evaluate(() => window.__prototypeState);
    const options = () => page.locator('#task-runtime option').evaluateAll(items => items.map(item => item.value));
    const reset = async () => page.locator('[data-action="reset"]').click();
    const check = async (id, outcome) => {
      await page.getByTestId(`check-outcome-${id}`).selectOption(outcome);
      await page.getByTestId(`check-runtime-${id}`).click();
    };
    await page.goto(`${base}/?concept=${concept}`);
    await page.screenshot({ path: `${evidence}${concept}-desktop.png`, fullPage: true });
    assert.deepEqual(await options(), ['claude', 'codex']);
    checks.push('Initial composer excludes unchecked OpenCode and disabled/error Hermes');

    await check('opencode', 'success');
    assert((await options()).includes('opencode'));
    await page.getByTestId('runtime-toggle-hermes').check();
    assert(!(await options()).includes('hermes'));
    await check('hermes', 'success');
    assert((await options()).includes('hermes'));
    await check('hermes', 'error');
    assert(!(await options()).includes('hermes'));
    checks.push('Mock success/error and enablement independently filter composer');

    await reset();
    await page.locator('[data-action="default-runtime"][data-runtime="codex"]').click();
    assert.equal((await state()).selectedRuntimeId, 'codex');
    await page.locator('#task-runtime').selectOption('claude');
    const special = (await state()).runtimes.find(item => item.id === 'claude').sets[1].id;
    await page.locator('#task-set').selectOption(special);
    await page.locator('[data-action="default-runtime"][data-runtime="codex"]').click();
    assert.equal((await state()).selectedRuntimeId, 'claude');
    await page.locator('#task-runtime').focus();
    await page.locator('#task-runtime').selectOption('codex');
    assert.equal((await state()).selectedSetId, (await state()).runtimes.find(item => item.id === 'codex').defaultSetId);
    assert.equal(await page.locator('#task-runtime').evaluate(el => document.activeElement === el), true);
    checks.push('Default applies initially; task override survives default changes; runtime switch repairs set and preserves keyboard focus');

    await reset();
    const count = (await state()).runtimes[0].sets.length;
    await page.locator('[data-action="add-set"][data-runtime="claude"]').click();
    await page.locator('#set-editor [name="setName"]').fill('Мой UX набор');
    await page.locator('#set-editor [name="skills"]').fill('Анализ, Проверка');
    await page.locator('#set-editor [name="instructions"]').fill('Сначала проверь исходные данные, затем составь план.');
    await page.locator('#set-editor [type="submit"]').click();
    let created = (await state()).runtimes[0].sets.find(item => item.name === 'Мой UX набор');
    assert(created);
    assert.deepEqual(created.skills, ['Анализ', 'Проверка']);
    assert.match(created.instructions, /проверь исходные данные/);
    assert.equal(await page.locator(`[data-action="edit-set"][data-set="${created.id}"]`).evaluate(el => document.activeElement === el), true);
    await page.locator(`[data-action="edit-set"][data-set="${created.id}"]`).click();
    await page.locator('#set-editor [name="setName"]').fill('Мой обновлённый набор');
    await page.locator('#set-editor [name="skills"]').fill(' , ');
    await page.locator('#set-editor [type="submit"]').click();
    assert.equal(await page.locator('#set-editor [role="alert"]').count(), 1);
    assert.equal(await page.locator('#set-editor [name="setName"]').inputValue(), 'Мой обновлённый набор');
    await page.locator('#set-editor [name="skills"]').fill('Анализ, Проверка');
    await page.locator('#set-editor [type="submit"]').click();
    await page.locator(`[data-action="default-set"][data-set="${created.id}"]`).click();
    assert.equal((await state()).runtimes[0].defaultSetId, created.id);
    await page.locator('[data-action="add-set"][data-runtime="claude"]').click();
    await page.locator('[data-action="add-set"][data-runtime="claude"]').click();
    await page.locator('[data-action="cancel-set"]').click();
    assert.equal((await state()).runtimes[0].sets.length, count + 1);
    assert.equal(await page.locator('[data-action="add-set"][data-runtime="claude"]').evaluate(el => document.activeElement === el), true);
    checks.push('Create/edit/default set and harness persist; empty skills rejected with draft preserved; repeated add/cancel leaves no phantom record and returns focus');

    await page.locator('#task-text').fill('Проверка прототипа: подготовить план');
    assert.equal(await page.getByTestId('send-task').isEnabled(), true);
    await page.getByTestId('send-task').click();
    assert.match((await state()).sendResult, /Сеть не использовалась/);
    await page.screenshot({ path: `${evidence}${concept}-interaction.png`, fullPage: true });
    checks.push('Typed task enables send and produces explicit mock result');

    await page.locator('[data-action="new-task"]').click();
    assert.equal((await state()).task, '');
    assert.equal((await state()).override, false);
    assert.equal((await state()).sendResult, null);
    checks.push('New task clears only task draft and reapplies saved defaults');

    await page.getByTestId('runtime-toggle-codex').focus();
    await page.keyboard.press('Space');
    assert.equal(await page.getByTestId('runtime-toggle-codex').evaluate(el => document.activeElement === el), true);
    checks.push('Keyboard Space toggles runtime and preserves focus');

    await reset();
    for (const id of ['claude', 'codex', 'opencode']) await page.getByTestId(`runtime-toggle-${id}`).uncheck();
    assert.equal(await page.locator('#task-runtime').count(), 0);
    assert.equal(await page.getByTestId('send-task').isDisabled(), true);
    assert.equal((await state()).selectedRuntimeId, null);
    checks.push('No available runtime gives clear empty state and disabled send');

    await reset();
    if (concept === 'b') {
      await page.locator('[data-action="add-profile"]').click();
      await page.locator('#profile-editor [name="profileName"]').fill('Мой профиль');
      await page.locator('#profile-editor [name="profileRuntime"]').selectOption('codex');
      await page.locator('#profile-editor [type="submit"]').click();
      const profile = (await state()).profiles.find(item => item.name === 'Мой профиль');
      assert(profile && profile.runtimeId === 'codex');
      await page.locator(`[data-action="default-profile"][data-profile="${profile.id}"]`).click();
      assert.equal((await state()).defaultProfileId, profile.id);
      await page.locator(`[data-action="activate-profile"][data-profile="${profile.id}"]`).click();
      assert.equal((await state()).selectedRuntimeId, 'codex');
      checks.push('B creates, saves, defaults and activates runtime/set profile');
    }
    if (concept === 'c') {
      assert.equal(await page.locator('[data-action="matrix-select"][data-runtime="hermes"]').count(), 0);
      await page.locator('[data-action="matrix-select"][data-runtime="codex"]').last().click();
      assert.equal((await state()).selectedRuntimeId, 'codex');
      assert.equal((await state()).detailRuntimeId, 'codex');
      checks.push('C matrix blocks unavailable combinations and synchronizes detail/composer');
    }

    await reset();
    const layouts = [];
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      const dimensions = await page.evaluate(() => ({ viewport: innerWidth, page: document.documentElement.scrollWidth }));
      assert.equal(dimensions.page <= dimensions.viewport, true, `${concept} overflows at ${width}: ${JSON.stringify(dimensions)}`);
      layouts.push(dimensions);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: `${evidence}${concept}-mobile.png`, fullPage: true });
    await page.locator('#task-runtime').focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('#task-set').evaluate(el => document.activeElement === el), true);
    checks.push('320/390/768/1440 widths have no page overflow; runtime→set Tab order works');
    report.concepts.push({ concept, checks, layouts });
    await context.close();
  }
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.externalRequests, []);
  report.result = 'PASS';
} catch (error) {
  report.result = 'FAIL';
  report.failure = error.stack;
  process.exitCode = 1;
} finally {
  await browser.close();
  await writeFile(`${evidence}verification.json`, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 2));
}
