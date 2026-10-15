import type { ExecutionSnapshot } from './harness-contracts.js';
import type { HarnessExecutionMaterial } from './codex-execution-contracts.js';

export function executionMaterialOf(snapshot: ExecutionSnapshot | undefined): HarnessExecutionMaterial | null {
  if (!snapshot) return null;
  if (snapshot.schemaVersion === 5 || snapshot.schemaVersion === 6 || snapshot.schemaVersion === 7) return snapshot.material;
  const plan = snapshot.schemaVersion === 4 ? snapshot.executionPlan : snapshot;
  if (!plan) return null;
  const sourceBinding = plan.schemaVersion === 3 ? plan.sourceBinding : plan.schemaVersion === 2 ? {
    sourceId: plan.sourceId, contentDigest: plan.contentDigest, sourceKind: plan.sourceKind,
    resolvedCommit: plan.resolvedCommit, selectedSourceEntries: plan.selectedSourceEntries,
    format: plan.format, sourceEligibility: plan.eligibility,
  } : null;
  return { harnessId: plan.harnessId, harnessName: plan.harnessName, harnessRevisionId: plan.harnessRevisionId,
    instructionDigest: plan.instructionDigest, instructions: plan.instructions, sourceBinding,
    recipe: plan.schemaVersion === 3 ? plan.recipe : null,
    preparationFingerprint: plan.schemaVersion === 3 ? plan.preparationFingerprint : null,
    preparationValidationId: plan.schemaVersion === 3 ? plan.preparationValidationId : null,
    preparationMaxMs: plan.schemaVersion === 3 ? plan.preparationMaxMs : null };
}
