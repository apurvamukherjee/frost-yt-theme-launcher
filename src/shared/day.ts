/** A local calendar day as "2026-12-30", for anything kept day by day. */
export function dayKey(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** The last `count` days, oldest first, ending with the day `now` is in. */
export function lastDays(count: number, now: number): string[] {
  const d = new Date(now);
  return Array.from({ length: count }, (_, i) => dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (count - 1 - i)).getTime()));
}
