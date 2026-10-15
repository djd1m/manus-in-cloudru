import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { Button } from '@/components/ui/button';
import type { PersonalRuntimeState } from '@/types/api';
import { PersonalRuntimePanel } from './personal-runtime-panel';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const remote = vi.hoisted(() => ({
  state: null as PersonalRuntimeState | null,
  list: vi.fn(), setEnabled: vi.fn(), check: vi.fn(), cancel: vi.fn(), cleanup: vi.fn(),
}));
vi.mock('@/lib/api-client', () => ({
  api: { personalRuntime: {
    list: remote.list, setEnabled: remote.setEnabled, check: remote.check,
    cancel: remote.cancel, cleanup: remote.cleanup,
  } },
  ApiError: class ApiError extends Error {},
}));

function state(overrides: Partial<PersonalRuntimeState> = {}): PersonalRuntimeState {
  return { runtimeId: 'claude', enabled: true, available: true, ready: false, settingsVersion: 3,
    reason: 'Запустите личную проверку Claude', defaultHarnessId: null, latestCheck: null, ...overrides };
}

function button(renderer: ReactTestRenderer, label: string) {
  const found = renderer.root.findAllByType(Button).find((item) => item.props.children === label);
  if (!found) throw new Error(`Missing button: ${label}`);
  return found;
}

afterEach(() => { vi.restoreAllMocks(); vi.resetAllMocks(); });

describe('PersonalRuntimePanel', () => {
  it('explains a failed OpenCode check and rechecks that runtime without presenting Claude readiness', async () => {
    remote.state = state({ runtimeId: 'opencode', reason: 'Проверка OpenCode не прошла', latestCheck: {
      id: 'failed-open', status: 'failed', reason: 'Проверка OpenCode не прошла',
      checkedAt: '2026-10-12T00:00:00.000Z', cleanupState: 'confirmed', cancellable: false } });
    remote.list.mockImplementation(async () => ({ runtimes: [state({ ready: true, reason: null }), remote.state] }));
    remote.check.mockImplementation(async () => { remote.state = state({ runtimeId: 'opencode', ready: true, reason: null,
      latestCheck: { id: 'passed-open', status: 'succeeded', reason: null,
        checkedAt: '2026-10-12T00:01:00.000Z', cleanupState: 'confirmed', cancellable: false } }); });
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<PersonalRuntimePanel runtimeId="opencode" />); });
    expect(JSON.stringify(renderer.toJSON())).toContain('Проверка OpenCode не прошла');
    expect(JSON.stringify(renderer.toJSON())).not.toContain('Проверена и доступна для задач');
    await act(async () => { button(renderer, 'Проверить OpenCode').props.onClick(); });
    expect(remote.check).toHaveBeenCalledWith(3, 'opencode');
    expect(JSON.stringify(renderer.toJSON())).toContain('Проверена и доступна для задач');
    await act(async () => { renderer.unmount(); });
  });
  it('retries an initial load failure and shows Russian check states', async () => {
    remote.list.mockRejectedValueOnce(new Error('offline'));
    remote.state = state({ latestCheck: { id: 'check-1', status: 'failed', reason: 'Проверка отменена',
      checkedAt: '2026-10-12T00:00:00.000Z', cleanupState: 'confirmed', cancellable: false } });
    remote.list.mockImplementation(async () => ({ runtimes: [remote.state] }));
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<PersonalRuntimePanel />); });
    expect(JSON.stringify(renderer.toJSON())).toContain('Состояние проверки недоступно');
    await act(async () => { button(renderer, 'Повторить загрузку проверки').props.onClick(); });
    const output = JSON.stringify(renderer.toJSON());
    expect(renderer.root.findAllByType('p').map((item) => item.props.children.flat().join('')).join(' '))
      .toContain('Проверка: не прошла; очистка: подтверждена');
    expect(output).not.toContain('status:failed');
    await act(async () => { renderer.unmount(); });
  });

  it('ignores a late poll after disable and retains the new authority', async () => {
    let poll: (() => void) | undefined;
    vi.spyOn(globalThis, 'setInterval').mockImplementation(((callback: () => void) => { poll = callback; return 1; }) as typeof setInterval);
    vi.spyOn(globalThis, 'clearInterval').mockImplementation(() => {});
    remote.state = state({ latestCheck: { id: 'old', status: 'pending', reason: null,
      checkedAt: null, cleanupState: 'pending', cancellable: true } });
    let resolveOld!: (value: { runtimes: PersonalRuntimeState[] }) => void;
    remote.list.mockImplementationOnce(async () => ({ runtimes: [remote.state] }))
      .mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; }))
      .mockImplementation(async () => ({ runtimes: [remote.state] }));
    remote.setEnabled.mockImplementation(async () => { remote.state = state({ enabled: false, settingsVersion: 4, reason: 'Среда отключена' }); });
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<PersonalRuntimePanel />); });
    await act(async () => { poll?.(); });
    await act(async () => { button(renderer, 'Отключить').props.onClick(); });
    await act(async () => { resolveOld({ runtimes: [state({ ready: true, reason: null })] }); });
    expect(JSON.stringify(renderer.toJSON())).toContain('Среда отключена');
    expect(button(renderer, 'Проверить Claude').props.disabled).toBe(true);
    await act(async () => { renderer.unmount(); });
  });
  it('shows the unavailable reason and disables the check action', async () => {
    remote.state = state({ available: false, reason: 'Наблюдаемая сборка Claude недоступна' });
    remote.list.mockImplementation(async () => ({ runtimes: [remote.state] }));
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<PersonalRuntimePanel />); });
    expect(JSON.stringify(renderer.toJSON())).toContain('Наблюдаемая сборка Claude недоступна');
    expect(button(renderer, 'Проверить Claude').props.disabled).toBe(true);
    await act(async () => { renderer.unmount(); });
  });

  it('keeps a cancelled probe unavailable after its cleanup succeeds', async () => {
    remote.list.mockImplementation(async () => ({ runtimes: [remote.state] }));
    remote.state = state();
    remote.check.mockImplementation(async () => {
      remote.state = state({ latestCheck: { id: 'check-1', status: 'pending', reason: null,
        checkedAt: null, cleanupState: 'pending', cancellable: true } });
    });
    remote.cancel.mockImplementation(async () => {
      remote.state = state({ latestCheck: { id: 'check-1', status: 'failed', reason: 'Проверка отменена',
        checkedAt: '2026-10-12T00:00:00.000Z', cleanupState: 'failed', cancellable: false } });
    });
    remote.cleanup.mockImplementation(async () => {
      remote.state = state({ ready: false, reason: 'Проверка отменена', latestCheck: { id: 'check-1', status: 'failed', reason: 'Проверка отменена',
        checkedAt: '2026-10-12T00:00:00.000Z', cleanupState: 'confirmed', cancellable: false } });
    });
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<PersonalRuntimePanel />); });
    await act(async () => { button(renderer, 'Проверить Claude').props.onClick(); });
    expect(remote.check).toHaveBeenCalledWith(3);
    expect(button(renderer, 'Отменить проверку')).toBeDefined();
    await act(async () => { button(renderer, 'Отменить проверку').props.onClick(); });
    expect(remote.cancel).toHaveBeenCalledWith('check-1');
    await act(async () => { button(renderer, 'Повторить очистку').props.onClick(); });
    expect(remote.cleanup).toHaveBeenCalledWith('check-1');
    expect(JSON.stringify(renderer.toJSON())).toContain('Проверка отменена');
    expect(JSON.stringify(renderer.toJSON())).not.toContain('Проверена и доступна для задач');
    await act(async () => { renderer.unmount(); });
  });

  it('makes a completed probe ready only after failed cleanup is retried, then permits disable', async () => {
    remote.state = state({ reason: 'Очистка среды не завершена', latestCheck: { id: 'completed', status: 'failed',
      reason: 'Очистка среды не завершена', checkedAt: '2026-10-12T00:00:00.000Z', cleanupState: 'failed', cancellable: false } });
    remote.list.mockImplementation(async () => ({ runtimes: [remote.state] }));
    remote.cleanup.mockImplementation(async () => {
      remote.state = state({ ready: true, reason: null, latestCheck: { id: 'completed', status: 'succeeded', reason: null,
        checkedAt: '2026-10-12T00:00:00.000Z', cleanupState: 'confirmed', cancellable: false } });
    });
    remote.setEnabled.mockImplementation(async () => { remote.state = state({ enabled: false, settingsVersion: 4, reason: 'Среда отключена' }); });
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<PersonalRuntimePanel />); });
    expect(JSON.stringify(renderer.toJSON())).not.toContain('Проверена и доступна для задач');
    await act(async () => { button(renderer, 'Повторить очистку').props.onClick(); });
    expect(remote.cleanup).toHaveBeenCalledWith('completed');
    expect(JSON.stringify(renderer.toJSON())).toContain('Проверена и доступна для задач');
    await act(async () => { button(renderer, 'Отключить').props.onClick(); });
    expect(remote.setEnabled).toHaveBeenCalledWith(false, 3);
    expect(button(renderer, 'Проверить Claude').props.disabled).toBe(true);
    await act(async () => { renderer.unmount(); });
  });
});
