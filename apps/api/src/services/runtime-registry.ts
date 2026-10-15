import { CLAUDE_ADAPTER_VERSION, CLAUDE_PARSER_VERSION, OPENCODE_ADAPTER_VERSION, OPENCODE_PARSER_VERSION, HERMES_ADAPTER_VERSION, HERMES_PARSER_VERSION } from '@manusru/shared';
export type SupportedRuntimeId = 'claude' | 'codex' | 'opencode' | 'hermes';
export const runtimeDescriptors = {
  claude: { id: 'claude', nativeId: 'claude-code', adapterVersion: CLAUDE_ADAPTER_VERSION, parserVersion: CLAUDE_PARSER_VERSION },
  codex: { id: 'codex', nativeId: 'codex', adapterVersion: 's4b-codex-shell-v2', parserVersion: 's4b-codex-json' },
  opencode: { id: 'opencode', nativeId: 'opencode', adapterVersion: OPENCODE_ADAPTER_VERSION, parserVersion: OPENCODE_PARSER_VERSION },
  hermes: { id: 'hermes', nativeId: 'hermes', adapterVersion: HERMES_ADAPTER_VERSION, parserVersion: HERMES_PARSER_VERSION },
} as const;
export function getRuntimeDescriptor(id: string) {
  if (id !== 'claude' && id !== 'codex' && id !== 'opencode' && id !== 'hermes') throw new Error('Unsupported runtime');
  return runtimeDescriptors[id];
}
