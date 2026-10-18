import { z } from 'zod';

const StepSchema = z.string().min(1).refine((step) => Buffer.byteLength(step) <= 16 * 1024, 'Step exceeds 16 KiB');
export const HarnessRecipeSchema = z.object({
  schemaVersion: z.literal(1),
  steps: z.array(StepSchema).min(1).max(20),
  cwd: z.string().startsWith('/workspace').max(512).default('/workspace'),
  timeoutMs: z.number().int().min(1000).max(900_000).default(300_000),
}).superRefine((recipe, ctx) => {
  if (Buffer.byteLength(recipe.steps.join('\n')) > 64 * 1024) ctx.addIssue({ code: 'custom', message: 'Recipe exceeds 64 KiB' });
  if (!/^\/workspace(?:\/[A-Za-z0-9_.-]+)*$/.test(recipe.cwd) || recipe.cwd.split('/').includes('..')) ctx.addIssue({ code: 'custom', message: 'Invalid cwd' });
});
export type HarnessRecipe = z.infer<typeof HarnessRecipeSchema>;

export const RuntimeAssetSchema = z.object({
  identityKind: z.literal('operator-observed-build-v1'),
  expectedTemplateId: z.string().min(1), expectedBuildId: z.string().uuid(), selector: z.string().min(1),
  operatorAssetRevision: z.string().min(1), cliVersion: z.string().min(1),
  profileSchemaVersion: z.literal(1), launcherSha256: z.string().regex(/^[a-f0-9]{64}$/),
  configuratorSha256: z.string().regex(/^[a-f0-9]{64}$/), helperSha256: z.string().regex(/^[a-f0-9]{64}$/),
  imageDigest: z.null(),
  webMcpClientQualification: z.object({
    lockSha256: z.string().regex(/^[a-f0-9]{64}$/),
    projectSha256: z.string().regex(/^[a-f0-9]{64}$/),
    parentImageDigest: z.string().regex(/^sha256:[a-f0-9]{64}$/),
    patchSha256: z.string().regex(/^[a-f0-9]{64}$/),
  }).strict().optional(),
});
export type RuntimeAsset = z.infer<typeof RuntimeAssetSchema>;

export function recipeShellScript(recipe: HarnessRecipe) {
  let script = `set -e\nset -o pipefail\ncd -- ${recipe.cwd}\n`;
  recipe.steps.forEach((step, index) => { script += `\n${step}\n__manus_step_status=$?\nif [ "$__manus_step_status" -ne 0 ]; then exit "$__manus_step_status"; fi\nprintf "%d\\n" ${index + 1} > /tmp/manus-recipe-step\n`; });
  return script + 'pwd -P > /tmp/manus-recipe-cwd\nenv -0 > /tmp/manus-recipe-env\n';
}
