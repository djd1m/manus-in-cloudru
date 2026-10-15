import type { SandboxEvent } from '@manusru/shared';

export interface HermesStreamState { terminal: 'completed' | 'failed' | null; calls: number }
export function newHermesStreamState(): HermesStreamState { return { terminal: null, calls: 0 }; }
const field = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const limited = (value: unknown) => typeof value === 'string' ? value.slice(0, 10_000) : JSON.stringify(value ?? null).slice(0, 10_000);
const callId = (value: unknown) => typeof value === 'string' && value.length > 0 && value.length <= 256 ? value : null;

/** Hermes stream-json keeps missing tool IDs unpaired; a tool error is recoverable. */
export function parseHermesStreamJson(rawLine: string, state: HermesStreamState): SandboxEvent[] {
  const emit = (type: SandboxEvent['type'], data: Record<string, unknown>): SandboxEvent => ({ type, data, timestamp: Date.now() });
  const fatal = (message: string) => { state.terminal = 'failed'; return [emit('error', { message, code: 'AGENT_EVENT_INVALID' })]; };
  if (Buffer.byteLength(rawLine) > 262_144) return fatal('Hermes native record exceeded limit');
  let record: Record<string, unknown>;
  try { record = field(JSON.parse(rawLine)); } catch { return fatal('Invalid Hermes native record'); }
  const id = callId(record.tool_call_id);
  if (record.type === 'system' && record.subtype === 'init') return [];
  if (record.type === 'text' && typeof record.text === 'string') return [emit('agent_message', { text: limited(record.text) })];
  if (record.type === 'tool_use' && typeof record.name === 'string') {
    if (++state.calls > 1000) return fatal('Hermes call limit exceeded');
    return [emit('tool_call', { id, tool: limited(record.name), input: limited(record.input), unpaired: id === null })];
  }
  if (record.type === 'tool_result') {
    const raw = record.output;
    let decoded: Record<string, unknown> = {};
    if (typeof raw === 'string' && Buffer.byteLength(raw) <= 65_536) {
      try { decoded = field(JSON.parse(raw)); } catch { /* Native output may be truncated text. */ }
    }
    const exitCode = Number.isInteger(decoded.exit_code) ? decoded.exit_code as number : null;
    const toolError = record.is_error === true || exitCode !== null && exitCode !== 0 || Boolean(decoded.error);
    return [emit('tool_result', { toolUseId: id, tool: typeof record.name === 'string' ? limited(record.name) : null,
      output: limited(raw), exitCode, toolError, unpaired: id === null })];
  }
  if (record.type === 'result') {
    if (state.terminal || record.exit_code !== 0 || record.error || record.is_error === true) {
      state.terminal = 'failed';
      return [emit('error', { message: limited(record.error ?? 'Hermes terminal failed'), code: 'AGENT_ERROR' })];
    }
    state.terminal = 'completed';
    return [emit('task_complete', { result: typeof record.text === 'string' ? record.text : '' })];
  }
  return [];
}
