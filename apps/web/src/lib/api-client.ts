import type {
  AuthUser,
  TaskListResponse,
  TaskDetailResponse,
  CreateTaskResponse,
  TaskTemplate,
  FmSettings,
  HarnessList, ExecutionSelection, RuntimeList, HarnessImportPreview, HarnessRecipe, HarnessValidation, PersonalRuntimeState,
} from '@/types/api';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const headers: HeadersInit = { ...options?.headers };
  if (options?.body) {
    (headers as Record<string, string>)['Content-Type'] = 'application/json';
  }

  const res = await fetch(path, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (!res.ok) {
    let body: { message?: string; error?: string } = {};
    try {
      body = await res.json();
    } catch {
      // ignore parse errors
    }
    const fallback = body.error === 'VALIDATION_ERROR'
      ? 'Проверьте данные и повторите попытку.'
      : body.error === 'FM_KEY_REQUIRED'
        ? 'Добавьте API-ключ Cloud.ru Foundation Models.'
        : `Ошибка запроса (${res.status}). Повторите попытку.`;
    throw new ApiError(
      body.message ?? fallback,
      res.status,
      body.error,
    );
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  auth: {
    me: () => apiFetch<AuthUser>('/api/auth/me'),
    login: (email: string, password: string) =>
      apiFetch<AuthUser>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    register: (email: string, password: string, name: string) =>
      apiFetch<AuthUser>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, name }),
      }),
    logout: () =>
      apiFetch<void>('/api/auth/logout', { method: 'POST' }),
  },
  tasks: {
    list: (status?: string) => {
      const params = status ? `?status=${status}` : '';
      return apiFetch<TaskListResponse>(`/api/tasks${params}`);
    },
    get: (id: string) =>
      apiFetch<TaskDetailResponse>(`/api/tasks/${id}`),
    create: (text: string, template: TaskTemplate | null = null, selection?: ExecutionSelection) =>
      apiFetch<CreateTaskResponse>('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({ text, template, ...selection }),
      }),
    interrupt: (id: string) =>
      apiFetch<{ taskId: string; status: string }>(`/api/tasks/${id}/interrupt`, {
        method: 'POST',
      }),
    retryCleanup: (id: string) => apiFetch<{ taskId: string; cleanupState: string }>(`/api/tasks/${id}/retry-cleanup`, { method: 'POST' }),
    delete: (id: string) =>
      apiFetch<void>(`/api/tasks/${id}`, { method: 'DELETE' }),
  },
  settings: {
    fm: () => apiFetch<FmSettings>('/api/settings/fm'),
    saveFm: (body: { apiKey?: string; model: string }) =>
      apiFetch<FmSettings>('/api/settings/fm', {
        method: 'PUT',
        body: JSON.stringify(body),
      }),
    deleteFm: () => apiFetch<FmSettings>('/api/settings/fm', { method: 'DELETE' }),
  },
  harnesses: {
    list: () => apiFetch<HarnessList>('/api/harnesses'),
    create: (name: string, instructions: string) => apiFetch('/api/harnesses', { method: 'POST', body: JSON.stringify({ name, instructions }) }),
    edit: (id: string, body: { name: string; instructions: string; expectedRevisionId: string; expectedName: string }) => apiFetch(`/api/harnesses/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    remove: (id: string, expectedRevisionId: string, expectedName: string) => apiFetch<void>(`/api/harnesses/${id}`, { method: 'DELETE', body: JSON.stringify({ expectedRevisionId, expectedName }) }),
    saveRecipe: (id: string, expectedRevisionId: string, expectedName: string, recipe: HarnessRecipe | null) => apiFetch(`/api/harnesses/${id}/recipe`, { method: 'PUT', body: JSON.stringify({ expectedRevisionId, expectedName, recipe }) }),
    validate: (id: string, revisionId: string, kind: 'syntax' | 'preparation', runtimeId: 'claude' | 'codex' | 'opencode' | 'hermes' = 'claude') => apiFetch<HarnessValidation>(`/api/harnesses/${id}/validations`, { method: 'POST', body: JSON.stringify({ revisionId, kind, runtimeId }) }),
    validation: (id: string) => apiFetch<HarnessValidation>(`/api/harness-validations/${id}`),
    retryValidationCleanup: (id: string) => apiFetch<HarnessValidation>(`/api/harness-validations/${id}/retry-cleanup`, { method: 'POST' }),
    cancelValidation: (id: string) => apiFetch<HarnessValidation>(`/api/harness-validations/${id}/cancel`, { method: 'POST' }),
    setDefault: (harnessId: string | null, expectedVersion: number, runtimeId: 'claude' | 'codex' | 'opencode' | 'hermes' = 'claude', makeGlobal = true) => apiFetch('/api/runtime-preferences', { method: 'PUT', body: JSON.stringify({ runtimeId, harnessId, expectedVersion, makeGlobal }) }),
  },
  imports: {
    catalog: () => apiFetch<{ items: Array<{ id: string; name: string; contentDigest: string }> }>('/api/harness-catalog'),
    previewCatalogue: (catalogueId: string, target?: { targetHarnessId: string; expectedRevisionId: string; expectedName: string }) => apiFetch<HarnessImportPreview>('/api/harness-imports/preview', { method: 'POST', body: JSON.stringify({ catalogueId, ...target }) }),
    previewUrl: (url: string, target?: { targetHarnessId: string; expectedRevisionId: string; expectedName: string }) => apiFetch<HarnessImportPreview>('/api/harness-imports/preview', { method: 'POST', body: JSON.stringify({ url, ...target }) }),
    previewFile: async (file: File, target?: { targetHarnessId: string; expectedRevisionId: string; expectedName: string }) => {
      const form = new FormData(); form.append('file', file);
      if (target) form.append('metadata', JSON.stringify(target));
      const res = await fetch('/api/harness-imports/preview', { method: 'POST', body: form, credentials: 'include' });
      if (!res.ok) { const body = await res.json().catch(() => ({})) as { message?: string }; throw new ApiError(body.message ?? 'Не удалось прочитать файл', res.status); }
      return res.json() as Promise<HarnessImportPreview>;
    },
    get: (id: string) => apiFetch<HarnessImportPreview>(`/api/harness-imports/${id}`),
    confirm: (id: string, expectedContentDigest: string, displayName: string, selectedSourceEntries: string[]) => apiFetch<{ harnessId: string; revisionId: string }>(`/api/harness-imports/${id}/confirm`, { method: 'POST', body: JSON.stringify({ expectedContentDigest, displayName, selectedSourceEntries }) }),
  },
  runtimes: { list: () => apiFetch<RuntimeList>('/api/runtimes') },
  personalRuntime: {
    list: () => apiFetch<{ runtimes: PersonalRuntimeState[] }>('/api/runtime-settings'),
    setEnabled: (enabled: boolean, expectedSettingsVersion: number, runtimeId: 'claude' | 'codex' | 'opencode' | 'hermes' = 'claude') => apiFetch<PersonalRuntimeState>(`/api/runtime-settings/${runtimeId}`,
      { method: 'PATCH', body: JSON.stringify({ enabled, expectedSettingsVersion }) }),
    check: (expectedSettingsVersion: number, runtimeId: 'claude' | 'codex' | 'opencode' | 'hermes' = 'claude') => apiFetch<{ id: string; status: string }>('/api/runtime-validations',
      { method: 'POST', body: JSON.stringify({ runtimeId, expectedSettingsVersion }) }),
    cancel: (id: string) => apiFetch<PersonalRuntimeState>(`/api/runtime-validations/${id}/cancel`, { method: 'POST' }),
    cleanup: (id: string) => apiFetch<PersonalRuntimeState>(`/api/runtime-validations/${id}/cleanup`, { method: 'POST' }),
  },
};
