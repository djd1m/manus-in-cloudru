import { describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';
import { TaskExecutionPicker } from './task-execution-picker';
import type { HarnessList, ExecutionSelection } from '@/types/api';

const library: HarnessList = {
  preference: { runtimeId: 'claude', harnessId: 'base', version: 7 },
  harnesses: [
    { id: 'base', name: 'Базовый', currentRevisionId: 'rev-base', currentRevision: { id: 'rev-base', instructions: '' } },
    { id: 'custom', name: 'Свой', currentRevisionId: 'rev-custom', currentRevision: { id: 'rev-custom', instructions: 'CSV' } },
  ],
};

describe('TaskExecutionPicker', () => {
  it('offers the check action when no personal runtime is ready', () => {
    const root = TaskExecutionPicker({ library, value: undefined, onChange: vi.fn(), personalReady: false }) as ReactElement;
    expect(root.type).toBe('p');
    expect(((root.props as { children: ReactElement<{ href: string }>[] }).children[1] as ReactElement<{ href: string }>).props.href).toBe('/settings');
  });
  it('emits a task-only explicit pair with the loaded preference version', () => {
    const change = vi.fn();
    const root = TaskExecutionPicker({ library, value: undefined, onChange: change, personalReady: true }) as ReactElement<{ children: ReactElement[] }>;
    const select = root.props.children[1] as ReactElement<{ onChange: (event: { target: { value: string } }) => void }>;
    select.props.onChange({ target: { value: 'rev-custom' } });
    expect(change).toHaveBeenCalledWith({ runtimeId: 'claude', harnessRevisionId: 'rev-custom', preferenceVersion: 7 } satisfies ExecutionSelection);
    expect(library.preference.harnessId).toBe('base');
    select.props.onChange({ target: { value: '' } });
    expect(change).toHaveBeenLastCalledWith(undefined);
  });
  it('offers OpenCode only when that runtime is ready and its recipe is validated', () => {
    const change = vi.fn();
    const chosen: HarnessList = { ...library, preference: { runtimeId: 'opencode', harnessId: 'custom', version: 8 },
      harnesses: library.harnesses.map((h) => h.id === 'custom' ? { ...h,
        currentRevision: { ...h.currentRevision, recipe: { schemaVersion: 1, steps: ['echo ready'], cwd: '/workspace', timeoutMs: 300000 } },
        opencodePreparation: { fingerprint: 'current', eligible: true, validation: null },
        codexPreparation: { fingerprint: 'other', eligible: false, validation: null } } : h) };
    const root = TaskExecutionPicker({ library: chosen, value: undefined, onChange: change,
      personalReady: true, readyRuntimeIds: ['opencode', 'codex'] }) as ReactElement<{ children: ReactElement[] }>;
    const select = root.props.children[1] as ReactElement<{ children: ReactElement[]; onChange: (event: { target: { value: string } }) => void }>;
    const values = select.props.children[1] as unknown as Array<ReactElement<{ value: string }>>;
    expect(values.map((item) => item.props.value)).toContain('opencode:rev-custom');
    expect(values.map((item) => item.props.value)).not.toContain('codex:rev-custom');
    select.props.onChange({ target: { value: 'opencode:rev-custom' } });
    expect(change).toHaveBeenCalledWith({ runtimeId: 'opencode', harnessRevisionId: 'rev-custom', preferenceVersion: 8 });
  });
  it('offers Hermes only with its own ready state and current recipe validation', () => {
    const change = vi.fn();
    const chosen: HarnessList = { ...library, preference: { runtimeId: 'hermes', harnessId: 'custom', version: 9 },
      harnesses: library.harnesses.map((h) => h.id === 'custom' ? { ...h,
        currentRevision: { ...h.currentRevision, recipe: { schemaVersion: 1, steps: ['echo ready'], cwd: '/workspace', timeoutMs: 300000 } },
        hermesPreparation: { fingerprint: 'current', eligible: true, validation: null },
        opencodePreparation: { fingerprint: 'stale', eligible: false, validation: null } } : h) };
    const root = TaskExecutionPicker({ library: chosen, value: undefined, onChange: change,
      personalReady: true, readyRuntimeIds: ['hermes', 'opencode'] }) as ReactElement<{ children: ReactElement[] }>;
    const select = root.props.children[1] as ReactElement<{ children: ReactElement[]; onChange: (event: { target: { value: string } }) => void }>;
    const values = select.props.children[1] as unknown as Array<ReactElement<{ value: string }>>;
    expect(values.map((item) => item.props.value)).toContain('hermes:rev-custom');
    expect(values.map((item) => item.props.value)).not.toContain('opencode:rev-custom');
    select.props.onChange({ target: { value: 'hermes:rev-custom' } });
    expect(change).toHaveBeenCalledWith({ runtimeId: 'hermes', harnessRevisionId: 'rev-custom', preferenceVersion: 9 });
  });
});
