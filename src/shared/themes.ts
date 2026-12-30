import { clamp, fromHex, hslToRgb, pushToContrast, rgbToHsl, rgba, toHex, type HSL, type RGB, type Seeds } from './color.ts';

export type ThemeId = 'cover' | 'macos' | 'nocturne' | 'ember' | 'tidepool' | 'aurora' | 'onyx' | 'custom';
/** Light or dark, as painted. */
export type Mode = 'dark' | 'light';
/** The setting: a fixed mode, or 'auto' to follow the system. */
export type Appearance = Mode | 'auto';

export function resolveMode(appearance: Appearance, systemDark: boolean): Mode {
  return appearance === 'auto' ? (systemDark ? 'dark' : 'light') : appearance;
}

export type AccentId = 'theme' | 'blue' | 'purple' | 'pink' | 'red' | 'orange' | 'yellow' | 'green' | 'graphite';

/** The CSS custom properties every theme resolves to. Written to <html> as --verglas-*. */
export interface Palette {
  bg: string;
  surface: string;
  raised: string;
  text: string;
  text2: string;
  text3: string;
  sep: string;
  accent: string;
  onAccent: string;
  glow: string;
}

export interface ThemeDef {
  id: ThemeId;
  name: string;
  blurb: string;
  /** Window background tone. */
  bg: HSL;
  /** Default accent; `cover` replaces it with the artwork's colour. */
  accent: string;
  /** Tint of text and separators, as hue/saturation (lightness is fixed). */
  ink: { h: number; s: number };
}

export const THEMES: readonly ThemeDef[] = [
  {
    id: 'cover',
    name: 'Cover',
    blurb: 'Takes its colours from the song that is playing',
    bg: { h: 230, s: 0.2, l: 0.075 },
    accent: '#9db4ff',
    ink: { h: 230, s: 0.1 },
  },
  {
    // macOS appearance: windowBackgroundColor, labelColor alphas, systemBlue.
    id: 'macos',
    name: 'macOS',
    blurb: 'The system window, sidebar vibrancy and system blue',
    bg: { h: 0, s: 0, l: 0.118 },
    accent: '#0a84ff',
    ink: { h: 0, s: 0 },
  },
  {
    id: 'nocturne',
    name: 'Nocturne',
    blurb: 'Ink-blue night with a periwinkle accent',
    bg: { h: 232, s: 0.3, l: 0.075 },
    accent: '#9db4ff',
    ink: { h: 230, s: 0.18 },
  },
  {
    id: 'ember',
    name: 'Ember',
    blurb: 'Oxblood and amber, like a valve amp warming up',
    bg: { h: 8, s: 0.32, l: 0.07 },
    accent: '#ffb65c',
    ink: { h: 25, s: 0.22 },
  },
  {
    id: 'tidepool',
    name: 'Tidepool',
    blurb: 'Deep teal with sea-glass highlights',
    bg: { h: 192, s: 0.4, l: 0.065 },
    accent: '#6ce0cf',
    ink: { h: 185, s: 0.16 },
  },
  {
    id: 'aurora',
    name: 'Aurora',
    blurb: 'Plum dusk with a violet glow',
    bg: { h: 285, s: 0.28, l: 0.075 },
    accent: '#d7a6ff',
    ink: { h: 285, s: 0.14 },
  },
  {
    id: 'onyx',
    name: 'Onyx',
    blurb: 'True black, easy on an OLED screen, with a silver accent',
    bg: { h: 0, s: 0, l: 0 },
    accent: '#d6d8de',
    ink: { h: 220, s: 0.04 },
  },
  {
    // The colours come from the listener's own; see customTheme().
    id: 'custom',
    name: 'Yours',
    blurb: 'Your own colours. Text stays readable whatever you pick',
    bg: { h: 262, s: 0.3, l: 0.075 },
    accent: '#ffb38a',
    ink: { h: 262, s: 0.12 },
  },
];

/** The colours behind the "Yours" theme. Hues and strength only: lightness is Verglas's, so text always reads. */
export interface CustomColors {
  /** Background hue, 0-359. */
  hue: number;
  /** How coloured the background is, 0 (grey) to 100. */
  depth: number;
  /** Accent hue, 0-359. */
  accent: number;
}

export const DEFAULT_CUSTOM: Readonly<CustomColors> = { hue: 262, depth: 60, accent: 21 };

function customTheme(c: CustomColors): ThemeDef {
  const s = (c.depth / 100) * 0.55;
  return { ...themeById('custom'), bg: { h: c.hue, s, l: 0.08 }, accent: toHex(hslToRgb({ h: c.accent, s: 0.9, l: 0.76 })), ink: { h: c.hue, s: s * 0.4 } };
}

/** The theme a listener has chosen, with their own colours filled in. */
export const chosenTheme = (id: ThemeId, custom: CustomColors): ThemeDef => (id === 'custom' ? customTheme(custom) : themeById(id));

/** macOS accent colours, dark-appearance values. */
export const ACCENTS: Readonly<Record<Exclude<AccentId, 'theme'>, string>> = {
  blue: '#0a84ff',
  purple: '#bf5af2',
  pink: '#ff375f',
  red: '#ff453a',
  orange: '#ff9f0a',
  yellow: '#ffd60a',
  green: '#32d74b',
  graphite: '#98989d',
};

export function themeById(id: ThemeId): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

/** A dark theme's background, carried into the light: same hue, a whisper of its colour. */
function lightBg(bg: HSL): HSL {
  return bg.s < 0.02 ? { h: bg.h, s: 0, l: 0.925 } : { h: bg.h, s: Math.min(bg.s, 0.4) * 0.5, l: 0.95 };
}

function build(dark: HSL, accentRgb: RGB, ink: { h: number; s: number }, mode: Mode): Palette {
  const light = mode === 'light';
  const bg = light ? lightBg(dark) : dark;
  const bgRgb = hslToRgb(bg);
  const accent = hslToRgb(pushToContrast(rgbToHsl(accentRgb), bgRgb, 4.5));
  // Raised things get lighter in both modes: towards white on light, like macOS controls.
  const surfaceL = light ? Math.min(0.985, bg.l + 0.03) : bg.l + 0.045;
  const raisedL = light ? 1 : bg.l + 0.09;
  const inkRgb = (l: number) => hslToRgb({ h: ink.h, s: ink.s, l });
  const onAccent = (0.2126 * accent[0] + 0.7152 * accent[1] + 0.0722 * accent[2]) / 255 > 0.6 ? '#0b0b10' : '#ffffff';
  return {
    bg: toHex(bgRgb),
    surface: toHex(hslToRgb({ ...bg, l: surfaceL })),
    raised: toHex(hslToRgb({ ...bg, l: raisedL })),
    text: light ? rgba(inkRgb(0.08), 0.9) : rgba(inkRgb(0.97), 0.92),
    text2: light ? rgba(inkRgb(0.14), 0.68) : rgba(inkRgb(0.9), 0.66),
    text3: light ? rgba(inkRgb(0.18), 0.56) : rgba(inkRgb(0.85), 0.47),
    sep: light ? rgba(inkRgb(0.12), 0.12) : rgba(inkRgb(0.9), 0.1),
    accent: toHex(accent),
    onAccent,
    glow: rgba(accent, light ? 0.32 : 0.45),
  };
}

/** Palette for a fixed theme, with an optional macOS accent override. */
export function staticPalette(theme: ThemeDef, accent: AccentId, mode: Mode = 'dark'): Palette {
  const hex = accent === 'theme' ? theme.accent : ACCENTS[accent];
  return build(theme.bg, fromHex(hex), theme.ink, mode);
}

/** Palette for the Cover theme, derived from the artwork's seed colours. */
export function coverPalette(seeds: Seeds, accent: AccentId, mode: Mode = 'dark'): Palette {
  const dom = rgbToHsl(seeds.dominant);
  const grey = dom.s < 0.1 && !seeds.vibrant;
  const bg: HSL = { h: dom.h, s: grey ? 0.04 : clamp(dom.s, 0.12, 0.38) * 0.9, l: 0.075 };
  const ink = { h: dom.h, s: grey ? 0.02 : 0.12 };
  let accentRgb: RGB;
  if (accent !== 'theme') accentRgb = fromHex(ACCENTS[accent]);
  else if (seeds.vibrant) {
    const v = rgbToHsl(seeds.vibrant);
    accentRgb = hslToRgb({ h: v.h, s: clamp(v.s, 0.5, 0.9), l: clamp(v.l, 0.6, 0.78) });
  } else if (!grey) accentRgb = hslToRgb({ h: dom.h, s: clamp(dom.s + 0.2, 0.35, 0.7), l: 0.72 });
  else accentRgb = hslToRgb({ h: dom.h, s: 0.06, l: 0.84 });
  return build(bg, accentRgb, ink, mode);
}

export const PALETTE_KEYS: readonly (keyof Palette)[] = [
  'bg',
  'surface',
  'raised',
  'text',
  'text2',
  'text3',
  'sep',
  'accent',
  'onAccent',
  'glow',
];

/** True for a palette painted in light mode. */
export const isLightPalette = (p: Palette): boolean => parseInt(p.bg.slice(1, 3), 16) > 128;

export function paletteToCss(p: Palette): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of PALETTE_KEYS) out[`--verglas-${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}`] = p[k];
  return out;
}
