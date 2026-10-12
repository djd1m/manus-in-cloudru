import { readFileSync } from 'node:fs';
import { RuntimeAssetSchema, type RuntimeAsset } from '@manusru/shared';

export interface PreparationConfig { asset: RuntimeAsset | null; maxMs: number; reason: string | null }
export function loadPreparationConfig(env: NodeJS.ProcessEnv = process.env): PreparationConfig {
  const max = Number(env.HARNESS_PREPARATION_MAX_MS ?? '900000');
  if (!Number.isInteger(max) || max < 1000 || max > 900000) return { asset: null, maxMs: 900000, reason: 'Неверный лимит подготовки оператора' };
  if (!env.HARNESS_RUNTIME_ASSET_FILE) return { asset: null, maxMs: max, reason: 'Операторский runtime asset не настроен' };
  try {
    const raw = readFileSync(env.HARNESS_RUNTIME_ASSET_FILE);
    if (raw.length > 65536) throw new Error('Runtime asset file too large');
    return { asset: RuntimeAssetSchema.parse(JSON.parse(raw.toString('utf8'))), maxMs: max, reason: null };
  } catch { return { asset: null, maxMs: max, reason: 'Операторский runtime asset недоступен или неверен' }; }
}
