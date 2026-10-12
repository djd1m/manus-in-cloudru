import { create } from 'zustand';
import type { TaskSummary, TaskDetail, TaskEvent, TaskTemplate, ExecutionSelection } from '@/types/api';
import type { WsStatus } from '@/lib/ws-client';
import { api, ApiError } from '@/lib/api-client';
import { taskStream } from '@/lib/ws-client';

let generation = 0;
let latestListRequest = 0;
let latestDetailRequest = 0;
const TASK_STATUSES = new Set(['pending', 'creating_sandbox', 'executing', 'completed', 'failed', 'interrupted']);

interface TaskState {
  // List view
  tasks: TaskSummary[];
  isLoadingList: boolean;

  // Detail view
  currentTask: TaskDetail | null;
  events: TaskEvent[];
  isLoadingDetail: boolean;
  wsStatus: WsStatus;

  // Error
  error: string | null;

  // Actions — list
  fetchTasks: (status?: string) => Promise<void>;

  // Actions — detail
  fetchTask: (id: string) => Promise<boolean>;
  connectStream: (id: string) => void;
  disconnectStream: () => void;

  // Actions — mutations
  createTask: (text: string, template: TaskTemplate | null, selection?: ExecutionSelection) => Promise<string>;
  interruptTask: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  // Internal
  addEvent: (event: TaskEvent) => void;
  setWsStatus: (status: WsStatus) => void;
  clearError: () => void;
  reset: () => void;
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  isLoadingList: false,
  currentTask: null,
  events: [],
  isLoadingDetail: false,
  wsStatus: 'disconnected',
  error: null,

  fetchTasks: async (status?) => {
    const scope = generation;
    const request = ++latestListRequest;
    try {
      set({ isLoadingList: true, error: null });
      const { tasks } = await api.tasks.list(status);
      if (scope !== generation || request !== latestListRequest) return;
      set({ tasks, isLoadingList: false });
    } catch (err) {
      if (scope !== generation || request !== latestListRequest) return;
      const message = err instanceof ApiError ? err.message : 'Не удалось загрузить задачи';
      set({ error: message, isLoadingList: false });
    }
  },

  fetchTask: async (id) => {
    const scope = generation;
    const request = ++latestDetailRequest;
    try {
      set({ isLoadingDetail: true, currentTask: null, events: [], error: null });
      const { task, events } = await api.tasks.get(id);
      if (scope !== generation || request !== latestDetailRequest) return false;
      set({ currentTask: task, events, isLoadingDetail: false });
      return true;
    } catch (err) {
      if (scope !== generation || request !== latestDetailRequest) return false;
      const message = err instanceof ApiError ? err.message : 'Не удалось загрузить задачу';
      set({ error: message, isLoadingDetail: false });
      return false;
    }
  },

  connectStream: (id) => {
    taskStream.connect(id, {
      onEvent: (event) => get().addEvent(event),
      onStatusChange: (status) => get().setWsStatus(status),
      onError: (error) => set({ error }),
    });
  },

  disconnectStream: () => {
    taskStream.disconnect();
  },

  createTask: async (text, template, selection) => {
    const scope = generation;
    try {
      set({ error: null });
      const result = await api.tasks.create(text, template, selection);
      if (scope !== generation) throw new Error('Сессия изменилась');
      // Refresh list after creation
      void get().fetchTasks();
      return result.taskId;
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Не удалось создать задачу';
      if (scope === generation) set({ error: message });
      throw err;
    }
  },

  interruptTask: async (id) => {
    const scope = generation;
    try {
      set({ error: null });
      await api.tasks.interrupt(id);
      if (scope !== generation) return;
      // Update local state
      const current = get().currentTask;
      if (current?.id === id) {
        set({ currentTask: { ...current, status: 'interrupted' } });
      }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Не удалось прервать задачу';
      if (scope === generation) set({ error: message });
      throw err;
    }
  },

  deleteTask: async (id) => {
    const scope = generation;
    try {
      set({ error: null });
      await api.tasks.delete(id);
      if (scope !== generation) return;
      set((state) => ({
        tasks: state.tasks.filter((t) => t.id !== id),
      }));
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Не удалось удалить задачу';
      if (scope === generation) set({ error: message });
      throw err;
    }
  },

  addEvent: (event) => {
    set((state) => {
      // Avoid duplicate replay/live overlap without dropping distinct rapid events.
      if (event.type !== 'console_output') {
        const isDuplicate = state.events.some(
          (e) => e.type === event.type && JSON.stringify(e.data) === JSON.stringify(event.data) && Math.abs(e.timestamp - event.timestamp) < 2000,
        );
        if (isDuplicate) return state;
      }
      return { events: [...state.events, event] };
    });
    // The stream carries artifact metadata before the terminal event. Updating
    // the detail view here makes downloads appear without requiring a reload.
    if (event.type === 'artifacts_ready' && Array.isArray(event.data.files)) {
      const files = event.data.files.filter((file): file is { path: string; size: number } =>
        typeof file === 'object' && file !== null && typeof file.path === 'string' && typeof file.size === 'number');
      const current = get().currentTask;
      if (current) set({ currentTask: { ...current, artifacts: files } });
    }
    if (event.type === 'status_changed' || event.type === 'task_state') {
      const status = event.data.status;
      const current = get().currentTask;
      if (current && typeof status === 'string' && TASK_STATUSES.has(status)) {
        set({ currentTask: { ...current, status: status as TaskDetail['status'] } });
      }
    }
    // Update task status from events
    if (event.type === 'task_complete') {
      const current = get().currentTask;
      if (current) {
        set({ currentTask: { ...current, status: 'completed' } });
      }
    } else if (event.type === 'error') {
      const current = get().currentTask;
      if (current) {
        set({ currentTask: { ...current, status: 'failed' } });
      }
    }
  },

  setWsStatus: (wsStatus) => set({ wsStatus }),
  clearError: () => set({ error: null }),
  reset: () => {
    generation++;
    latestListRequest++;
    latestDetailRequest++;
    taskStream.disconnect();
    set({ tasks: [], currentTask: null, events: [], isLoadingList: false, isLoadingDetail: false, wsStatus: 'disconnected', error: null });
  },
}));
