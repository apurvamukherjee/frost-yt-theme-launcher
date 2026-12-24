/** Finding things by typing a few letters of their name, for the command bar. */

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .trim();

/** How well `text` answers `query`: 0 for not at all, higher for better. Both may be in any case or accents. */
export function score(query: string, text: string): number {
  const q = plain(query);
  const t = plain(text);
  if (!q || !t) return 0;
  // Between equal matches the shorter name is the likelier one.
  const brief = 20 / (20 + t.length);
  if (t === q) return 10;
  if (t.startsWith(q)) return 8 + brief;
  const words = t.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (words.some((w) => w.startsWith(q))) return 6 + brief;
  const parts = q.split(/\s+/);
  if (parts.length > 1 && parts.every((p) => words.some((w) => w.startsWith(p)))) return 5 + brief;
  if (t.includes(q)) return 4 + brief;
  if (q.length > 1 && words.map((w) => w[0]).join('').startsWith(q)) return 3 + brief;
  return 0;
}

export interface Findable {
  title: string;
  /** Other words people might type for it. */
  also?: string;
}

/** The best matches first; ties keep their given order. */
export function rank<T extends Findable>(query: string, items: readonly T[], limit: number): T[] {
  return items
    .map((item, i) => ({ item, i, s: Math.max(score(query, item.title), score(query, item.also ?? '') * 0.8) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.item);
}
