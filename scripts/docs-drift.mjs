import { createHash, randomUUID } from 'node:crypto';
import { readFile, readdir, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const manifestPath = resolve(root, 'docs/evidence/feature-manifest.json');
const recordPath = resolve(root, 'docs/evidence/feature-hashes.json');
const mapPath = resolve(root, 'openspec/changes/cloudru-manus-web/acceptance-map.md');
const manifestBytes = await readFile(manifestPath);
const manifest = JSON.parse(manifestBytes.toString('utf8'));
const action = process.argv[2] ?? 'check';
const requestedFeature = process.argv.find((arg) => arg.startsWith('--feature='))?.slice('--feature='.length);
const errors = [];
let records = {};
try { records = JSON.parse(await readFile(recordPath, 'utf8')); } catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.features)) {
  throw new Error('Invalid documentation feature manifest');
}

const map = await readFile(mapPath, 'utf8');
const seenIds = new Set();
const mapRows = new Map();
for (const match of map.matchAll(/^\|\s*(AC-\d{3})\s*\|\s*([^|]+)\|\s*([^|]+)\|/gm)) {
  const id = match[1];
  if (mapRows.has(id)) errors.push(`duplicate acceptance-map row ${id}`);
  mapRows.set(id, { feature: match[2].trim(), tests: [...match[3].matchAll(/`([^`]+)`/g)].map((item) => item[1]) });
}

async function filesUnder(directory) {
  const entries = await readdir(resolve(root, directory), { withFileTypes: true });
  const paths = [];
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.next') continue;
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory()) paths.push(...await filesUnder(path));
    else if (entry.isFile() && /\.(?:ts|tsx|js|mjs|prisma|sql|css)$/.test(entry.name)) paths.push(path);
  }
  return paths;
}

async function snapshot(feature) {
  const paths = new Set([...feature.docs, ...feature.sourceFiles]);
  for (const dir of feature.sourceDirs) {
    try { for (const path of await filesUnder(dir)) paths.add(path); }
    catch { errors.push(`${feature.id}: missing source directory ${dir}`); }
  }
  const hashes = {};
  for (const path of [...paths].sort()) {
    try {
      const absolute = resolve(root, path);
      if (!absolute.startsWith(`${root}/`) || !(await stat(absolute)).isFile()) throw new Error('not a file');
      hashes[relative(root, absolute)] = createHash('sha256').update(await readFile(absolute)).digest('hex');
    } catch { errors.push(`${feature.id}: missing or unreadable file ${path}`); }
  }
  return hashes;
}

const snapshots = {};
for (const feature of manifest.features) {
  const specPath = feature.docs.find((path) => path.endsWith(`/specs/${feature.id}/spec.md`));
  const spec = specPath ? await readFile(resolve(root, specPath), 'utf8').catch(() => '') : '';
  const specIds = new Set([...spec.matchAll(/\bAC-\d{3}\b/g)].map((match) => match[0]));
  const featureIds = new Set(Object.keys(feature.acceptance));
  for (const id of specIds) if (!featureIds.has(id)) errors.push(`${feature.id}: OpenSpec ${id} missing from manifest`);
  for (const id of featureIds) if (!specIds.has(id)) errors.push(`${feature.id}: manifest ${id} missing from OpenSpec`);
  for (const [id, tests] of Object.entries(feature.acceptance)) {
    if (seenIds.has(id)) errors.push(`duplicate acceptance ID ${id}`);
    seenIds.add(id);
    const row = mapRows.get(id);
    if (!row || row.feature !== feature.id) errors.push(`${feature.id}: ${id} missing/wrong in acceptance map`);
    if (row && JSON.stringify([...new Set(row.tests)].sort()) !== JSON.stringify([...new Set(tests)].sort())) {
      errors.push(`${feature.id}: ${id} test mapping differs from acceptance map`);
    }
    for (const test of tests) {
      try { if (!(await stat(resolve(root, test))).isFile()) throw new Error('not a file'); }
      catch { errors.push(`${feature.id}: ${id} missing test ${test}`); }
    }
  }
  snapshots[feature.id] = await snapshot(feature);
}
for (const id of mapRows.keys()) if (!seenIds.has(id)) errors.push(`acceptance-map ${id} missing from manifest`);

if (errors.length) {
  errors.forEach((error) => process.stderr.write(`docs:check ${error}\n`));
  process.exit(1);
}

if (action === 'record') {
  const selected = requestedFeature ? manifest.features.filter((feature) => feature.id === requestedFeature) : manifest.features;
  if (!selected.length) throw new Error(`Unknown feature ${requestedFeature}`);
  const baseline = Object.fromEntries(selected.map((feature) => [feature.id, snapshots[feature.id]]));
  const commands = new Map();
  for (const feature of selected) {
    for (const script of feature.verify) {
      if (!commands.has(script)) commands.set(script, []);
      if (!commands.get(script).includes(feature.id)) commands.get(script).push(feature.id);
    }
  }
  for (const [script, features] of commands) {
    process.stdout.write(`docs:record verifying ${features.join(', ')}: npm run ${script}\n`);
    const result = spawnSync('npm', ['run', script], { cwd: root, env: process.env, stdio: 'inherit' });
    if (result.status !== 0) {
      process.stderr.write(`docs:record stopped: ${features.join(', ')} verification failed (${script})${result.error ? `: ${result.error.message}` : ''}\n`);
      process.exit(result.status || 1);
    }
  }
  const finalSnapshots = {};
  for (const feature of selected) finalSnapshots[feature.id] = await snapshot(feature);
  try {
    if (!(await readFile(manifestPath)).equals(manifestBytes)) errors.push('manifest changed during verification');
    if (await readFile(mapPath, 'utf8') !== map) errors.push('acceptance map changed during verification');
  } catch (error) {
    errors.push(`manifest or acceptance map unreadable after verification: ${error.message}`);
  }
  for (const feature of selected) {
    if (JSON.stringify(finalSnapshots[feature.id]) !== JSON.stringify(baseline[feature.id])) {
      errors.push(`${feature.id}: discovered files changed during verification`);
    }
    for (const tests of Object.values(feature.acceptance)) {
      for (const test of tests) {
        try { if (!(await stat(resolve(root, test))).isFile()) throw new Error('not a file'); }
        catch { errors.push(`${feature.id}: missing test ${test} after verification`); }
      }
    }
  }
  if (errors.length) {
    errors.forEach((error) => process.stderr.write(`docs:record ${error}\n`));
    process.exit(1);
  }
  for (const feature of selected) {
    records[feature.id] = {
      recordedAt: new Date().toISOString(),
      mode: feature.mode,
      passed: feature.verify.map((script) => `npm run ${script}`),
      files: baseline[feature.id],
    };
  }
  const temporaryPath = `${recordPath}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporaryPath, `${JSON.stringify(records, null, 2)}\n`, { flag: 'wx' });
    await rename(temporaryPath, recordPath);
  } catch (error) {
    await unlink(temporaryPath).catch(() => {});
    throw error;
  }
  process.stdout.write(`docs:record wrote verified evidence for ${selected.map((feature) => feature.id).join(', ')}\n`);
} else if (action === 'check') {
  for (const feature of manifest.features) {
    const record = records[feature.id];
    if (!record) { errors.push(`${feature.id}: no passing verification evidence`); continue; }
    if (record.mode !== feature.mode || JSON.stringify(record.passed) !== JSON.stringify(feature.verify.map((script) => `npm run ${script}`))) {
      errors.push(`${feature.id}: verification command or mode changed`);
    }
    const current = snapshots[feature.id];
    const previous = record.files ?? {};
    for (const path of new Set([...Object.keys(current), ...Object.keys(previous)])) {
      if (current[path] !== previous[path]) errors.push(`${feature.id}: ${path} changed since passing verification`);
    }
  }
  if (errors.length) {
    errors.forEach((error) => process.stderr.write(`docs:check ${error}\n`));
    process.exit(1);
  }
  process.stdout.write(`docs:check PASS — ${manifest.features.length} feature snapshots and ${seenIds.size} acceptance IDs match passing evidence\n`);
} else {
  throw new Error(`Unknown action ${action}`);
}
