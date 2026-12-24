/**
 * The time of this render, in milliseconds: `now` when the caller was given
 * one, otherwise the clock.
 *
 * Read the clock through this in render, never with `Date.now()` or
 * `new Date()` directly. The React Compiler caches a direct read for as long as
 * the values around it stay the same, which freezes it at the first render; a
 * hook it calls every time.
 */
export function useNow(now?: number): number {
  return now ?? Date.now();
}
