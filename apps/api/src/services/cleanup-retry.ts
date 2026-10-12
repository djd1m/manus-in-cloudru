export interface CleanupAttemptState { cleanupAttemptCount: number; cleanupNextAttemptAt: Date | null }

// One attempt per explicit request or startup pass; at most three in a cycle.
// The third failure cools down before a new cycle can begin.
export function reserveCleanupAttempt(state: CleanupAttemptState, now = new Date()) {
  if (state.cleanupNextAttemptAt && state.cleanupNextAttemptAt > now) return null;
  const count = state.cleanupAttemptCount >= 3 ? 1 : state.cleanupAttemptCount + 1;
  return { cleanupAttemptCount: count, cleanupAttemptedAt: now, cleanupNextAttemptAt: new Date(now.getTime() + (count === 3 ? 60_000 : 2 ** count * 1000)) };
}
