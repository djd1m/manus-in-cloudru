// Task status values matching API
export type TaskStatus = 'pending' | 'creating_sandbox' | 'executing' | 'completed' | 'failed' | 'interrupted';

// Task template values
export type TaskTemplate = 'research' | 'code' | 'browse' | 'webapp' | 'document';

// Sandbox event types
export type SandboxEventType =
  | 'agent_message'
  | 'tool_call'
  | 'tool_result'
  | 'subagent_spawn'
  | 'file_created'
  | 'error'
  | 'task_complete'
  | 'artifacts_ready'
  | 'console_output'
  | 'status_changed'
  | 'task_state'
  | 'unknown';

// Auth user from GET /api/auth/me
export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

export interface FmSettings {
  configured: boolean;
  model: string;
  updatedAt: string | null;
}

// Task summary from GET /api/tasks
export interface TaskSummary {
  id: string;
  text: string;
  template: TaskTemplate | null;
  status: TaskStatus;
  createdAt: string;
  completedAt: string | null;
}

// Task detail from GET /api/tasks/:id
export interface TaskDetail {
  id: string;
  text: string;
  template: TaskTemplate | null;
  status: TaskStatus;
  createdAt: string;
  completedAt: string | null;
  error: string | null;
  artifacts: Array<{ path: string; size: number }>;
  demo?: boolean;
  executionSnapshot?: ExecutionSnapshot | null;
  preparationState?: string; cleanupState?: string; cleanupReason?: string | null; createOutcome?: string;
}

export interface LegacyExecutionSnapshot {
  schemaVersion?: 1 | 2 | 3;
  runtimeId: 'claude'; harnessId: string; harnessName: string; harnessRevisionId: string;
  instructions: string; templateReference: string; templateIdentityKind: 'alias' | 'immutable';
  imageDigest: string | null; runtimeVersion: string | null; modelId: string;
}
export type ExecutionSnapshot = LegacyExecutionSnapshot | { schemaVersion: 4; runtimeId: 'claude'; modelId: string;
  executionPlan: LegacyExecutionSnapshot | null } | { schemaVersion: 5; runtimeId: 'codex'; modelId: string;
  material: { harnessId: string; harnessName: string; harnessRevisionId: string; instructions: string; recipe: HarnessRecipe | null } | null } | { schemaVersion: 6; runtimeId: 'opencode'; modelId: string;
  material: { harnessId: string; harnessName: string; harnessRevisionId: string; instructions: string; recipe: HarnessRecipe | null } | null } | { schemaVersion: 7; runtimeId: 'hermes'; modelId: string;
  material: { harnessId: string; harnessName: string; harnessRevisionId: string; instructions: string; recipe: HarnessRecipe | null } | null };

export interface PersonalRuntimeState {
  runtimeId: string; enabled: boolean; available: boolean; ready: boolean;
  web?: { available: boolean; reason: string | null };
  settingsVersion?: number; defaultHarnessId?: string | null; reason?: string | null;
  latestCheck?: { id: string; status: string; reason: string | null; checkedAt: string | null;
    cleanupState: string; cancellable: boolean } | null;
}

export interface HarnessRecipe { schemaVersion: 1; steps: string[]; cwd: string; timeoutMs: number }
export interface HarnessValidation { id: string; kind: 'syntax' | 'preparation'; status: string; cleanupState: string; currentStep: number; exitCode: number | null; log: string[]; logTruncated: boolean }
export interface HarnessList {
  preparationConfigured?: boolean; preparationReason?: string | null;
  preference: { runtimeId: 'claude' | 'codex' | 'opencode' | 'hermes'; harnessId: string; version: number };
  harnesses: Array<{ id: string; name: string; currentRevisionId: string; preparation?: { fingerprint: string | null; eligible: boolean; validation: { id: string; status: string; cleanupState: string } | null }; codexPreparation?: { fingerprint: string | null; eligible: boolean; validation: { id: string; status: string; cleanupState: string } | null }; opencodePreparation?: { fingerprint: string | null; eligible: boolean; validation: { id: string; status: string; cleanupState: string } | null }; hermesPreparation?: { fingerprint: string | null; eligible: boolean; validation: { id: string; status: string; cleanupState: string } | null }; currentRevision: { id: string; instructions: string; recipe?: HarnessRecipe | null; sourceId?: string | null; selectedSourceEntries?: string[]; source?: null | { sourceKind: string; sourceRef: string; resolvedCommit: string | null; contentDigest: string; manifest: { eligibility: 'passive' | 'preparation_required'; reason: string | null } } } }>;
}

export function harnessEligibleForRuntime(harness: HarnessList['harnesses'][number], runtimeId: 'claude' | 'codex' | 'opencode' | 'hermes'): boolean {
  if (harness.currentRevision.recipe) return Boolean(runtimeId === 'claude' ? harness.preparation?.eligible : runtimeId === 'codex' ? harness.codexPreparation?.eligible : runtimeId === 'hermes' ? harness.hermesPreparation?.eligible : harness.opencodePreparation?.eligible);
  return harness.currentRevision.source?.manifest.eligibility !== 'preparation_required';
}

export interface RuntimeList { runtimes: Array<{ id: string; label: string; status: 'available' | 'demo' | 'unavailable' | 'pending'; reason?: string }> }

export interface ExecutionSelection { runtimeId: 'claude' | 'codex' | 'opencode' | 'hermes'; harnessRevisionId: string; preferenceVersion: number }

// Sandbox event from task detail or WebSocket
export interface TaskEvent {
  type: SandboxEventType;
  data: Record<string, unknown>;
  timestamp: number;
}

// API response wrappers
export interface TaskListResponse {
  tasks: TaskSummary[];
}

export interface TaskDetailResponse {
  task: TaskDetail;
  events: TaskEvent[];
}

export interface CreateTaskResponse {
  taskId: string;
  status: string;
  createdAt: string;
  demo?: boolean;
}

export interface AuthResponse {
  user: AuthUser;
}

// Russian labels for status display
export const STATUS_LABELS: Record<TaskStatus, string> = {
  pending: 'Ожидание',
  creating_sandbox: 'Создание среды',
  executing: 'Выполняется',
  completed: 'Завершена',
  failed: 'Ошибка',
  interrupted: 'Прервана',
};

// Russian labels for templates
export const TEMPLATE_LABELS: Record<TaskTemplate, string> = {
  research: 'Исследование',
  code: 'Код',
  browse: 'Браузер',
  webapp: 'Веб-приложение',
  document: 'Документ',
};

// Event type labels for display
export const EVENT_TYPE_LABELS: Record<SandboxEventType, string> = {
  agent_message: 'Сообщение',
  tool_call: 'Вызов инструмента',
  tool_result: 'Результат',
  subagent_spawn: 'Подагент',
  file_created: 'Файл создан',
  error: 'Ошибка',
  task_complete: 'Завершено',
  artifacts_ready: 'Артефакты готовы',
  console_output: 'Консоль',
  status_changed: 'Статус',
  task_state: 'Состояние задачи',
  unknown: 'Событие',
};

export interface HarnessImportPreview {
  id: string; proposedName: string; expiresAt: string; confirmedHarnessId: string | null; confirmedRevisionId: string | null; targetHarnessId: string | null;
  confirmedSelection?: { displayName: string; selectedSourceEntries: string[] } | null;
  source: { sourceKind: 'catalogue' | 'upload' | 'git'; sourceRef: string; resolvedCommit: string | null; contentDigest: string;
    manifest: { format: string; eligibility: 'passive' | 'preparation_required'; reason: string | null; entries: string[]; candidates: string[]; fileCount: number;
      composition: { instructions: number; references: number; scripts: number; hooks: number; mcp: number; unknown: number } } };
}
