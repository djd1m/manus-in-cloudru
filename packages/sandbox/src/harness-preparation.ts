import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { recipeShellScript, type HarnessRecipe } from '@manusru/shared';
import { modelContextLength } from '@manusru/shared';
import type { E2BSandbox } from './sandbox-manager.js';
import { withinDeadline } from './deadline.js';

const handoffSchema = z.object({ exitCode: z.number().int(), step: z.number().int().min(0),
  log: z.string().max(262144), truncated: z.boolean(), cwd: z.string().optional(),
  env: z.record(z.string()).optional(), reason: z.literal('unmanaged_mcp_config').optional() });
export type PreparationHandoff = z.infer<typeof handoffSchema>;
export function helperBytes() {
  const packaged = fileURLToPath(new URL('./assets/harness-prepare.py', import.meta.url));
  const source = fileURLToPath(new URL('../assets/harness-prepare.py', import.meta.url));
  return readFileSync(existsSync(packaged) ? packaged : source);
}
export function helperDigest() { return createHash('sha256').update(helperBytes()).digest('hex'); }

export async function runSyntaxCheck(sandbox: E2BSandbox, recipe: HarnessRecipe, deadlineAt: number,
  beforeDispatch?: () => void | Promise<void>, atDispatch?: () => void) {
  await withinDeadline(() => sandbox.files.write('/tmp/manus-recipe-syntax.sh', recipeShellScript(recipe)), deadlineAt);
  if (beforeDispatch) await withinDeadline(async () => { await beforeDispatch(); }, deadlineAt);
  const result = await withinDeadline(() => { atDispatch?.(); return sandbox.commands.run('bash -n /tmp/manus-recipe-syntax.sh',
    { timeoutMs: Math.max(1, deadlineAt - Date.now()) }); }, deadlineAt);
  return { exitCode: result.exitCode, log: (result.stdout + result.stderr).slice(0, 262144) };
}

export async function runPreparation(sandbox: E2BSandbox, recipe: HarnessRecipe, modelId: string, deadlineAt: number,
  onProgress?: (step: number, log: string) => Promise<void>, beforeDispatch?: () => void | Promise<void>,
  atDispatch?: () => void, runtime: 'claude-code' | 'codex' | 'opencode' | 'hermes' = 'claude-code', managedWeb = false): Promise<PreparationHandoff> {
  if (!modelId || /[\x00-\x1f]/.test(modelId)) throw new Error('Invalid model identity');
  const contextLength = modelContextLength(modelId);
  if (contextLength === null) throw new Error('Model context metadata unavailable');
  await withinDeadline(() => sandbox.files.write('/tmp/manus-harness-prepare.py', helperBytes()), deadlineAt);
  const remaining = Math.min(recipe.timeoutMs, deadlineAt - Date.now());
  if (remaining <= 0) throw new Error('Preparation deadline elapsed');
  await withinDeadline(() => sandbox.files.write('/tmp/manus-recipe.json', JSON.stringify({ ...recipe, timeoutMs: remaining })), deadlineAt);
  if (beforeDispatch) await withinDeadline(async () => { await beforeDispatch(); }, deadlineAt);
  let finished = false;
  let progressWrites: Promise<void> = Promise.resolve();
  const timer = onProgress ? setInterval(() => {
    void sandbox.commands.run("if test -f /tmp/manus-recipe-step; then cat /tmp/manus-recipe-step; else printf '0\\n'; fi; if test -f /tmp/manus-recipe-log; then head -c 131072 /tmp/manus-recipe-log; fi", { timeoutMs: 2000 })
      .then((progress) => {
        if (finished) return;
        const first = progress.stdout.indexOf('\n');
        const step = first < 0 ? 0 : Number(progress.stdout.slice(0, first));
        progressWrites = progressWrites.then(() => onProgress(Number.isInteger(step) ? step : 0, first < 0 ? progress.stdout : progress.stdout.slice(first + 1)));
        return progressWrites;
      }).catch(() => {});
  }, 1000) : null;
  let result;
  try {
    result = await withinDeadline(() => { atDispatch?.(); return sandbox.commands.run(
      `python3 /tmp/manus-harness-prepare.py /tmp/manus-recipe.json /tmp/manus-handoff.json --runtime ${runtime}${managedWeb ? ' --managed-web' : ''}`,
      { envs: { FM_MODEL: modelId, FM_CONTEXT_LENGTH: String(contextLength) }, timeoutMs: remaining }); }, deadlineAt);
  } finally { finished = true; if (timer) clearInterval(timer); await withinDeadline(progressWrites, deadlineAt).catch(() => {}); }
  const raw = await withinDeadline(() => sandbox.files.read('/tmp/manus-handoff.json'), deadlineAt);
  if (Buffer.byteLength(raw) > 196608) throw new Error('Preparation handoff too large');
  const handoff = handoffSchema.parse(JSON.parse(raw));
  if (handoff.exitCode !== result.exitCode) throw new Error('Preparation status mismatch');
  if (handoff.exitCode !== 0) return handoff;
  if (handoff.step !== recipe.steps.length || !handoff.cwd || !handoff.env) throw new Error('Incomplete preparation handoff');
  if (handoff.cwd !== '/workspace' && !handoff.cwd.startsWith('/workspace/')) throw new Error('Invalid handoff cwd');
  if (Object.entries(handoff.env).some(([key, value]) => !/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)
      || /^(FM_|ANTHROPIC_|CLAUDE_|CODEX_|OPENAI_|E2B_|LD_|DYLD_|BASH_ENV$|ENV$|HOME$|PYTHON(PATH|HOME|STARTUP|INSPECT)$|NODE_(OPTIONS|PATH|TLS_REJECT_UNAUTHORIZED|EXTRA_CA_CERTS|REDIRECT_WARNINGS|V8_COVERAGE|REPL_HISTORY|DEBUG)$)/.test(key)
      || (runtime === 'opencode' && /^(OPENCODE_|XDG_(CONFIG|DATA|CACHE|STATE)_HOME$)/.test(key))
      || (runtime === 'hermes' && /^(HERMES_|E2B_SKILLS_DIR$)/.test(key))
      || Buffer.byteLength(value) > 16384)) throw new Error('Protected preparation environment');
  return handoff;
}

/** Initialize and verify the managed native profile without executing a user recipe. */
export async function initializeClaudeProfile(sandbox: E2BSandbox, modelId: string, deadlineAt: number,
  beforeDispatch?: () => void, runtime: 'claude-code' | 'codex' | 'opencode' | 'hermes' = 'claude-code', managedWeb = false): Promise<PreparationHandoff> {
  const handoff = await runPreparation(sandbox, { schemaVersion: 1, steps: [], cwd: '/workspace',
    timeoutMs: Math.max(1000, Math.min(120_000, deadlineAt - Date.now())) }, modelId, deadlineAt,
    undefined, beforeDispatch, beforeDispatch, runtime, managedWeb);
  if (handoff.exitCode !== 0) throw new Error('Managed native profile initialization failed');
  return handoff;
}
