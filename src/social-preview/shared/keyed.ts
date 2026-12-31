/**
 * Stable React keys for lists drawn from post content (photos, poll
 * options, thread posts), which can repeat: the content itself, with a
 * counter appended to a repeat. Keys then follow the content when an item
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
    return { key: count === 0 ? base : `${base}#${count}`, item, index };
  });
}
