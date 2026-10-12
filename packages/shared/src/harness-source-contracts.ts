import { z } from 'zod';

export const SourceEntrySchema = z.string().min(1).max(512);
export const HarnessSourceManifestSchema = z.object({
  format: z.enum(['skill', 'markdown', 'archive']),
  eligibility: z.enum(['passive', 'preparation_required']),
  reason: z.string().max(500).nullable(),
  entries: z.array(SourceEntrySchema).max(200),
  candidates: z.array(SourceEntrySchema).max(200),
  root: z.string().max(512).nullable(),
  originalPaths: z.array(SourceEntrySchema).max(200),
  fileCount: z.number().int().min(1).max(200),
  composition: z.object({ instructions: z.number().int(), references: z.number().int(), scripts: z.number().int(), hooks: z.number().int(), mcp: z.number().int(), unknown: z.number().int() }),
});
export type HarnessSourceManifest = z.infer<typeof HarnessSourceManifestSchema>;
export const HarnessImportPreviewSchema = z.object({
  id: z.string().uuid(), proposedName: z.string(), expiresAt: z.string(),
  source: z.object({ sourceKind: z.enum(['catalogue', 'upload', 'git']), sourceRef: z.string(), resolvedCommit: z.string().nullable(), contentDigest: z.string(), manifest: HarnessSourceManifestSchema }),
  confirmedHarnessId: z.string().uuid().nullable(),
  confirmedRevisionId: z.string().uuid().nullable(),
  targetHarnessId: z.string().uuid().nullable(),
  confirmedSelection: z.object({ displayName: z.string(), selectedSourceEntries: z.array(SourceEntrySchema) }).nullable().optional(),
});
export type HarnessImportPreview = z.infer<typeof HarnessImportPreviewSchema>;
