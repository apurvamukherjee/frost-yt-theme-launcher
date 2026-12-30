import { ACCENTS, chosenTheme, DEFAULT_CUSTOM, isLightPalette, resolveMode, staticPalette, THEMES, type AccentId, type Appearance, type CustomColors, type Mode, type Palette, type ThemeId } from './themes.ts';
import { VISUAL_CHOICES, type VisualChoice } from './visuals.ts';

export type Glass = 'off' | 'regular' | 'clear';
export type Covers = 'flat' | 'tilt' | 'vinyl';
export type TypeStyle = 'system' | 'editorial' | 'youtube';
export type LyricsSize = 'small' | 'medium' | 'large';

export interface Settings {
  enabled: boolean;
  theme: ThemeId;
  /** Colours for the "Yours" theme; kept while another theme is on. */
  custom: CustomColors;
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
  lyricsSize: LyricsSize;
  /** The line being sung, floating above the dock. */
  caption: boolean;
  /** Lyrics in English letters whatever they were written in, rather than in their own script. */
  englishLetters: boolean;
  /** A translation under each line, by Chrome's own on-device translator. */
  translate: boolean;
  appearance: Appearance;
  /** The cover, moving with the music. Routes the audio through Web Audio. */
  visualizer: boolean;
  /** What the visualizer shows in the Listening Room. */
  visualRoom: VisualChoice;
  /** What the visualizer shows behind the rest of YouTube Music. */
  visualApp: VisualChoice;
  /** 0-100. How strongly the visualizer reacts to the music. */
  visualReaction: number;
  /** A system notification for each new song while YouTube Music is in the background. */
  notify: boolean;
  /** Keep listening history in this browser for Verglas Replay. */
  replay: boolean;
}

export const DEFAULTS: Readonly<Settings> = {
  enabled: true,
  theme: 'cover',
  custom: DEFAULT_CUSTOM,
  accent: 'theme',
  glass: 'regular',
  covers: 'tilt',
  type: 'system',
  backdrop: true,
  backdropStrength: 60,
  motion: true,
  hideUpsell: false,
  lyrics: true,
  lyricsSize: 'medium',
  caption: true,
  englishLetters: true,
  translate: false,
  appearance: 'dark',
  visualizer: false,
  visualRoom: 'ink',
  visualApp: 'reeded',
  visualReaction: 60,
  notify: false,
  replay: true,
};

// Verglas was called Frost up to 2.2. Stored keys keep that name, here and in replay.ts and lyrics.ts, so nobody's data is lost.
export const SETTINGS_KEY = 'frost:settings';
export const NOW_KEY = 'frost:now';

/** What the content script last saw playing, for the popup header. */
export interface NowPlaying {
  title: string;
  artist: string;
  art: string | null;
  palette: Palette;
}

/** What Verglas's own pages wear: the last song's colours under the Cover theme, or else the chosen theme's. */
export function wornPalette(s: Settings, now: NowPlaying | undefined, systemDark: boolean): { palette: Palette; mode: Mode } {
  const mode = resolveMode(s.appearance, systemDark);
  const cover = s.theme === 'cover' && now?.palette && isLightPalette(now.palette) === (mode === 'light');
  return { mode, palette: cover ? now.palette : staticPalette(chosenTheme(s.theme, s.custom), s.accent, mode) };
}

const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T =>
  typeof v === 'string' && (options as readonly string[]).includes(v) ? (v as T) : fallback;
const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);
const whole = (v: unknown, max: number, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(max, Math.max(0, v))) : fallback);

/** Accept anything from storage and return a complete, valid Settings object. */
export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const c = (r.custom && typeof r.custom === 'object' ? r.custom : {}) as Record<string, unknown>;
  return {
    enabled: bool(r.enabled, DEFAULTS.enabled),
    theme: oneOf(r.theme, THEMES.map((t) => t.id), DEFAULTS.theme),
    custom: { hue: whole(c.hue, 359, DEFAULT_CUSTOM.hue), depth: whole(c.depth, 100, DEFAULT_CUSTOM.depth), accent: whole(c.accent, 359, DEFAULT_CUSTOM.accent) },
    accent: oneOf(r.accent, ['theme', ...(Object.keys(ACCENTS) as AccentId[])], DEFAULTS.accent),
    glass: oneOf(r.glass, ['off', 'regular', 'clear'] as const, DEFAULTS.glass),
    covers: oneOf(r.covers, ['flat', 'tilt', 'vinyl'] as const, DEFAULTS.covers),
    type: oneOf(r.type, ['system', 'editorial', 'youtube'] as const, DEFAULTS.type),
    backdrop: bool(r.backdrop, DEFAULTS.backdrop),
    backdropStrength: whole(r.backdropStrength, 100, DEFAULTS.backdropStrength),
    motion: bool(r.motion, DEFAULTS.motion),
    hideUpsell: bool(r.hideUpsell, DEFAULTS.hideUpsell),
    lyrics: bool(r.lyrics, DEFAULTS.lyrics),
    lyricsSize: oneOf(r.lyricsSize, ['small', 'medium', 'large'] as const, DEFAULTS.lyricsSize),
    caption: bool(r.caption, DEFAULTS.caption),
    englishLetters: bool(r.englishLetters, DEFAULTS.englishLetters),
    translate: bool(r.translate, DEFAULTS.translate),
    appearance: oneOf(r.appearance, ['dark', 'light', 'auto'] as const, DEFAULTS.appearance),
    visualizer: bool(r.visualizer, DEFAULTS.visualizer),
    visualRoom: oneOf(r.visualRoom, VISUAL_CHOICES, DEFAULTS.visualRoom),
    // Up to 2.1 the visualizer was only in the Room. Whoever had it on didn't ask for something moving behind the whole app.
    visualApp: oneOf(r.visualApp, VISUAL_CHOICES, r.visualizer === true && r.visualApp === undefined ? 'off' : DEFAULTS.visualApp),
    visualReaction: whole(r.visualReaction, 100, DEFAULTS.visualReaction),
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
