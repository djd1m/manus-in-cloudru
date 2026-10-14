import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

const productionScript = join(import.meta.dirname, 'docs-drift.mjs');

async function put(root, path, content) {
  const target = join(root, path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content);
}

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'docs-drift-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'scripts'), { recursive: true });
  await copyFile(productionScript, join(root, 'scripts/docs-drift.mjs'));
  const features = ['alpha', 'beta'].map((id, index) => ({
    id,
    docs: [`openspec/changes/cloudru-manus-web/specs/${id}/spec.md`],
    sourceFiles: [`src/${id}.ts`],
    sourceDirs: [`src/${id}`],
    acceptance: { [`AC-00${index + 1}`]: [`tests/${id}.test.mjs`] },
    mode: 'local',
    verify: id === 'alpha' ? ['shared', 'unique-a', 'shared'] : ['shared', 'unique-b'],
  }));
  await put(root, 'docs/evidence/feature-manifest.json', JSON.stringify({ schemaVersion: 1, features }));
  await put(root, 'docs/evidence/feature-hashes.json', '{"prior":"unchanged"}\n');
  await put(root, 'openspec/changes/cloudru-manus-web/acceptance-map.md',
    '| AC-001 | alpha | `tests/alpha.test.mjs` |\n| AC-002 | beta | `tests/beta.test.mjs` |\n');
  for (const feature of features) {
    await put(root, feature.docs[0], `# ${feature.id}\n${Object.keys(feature.acceptance)[0]}\n`);
    await put(root, feature.sourceFiles[0], `export const name = '${feature.id}';\n`);
    await put(root, `${feature.sourceDirs[0]}/entry.ts`, 'export const entry = true;\n');
    await put(root, Object.values(feature.acceptance)[0][0], '// fixture test\n');
  }
  await put(root, 'package.json', JSON.stringify({ private: true, scripts: Object.fromEntries(
    ['shared', 'unique-a', 'unique-b'].map((name) => [name, `node fixture-command.mjs ${name}`]),
  ) }));
  await put(root, 'fixture-command.mjs', `
import { appendFile, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
const name = process.argv[2];
await appendFile('invocations.log', name + '\\n');
const actions = JSON.parse(process.env.FIXTURE_ACTIONS || '{}')[name] || [];
for (const action of actions) {
  if (action.op === 'fail') process.exit(17);
  if (action.op === 'write') {
    await mkdir(dirname(action.path), { recursive: true });
    await writeFile(action.path, action.content);
  }
  if (action.op === 'delete') await rm(action.path);
  if (action.op === 'block-publication') {
    await rename('docs/evidence/feature-hashes.json', 'docs/evidence/old-record.json');
    await mkdir('docs/evidence/feature-hashes.json');
  }
}
`);
  return root;
}

function run(root, action = 'record', extra = [], actions = {}) {
  return spawnSync(process.execPath, ['scripts/docs-drift.mjs', action, ...extra], {
    cwd: root, encoding: 'utf8', env: { ...process.env, FIXTURE_ACTIONS: JSON.stringify(actions) },
  });
}

async function invocations(root) {
  return (await readFile(join(root, 'invocations.log'), 'utf8').catch(() => '')).trim().split('\n').filter(Boolean);
}

test('shared command runs once in first-occurrence order and records both features', async (t) => {
  const root = await fixture(t);
  const result = run(root);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(await invocations(root), ['shared', 'unique-a', 'unique-b']);
  assert.match(result.stdout, /verifying alpha, beta: npm run shared/);
  const records = JSON.parse(await readFile(join(root, 'docs/evidence/feature-hashes.json'), 'utf8'));
  assert.deepEqual(records.alpha.passed, ['npm run shared', 'npm run unique-a', 'npm run shared']);
  assert.deepEqual(records.beta.passed, ['npm run shared', 'npm run unique-b']);
  assert.equal(records.alpha.mode, 'local');
  assert.equal(records.prior, 'unchanged');
  assert.equal(run(root, 'check').status, 0);
  assert.equal(run(root).status, 0);
  assert.deepEqual(await invocations(root), ['shared', 'unique-a', 'unique-b', 'shared', 'unique-a', 'unique-b']);
  await put(root, 'src/alpha.ts', '// drift\n');
  const check = run(root, 'check');
  assert.equal(check.status, 1);
  assert.match(check.stderr, /changed since passing verification/);
});

test('later unique failure leaves complete prior record bytes intact', async (t) => {
  const root = await fixture(t);
  const path = join(root, 'docs/evidence/feature-hashes.json');
  const prior = await readFile(path);
  const result = run(root, 'record', [], { 'unique-b': [{ op: 'fail' }] });
  assert.equal(result.status, 17);
  assert.deepEqual(await invocations(root), ['shared', 'unique-a', 'unique-b']);
  assert.match(result.stderr, /beta verification failed \(unique-b\)/);
  assert.deepEqual(await readFile(path), prior);
});

for (const [label, action] of [
  ['source mutation', { op: 'write', path: 'src/alpha.ts', content: '// changed\n' }],
  ['document mutation', { op: 'write', path: 'openspec/changes/cloudru-manus-web/specs/alpha/spec.md', content: 'AC-001 changed\n' }],
  ['manifest mutation', { op: 'write', path: 'docs/evidence/feature-manifest.json', content: '{"schemaVersion":2}\n' }],
  ['acceptance map mutation', { op: 'write', path: 'openspec/changes/cloudru-manus-web/acceptance-map.md', content: 'changed\n' }],
  ['discovered file addition', { op: 'write', path: 'src/alpha/added.ts', content: 'new\n' }],
  ['discovered file deletion', { op: 'delete', path: 'src/alpha/entry.ts' }],
]) {
  test(`${label} rejects all records`, async (t) => {
    const root = await fixture(t);
    const path = join(root, 'docs/evidence/feature-hashes.json');
    const prior = await readFile(path);
    const result = run(root, 'record', [], { 'unique-b': [action] });
    assert.equal(result.status, 1, result.stderr);
    assert.deepEqual(await readFile(path), prior);
    assert.equal((await readdir(join(root, 'docs/evidence'))).filter((name) => name.endsWith('.tmp')).length, 0);
  });
}

test('feature selection runs only selected commands and keeps other record', async (t) => {
  const root = await fixture(t);
  assert.equal(run(root).status, 0);
  const path = join(root, 'docs/evidence/feature-hashes.json');
  const before = JSON.parse(await readFile(path, 'utf8'));
  await rm(join(root, 'invocations.log'));
  const result = run(root, 'record', ['--feature=alpha']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(await invocations(root), ['shared', 'unique-a']);
  const after = JSON.parse(await readFile(path, 'utf8'));
  assert.deepEqual(after.beta, before.beta);
  assert.equal(run(root, 'check').status, 0);
});

test('unknown feature executes no commands and preserves evidence', async (t) => {
  const root = await fixture(t);
  const path = join(root, 'docs/evidence/feature-hashes.json');
  const prior = await readFile(path);
  const result = run(root, 'record', ['--feature=missing']);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Unknown feature missing/);
  assert.deepEqual(await invocations(root), []);
  assert.deepEqual(await readFile(path), prior);
});

test('handled publication failure removes sibling temporary file', async (t) => {
  const root = await fixture(t);
  const result = run(root, 'record', [], { 'unique-b': [{ op: 'block-publication' }] });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /EISDIR/);
  const files = await readdir(join(root, 'docs/evidence'));
  assert.equal(files.filter((name) => name.endsWith('.tmp')).length, 0);
  assert.equal(await readFile(join(root, 'docs/evidence/old-record.json'), 'utf8'), '{"prior":"unchanged"}\n');
});
