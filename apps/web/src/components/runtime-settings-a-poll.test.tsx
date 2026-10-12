import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import type { HarnessList, PersonalRuntimeState } from '@/types/api';
import { RuntimeSettingsA } from './runtime-settings-a';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const remote = vi.hoisted(() => ({
  state: null as PersonalRuntimeState | null,
  harnesses: vi.fn(), runtimes: vi.fn(), personal: vi.fn(), check: vi.fn(),
}));
vi.mock('@/lib/api-client', () => ({
  api: {
    harnesses: { list: remote.harnesses }, runtimes: { list: remote.runtimes },
    personalRuntime: { list: remote.personal, check: remote.check },
  },
  ApiError: class ApiError extends Error {},
}));
vi.mock('./harness-import-dialog', () => ({ HarnessImportDialog: () => null }));
vi.mock('./harness-recipe-editor', () => ({ HarnessRecipeEditor: () => null }));
vi.mock('next/link', () => ({ default: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a> }));

const library: HarnessList = { preference: { runtimeId: 'claude', harnessId: 'base', version: 4 },
  harnesses: [
    { id: 'base', name: 'Базовый', currentRevisionId: 'base-rev', currentRevision: { id: 'base-rev', instructions: '' } },
    { id: 'custom', name: 'Свой', currentRevisionId: 'custom-rev', currentRevision: { id: 'custom-rev', instructions: 'CSV' } },
  ] };
const runtime = (status: 'pending' | 'succeeded', ready: boolean): PersonalRuntimeState => ({
  runtimeId: 'claude', enabled: true, available: true, ready, settingsVersion: 1,
  reason: ready ? null : 'Проверка выполняется', defaultHarnessId: 'base',
  latestCheck: { id: 'check-1', status, reason: null, checkedAt: ready ? '2026-10-12T00:00:00.000Z' : null,
    cleanupState: ready ? 'confirmed' : 'pending', cancellable: !ready },
});

afterEach(() => { vi.restoreAllMocks(); });

describe('RuntimeSettingsA personal check transition', () => {
  it('enables the default selector when panel polling observes pending → succeeded', async () => {
    let poll: (() => void) | undefined;
    vi.spyOn(globalThis, 'setInterval').mockImplementation(((callback: () => void) => { poll = callback; return 1; }) as typeof setInterval);
    vi.spyOn(globalThis, 'clearInterval').mockImplementation(() => {});
    remote.state = runtime('pending', false);
    remote.harnesses.mockResolvedValue(library);
    remote.runtimes.mockResolvedValue({ runtimes: [] });
    remote.personal.mockImplementation(async () => ({ runtimes: [remote.state] }));
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<RuntimeSettingsA />); });
    const defaultButton = () => renderer.root.findAllByType(Button).find((item) => item.props.children === 'По умолчанию');
    expect(defaultButton()?.props.disabled).toBe(true);
    expect(poll).toBeTypeOf('function');
    remote.state = runtime('succeeded', true);
    await act(async () => { poll?.(); });
    expect(defaultButton()?.props.disabled).toBe(false);
    await act(async () => { renderer.unmount(); });
  });
  it('refreshes default readiness after an FM edit without losing the instruction draft', async () => {
    remote.state = runtime('succeeded', true);
    remote.harnesses.mockResolvedValue(library);
    remote.runtimes.mockResolvedValue({ runtimes: [] });
    remote.personal.mockImplementation(async () => ({ runtimes: [remote.state] }));
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<RuntimeSettingsA fmRevision={0} />); });
    const defaultButton = () => renderer.root.findAllByType(Button).find((item) => item.props.children === 'По умолчанию');
    expect(defaultButton()?.props.disabled).toBe(false);
    const draft = renderer.root.findByProps({ id: 'harness-instructions' });
    await act(async () => { draft.props.onChange({ target: { value: 'unsaved draft' } }); });
    remote.state = runtime('pending', false);
    await act(async () => { renderer.update(<RuntimeSettingsA fmRevision={1} />); });
    expect(defaultButton()?.props.disabled).toBe(true);
    expect(renderer.root.findByProps({ id: 'harness-instructions' }).props.value).toBe('unsaved draft');
    await act(async () => { renderer.unmount(); });
  });
});
