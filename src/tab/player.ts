import { findPlayerTab, MSG, YTM, type Control, type PlayerState } from '../shared/player.ts';

export type Player = { is: 'closed' } | { is: 'silent' } | { is: 'on'; state: PlayerState };

/** What the YouTube Music tab is playing. */
export async function askPlayer(): Promise<Player> {
  const tab = await findPlayerTab();
  if (tab?.id === undefined) return { is: 'closed' };
  try {
    const state = (await chrome.tabs.sendMessage(tab.id, { type: MSG.state })) as PlayerState | undefined;
    return state ? { is: 'on', state } : { is: 'silent' };
  } catch {
    // Nobody is listening: the tab is still loading, or was open before Verglas was installed or updated.
    return { is: 'silent' };
  }
}

/** Ask the player for something. False when there's no player to ask. */
export async function control(c: Control): Promise<boolean> {
  const tab = await findPlayerTab();
  if (tab?.id === undefined) return false;
  const res = (await chrome.tabs.sendMessage(tab.id, { type: MSG.control, control: c })) as { ok?: boolean; open?: boolean } | undefined;
  return !!(res?.ok ?? res?.open);
}

/** Show YouTube Music, at an address when one is given: in the tab it already has, or else in this one. */
export async function openMusic(url?: string): Promise<void> {
  const tab = await findPlayerTab();
  if (tab?.id === undefined) return void location.assign(url ?? YTM);
  await chrome.tabs.update(tab.id, url ? { active: true, url } : { active: true });
  if (tab.windowId !== undefined) await chrome.windows.update(tab.windowId, { focused: true });
}

export const songUrl = (id: string): string => `${YTM}watch?v=${encodeURIComponent(id)}`;
/** Plays the list, rather than only showing it. */
export const playlistUrl = (id: string): string => `${YTM}watch?list=${encodeURIComponent(id)}`;
export const searchUrl = (words: string): string => `${YTM}search?q=${encodeURIComponent(words)}`;
