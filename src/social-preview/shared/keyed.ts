/**
 * Stable React keys for lists drawn from post content (photos, poll
 * options), which can repeat: the content itself, after a counter of how often
 * it came before (in front, where no content can look like it). Keys then follow the content when an item
 * is added or removed, rather than the slot it happens to sit in.
 */
export function keyed<T>(
  items: readonly T[],
  identity: (item: T) => string
): Array<{ key: string; item: T; index: number }> {
  const seen = new Map<string, number>();
  return items.map((item, index) => {
    const base = identity(item);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return { key: `${count}:${base}`, item, index };
  });
}
