import { formatSpeed, SPEEDS } from '../shared/practice.ts';
import type { Settings } from '../shared/settings.ts';
import { SLEEP_CHOICES, type SleepChoice } from '../shared/sleep.ts';
import { THEMES } from '../shared/themes.ts';
import type { Command } from './command-bar.ts';
import { ICONS } from './dom.ts';
import type { Hud } from './hud.ts';
import { isPlaying, like, likeState, playEntry, press, readQueue, type Track } from './track.ts';

/** What the commands need to reach. */
export interface Reach {
  settings: Settings;
  track: Track | null;
  hud: Hud;
  speed: number;
  looping: boolean;
  sleeping: boolean;
  change(patch: Partial<Settings>): void;
  openRoom(mode?: 'lyrics'): void;
  /** Null where this browser has no picture-in-picture windows. */
  toggleMini: (() => void) | null;
  openShortcuts(): void;
  openReplay(): void;
  setSpeed(rate: number): void;
  markLoop(): void;
  setSleep(c: SleepChoice): void;
}

export const isMac = /Mac/i.test(navigator.platform);
/** "⌥⇧L" on a Mac, "Alt+Shift+L" elsewhere. */
export const altShift = (key: string): string => (isMac ? `⌥⇧${key}` : `Alt+Shift+${key}`);

const text = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** Press a button in YouTube Music's bar and say what it now reads, since its label carries the state. */
function pressAndSay(selector: string, hud: Hud, name: string, face: string): void {
  const b = document.querySelector<HTMLElement>(`ytmusic-player-bar ${selector}`);
  if (!b) return hud.show(`${name} isn’t available right now`);
  b.click();
  window.setTimeout(() => hud.show(b.getAttribute('title') || b.getAttribute('aria-label') || name, { icon: face }), 120);
}

/** The sidebar's own entries (Home, Library, your playlists). Clicking them moves around without stopping the music. */
function places(): Command[] {
  const seen = new Set<string>();
  const out: Command[] = [];
  for (const el of document.querySelectorAll('ytmusic-guide-entry-renderer')) {
    const title = text(el.querySelector('.title'));
    const link = el.querySelector<HTMLElement>('#endpoint, a[href], tp-yt-paper-item');
    if (!title || !link || seen.has(title)) continue;
    seen.add(title);
    out.push({ title: `Go to ${title}`, also: title, section: 'Go to', icon: ICONS.go, run: () => link.click() });
  }
  return out;
}

/** Hand words to YouTube Music's own search box, which shows its suggestions; Enter there searches. */
export function searchFor(query: string): Command {
  return {
    title: `Search YouTube Music for “${query}”`,
    section: 'Search',
    icon: ICONS.search,
    run: () => {
      const input = document.querySelector<HTMLInputElement>('ytmusic-search-box input');
      if (!input) return;
      input.focus();
      input.value = query;
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    },
  };
}

const SLEEP_TITLES: Record<string, string> = { off: 'Turn off the sleep timer', track: 'Sleep when this song ends' };

/** Everything the command bar can do right now. */
export function buildCommands(r: Reach): Command[] {
  const { items, current } = readQueue();
  const liked = likeState();
  const s = r.settings;
  const out: Command[] = [];
  if (r.track) {
    out.push(
      { title: isPlaying() ? 'Pause' : 'Play', also: 'play pause stop resume', section: 'Now playing', icon: isPlaying() ? ICONS.pause : ICONS.play, detail: r.track.title, upfront: true, run: () => press('play') },
      { title: 'Next song', also: 'skip', section: 'Now playing', icon: ICONS.next, detail: items[current + 1]?.title, upfront: true, run: () => press('next') },
      { title: 'Previous song', also: 'back', section: 'Now playing', icon: ICONS.prev, run: () => press('prev') },
    );
    if (liked !== null)
      out.push({
        title: liked ? 'Remove like' : 'Like this song',
        also: 'like heart favourite thumbs up',
        section: 'Now playing',
        icon: liked ? ICONS.liked : ICONS.like,
        upfront: true,
        run: () => {
          like();
          r.hud.show(liked ? 'Like removed' : 'Liked', { icon: liked ? ICONS.like : ICONS.liked });
        },
      });
    out.push(
      { title: r.looping ? 'Stop repeating this section' : 'Repeat a section', also: 'loop a-b practice', section: 'Now playing', icon: ICONS.loop, keys: altShift('R'), run: () => r.markLoop() },
      { title: 'Shuffle the queue', section: 'Now playing', icon: ICONS.shuffle, run: () => pressAndSay('.shuffle', r.hud, 'Shuffle', ICONS.shuffle) },
      { title: 'Change repeat', also: 'loop one all song', section: 'Now playing', icon: ICONS.repeat, run: () => pressAndSay('.repeat', r.hud, 'Repeat', ICONS.repeat) },
    );
  }
  out.push({ title: 'Listening Room', also: 'full screen cover flow', section: 'Open', icon: ICONS.room, keys: altShift('L'), upfront: true, run: () => r.openRoom() });
  if (s.lyrics) out.push({ title: 'Lyrics', also: 'words karaoke sing', section: 'Open', icon: ICONS.lyrics, upfront: true, run: () => r.openRoom('lyrics') });
  if (r.toggleMini) out.push({ title: 'Mini player', also: 'picture in picture pip floating window', section: 'Open', icon: ICONS.mini, keys: altShift('M'), upfront: true, run: r.toggleMini });
  out.push({ title: 'Verglas Replay', also: 'stats history top songs minutes', section: 'Open', icon: ICONS.replay, upfront: true, run: () => r.openReplay() });
  out.push({ title: 'Keyboard shortcuts', also: 'keys help hotkeys', section: 'Open', icon: ICONS.info, run: () => r.openShortcuts() });

  items.forEach((q, i) => {
    if (i !== current && q.title) out.push({ title: q.title, also: q.artist, detail: q.artist, section: 'Up next', art: q.art, icon: ICONS.queue, upfront: i > current && i <= current + 3, run: () => playEntry(q) });
  });
  out.push(...places());

  for (const t of THEMES) out.push({ title: `Theme: ${t.name}`, also: `theme colour color ${t.name}`, section: 'Look', icon: ICONS.theme, detail: s.theme === t.id ? 'On now' : undefined, run: () => r.change({ theme: t.id }) });
  for (const [id, name] of [
    ['dark', 'Dark'],
    ['light', 'Light'],
    ['auto', 'Follow the system'],
  ] as const)
    out.push({ title: `Appearance: ${name}`, also: `${id} mode`, section: 'Look', icon: ICONS.moon, detail: s.appearance === id ? 'On now' : undefined, run: () => r.change({ appearance: id }) });
  for (const [key, name] of [
    ['caption', 'lyric line above the dock'],
    ['backdrop', 'album backdrop'],
  ] as const)
    out.push({ title: `${s[key] ? 'Hide' : 'Show'} ${name}`, section: 'Look', icon: key === 'backdrop' ? ICONS.theme : ICONS.lyrics, run: () => r.change({ [key]: !s[key] }) });
  out.push({ title: s.englishLetters ? 'Lyrics in their own script' : 'Lyrics in English letters', also: 'latin hinglish hindi', section: 'Look', icon: ICONS.lyrics, run: () => r.change({ englishLetters: !s.englishLetters }) });

  for (const rate of SPEEDS)
    out.push({ title: `Speed ${formatSpeed(rate)}`, also: rate === 1 ? 'normal speed' : rate < 1 ? 'slower' : 'faster', section: 'Speed', icon: ICONS.speed, detail: r.speed === rate ? 'On now' : undefined, run: () => r.setSpeed(rate) });
  for (const c of SLEEP_CHOICES)
    if (c !== 'off' || r.sleeping) out.push({ title: SLEEP_TITLES[c] ?? `Sleep in ${c} minutes`, also: 'sleep timer stop', section: 'Sleep', icon: ICONS.moon, run: () => r.setSleep(c) });
  return out;
}
