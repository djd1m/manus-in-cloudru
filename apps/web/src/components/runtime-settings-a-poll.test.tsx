import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import type { HarnessList, PersonalRuntimeState } from '@/types/api';
import { RuntimeSettingsA } from './runtime-settings-a';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const remote = vi.hoisted(() => ({
  state: null as PersonalRuntimeState | null,
  harnesses: vi.fn(), runtimes: vi.fn(), personal: vi.fn(), check: vi.fn(), setDefault: vi.fn(), setEnabled: vi.fn(),
}));
vi.mock('@/lib/api-client', () => ({
  api: {
    harnesses: { list: remote.harnesses, setDefault: remote.setDefault }, runtimes: { list: remote.runtimes },
    personalRuntime: { list: remote.personal, check: remote.check, setEnabled: remote.setEnabled },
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
  it('does not let an older parent load restore readiness after disabling the panel', async () => {
    let releaseOld!: (value: HarnessList) => void;
    let loads = 0;
    remote.harnesses.mockImplementation(async () => ++loads === 2
      ? new Promise<HarnessList>((resolve) => { releaseOld = resolve; }) : library);
    remote.runtimes.mockResolvedValue({ runtimes: [] });
    remote.state = runtime('succeeded', true);
    remote.personal.mockImplementation(async () => ({ runtimes: [remote.state] }));
    remote.setDefault.mockResolvedValue(undefined);
    remote.setEnabled.mockImplementation(async () => { remote.state = { ...remote.state!, enabled: false, ready: false, reason: 'Отключена' }; });
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<RuntimeSettingsA />); });
    await act(async () => { renderer.root.findByProps({ id: 'harness-instructions' }).props.onChange({ target: { value: 'draft' } }); });
    await act(async () => {
      renderer.root.findByProps({ 'aria-label': 'Набор Свой' }).findAllByType(Button)
        .find((item) => item.props.children === 'По умолчанию')!.props.onClick();
      await Promise.resolve();
    });
    await act(async () => { await renderer.root.findByProps({ 'aria-label': 'Личная среда Claude' }).findAllByType(Button)
      .find((item) => item.props.children === 'Отключить')!.props.onClick(); });
    await act(async () => { releaseOld(library); });
    expect(renderer.root.findByProps({ 'aria-label': 'Набор Свой' }).findAllByType(Button)
      .find((item) => item.props.children === 'По умолчанию')?.props.disabled).toBe(true);
    expect(renderer.root.findByProps({ id: 'harness-instructions' }).props.value).toBe('draft');
    await act(async () => { renderer.unmount(); });
  });
  it('offers global Codex switch immediately after its first independent default', async () => {
    let version = 4;
    let codexDefault: string | null = null;
    let claudeDefault = 'base';
    let globalRuntime: 'claude' | 'codex' = 'claude';
    remote.harnesses.mockImplementation(async () => ({ ...library, preference: { runtimeId: globalRuntime, harnessId: globalRuntime === 'codex' ? codexDefault : 'base', version } }));
    remote.runtimes.mockResolvedValue({ runtimes: [{ id: 'codex', label: 'Codex', status: 'available' }] });
    remote.personal.mockImplementation(async () => ({ runtimes: [{ ...runtime('succeeded', true), defaultHarnessId: claudeDefault }, { ...runtime('succeeded', true), runtimeId: 'codex', defaultHarnessId: codexDefault }] }));
    remote.setDefault.mockImplementation(async (id: string | null, expected: number, chosen: string, makeGlobal: boolean) => {
      expect(expected).toBe(version);
      if (chosen === 'codex') codexDefault = id ?? codexDefault;
      else claudeDefault = id ?? claudeDefault;
      if (makeGlobal) globalRuntime = chosen as 'claude' | 'codex';
      version++;
    });
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<RuntimeSettingsA />); });
    await act(async () => { renderer.root.findByProps({ 'aria-label': 'Настраиваемая среда' }).props.onChange({ target: { value: 'codex' } }); });
    const custom = renderer.root.findByProps({ 'aria-label': 'Набор Свой' });
    await act(async () => { await custom.findAllByType(Button).find((item) => item.props.children === 'По умолчанию')!.props.onClick(); });
    expect(remote.setDefault).toHaveBeenCalledWith('custom', 4, 'codex', false);
    const global = renderer.root.findAllByType(Button).find((item) => String(item.props.children?.flat?.().join('') ?? item.props.children) === 'Сделать Codex общей средой');
    expect(global).toBeDefined();
    await act(async () => { await global!.props.onClick(); });
    expect(remote.setDefault).toHaveBeenLastCalledWith(null, 5, 'codex', true);
    expect(globalRuntime).toBe('codex');
    await act(async () => { renderer.root.findByProps({ 'aria-label': 'Настраиваемая среда' }).props.onChange({ target: { value: 'claude' } }); });
    await act(async () => { await renderer.root.findByProps({ 'aria-label': 'Набор Свой' }).findAllByType(Button).find((item) => item.props.children === 'По умолчанию')!.props.onClick(); });
    expect(remote.setDefault).toHaveBeenLastCalledWith('custom', 6, 'claude', false);
    expect(globalRuntime).toBe('codex');
    await act(async () => { renderer.unmount(); });
  });
  it('links a Claude-ready recipe to Claude even when Codex is the global runtime', async () => {
    remote.state = runtime('succeeded', true);
    remote.harnesses.mockResolvedValue({ ...library, preference: { ...library.preference, runtimeId: 'codex' }, harnesses: [
      { id: 'custom', name: 'Свой', currentRevisionId: 'custom-rev', currentRevision: {
        id: 'custom-rev', instructions: 'CSV', recipe: { schemaVersion: 1, steps: ['echo ready'], cwd: '/workspace', timeoutMs: 300000 },
      }, preparation: { fingerprint: 'claude', eligible: true, validation: null },
      codexPreparation: { fingerprint: 'codex', eligible: false, validation: null } },
    ] });
    remote.runtimes.mockResolvedValue({ runtimes: [{ id: 'codex', label: 'Codex', status: 'available' }] });
    remote.personal.mockResolvedValue({ runtimes: [remote.state, { ...remote.state, runtimeId: 'codex', ready: true, defaultHarnessId: null }] });
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<RuntimeSettingsA />); });
    const links = renderer.root.findAllByType('a').map((item) => item.props.href as string);
    expect(links).toContain('/tasks?runtimeId=claude&harnessRevisionId=custom-rev');
    expect(links).not.toContain('/tasks?runtimeId=codex&harnessRevisionId=custom-rev');
    await act(async () => { renderer.unmount(); });
  });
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
