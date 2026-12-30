import { parseSpeed } from './practice.ts';
import { parseSleepChoice, type SleepChoice, type SleepState } from './sleep.ts';

/** What the popup and shortcuts can ask the YouTube Music tab to do. */
export type Control =
  | { do: 'toggle' | 'prev' | 'next' | 'like' | 'loop' | 'room' }
  | { do: 'seek'; to: number }
  | { do: 'speed'; to: number }
  | { do: 'sleep'; choice: SleepChoice };

/** The YouTube Music tab's player, as the popup shows it. */
export interface PlayerState {
  title: string;
  artist: string;
  art: string | null;
  playing: boolean;
  time: number;
  duration: number;
  /** null when the song can't be liked (nothing loaded, or the button isn't there). */
  liked: boolean | null;
  /** 1 is normal. */
  speed: number;
  sleep: SleepState;
  /** Milliseconds until the sleep timer stops the music, or null. */
  sleepLeft: number | null;
  /** The words being sung, or '' when there are none. */
  line: string;
}

export const MSG = {
  control: 'verglas:control',
  state: 'verglas:state',
  lyrics: 'verglas:lyrics',
  commands: 'verglas:commands',
  replay: 'verglas:replay',
  seeds: 'verglas:seeds',
  art: 'verglas:art',
  notify: 'verglas:notify',
  keys: 'verglas:keys',
  editKeys: 'verglas:edit-keys',
  mail: 'verglas:mail',
} as const;

/** A new song, for the system notification. */
export interface Notice {
  title: string;
  artist: string;
  art: string | null;
}

export function parseNotice(v: unknown): Notice | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  if (typeof o.title !== 'string' || !o.title.trim()) return null;
  return {
    title: o.title.trim().slice(0, 200),
    artist: typeof o.artist === 'string' ? o.artist.trim().slice(0, 200) : '',
    art: typeof o.art === 'string' && o.art.startsWith('https://') ? o.art : null,
  };
}

/** Accept a control from a message, or null if it isn't one. */
export function parseControl(v: unknown): Control | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  switch (o.do) {
    case 'toggle':
    case 'prev':
    case 'next':
    case 'like':
    case 'loop':
    case 'room':
      return { do: o.do };
    case 'seek':
      return typeof o.to === 'number' && Number.isFinite(o.to) && o.to >= 0 ? { do: 'seek', to: o.to } : null;
    case 'speed': {
      const to = parseSpeed(o.to);
      return to === null ? null : { do: 'speed', to };
    }
    case 'sleep': {
      const choice = parseSleepChoice(o.choice);
      return choice === null ? null : { do: 'sleep', choice };
    }
    default:
      return null;
  }
}

/** Keyboard command names from the manifest's "commands". */
export const COMMANDS: Readonly<Record<string, Control>> = {
  'play-pause': { do: 'toggle' },
  'previous-track': { do: 'prev' },
  'next-track': { do: 'next' },
  'like-track': { do: 'like' },
  'loop-section': { do: 'loop' },
  'listening-room': { do: 'room' },
};

export const YTM = 'https://music.youtube.com/';

/** The YouTube Music tab to drive: the one making sound, else the one in view, else any. */
export async function findPlayerTab(): Promise<chrome.tabs.Tab | undefined> {
  const tabs = await chrome.tabs.query({ url: `${YTM}*` });
  return tabs.find((t) => t.audible) ?? tabs.find((t) => t.active && t.highlighted) ?? tabs.sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))[0];
}
