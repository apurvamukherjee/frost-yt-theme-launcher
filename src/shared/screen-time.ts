import { dayKey, lastDays } from './day.ts';

/** Time on each site, kept only on this computer. Sites, never pages: no address, title or search is stored. */
export const TIME_KEY = 'verglas:time';
export const TIME_ON_KEY = 'verglas:time-on';
/** Seconds by day, then by site. */
export type Days = Record<string, Record<string, number>>;

/** The site in front, and since when. */
export interface Watch {
  site: string | null;
  since: number;
}

const KEEP_DAYS = 60;
/** The worker looks at least once a minute. A longer gap means the computer slept, and nobody was reading. */
const LONGEST_MS = 90_000;

export function siteOf(url: string | undefined): string | null {
  if (!url || !/^https?:/.test(url)) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, '') || null;
  } catch {
    // Not an address, so not a site.
    return null;
  }
}

/** Add the time since the last look to the site that was in front. */
export function credit(days: Days, w: Watch, now: number): Days {
  const seconds = Math.min(now - w.since, LONGEST_MS) / 1000;
  if (!w.site || !(seconds > 0)) return days;
  // shortcut: a look just after midnight counts wholly for the new day, at most 90 seconds out; split it if days ever need to be exact.
  const day = dayKey(now);
  const today = days[day] ?? {};
  return { ...days, [day]: { ...today, [w.site]: Math.round(((today[w.site] ?? 0) + seconds) * 10) / 10 } };
}

export function parseDays(v: unknown, now: number): Days {
  if (!v || typeof v !== 'object') return {};
  const first = lastDays(KEEP_DAYS, now)[0];
  const out: Days = {};
  for (const [day, sites] of Object.entries(v)) {
    if (!/^\d{4}-\d\d-\d\d$/.test(day) || day < first || !sites || typeof sites !== 'object') continue;
    out[day] = Object.fromEntries(Object.entries(sites as Record<string, unknown>).filter((e): e is [string, number] => typeof e[1] === 'number' && e[1] > 0));
  }
  return out;
}

export const totalOf = (sites: Record<string, number> | undefined): number => Object.values(sites ?? {}).reduce((a, b) => a + b, 0);

export const topSites = (sites: Record<string, number> | undefined, count: number): [site: string, seconds: number][] =>
  Object.entries(sites ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, count);

/** Two records as one. The same day on both keeps the longer time for each site, so restoring twice doesn't double it. */
export function mergeDays(a: Days, b: Days): Days {
  const out: Days = { ...a };
  for (const [day, sites] of Object.entries(b)) {
    const here = { ...out[day] };
    for (const [site, s] of Object.entries(sites)) here[site] = Math.max(here[site] ?? 0, s);
    out[day] = here;
  }
  return out;
}
