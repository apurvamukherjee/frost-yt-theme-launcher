import { ACCENTS, THEMES, type AccentId, type Appearance, type Palette, type ThemeId } from './themes.ts';

export type Glass = 'off' | 'regular' | 'clear';
export type Covers = 'flat' | 'tilt' | 'vinyl';
export type TypeStyle = 'system' | 'editorial' | 'youtube';

export interface Settings {
  enabled: boolean;
  theme: ThemeId;
  accent: AccentId;
  glass: Glass;
  covers: Covers;
  type: TypeStyle;
  backdrop: boolean;
  /** 0-100. How strongly the blurred cover shows through. */
  backdropStrength: number;
  motion: boolean;
  hideUpsell: boolean;
  /** Time-synced lyrics from LRCLIB. Sends the song's title and artist to lrclib.net. */
  lyrics: boolean;
  appearance: Appearance;
  /** Bars that move with the music in the Listening Room. Routes the audio through Web Audio. */
  visualizer: boolean;
  /** A system notification for each new song while YouTube Music is in the background. */
  notify: boolean;
  /** Keep listening history in this browser for Frost Replay. */
  replay: boolean;
}

export const DEFAULTS: Readonly<Settings> = {
  enabled: true,
  theme: 'cover',
  accent: 'theme',
  glass: 'regular',
  covers: 'tilt',
  type: 'system',
  backdrop: true,
  backdropStrength: 60,
  motion: true,
  hideUpsell: false,
  lyrics: true,
  appearance: 'dark',
  visualizer: false,
  notify: false,
  replay: true,
};

export const SETTINGS_KEY = 'frost:settings';
export const NOW_KEY = 'frost:now';

/** What the content script last saw playing, for the popup header. */
export interface NowPlaying {
  title: string;
  artist: string;
  art: string | null;
  palette: Palette;
}

const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T =>
  typeof v === 'string' && (options as readonly string[]).includes(v) ? (v as T) : fallback;
const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);

/** Accept anything from storage and return a complete, valid Settings object. */
export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const strength = typeof r.backdropStrength === 'number' && Number.isFinite(r.backdropStrength) ? r.backdropStrength : DEFAULTS.backdropStrength;
  return {
    enabled: bool(r.enabled, DEFAULTS.enabled),
    theme: oneOf(r.theme, THEMES.map((t) => t.id), DEFAULTS.theme),
    accent: oneOf(r.accent, ['theme', ...(Object.keys(ACCENTS) as AccentId[])], DEFAULTS.accent),
    glass: oneOf(r.glass, ['off', 'regular', 'clear'] as const, DEFAULTS.glass),
    covers: oneOf(r.covers, ['flat', 'tilt', 'vinyl'] as const, DEFAULTS.covers),
    type: oneOf(r.type, ['system', 'editorial', 'youtube'] as const, DEFAULTS.type),
    backdrop: bool(r.backdrop, DEFAULTS.backdrop),
    backdropStrength: Math.round(Math.min(100, Math.max(0, strength))),
    motion: bool(r.motion, DEFAULTS.motion),
    hideUpsell: bool(r.hideUpsell, DEFAULTS.hideUpsell),
    lyrics: bool(r.lyrics, DEFAULTS.lyrics),
    appearance: oneOf(r.appearance, ['dark', 'light', 'auto'] as const, DEFAULTS.appearance),
    visualizer: bool(r.visualizer, DEFAULTS.visualizer),
    notify: bool(r.notify, DEFAULTS.notify),
    replay: bool(r.replay, DEFAULTS.replay),
  };
}

export async function loadSettings(): Promise<Settings> {
  const got = await chrome.storage.sync.get(SETTINGS_KEY);
  return sanitize(got[SETTINGS_KEY]);
}

export async function saveSettings(s: Settings): Promise<void> {
  await chrome.storage.sync.set({ [SETTINGS_KEY]: sanitize(s) });
}
