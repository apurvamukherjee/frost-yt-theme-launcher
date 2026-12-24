import { NUDGES_KEY, parseNudges, type Nudges } from './lyrics.ts';
import { mergePlays, parsePlays, PLAYS_KEY, prune, type Play } from './replay.ts';
import { sanitize, SETTINGS_KEY, type Settings } from './settings.ts';

/**
 * Everything Frost knows about you in one file you keep. Chrome deletes an extension's
 * storage with the extension, so without this a reinstall starts Replay from nothing.
 */
export interface Backup {
  settings: Settings;
  plays: Play[];
  nudges: Nudges;
}

const KIND = 'frost-backup';

export const writeBackup = (b: Backup): string => JSON.stringify({ kind: KIND, version: 1, ...b });

/** Read a backup file, or null if it isn't one. Whatever is inside is checked like anything else from storage. */
export function readBackup(text: string): Backup | null {
  let o: Record<string, unknown>;
  try {
    o = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!o || typeof o !== 'object' || o.kind !== KIND) return null;
  return { settings: sanitize(o.settings), plays: parsePlays(o.plays), nudges: parseNudges(o.nudges) };
}

export async function collectBackup(): Promise<Backup> {
  const [sync, local] = await Promise.all([chrome.storage.sync.get(SETTINGS_KEY), chrome.storage.local.get([PLAYS_KEY, NUDGES_KEY])]);
  return { settings: sanitize(sync[SETTINGS_KEY]), plays: parsePlays(local[PLAYS_KEY]), nudges: parseNudges(local[NUDGES_KEY]) };
}

/** Bring a backup in beside what's here: history is merged, settings are replaced. Returns how many plays were new. */
export async function restoreBackup(b: Backup, now: number): Promise<number> {
  const local = await chrome.storage.local.get([PLAYS_KEY, NUDGES_KEY]);
  const here = parsePlays(local[PLAYS_KEY]);
  const plays = prune(mergePlays(here, b.plays), now);
  await chrome.storage.local.set({ [PLAYS_KEY]: plays, [NUDGES_KEY]: { ...b.nudges, ...parseNudges(local[NUDGES_KEY]) } });
  await chrome.storage.sync.set({ [SETTINGS_KEY]: b.settings });
  return Math.max(0, plays.length - here.length);
}
