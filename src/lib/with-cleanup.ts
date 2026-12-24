/**
 * Run `work`, then `cleanup` whether or not it threw. The React Compiler skips
 * a whole component that holds a `finally`, so an event handler that needs one
 * calls this instead.
 */
export async function withCleanup(work: () => Promise<void>, cleanup: () => void): Promise<void> {
  try {
    await work();
  } finally {
    cleanup();
  }
}
