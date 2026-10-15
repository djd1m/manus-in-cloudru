import { loadPreparationConfig, type PreparationConfig } from './harness-preparation-config.js';
import type { SupportedRuntimeId } from './runtime-registry.js';

export interface RuntimeConfigs { claude: PreparationConfig; codex: PreparationConfig; opencode: PreparationConfig; hermes: PreparationConfig }
export function loadRuntimeConfigs(env: NodeJS.ProcessEnv = process.env): RuntimeConfigs {
  return { claude: loadPreparationConfig(env), codex: loadPreparationConfig({ ...env,
    HARNESS_RUNTIME_ASSET_FILE: env.HARNESS_CODEX_RUNTIME_ASSET_FILE }), opencode: loadPreparationConfig({ ...env,
    HARNESS_RUNTIME_ASSET_FILE: env.HARNESS_OPENCODE_RUNTIME_ASSET_FILE }), hermes: loadPreparationConfig({ ...env,
    HARNESS_RUNTIME_ASSET_FILE: env.HARNESS_HERMES_RUNTIME_ASSET_FILE }) };
}
export function runtimeConfig(configs: RuntimeConfigs, id: SupportedRuntimeId): PreparationConfig { return configs[id]; }
