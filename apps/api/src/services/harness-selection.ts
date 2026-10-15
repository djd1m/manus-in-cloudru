import { createHash } from 'node:crypto';
import type { PrismaClient, Prisma, Task } from '@manusru/db';
import { DEFAULT_TASK_TIMEOUT_MS, type ExecutionSelection, type ExecutionSnapshot, type ExecutionPlan, type HarnessExecutionMaterial } from '@manusru/shared';
import { loadPreparationConfig, type PreparationConfig } from './harness-preparation-config.js';
import { preparationFingerprint, currentRecipe } from './harness-preparation-state.js';
import { helperDigest } from '@manusru/sandbox';
import { ensureBase, HarnessConflict } from './harness-library.js';
import { ownerValidationSlotBusy } from './validation-admission.js';

export function registryVersion(reference: string) {
  return createHash('sha256').update(reference).digest('hex');
}

export interface SelectedTaskInput {
  userId: string; text: string; template: string | null; executionMode: 'live' | 'demo';
  selection: ExecutionSelection; templateReference: string; modelId: string; taskTimeoutMs?: number; preparationAvailable?: boolean;
  preparationConfig?: PreparationConfig;
  runtimeId?: 'claude' | 'codex' | 'opencode' | 'hermes';
}

export async function createSelectedTask(db: PrismaClient, input: SelectedTaskInput) {
  if (input.runtimeId === 'codex' || input.selection.runtimeId === 'codex' || input.runtimeId === 'opencode' || input.selection.runtimeId === 'opencode' || input.runtimeId === 'hermes' || input.selection.runtimeId === 'hermes') throw new HarnessConflict('Native runtime requires personal runtime admission');
  const result = await db.$transaction((tx) => createSelectedTaskInTransaction(tx, input));
  // The direct legacy helper is Claude-only; Codex admission uses the
  // transaction helper and replaces the task's nullable snapshot with v5.
  return { ...result, snapshot: result.snapshot as ExecutionPlan };
}

export async function createSelectedTaskInTransaction(tx: Prisma.TransactionClient, input: SelectedTaskInput) {
    const preference = await ensureBase(tx, input.userId);
    if (await ownerValidationSlotBusy(tx, input.userId)) throw new HarnessConflict('Сначала завершите проверку и очистку предыдущей среды');
    if (input.selection.preferenceVersion !== undefined && input.selection.preferenceVersion !== preference.version) {
      throw new HarnessConflict('Настройки изменились');
    }
    const explicit = input.selection.runtimeId != null;
    const runtimeId = input.runtimeId ?? (input.selection.runtimeId ?? preference.runtimeId);
    if (runtimeId !== 'claude' && runtimeId !== 'codex' && runtimeId !== 'opencode' && runtimeId !== 'hermes' || (explicit && input.selection.runtimeId !== runtimeId)) throw new HarnessConflict('Среда недоступна');
    const revisionId = explicit ? input.selection.harnessRevisionId! : undefined;
    const harness = explicit
      ? await tx.harness.findFirst({ where: { userId: input.userId, deletedAt: null, currentRevisionId: revisionId } })
      : await tx.harness.findFirst({ where: { id: preference.harnessId, userId: input.userId, deletedAt: null } });
    if (!harness?.currentRevisionId) throw new HarnessConflict('Выбор harness устарел');
    const revision = await tx.harnessRevision.findFirst({ where: { id: harness.currentRevisionId, harnessId: harness.id }, include: { source: true } });
    if (!revision) throw new HarnessConflict('Ревизия harness недоступна');
    const recipe = currentRecipe(revision.recipe);
    const sourceEligibility = (revision.source?.manifest as { eligibility?: string } | undefined)?.eligibility;
    if (!recipe && revision.source && sourceEligibility !== 'passive') throw new HarnessConflict('Источник требует подготовки');
    const preparation = recipe ? input.preparationConfig ?? loadPreparationConfig() : null;
    const asset = preparation?.asset;
    if (recipe && (input.preparationAvailable === false || !asset || asset.selector !== input.templateReference || asset.helperSha256 !== helperDigest())) throw new HarnessConflict('Подготовка среды недоступна');
    const fingerprint = recipe && asset ? preparationFingerprint({ harnessId: harness.id, recipe, sourceDigest: revision.source?.contentDigest ?? null,
      entries: revision.selectedSourceEntries as string[], asset, modelId: input.modelId, runtimeId }) : null;
    const latest = fingerprint ? await tx.harnessValidation.findFirst({ where: { userId: input.userId,
      fingerprint, kind: 'preparation' }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] }) : null;
    const validation = latest?.status === 'succeeded' && latest.cleanupState === 'confirmed' ? latest : null;
    if (recipe && !validation) throw new HarnessConflict('Сначала проверьте команды подготовки и очистку');
    const common = {
      runtimeId: 'claude' as const, runtimeVersion: null,
      templateReference: input.templateReference, registryVersion: registryVersion(input.templateReference),
      templateIdentityKind: 'alias' as const, imageDigest: null,
      harnessId: harness.id, harnessName: harness.name, harnessRevisionId: revision.id,
      instructionDigest: revision.digest, instructions: revision.instructions,
      preparationFingerprint: registryVersion(input.templateReference), modelId: input.modelId,
    };
    const manifest = revision.source?.manifest as { format: 'skill' | 'markdown' | 'archive'; eligibility: 'passive' | 'preparation_required' } | undefined;
    const sourceBinding = revision.source ? { sourceId: revision.source.id, contentDigest: revision.source.contentDigest,
      sourceKind: revision.source.sourceKind as 'catalogue' | 'upload' | 'git', resolvedCommit: revision.source.resolvedCommit,
      selectedSourceEntries: revision.selectedSourceEntries as string[], format: manifest!.format,
      sourceEligibility: manifest!.eligibility } : null;
    const material: HarnessExecutionMaterial = { harnessId: harness.id, harnessName: harness.name,
      harnessRevisionId: revision.id, instructionDigest: revision.digest, instructions: revision.instructions,
      sourceBinding, recipe, preparationFingerprint: fingerprint, preparationValidationId: validation?.id ?? null,
      preparationMaxMs: recipe ? preparation!.maxMs : null };
    const snapshot: ExecutionSnapshot | null = runtimeId === 'codex' || runtimeId === 'opencode' || runtimeId === 'hermes' ? null : recipe && asset && validation ? {
      ...common, schemaVersion: 3, adapterVersion: 's3-claude-preparation', recipe, asset,
      sourceBinding,
      preparationValidationId: validation.id, preparationFingerprint: fingerprint!, preparationMaxMs: preparation!.maxMs, networkProfile: 'npm-bootstrap-v1',
    } : revision.source ? {
      ...common, schemaVersion: 2, adapterVersion: 's2-source-bridge', sourceId: revision.source.id,
      contentDigest: revision.source.contentDigest, sourceKind: revision.source.sourceKind as 'catalogue' | 'upload' | 'git',
      resolvedCommit: revision.source.resolvedCommit, selectedSourceEntries: revision.selectedSourceEntries as string[],
      format: manifest!.format, eligibility: 'passive',
      preparationFingerprint: createHash('sha256').update(JSON.stringify({ registry: registryVersion(input.templateReference), source: revision.source.contentDigest, entries: revision.selectedSourceEntries })).digest('hex'),
    } : { ...common, schemaVersion: 1, adapterVersion: 's1-claude' };
    const task = await tx.task.create({ data: {
      userId: input.userId, inputText: input.text, template: input.template as Task['template'],
      executionMode: input.executionMode, status: 'pending', ...(snapshot ? { executionSnapshot: snapshot as Prisma.InputJsonValue } : {}),
      lifecycleVersion: 2, cleanupState: 'not_needed', executionDeadlineAt: new Date(Date.now() + (input.taskTimeoutMs ?? DEFAULT_TASK_TIMEOUT_MS)),
    } });
    return { task, snapshot, material };
}
