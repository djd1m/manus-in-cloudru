export async function withinDeadline<T>(work: Promise<T> | (() => Promise<T>), deadlineAt: number): Promise<T> {
  // A supplied promise has already started. Observe it even if the deadline has passed.
  if (typeof work !== 'function') void work.catch(() => {});
  const remaining = deadlineAt - Date.now();
  if (remaining <= 0) throw new Error('Execution deadline elapsed');
  const started = typeof work === 'function' ? work() : work;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([started, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Execution deadline elapsed')), remaining);
    })]);
  } finally { if (timer) clearTimeout(timer); }
}
