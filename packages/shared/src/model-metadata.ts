/** Context values verified for the native Cloud.ru FM runtime. */
export const DEFAULT_FM_MODEL = 'MiniMaxAI/MiniMax-M2.5';
export const MODEL_METADATA_VERSION = 'fm-context-1';
export const CLAUDE_ADAPTER_VERSION = 's4a-claude-native-1';
export const CLAUDE_PARSER_VERSION = 's4a-stream-json-1';

export function modelContextLength(model: string): number | null {
  return model === DEFAULT_FM_MODEL ? 196608 : null;
}
