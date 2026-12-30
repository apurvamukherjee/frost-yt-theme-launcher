import { siteOf } from './screen-time.ts';

/** Open tabs in batches: by site, with their duplicates, and sets put away for later. */
export const SETS_KEY = 'verglas:tab-sets';
const MAX_SETS = 30;

export type OpenTab = Pick<chrome.tabs.Tab, 'id' | 'url' | 'title' | 'active' | 'pinned' | 'audible' | 'discarded' | 'lastAccessed' | 'windowId'>;

export interface SiteTabs {
  site: string;
  tabs: OpenTab[];
}

/** Tabs a batch may touch. One you're looking at, pinned, or listening to is never closed or put to sleep. */
export const isLoose = (t: OpenTab): boolean => t.id !== undefined && !t.active && !t.pinned && !t.audible;

/** Web tabs by site, the site with the most first. */
export function bySite(tabs: readonly OpenTab[]): SiteTabs[] {
  const sites = new Map<string, OpenTab[]>();
  for (const t of tabs) {
    const site = siteOf(t.url);
    if (site) sites.set(site, [...(sites.get(site) ?? []), t]);
  }
  return [...sites].map(([site, list]) => ({ site, tabs: list })).sort((a, b) => b.tabs.length - a.tabs.length || a.site.localeCompare(b.site));
}

/** Extra copies of a page that's open more than once. The copy kept is one that can't be closed, or else the last one used. */
export function duplicates(tabs: readonly OpenTab[]): OpenTab[] {
  const pages = new Map<string, OpenTab[]>();
  for (const t of tabs) if (siteOf(t.url)) pages.set(t.url!, [...(pages.get(t.url!) ?? []), t]);
  return [...pages.values()].flatMap((copies) => {
    const [, ...rest] = [...copies].sort((a, b) => Number(isLoose(a)) - Number(isLoose(b)) || (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0));
    return rest.filter(isLoose);
  });
}

export interface TabSet {
  id: string;
  /** When it was put away, epoch ms. */
  t: number;
  tabs: { title: string; url: string }[];
}

export function toSet(tabs: readonly OpenTab[], id: string, now: number): TabSet {
  return { id, t: now, tabs: tabs.flatMap((t) => (siteOf(t.url) ? [{ title: (t.title ?? '').slice(0, 200), url: t.url! }] : [])) };
}

export function parseSets(v: unknown): TabSet[] {
  if (!Array.isArray(v)) return [];
  return (v as unknown[]).flatMap((s): TabSet[] => {
    const r = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
    if (typeof r.id !== 'string' || typeof r.t !== 'number' || !Array.isArray(r.tabs)) return [];
    const tabs = (r.tabs as unknown[]).flatMap((t) => {
      const q = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
      return typeof q.url === 'string' && siteOf(q.url) ? [{ url: q.url, title: typeof q.title === 'string' ? q.title : '' }] : [];
    });
    return tabs.length ? [{ id: r.id, t: r.t, tabs }] : [];
  });
}

/** Whether another set fits. Nothing is ever dropped to make room: a set is the only copy of its tabs. */
export const hasRoom = (sets: readonly TabSet[]): boolean => sets.length < MAX_SETS;

/** "github.com, figma.com and 3 more" */
export function setName(set: TabSet): string {
  const sites = [...new Set(set.tabs.map((t) => siteOf(t.url)!))];
  return sites.length <= 2 ? sites.join(' and ') : `${sites.slice(0, 2).join(', ')} and ${sites.length - 2} more`;
}
