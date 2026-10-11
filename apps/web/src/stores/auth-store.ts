import { create } from 'zustand';
import type { AuthUser } from '@/types/api';
import { api, ApiError } from '@/lib/api-client';
import { useTaskStore } from '@/stores/task-store';

let authGeneration = 0;

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  hasChecked: boolean;
  error: string | null;

  checkAuth: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: false,
  hasChecked: false,
  error: null,

  checkAuth: async () => {
    const scope = ++authGeneration;
    try {
      set({ isLoading: true, error: null });
      const user = await api.auth.me();
      if (scope !== authGeneration) return;
      set({ user, isLoading: false, hasChecked: true });
    } catch {
      if (scope !== authGeneration) return;
      useTaskStore.getState().reset();
      set({ user: null, isLoading: false, hasChecked: true });
    }
  },

  login: async (email, password) => {
    const scope = ++authGeneration;
    try {
      set({ isLoading: true, error: null });
      const user = await api.auth.login(email, password);
      if (scope !== authGeneration) throw new Error('Сессия изменилась');
      useTaskStore.getState().reset();
      set({ user, isLoading: false, hasChecked: true });
    } catch (err) {
      if (scope !== authGeneration) throw err;
      const message = err instanceof ApiError ? err.message : 'Ошибка входа';
      set({ error: message, isLoading: false });
      throw err;
    }
  },

  register: async (email, password, name) => {
    const scope = ++authGeneration;
    try {
      set({ isLoading: true, error: null });
      const user = await api.auth.register(email, password, name);
      if (scope !== authGeneration) throw new Error('Сессия изменилась');
      useTaskStore.getState().reset();
      set({ user, isLoading: false, hasChecked: true });
    } catch (err) {
      if (scope !== authGeneration) throw err;
      const message = err instanceof ApiError ? err.message : 'Ошибка регистрации';
      set({ error: message, isLoading: false });
      throw err;
    }
  },

  logout: async () => {
    const scope = ++authGeneration;
    set({ isLoading: true, error: null });
    try {
      await api.auth.logout();
      if (scope !== authGeneration) return;
      useTaskStore.getState().reset();
      set({ user: null, isLoading: false, hasChecked: true, error: null });
    } catch (err) {
      if (scope === authGeneration) set({ isLoading: false, error: 'Не удалось выйти. Повторите попытку.' });
      throw err;
    }
  },

  clearError: () => set({ error: null }),
}));
