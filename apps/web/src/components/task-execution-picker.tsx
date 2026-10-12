'use client';
import type { HarnessList, ExecutionSelection } from '@/types/api';
import Link from 'next/link';

export function TaskExecutionPicker({ library, value, onChange, personalReady }: {
  library: HarnessList | null; value: ExecutionSelection | undefined;
  onChange: (value: ExecutionSelection | undefined) => void; personalReady: boolean;
}) {
  if (!library) return <p className="text-sm text-muted-foreground">Загрузка среды выполнения…</p>;
  if (!personalReady) return <p className="text-sm text-muted-foreground">Нет проверенной личной среды. <Link href="/settings" className="underline">Проверьте Claude в настройках</Link>, затем выберите инструкции. Codex, OpenCode и Hermes пока недоступны.</p>;
  return <div className="space-y-2">
    <label htmlFor="task-harness" className="block text-sm font-medium">Среда и инструкции для задачи</label>
    <select id="task-harness" className="w-full rounded-md border p-2 text-sm" value={value?.harnessRevisionId ?? ''} onChange={(event) => {
      const revisionId = event.target.value;
      onChange(revisionId ? { runtimeId: 'claude', harnessRevisionId: revisionId, preferenceVersion: library.preference.version } : undefined);
    }}>
      <option value="">Claude · по умолчанию ({library.harnesses.find((h) => h.id === library.preference.harnessId)?.name ?? 'выбор недоступен'})</option>
      {library.harnesses.filter((h) => h.currentRevision.recipe ? h.preparation?.eligible : h.currentRevision.source?.manifest.eligibility !== 'preparation_required').map((h) => <option key={h.id} value={h.currentRevision.id}>Claude · {h.name}</option>)}
    </select>
    <p className="text-xs text-muted-foreground">Выбор здесь действует только для этой задачи. Codex, OpenCode и Hermes пока недоступны.</p>
  </div>;
}
