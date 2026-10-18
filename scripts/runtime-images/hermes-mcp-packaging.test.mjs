import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { hermesMcpPatchSha256, qualifiedHermesInputs, validateFreshContext, prepareHermesBuildContext } from './build-hermes-mcp-template.mjs';

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const parent = '127.0.0.1:5005/agents/hermes-ready@sha256:822b38cec7277f27f9f22e8a28a40ad4cc97643df0711cb5be76fb1a1b2151c0';
const manifest = () => ({ parent, parentLockVerified: true, parentProjectVerified: true,
  lockedMcpExtra: true, finalPatchLineage: 'reapply-qualified-source-v1', lock: '/missing/lock', project: '/missing/project', rg: '/missing/rg' });
const dockerfile = () => readFileSync(new URL('./Dockerfile.hermes-mcp', import.meta.url), 'utf8');
const executable = (path, content) => { mkdirSync(join(path, '..'), { recursive: true }); writeFileSync(path, content); chmodSync(path, 0o755); };
const shellBlock = (source, from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)))
  .replaceAll('\\\n', ' ').trim();
const runShell = (script, scratch, env = {}) => {
  const bin = join(scratch, 'bin'); mkdirSync(bin, { recursive: true });
  executable(join(bin, 'sha256sum'), `#!${process.execPath}\nconst fs=require('node:fs');const crypto=require('node:crypto');const path=process.argv[2];process.stdout.write(crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex')+'  '+path+'\\n');\n`);
  return spawnSync('/bin/sh', ['-eu', '-c', script], { encoding: 'utf8', env: { ...process.env,
    HTTP_PROXY: '', HTTPS_PROXY: '', http_proxy: '', https_proxy: '', PATH: `${bin}:${process.env.PATH}`, ...env } });
};

test('refuses unqualified Hermes MCP packaging inputs', () => {
  assert.throws(() => qualifiedHermesInputs({}));
  const changed = manifest(); changed.parent = 'registry.example/hermes@sha256:' + 'a'.repeat(64);
  assert.throws(() => qualifiedHermesInputs(changed), /Qualified parent/);
  const noParentLock = manifest(); delete noParentLock.parentLockVerified;
  assert.throws(() => qualifiedHermesInputs(noParentLock), /Qualified parent/);
  const noPatch = manifest(); noPatch.finalPatchLineage = 'unknown';
  assert.throws(() => qualifiedHermesInputs(noPatch), /patch contract/);
  assert.throws(() => qualifiedHermesInputs(manifest()), /ENOENT/);
});

test('preserves qualified Hermes patch lineage in additive recipe', () => {
  const source = dockerfile();
  assert.doesNotMatch(source, /^\s*#\s*syntax\s*=/mi);
  assert.match(source, /uv sync --locked --no-dev --extra mcp/);
  assert.match(source, /sha256sum \/opt\/hermes\/uv\.lock/);
  assert.match(source, /sha256sum \/opt\/hermes\/pyproject\.toml/);
  assert.match(source, /COPY --chmod=755 patch\/run-agent\.py/);
  assert.match(source, /COPY --chmod=644 patch\/configure\.py/);
  assert.match(source, /COPY --chmod=755 patch\/rg/);
  assert.match(source, /--mount=type=secret,id=software_proxy,required=true/);
  assert.match(source, /--mount=type=secret,id=build_ca,required=true/);
  assert.doesNotMatch(source, /^(?:ENV|ARG|COPY)\s+(?:HTTP_PROXY|HTTPS_PROXY|software_proxy|build_ca)/m);
  assert.equal(hermesMcpPatchSha256(), sha(Buffer.from(source)));
  assert.equal(sha(readFileSync(new URL('../../e2b-template/run-agent.py', import.meta.url))),
    'e86cdb82058c69052589f39473de05af06b0e853cf3c6cedb1880d6c4206babb');
  assert.equal(sha(readFileSync(new URL('../../e2b-template/configure.py', import.meta.url))),
    'c5df83e768f5e22b3685f8ceeef13af649ea05ff88fda5f8abf92ead7310640c');
  assert.equal(sha(readFileSync(new URL('../../packages/sandbox/assets/harness-prepare.py', import.meta.url))),
    '08be25b26c0fa5deccdb9cbcd5b6caee1f0f516b131934eded1b7781487868fe');
});

test('sources shell-assignment proxy only inside locked uv RUN', () => {
  const scratch = mkdtempSync(join(tmpdir(), 's5b-hermes-proxy-'));
  try {
    const root = join(scratch, 'root');
    const hermes = join(root, 'opt/hermes'); const secrets = join(root, 'run/secrets');
    mkdirSync(hermes, { recursive: true }); mkdirSync(secrets, { recursive: true });
    writeFileSync(join(hermes, 'uv.lock'), 'local lock fixture');
    writeFileSync(join(hermes, 'pyproject.toml'), 'local project fixture');
    writeFileSync(join(secrets, 'software_proxy'), "HTTP_PROXY='http://127.0.0.1:8760'\nHTTPS_PROXY='http://127.0.0.1:8761'\n");
    writeFileSync(join(secrets, 'build_ca'), 'local public trust fixture');
    const capture = join(scratch, 'captured');
    executable(join(scratch, 'bin/uv'), `#!/bin/sh\nprintf '%s\\n' "$HTTP_PROXY" "$HTTPS_PROXY" "$http_proxy" "$https_proxy" "$SSL_CERT_FILE" "$UV_PYTHON_DOWNLOADS" "$*" > "$UV_CAPTURE"\n`);
    const script = shellBlock(dockerfile(), '    test "$(sha256sum /opt/hermes/uv.lock', '\nCOPY --chmod=755')
      .replaceAll('/opt/hermes', hermes).replaceAll('/run/secrets', secrets);
    const result = runShell(script, scratch, { LOCK_SHA256: sha(readFileSync(join(hermes, 'uv.lock'))),
      PROJECT_SHA256: sha(readFileSync(join(hermes, 'pyproject.toml'))), UV_CAPTURE: capture });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(readFileSync(capture, 'utf8').trimEnd().split('\n'), [
      'http://127.0.0.1:8760', 'http://127.0.0.1:8761', 'http://127.0.0.1:8760', 'http://127.0.0.1:8761',
      join(secrets, 'build_ca'), 'never', 'sync --locked --no-dev --extra mcp',
    ]);
  } finally { rmSync(scratch, { recursive: true, force: true }); }
});

test('replays final marker and link commands in an isolated filesystem fixture', () => {
  const scratch = mkdtempSync(join(tmpdir(), 's5b-hermes-patch-'));
  try {
    const root = join(scratch, 'root');
    const paths = { launcher: join(root, 'opt/e2b-agent/run-agent.py'), configurator: join(root, 'opt/e2b-agent/configure.py'),
      rg: join(root, 'usr/local/bin/rg'), hermes: join(root, 'opt/hermes/.venv/bin/hermes'),
      dz: join(root, 'opt/harness/node_modules/.bin/dz'), skill: join(root, 'opt/harness/node_modules/.bin/skills-feature-adr'),
      codex: join(root, 'opt/agent/node_modules/.bin/codex') };
    for (const [name, path] of Object.entries(paths)) executable(path, `${name} fixture`);
    const script = dockerfile().slice(dockerfile().lastIndexOf('RUN test ') + 4).trim()
      .replaceAll('\\\n', ' ').replaceAll('/opt/', `${root}/opt/`).replaceAll('/usr/local/bin/', `${root}/usr/local/bin/`);
    const result = runShell(script, scratch, { LAUNCHER_SHA256: sha(readFileSync(paths.launcher)),
      CONFIGURATOR_SHA256: sha(readFileSync(paths.configurator)), RG_SHA256: sha(readFileSync(paths.rg)) });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(join(root, 'opt/e2b-agent/runtime'), 'utf8'), 'hermes\n');
    for (const [name, target] of Object.entries({ 'run-agent': paths.launcher, hermes: paths.hermes,
      dz: paths.dz, 'skills-feature-adr': paths.skill, codex: paths.codex }))
      assert.equal(readlinkSync(join(root, 'usr/local/bin', name)), target);
    assert.equal(existsSync(join(root, 'usr/local/bin/claude')), false);
    assert.equal(existsSync(join(root, 'usr/local/bin/opencode')), false);
    rmSync(paths.dz);
    assert.notEqual(runShell(script, scratch, { LAUNCHER_SHA256: sha(readFileSync(paths.launcher)),
      CONFIGURATOR_SHA256: sha(readFileSync(paths.configurator)), RG_SHA256: sha(readFileSync(paths.rg)) }).status, 0,
    'a broken mandatory final command target must fail the patch step');
  } finally { rmSync(scratch, { recursive: true, force: true }); }
});

test('requires a fresh owned absolute context outside checkout without symlink escape', () => {
  const scratch = mkdtempSync(join(tmpdir(), 's5b-hermes-context-'));
  try {
    assert.equal(validateFreshContext(join(scratch, 'new-context')), join(scratch, 'new-context'));
    assert.throws(() => validateFreshContext(scratch), /fresh/);
    assert.throws(() => validateFreshContext('relative/context'), /Absolute/);
    assert.throws(() => validateFreshContext(new URL('../../', import.meta.url).pathname), /outside checkout/);
    symlinkSync(scratch, join(scratch, 'linked'));
    assert.throws(() => validateFreshContext(join(scratch, 'linked', 'context')), /symlink/);
    assert.throws(() => prepareHermesBuildContext({}, join(scratch, 'new-context')), /Qualified parent/);
  } finally { rmSync(scratch, { recursive: true, force: true }); }
});

test('materializes only externally verified lock/project/patch inputs', { skip: !process.env.HERMES_QUALIFIED_INPUTS_MANIFEST }, () => {
  const scratch = mkdtempSync(join(tmpdir(), 's5b-hermes-qualified-'));
  try {
    const manifest = JSON.parse(readFileSync(process.env.HERMES_QUALIFIED_INPUTS_MANIFEST, 'utf8'));
    const selected = prepareHermesBuildContext(manifest,
      join(scratch, 'context'));
    assert.equal(selected.parent, parent);
    assert.equal(selected.patchSha256, sha(readFileSync(join(scratch, 'context', 'Dockerfile.hermes-mcp'))));
    assert.equal(sha(readFileSync(join(scratch, 'context', 'patch/run-agent.py'))), selected.buildArgs.LAUNCHER_SHA256);
    assert.equal(sha(readFileSync(join(scratch, 'context', 'patch/configure.py'))), selected.buildArgs.CONFIGURATOR_SHA256);
    assert.equal(sha(readFileSync(join(scratch, 'context', 'patch/rg'))), selected.buildArgs.RG_SHA256);
    assert.equal(readFileSync(join(scratch, 'context', 'Dockerfile.hermes-mcp'), 'utf8'),
      readFileSync(new URL('./Dockerfile.hermes-mcp', import.meta.url), 'utf8'));
    assert.equal(JSON.parse(readFileSync(join(scratch, 'context', 'qualified-inputs.json'), 'utf8')).parent, parent);
  } finally { rmSync(scratch, { recursive: true, force: true }); }
});
