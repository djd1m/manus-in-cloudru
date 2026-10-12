import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { TaskCreateDialog } from './task-create-dialog';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const remote = vi.hoisted(() => ({ fm: vi.fn(), harnesses: vi.fn(), personal: vi.fn(), createTask: vi.fn() }));
vi.mock('@/lib/api-client', () => ({ api: { settings: { fm: remote.fm }, harnesses: { list: remote.harnesses },
  personalRuntime: { list: remote.personal } }, ApiError: class ApiError extends Error {} }));
vi.mock('@/stores/task-store', () => ({ useTaskStore: () => ({ createTask: remote.createTask }) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('next/link', () => ({ default: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a> }));

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.resetAllMocks(); });
describe('TaskCreateDialog personal state recovery', () => {
  it('ignores an old ready visibility response after submit reads not-ready and keeps the draft', async () => {
    let visible!: () => void;
    vi.stubGlobal('window', { location: { href: 'http://localhost/tasks' }, history: { state: null, replaceState: vi.fn() } });
    vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: vi.fn((_event, callback) => { visible = callback; }), removeEventListener: vi.fn() });
    remote.fm.mockResolvedValue({ configured: true });
    remote.harnesses.mockResolvedValue({ preference: { runtimeId: 'claude', harnessId: 'base', version: 1 }, harnesses: [] });
    const ready = { runtimeId: 'claude', ready: true };
    const notReady = { runtimeId: 'claude', ready: false, reason: 'Нужна проверка' };
    let resolveOld!: (value: { runtimes: typeof ready[] }) => void;
    remote.personal.mockResolvedValueOnce({ runtimes: [ready] })
      .mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; }))
      .mockResolvedValueOnce({ runtimes: [notReady] });
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<TaskCreateDialog />); });
    await act(async () => { renderer.root.findByProps({ id: 'task-text' }).props.onChange({ target: { value: 'draft kept' } }); });
    await act(async () => { visible(); });
    await act(async () => { await renderer.root.findByProps({ id: 'compose' }).props.onSubmit({ preventDefault: vi.fn() }); });
    await act(async () => { resolveOld({ runtimes: [ready] }); });
    expect(remote.createTask).not.toHaveBeenCalled();
    expect(renderer.root.findByProps({ id: 'task-text' }).props.value).toBe('draft kept');
    const submit = renderer.root.findAllByType(Button).find((item) => item.props.type === 'submit');
    expect(submit?.props.disabled).toBe(true);
    await act(async () => { renderer.unmount(); });
  });
  it('retries a failed initial personal load and keeps the task draft', async () => {
    vi.stubGlobal('window', { location: { href: 'http://localhost/tasks' }, history: { state: null, replaceState: vi.fn() } });
    vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: vi.fn(), removeEventListener: vi.fn() });
    remote.fm.mockResolvedValue({ configured: true });
    remote.harnesses.mockResolvedValue({ preference: { runtimeId: 'claude', harnessId: 'base', version: 1 }, harnesses: [] });
    remote.personal.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ runtimes: [{ runtimeId: 'claude', ready: true }] });
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<TaskCreateDialog />); });
    const text = renderer.root.findByProps({ id: 'task-text' });
    await act(async () => { text.props.onChange({ target: { value: 'draft kept' } }); });
    const retry = renderer.root.findAllByType(Button).find((item) => item.props.children === 'Повторить загрузку проверки');
    expect(retry).toBeDefined();
    await act(async () => { retry!.props.onClick(); });
    expect(renderer.root.findByProps({ id: 'task-text' }).props.value).toBe('draft kept');
    const submit = renderer.root.findAllByType(Button).find((item) => item.props.type === 'submit');
    expect(submit?.props.disabled).toBe(false);
    await act(async () => { renderer.unmount(); });
  });
});
