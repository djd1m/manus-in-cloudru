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
  it.each(['codex', 'opencode', 'hermes'])('reports web availability for the selected native runtime: %s', async (runtimeId) => {
    vi.stubGlobal('window', { location: { href: 'http://localhost/tasks' }, history: { state: null, replaceState: vi.fn() } });
    vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: vi.fn(), removeEventListener: vi.fn() });
    remote.fm.mockResolvedValue({ configured: true });
    remote.harnesses.mockResolvedValue({ preference: { runtimeId, harnessId: 'base', version: 1 }, harnesses: [
      { id: 'base', name: 'Base', currentRevision: { id: 'base-rev', instructions: '' } },
    ] });
    remote.personal.mockResolvedValue({ runtimes: [{ runtimeId, ready: true, web: { available: true, reason: null } }] });
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<TaskCreateDialog />); });
    expect(renderer.root.findAllByType('p').some((item) => item.children.join('') === 'Веб-доступ: доступен')).toBe(true);
    await act(async () => { renderer.unmount(); });
  });
  it('keeps a stale OpenCode global default unavailable even while Claude is ready', async () => {
    vi.stubGlobal('window', { location: { href: 'http://localhost/tasks' }, history: { state: null, replaceState: vi.fn() } });
    vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: vi.fn(), removeEventListener: vi.fn() });
    remote.fm.mockResolvedValue({ configured: true });
    remote.harnesses.mockResolvedValue({ preference: { runtimeId: 'opencode', harnessId: 'base', version: 4 }, harnesses: [
      { id: 'base', name: 'Base', currentRevision: { id: 'base-rev', instructions: '' } },
    ] });
    remote.personal.mockResolvedValue({ runtimes: [{ runtimeId: 'claude', ready: true },
      { runtimeId: 'opencode', ready: false, reason: 'Запустите личную проверку после изменения FM или среды' }] });
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<TaskCreateDialog />); });
    await act(async () => { renderer.root.findByProps({ id: 'task-text' }).props.onChange({ target: { value: 'draft kept' } }); });
    const picker = renderer.root.findByProps({ id: 'task-harness' });
    expect(picker.findAllByType('option')[0]?.children.filter((child) => typeof child === 'string').join(''))
      .toContain('OpenCode · по умолчанию');
    expect(renderer.root.findAllByType(Button).find((item) => item.props.type === 'submit')?.props.disabled).toBe(true);
    await act(async () => { await renderer.root.findByProps({ id: 'compose' }).props.onSubmit({ preventDefault: vi.fn() }); });
    expect(remote.createTask).not.toHaveBeenCalled();
    expect(renderer.root.findAllByProps({ role: 'alert' }).some((item) => String(item.props.children).includes('Проверьте выбранную личную среду'))).toBe(true);
    expect(renderer.root.findByProps({ id: 'task-text' }).props.value).toBe('draft kept');
    await act(async () => { renderer.unmount(); });
  });
  it('clears ready picker options after a failed refresh while keeping the task draft', async () => {
    let visible!: () => void;
    vi.stubGlobal('window', { location: { href: 'http://localhost/tasks' }, history: { state: null, replaceState: vi.fn() } });
    vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: vi.fn((_event, callback) => { visible = callback; }), removeEventListener: vi.fn() });
    remote.fm.mockResolvedValue({ configured: true });
    remote.harnesses.mockResolvedValue({ preference: { runtimeId: 'claude', harnessId: 'base', version: 1 }, harnesses: [] });
    remote.personal.mockResolvedValueOnce({ runtimes: [{ runtimeId: 'claude', ready: true }] }).mockRejectedValueOnce(new Error('offline'));
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<TaskCreateDialog />); });
    await act(async () => { renderer.root.findByProps({ id: 'task-text' }).props.onChange({ target: { value: 'draft kept' } }); });
    expect(renderer.root.findAllByProps({ id: 'task-harness' })).toHaveLength(1);
    await act(async () => { visible(); });
    expect(renderer.root.findAllByProps({ id: 'task-harness' })).toHaveLength(0);
    expect(renderer.root.findByProps({ id: 'task-text' }).props.value).toBe('draft kept');
    await act(async () => { renderer.unmount(); });
  });
  it('keeps the linked runtime and rejects a recipe link without readiness for that runtime', async () => {
    const harness = { id: 'selected', currentRevision: { id: 'rev-selected', instructions: '', recipe: { schemaVersion: 1, steps: ['echo ready'], cwd: '/workspace', timeoutMs: 300000 } },
      preparation: { eligible: true }, codexPreparation: { eligible: false } };
    remote.fm.mockResolvedValue({ configured: true });
    remote.harnesses.mockResolvedValue({ preference: { runtimeId: 'codex', harnessId: 'selected', version: 3 }, harnesses: [harness] });
    remote.personal.mockResolvedValue({ runtimes: [{ runtimeId: 'claude', ready: true }, { runtimeId: 'codex', ready: true }] });
    vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: vi.fn(), removeEventListener: vi.fn() });
    const history = { state: null, replaceState: vi.fn() };
    vi.stubGlobal('window', { location: { href: 'http://localhost/tasks?runtimeId=claude&harnessRevisionId=rev-selected' }, history });
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<TaskCreateDialog />); });
    expect(renderer.root.findByProps({ id: 'task-harness' }).props.value).toBe('claude:rev-selected');
    await act(async () => { renderer.unmount(); });
    vi.stubGlobal('window', { location: { href: 'http://localhost/tasks?runtimeId=codex&harnessRevisionId=rev-selected' }, history });
    await act(async () => { renderer = create(<TaskCreateDialog />); });
    expect(renderer.root.findByProps({ id: 'task-harness' }).props.value).toBe('');
    expect(renderer.root.findAllByProps({ role: 'alert' }).some((item) => String(item.props.children).includes('Выбранные инструкции недоступны'))).toBe(true);
    await act(async () => { renderer.unmount(); });
  });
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
