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
});
