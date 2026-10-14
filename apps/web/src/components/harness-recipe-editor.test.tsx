import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { HarnessRecipeEditor } from './harness-recipe-editor';
import { Button } from './ui/button';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const remote = vi.hoisted(() => ({ validation: vi.fn(), validate: vi.fn(), cancelValidation: vi.fn(),
  retryValidationCleanup: vi.fn(), saveRecipe: vi.fn() }));
vi.mock('@/lib/api-client', () => ({ api: { harnesses: { validation: remote.validation, validate: remote.validate,
  cancelValidation: remote.cancelValidation, retryValidationCleanup: remote.retryValidationCleanup,
  saveRecipe: remote.saveRecipe } }, ApiError: class ApiError extends Error {} }));
afterEach(() => { vi.restoreAllMocks(); vi.resetAllMocks(); });

describe('HarnessRecipeEditor runtime context', () => {
  it('preserves a dirty draft while switching runtime and fences each runtime validation history', async () => {
    remote.validation.mockImplementation(async (id: string) => ({ id, kind: 'preparation', status: id === 'claude-id' ? 'failed' : 'succeeded',
      cleanupState: 'confirmed', currentStep: 1, exitCode: id === 'claude-id' ? 1 : 0, log: [], logTruncated: false }));
    const onChanged = vi.fn(async () => {});
    const recipe = { schemaVersion: 1 as const, steps: ['echo saved'], cwd: '/workspace', timeoutMs: 300000 };
    const props = { harnessId: 'h', revisionId: 'r', name: 'Recipe', recipe, runtimeId: 'claude' as const,
      validationId: 'claude-id', configured: true, isDefault: false, onChanged };
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<HarnessRecipeEditor {...props} />); });
    const step = renderer.root.findByProps({ id: 'h-step-0' });
    await act(async () => { step.props.onChange({ target: { value: 'echo unsaved' } }); });
    await act(async () => { renderer.update(<HarnessRecipeEditor {...props} runtimeId="codex" validationId="codex-id" />); });
    expect(renderer.root.findByProps({ id: 'h-step-0' }).props.value).toBe('echo unsaved');
    expect(renderer.root.findAllByProps({ role: 'status' }).map((item) => String(item.props.children)).join('')).toContain('успешно');
    expect(renderer.root.findAllByProps({ type: 'button' }).find((item) => item.props.children === 'Проверить в новой среде')?.props.disabled).toBe(true);
    await act(async () => { renderer.update(<HarnessRecipeEditor {...props} />); });
    expect(renderer.root.findAllByProps({ role: 'status' }).map((item) => String(item.props.children)).join('')).toContain('ошибка');
    expect(remote.validate).not.toHaveBeenCalled();
    await act(async () => { renderer.unmount(); });
  });
  it('uses a newer authoritative job and fences a late old poll and cancellation', async () => {
    let finishOld!: (value: unknown) => void;
    remote.validation.mockImplementation((id: string) => id === 'job-a'
      ? new Promise((resolve) => { finishOld = resolve; })
      : Promise.resolve({ id, kind: 'preparation', status: 'running', cleanupState: 'pending', currentStep: 1,
        exitCode: null, log: [], logTruncated: false }));
    const onChanged = vi.fn(async () => {});
    const recipe = { schemaVersion: 1 as const, steps: ['echo saved'], cwd: '/workspace', timeoutMs: 300000 };
    const props = { harnessId: 'h', revisionId: 'r', name: 'Recipe', recipe, runtimeId: 'codex' as const,
      validationId: 'job-a', configured: true, isDefault: false, onChanged };
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<HarnessRecipeEditor {...props} />); });
    await act(async () => { renderer.root.findByProps({ id: 'h-step-0' }).props.onChange({ target: { value: 'echo draft' } }); });
    await act(async () => { renderer.update(<HarnessRecipeEditor {...props} validationId="job-b" />); });
    await act(async () => { finishOld({ id: 'job-a', kind: 'preparation', status: 'failed', cleanupState: 'failed',
      currentStep: 1, exitCode: 1, log: [], logTruncated: false }); });
    expect(renderer.root.findByProps({ id: 'h-step-0' }).props.value).toBe('echo draft');
    expect(renderer.root.findAllByProps({ role: 'status' }).map((item) => String(item.props.children)).join('')).toContain('выполняется');
    expect(renderer.root.findAllByType(Button).some((item) => item.props.children === 'Повторить очистку')).toBe(false);
    expect(renderer.root.findAllByType(Button).find((item) => item.props.children === 'Отменить')).toBeDefined();
    await act(async () => { renderer.update(<HarnessRecipeEditor {...props} />); });
    expect(renderer.root.findAllByType(Button).find((item) => item.props.children === 'Отменить')).toBeDefined();
    remote.cancelValidation.mockResolvedValue({ id: 'job-b', kind: 'preparation', status: 'cancelled', cleanupState: 'pending',
      currentStep: 1, exitCode: null, log: [], logTruncated: false });
    await act(async () => { renderer.root.findAllByType(Button).find((item) => item.props.children === 'Отменить')!.props.onClick(); });
    expect(remote.cancelValidation).toHaveBeenCalledWith('job-b');
    await act(async () => { renderer.unmount(); });
  });
  it('keeps a running old-recipe check cancellable after saving commands with the same authoritative ID', async () => {
    remote.validation.mockResolvedValue({ id: 'job-a', kind: 'preparation', status: 'running', cleanupState: 'pending',
      currentStep: 1, exitCode: null, log: [], logTruncated: false });
    remote.saveRecipe.mockResolvedValue({ id: 'r2' });
    remote.cancelValidation.mockResolvedValue({ id: 'job-a', kind: 'preparation', status: 'cancelled', cleanupState: 'pending',
      currentStep: 1, exitCode: null, log: [], logTruncated: false });
    const recipe = { schemaVersion: 1 as const, steps: ['echo old'], cwd: '/workspace', timeoutMs: 300000 };
    const props = { harnessId: 'h', revisionId: 'r1', name: 'Recipe', recipe, runtimeId: 'codex' as const,
      validationId: 'job-a', configured: true, isDefault: false, onChanged: vi.fn(async () => {}) };
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<HarnessRecipeEditor {...props} />); });
    await act(async () => { renderer.root.findByProps({ id: 'h-step-0' }).props.onChange({ target: { value: 'echo new' } }); });
    await act(async () => { renderer.root.findAllByType(Button).find((button) => button.props.children === 'Сохранить команды')!.props.onClick(); });
    await act(async () => { renderer.update(<HarnessRecipeEditor {...props} revisionId="r2" recipe={{ ...recipe, steps: ['echo new'] }} />); });
    expect(renderer.root.findByProps({ id: 'h-step-0' }).props.value).toBe('echo new');
    expect(renderer.root.findAllByType(Button).find((button) => button.props.children === 'Отменить')).toBeDefined();
    await act(async () => { renderer.root.findAllByType(Button).find((button) => button.props.children === 'Отменить')!.props.onClick(); });
    expect(remote.cancelValidation).toHaveBeenCalledWith('job-a');
    await act(async () => { renderer.unmount(); });
  });
  it('keeps unresolved cleanup after save, then hides the settled old-recipe result', async () => {
    remote.validation.mockResolvedValue({ id: 'job-a', kind: 'preparation', status: 'failed', cleanupState: 'failed',
      currentStep: 1, exitCode: 1, log: [], logTruncated: false });
    remote.saveRecipe.mockResolvedValue({ id: 'r2' });
    remote.retryValidationCleanup.mockResolvedValue({ id: 'job-a', kind: 'preparation', status: 'failed', cleanupState: 'confirmed',
      currentStep: 1, exitCode: 1, log: [], logTruncated: false });
    const recipe = { schemaVersion: 1 as const, steps: ['echo old'], cwd: '/workspace', timeoutMs: 300000 };
    const props = { harnessId: 'h', revisionId: 'r1', name: 'Recipe', recipe, runtimeId: 'claude' as const,
      validationId: 'job-a', configured: true, isDefault: false, onChanged: vi.fn(async () => {}) };
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<HarnessRecipeEditor {...props} />); });
    await act(async () => { renderer.root.findByProps({ id: 'h-step-0' }).props.onChange({ target: { value: 'echo new' } }); });
    await act(async () => { renderer.root.findAllByType(Button).find((button) => button.props.children === 'Сохранить команды')!.props.onClick(); });
    await act(async () => { renderer.update(<HarnessRecipeEditor {...props} revisionId="r2" recipe={{ ...recipe, steps: ['echo new'] }} />); });
    expect(renderer.root.findAllByType(Button).find((button) => button.props.children === 'Повторить очистку')).toBeDefined();
    await act(async () => { renderer.root.findAllByType(Button).find((button) => button.props.children === 'Повторить очистку')!.props.onClick(); });
    expect(remote.retryValidationCleanup).toHaveBeenCalledWith('job-a');
    expect(renderer.root.findAllByProps({ role: 'status' })).toHaveLength(0);
    await act(async () => { renderer.unmount(); });
  });
  it('does not present a confirmed old-recipe PASS as validation of newly saved commands', async () => {
    remote.validation.mockResolvedValue({ id: 'job-a', kind: 'preparation', status: 'succeeded', cleanupState: 'confirmed',
      currentStep: 1, exitCode: 0, log: [], logTruncated: false });
    remote.saveRecipe.mockResolvedValue({ id: 'r2' });
    const recipe = { schemaVersion: 1 as const, steps: ['echo old'], cwd: '/workspace', timeoutMs: 300000 };
    const props = { harnessId: 'h', revisionId: 'r1', name: 'Recipe', recipe, runtimeId: 'codex' as const,
      validationId: 'job-a', configured: true, isDefault: false, onChanged: vi.fn(async () => {}) };
    let renderer!: ReactTestRenderer;
    await act(async () => { renderer = create(<HarnessRecipeEditor {...props} />); });
    expect(renderer.root.findAllByProps({ role: 'status' })).toHaveLength(1);
    await act(async () => { renderer.root.findByProps({ id: 'h-step-0' }).props.onChange({ target: { value: 'echo new' } }); });
    await act(async () => { renderer.root.findAllByType(Button).find((button) => button.props.children === 'Сохранить команды')!.props.onClick(); });
    await act(async () => { renderer.update(<HarnessRecipeEditor {...props} revisionId="r2" recipe={{ ...recipe, steps: ['echo new'] }} />); });
    expect(renderer.root.findAllByProps({ role: 'status' })).toHaveLength(0);
    expect(renderer.root.findByProps({ id: 'h-step-0' }).props.value).toBe('echo new');
    await act(async () => { renderer.unmount(); });
  });
});
