import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser, TaskDetail, TaskListResponse } from '@/types/api';

vi.mock('@/lib/api-client', () => ({
  ApiError: class ApiError extends Error {},
  api: {
    auth: { me: vi.fn(), login: vi.fn(), register: vi.fn(), logout: vi.fn() },
    tasks: { list: vi.fn(), get: vi.fn(), create: vi.fn(), interrupt: vi.fn(), delete: vi.fn() },
  },
}));
vi.mock('@/lib/ws-client', () => ({ taskStream: { connect: vi.fn(), disconnect: vi.fn() } }));

import { api } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { useTaskStore } from '@/stores/task-store';

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}

const userA: AuthUser = { id: 'a', email: 'a@test.example', name: 'A' };
const userB: AuthUser = { id: 'b', email: 'b@test.example', name: 'B' };
const summary = (id: string) => ({ id, text: id, template: null, status: 'completed' as const, createdAt: new Date().toISOString(), completedAt: null });
const detail = (id: string): TaskDetail => ({ ...summary(id), error: null, artifacts: [] });

beforeEach(() => {
  vi.clearAllMocks();
  useTaskStore.getState().reset();
  useAuthStore.setState({ user: null, isLoading: false, hasChecked: true, error: null });
});

describe('session and route races', () => {
  it('ignores a previous user list response after logout and a new fetch', async () => {
    const oldResponse = deferred<TaskListResponse>();
    vi.mocked(api.tasks.list).mockReturnValueOnce(oldResponse.promise).mockResolvedValueOnce({ tasks: [summary('B')] });
    const first = useTaskStore.getState().fetchTasks();
    useTaskStore.getState().reset();
    await useTaskStore.getState().fetchTasks();
    oldResponse.resolve({ tasks: [summary('A')] });
    await first;
    expect(useTaskStore.getState().tasks.map((task) => task.id)).toEqual(['B']);
  });

  it('keeps the newest task detail and hydrates delayed artifact events', async () => {
    const oldResponse = deferred<{ task: TaskDetail; events: [] }>();
    vi.mocked(api.tasks.get).mockReturnValueOnce(oldResponse.promise).mockResolvedValueOnce({ task: detail('B'), events: [] });
    const first = useTaskStore.getState().fetchTask('A');
    await useTaskStore.getState().fetchTask('B');
    oldResponse.resolve({ task: detail('A'), events: [] });
    await first;
    expect(useTaskStore.getState().currentTask?.id).toBe('B');
    useTaskStore.getState().addEvent({ type: 'artifacts_ready', data: { files: [{ path: 'result.md', size: 4 }] }, timestamp: 1 });
    expect(useTaskStore.getState().currentTask?.artifacts).toEqual([{ path: 'result.md', size: 4 }]);
    useTaskStore.getState().addEvent({ type: 'task_complete', data: { result: 'Готово' }, timestamp: 2 });
    expect(useTaskStore.getState().currentTask?.status).toBe('completed');
  });

  it('does not restore an old auth identity after a newer login', async () => {
    const oldMe = deferred<AuthUser>();
    vi.mocked(api.auth.me).mockReturnValue(oldMe.promise);
    vi.mocked(api.auth.login).mockResolvedValue(userB);
    const check = useAuthStore.getState().checkAuth();
    await useAuthStore.getState().login(userB.email, 'password');
    oldMe.resolve(userA);
    await check;
    expect(useAuthStore.getState().user?.id).toBe('b');
  });
});
