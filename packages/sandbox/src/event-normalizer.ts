import type {
  RawAgentEvent,
  SandboxEvent,
  SandboxEventType,
} from '@manusru/shared';

// ── Constants ────────────────────────────────────────────────────────────────

const TOOL_RESULT_MAX_LENGTH = 10_000;
const TRUNCATION_SUFFIX = '... [truncated]';
const ARTIFACTS_PATH_PREFIX = '/artifacts/';

// ── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Truncates a string to maxLength characters, appending a truncation suffix
 * when the string exceeds the limit.
 */
export function truncateOutput(output: string, maxLength: number): string {
  if (output.length <= maxLength) {
    return output;
  }
  // Reserve space for the suffix so total length does not exceed maxLength
  const cutAt = maxLength - TRUNCATION_SUFFIX.length;
  return output.slice(0, cutAt) + TRUNCATION_SUFFIX;
}

// ── Type guards for raw event fields ─────────────────────────────────────────

function getString(raw: RawAgentEvent, key: string): string {
  const value = raw[key];
  return typeof value === 'string' ? value : '';
}

function getNumber(raw: RawAgentEvent, key: string): number {
  const value = raw[key];
  return typeof value === 'number' ? value : 0;
}

function getUnknown(raw: RawAgentEvent, key: string): unknown {
  return raw[key];
}

// ── Normalizer ───────────────────────────────────────────────────────────────

/**
 * Normalizes a raw Sandbox Agent SDK event into the unified platform format.
 *
 * Mapping:
 *   assistant_message → agent_message   { text }
 *   tool_use          → tool_call       { tool, input }
 *   tool_result       → tool_result     { output } (truncated to 10 000 chars)
 *   subagent_start    → subagent_spawn  { name }
 *   file_write(/art…) → file_created    { path, size }
 *   session_end       → task_complete   {}
 *   error             → error           { message, code }
 *   *                 → unknown         raw
 */
export function normalizeEvent(raw: RawAgentEvent): SandboxEvent {
  const timestamp = Date.now();

  switch (raw.type) {
    case 'assistant_message': {
      const type: SandboxEventType = 'agent_message';
      return {
        type,
        data: { text: getString(raw, 'content') },
        timestamp,
      };
    }

    case 'tool_use': {
      const type: SandboxEventType = 'tool_call';
      return {
        type,
        data: {
          tool: getString(raw, 'name'),
          input: getUnknown(raw, 'input'),
        },
        timestamp,
      };
    }

    case 'tool_result': {
      const type: SandboxEventType = 'tool_result';
      const rawOutput = getString(raw, 'output');
      return {
        type,
        data: { output: truncateOutput(rawOutput, TOOL_RESULT_MAX_LENGTH) },
        timestamp,
      };
    }

    case 'subagent_start': {
      const type: SandboxEventType = 'subagent_spawn';
      return {
        type,
        data: { name: getString(raw, 'agentName') },
        timestamp,
      };
    }

    case 'file_write': {
      const path = getString(raw, 'path');

      if (path.startsWith(ARTIFACTS_PATH_PREFIX)) {
        const type: SandboxEventType = 'file_created';
        return {
          type,
          data: { path, size: getNumber(raw, 'size') },
          timestamp,
        };
      }

      // file_write outside /artifacts/ falls through to unknown
      const unknownType: SandboxEventType = 'unknown';
      return {
        type: unknownType,
        data: raw as Record<string, unknown>,
        timestamp,
      };
    }

    case 'session_end': {
      const type: SandboxEventType = 'task_complete';
      const result = getString(raw, 'result');
      return {
        type,
        data: result ? { result } : {},
        timestamp,
      };
    }

    case 'console_output': {
      const type: SandboxEventType = 'console_output';
      return {
        type,
        data: {
          text: getString(raw, 'text'),
          stream: getString(raw, 'stream'),
        },
        timestamp,
      };
    }

    case 'error': {
      const type: SandboxEventType = 'error';
      return {
        type,
        data: {
          message: getString(raw, 'error'),
          code: getString(raw, 'code'),
        },
        timestamp,
      };
    }

    default: {
      const type: SandboxEventType = 'unknown';
      return {
        type,
        data: raw as Record<string, unknown>,
        timestamp,
      };
    }
  }
}
