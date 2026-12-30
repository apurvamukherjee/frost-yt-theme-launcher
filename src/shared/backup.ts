import { dayKey } from './day.ts';
import { HOME_KEY, sanitizeHome, type Home } from './home.ts';
import { LINKS_KEY, MAX_LINKS, parseLinks, type Link } from './links.ts';
import { NUDGES_KEY, parseNudges, type Nudges } from './lyrics.ts';
import { mergePlays, parsePlays, PLAYS_KEY, prune, type Play } from './replay.ts';
import { mergeDays, parseDays, TIME_KEY, type Days } from './screen-time.ts';
import { sanitize, SETTINGS_KEY, type Settings } from './settings.ts';
import { parseSets, SETS_KEY, type TabSet } from './tab-tray.ts';
import { MAX_TASKS, parseToday, TODAY_KEY, type Today } from './today.ts';

/** What the home page keeps. A wallpaper photo isn't here: it would make the file megabytes. */
export interface HomePage {
  home: Home;
  today: Today;
  links: Link[];
  time: Days;
  sets: TabSet[];
}

/**
 * Everything Verglas knows about you in one file you keep. Chrome deletes an extension's
 * storage with the extension, so without this a reinstall starts Replay from nothing.
 */
export interface Backup {
  settings: Settings;
  plays: Play[];
  nudges: Nudges;
  /** Null in a backup from before version 3, which had no home page. */
  page: HomePage | null;
}

/** From when Verglas was called Frost. Kept, so backups open in either. */
const KIND = 'frost-backup';

export const writeBackup = (b: Backup): string => JSON.stringify({ kind: KIND, version: 1, ...b });

function readPage(v: Record<string, unknown>, now: number): HomePage {
  return { home: sanitizeHome(v.home), today: parseToday(v.today, dayKey(now)), links: parseLinks(v.links), time: parseDays(v.time, now), sets: parseSets(v.sets) };
}

/** Read a backup file, or null if it isn't one. Whatever is inside is checked like anything else from storage. */
export function readBackup(text: string, now: number): Backup | null {
  let o: Record<string, unknown>;
  try {
    o = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!o || typeof o !== 'object' || o.kind !== KIND) return null;
  return { settings: sanitize(o.settings), plays: parsePlays(o.plays), nudges: parseNudges(o.nudges), page: o.page && typeof o.page === 'object' ? readPage(o.page as Record<string, unknown>, now) : null };
}

/** The layout comes from the backup. Everything someone made is kept from both, what's here first. */
export function mergePage(here: HomePage, saved: HomePage): HomePage {
  return {
    home: saved.home,
    today: { ...here.today, goal: here.today.goal || saved.today.goal, tasks: [...here.today.tasks, ...saved.today.tasks.filter((t) => !here.today.tasks.some((o) => o.id === t.id))].slice(0, MAX_TASKS) },
    links: [...here.links, ...saved.links.filter((l) => !here.links.some((o) => o.url === l.url))].slice(0, MAX_LINKS),
    time: mergeDays(here.time, saved.time),
    sets: [...here.sets, ...saved.sets.filter((s) => !here.sets.some((o) => o.id === s.id))],
  };
}

async function loadPage(now: number): Promise<HomePage> {
  const [sync, local] = await Promise.all([chrome.storage.sync.get([HOME_KEY, TODAY_KEY, LINKS_KEY]), chrome.storage.local.get([TIME_KEY, SETS_KEY])]);
  return readPage({ home: sync[HOME_KEY], today: sync[TODAY_KEY], links: sync[LINKS_KEY], time: local[TIME_KEY], sets: local[SETS_KEY] }, now);
}

export async function collectBackup(now: number): Promise<Backup> {
  const [sync, local, page] = await Promise.all([chrome.storage.sync.get(SETTINGS_KEY), chrome.storage.local.get([PLAYS_KEY, NUDGES_KEY]), loadPage(now)]);
  return { settings: sanitize(sync[SETTINGS_KEY]), plays: parsePlays(local[PLAYS_KEY]), nudges: parseNudges(local[NUDGES_KEY]), page };
}

/** Bring a backup in beside what's here: history is merged, settings are replaced. Returns how many plays were new. */
export async function restoreBackup(b: Backup, now: number): Promise<number> {
  const local = await chrome.storage.local.get([PLAYS_KEY, NUDGES_KEY]);
  const here = parsePlays(local[PLAYS_KEY]);
  const plays = prune(mergePlays(here, b.plays), now);
  await chrome.storage.local.set({ [PLAYS_KEY]: plays, [NUDGES_KEY]: { ...b.nudges, ...parseNudges(local[NUDGES_KEY]) } });
  await chrome.storage.sync.set({ [SETTINGS_KEY]: b.settings });
  if (b.page) {
    const page = mergePage(await loadPage(now), b.page);
    await chrome.storage.local.set({ [TIME_KEY]: page.time, [SETS_KEY]: page.sets });
    await chrome.storage.sync.set({ [HOME_KEY]: page.home, [TODAY_KEY]: page.today, [LINKS_KEY]: page.links });
  }
  return Math.max(0, plays.length - here.length);
}
