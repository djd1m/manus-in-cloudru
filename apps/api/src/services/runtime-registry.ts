import { CLAUDE_ADAPTER_VERSION, CLAUDE_PARSER_VERSION } from '@manusru/shared';
export type SupportedRuntimeId = 'claude' | 'codex';
export const runtimeDescriptors = {
  claude: { id: 'claude', nativeId: 'claude-code', adapterVersion: CLAUDE_ADAPTER_VERSION, parserVersion: CLAUDE_PARSER_VERSION },
  codex: { id: 'codex', nativeId: 'codex', adapterVersion: 's4b-codex-shell-v2', parserVersion: 's4b-codex-json' },
} as const;
export function getRuntimeDescriptor(id: string) {
  if (id !== 'claude' && id !== 'codex') throw new Error('Unsupported runtime');
  return runtimeDescriptors[id];
}
