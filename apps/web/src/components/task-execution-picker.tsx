'use client';
import { harnessEligibleForRuntime, type HarnessList, type ExecutionSelection } from '@/types/api';
import Link from 'next/link';

export function TaskExecutionPicker({ library, value, onChange, personalReady, readyRuntimeIds }: {
  library: HarnessList | null; value: ExecutionSelection | undefined;
  onChange: (value: ExecutionSelection | undefined) => void; personalReady: boolean; readyRuntimeIds?: Array<'claude' | 'codex' | 'opencode' | 'hermes'>;
}) {
  if (!library) return <p className="text-sm text-muted-foreground">Загрузка среды выполнения…</p>;
  const ready = readyRuntimeIds ?? (personalReady ? ['claude'] as const : []);
  if (!ready.length) return <p className="text-sm text-muted-foreground">Нет проверенной личной среды. <Link href="/settings" className="underline">Проверьте среду в настройках</Link>.</p>;
  return <div className="space-y-2">
    <label htmlFor="task-harness" className="block text-sm font-medium">Среда и инструкции для задачи</label>
    <select id="task-harness" className="w-full rounded-md border p-2 text-sm" value={value ? `${value.runtimeId}:${value.harnessRevisionId}` : ''} onChange={(event) => {
      const [runtimeId, revisionId] = event.target.value.includes(':') ? event.target.value.split(':') : ['claude', event.target.value];
      onChange(revisionId && (runtimeId === 'claude' || runtimeId === 'codex' || runtimeId === 'opencode' || runtimeId === 'hermes') ? { runtimeId, harnessRevisionId: revisionId, preferenceVersion: library.preference.version } : undefined);
    }}>
      <option value="">{library.preference.runtimeId === 'codex' ? 'Codex' : library.preference.runtimeId === 'opencode' ? 'OpenCode' : library.preference.runtimeId === 'hermes' ? 'Hermes' : 'Claude'} · по умолчанию ({library.harnesses.find((h) => h.id === library.preference.harnessId)?.name ?? 'выбор недоступен'})</option>
      {ready.flatMap((id) => library.harnesses.filter((h) => harnessEligibleForRuntime(h, id)).map((h) => <option key={`${id}:${h.id}`} value={`${id}:${h.currentRevision.id}`}>{id === 'codex' ? 'Codex' : id === 'opencode' ? 'OpenCode' : id === 'hermes' ? 'Hermes' : 'Claude'} · {h.name}</option>))}
    </select>
    <p className="text-xs text-muted-foreground">Выбор здесь действует только для этой задачи.</p>
  </div>;
}
