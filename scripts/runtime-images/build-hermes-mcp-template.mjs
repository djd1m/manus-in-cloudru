import { createHash } from 'node:crypto';
import { copyFileSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { resolve, join, dirname, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const recipe = fileURLToPath(new URL('./Dockerfile.hermes-mcp', import.meta.url));
const repository = fileURLToPath(new URL('../../', import.meta.url));
const qualified = {
  parent: '127.0.0.1:5005/agents/hermes-ready@sha256:822b38cec7277f27f9f22e8a28a40ad4cc97643df0711cb5be76fb1a1b2151c0',
  lock: '2bc4db483e9cba927cd7147f9ccbb09635f85bb3f1f36d6e9d51d06b65d1c67e',
  project: 'cadde2f6a92574d292103f43abf66408b1d841cd9ea332ca7f3e3dfc5dcc87fd',
  launcher: 'e86cdb82058c69052589f39473de05af06b0e853cf3c6cedb1880d6c4206babb',
  configurator: 'c5df83e768f5e22b3685f8ceeef13af649ea05ff88fda5f8abf92ead7310640c',
  helper: '08be25b26c0fa5deccdb9cbcd5b6caee1f0f516b131934eded1b7781487868fe',
  rg: 'a1c942be0be0c5637ac5a080dcad4b05e9fc9d61aef36b119bad86a4c68f2987',
};
// RuntimeAsset.webMcpClientQualification.patchSha256 is the SHA256 of these
// exact reviewed Dockerfile recipe bytes. Launcher/configurator/rg have their
// own independent pins; this field does not attest the finished root filesystem.
export const hermesMcpPatchSha256 = () => digest(readFileSync(recipe));

/** Check explicit operator inputs and return build arguments without running Docker. */
export function qualifiedHermesInputs(manifest) {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) throw new Error('Missing Hermes qualification manifest');
  if (manifest.parent !== qualified.parent || manifest.parentLockVerified !== true || manifest.parentProjectVerified !== true
    || manifest.lockedMcpExtra !== true || manifest.finalPatchLineage !== 'reapply-qualified-source-v1')
    throw new Error('Qualified parent, lock and patch contract are required');
  for (const name of ['lock', 'project', 'rg']) {
    const path = manifest[name];
    if (typeof path !== 'string' || !path.startsWith('/') || digest(readFileSync(path)) !== qualified[name])
      throw new Error(`Qualified Hermes ${name} input is required`);
  }
  const source = { launcher: join(repository, 'e2b-template/run-agent.py'),
    configurator: join(repository, 'e2b-template/configure.py'),
    helper: join(repository, 'packages/sandbox/assets/harness-prepare.py') };
  for (const [name, path] of Object.entries(source))
    if (digest(readFileSync(path)) !== qualified[name]) throw new Error(`Accepted Hermes ${name} patch changed`);
  return { dockerfile: recipe, parent: qualified.parent, patchSha256: hermesMcpPatchSha256(),
    buildArgs: { QUALIFIED_READY_PARENT: qualified.parent, LOCK_SHA256: qualified.lock,
      PROJECT_SHA256: qualified.project, LAUNCHER_SHA256: qualified.launcher,
      CONFIGURATOR_SHA256: qualified.configurator, RG_SHA256: qualified.rg },
    patchSources: { launcher: source.launcher, configurator: source.configurator, rg: manifest.rg },
    hostInjectedHelperSha256: qualified.helper };
}

/** Reject existing destinations, checkout paths and symlinked ancestors. */
export function validateFreshContext(destination) {
  if (typeof destination !== 'string' || !isAbsolute(destination)) throw new Error('Absolute build context is required');
  const target = resolve(destination);
  // macOS exposes both /tmp and /var through OS-owned aliases under /private.
  // Permit only those exact aliases, after checking their real targets. Every
  // other symlink component remains forbidden, including under the temp root.
  const aliases = ['/tmp', '/var'].filter((path) => {
    try { return lstatSync(path).isSymbolicLink() && realpathSync(path) === `/private${path}`; }
    catch { return false; }
  });
  const canonical = (path) => aliases.some((alias) => path === alias || path.startsWith(`${alias}/`))
    ? `/private${path}` : path;
  const outside = (root, path) => path !== root && (relative(root, path).startsWith('..') || isAbsolute(relative(root, path)));
  if (target === '/' || !outside(repository, target) || !outside(realpathSync(repository), canonical(target)))
    throw new Error('Build context must be outside checkout');
  let current = target;
  let nearestExisting = true;
  for (;;) {
    try {
      const state = lstatSync(current);
      if (state.isSymbolicLink() && !aliases.includes(current)) throw new Error('Build context symlink is forbidden');
      if (current === target) throw new Error('Build context must be fresh');
      if ((!state.isSymbolicLink() && !state.isDirectory()) || realpathSync(current) !== canonical(current))
        throw new Error('Unsafe build context ancestor');
      if (nearestExisting && process.getuid && state.uid !== process.getuid())
        throw new Error('Build context parent must be owned by the current user');
      nearestExisting = false;
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
    if (current === '/') break;
    current = dirname(current);
  }
  return target;
}

/** Materialize a reviewable context outside repository checkouts. */
export function prepareHermesBuildContext(manifest, destination) {
  const selected = qualifiedHermesInputs(manifest);
  const target = validateFreshContext(destination);
  mkdirSync(join(target, 'patch'), { recursive: true });
  copyFileSync(recipe, join(target, 'Dockerfile.hermes-mcp'));
  copyFileSync(selected.patchSources.launcher, join(target, 'patch/run-agent.py'));
  copyFileSync(selected.patchSources.configurator, join(target, 'patch/configure.py'));
  copyFileSync(selected.patchSources.rg, join(target, 'patch/rg'));
  writeFileSync(join(target, 'qualified-inputs.json'), JSON.stringify(selected, null, 2) + '\n');
  return selected;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [manifestPath, contextPath] = process.argv.slice(2);
  if (!manifestPath || !contextPath || process.argv.length !== 4) {
    process.stderr.write('Usage: node build-hermes-mcp-template.mjs /absolute/qualified-manifest.json /absolute/fresh-context\n');
    process.exitCode = 2;
  } else {
    try { process.stdout.write(JSON.stringify(prepareHermesBuildContext(JSON.parse(readFileSync(manifestPath, 'utf8')), contextPath), null, 2) + '\n'); }
    catch (error) { process.stderr.write(`${error instanceof Error ? error.message : 'Invalid qualification'}\n`); process.exitCode = 2; }
  }
}
