import { clamp, fromHex, hslToRgb, liftToContrast, rgbToHsl, rgba, toHex, type HSL, type RGB, type Seeds } from './color.ts';

export type ThemeId = 'cover' | 'macos' | 'nocturne' | 'ember' | 'tidepool' | 'aurora';
export type AccentId = 'theme' | 'blue' | 'purple' | 'pink' | 'red' | 'orange' | 'yellow' | 'green' | 'graphite';

/** The CSS custom properties every theme resolves to. Written to <html> as --frost-*. */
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
    // macOS dark appearance: windowBackgroundColor, labelColor alphas, systemBlue (dark).
    id: 'macos',
    name: 'macOS Dark',
    blurb: 'Graphite window, sidebar vibrancy and system blue',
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
];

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

function build(bg: HSL, accentRgb: RGB, ink: { h: number; s: number }): Palette {
  const bgRgb = hslToRgb(bg);
  const accent = hslToRgb(liftToContrast(rgbToHsl(accentRgb), bgRgb, 4.5));
  const surfaceL = bg.l + 0.045;
  const raisedL = bg.l + 0.09;
  const inkRgb = (l: number) => hslToRgb({ h: ink.h, s: ink.s, l });
  const onAccent = (0.2126 * accent[0] + 0.7152 * accent[1] + 0.0722 * accent[2]) / 255 > 0.6 ? '#0b0b10' : '#ffffff';
  return {
    bg: toHex(bgRgb),
    surface: toHex(hslToRgb({ ...bg, l: surfaceL })),
    raised: toHex(hslToRgb({ ...bg, l: raisedL })),
    text: rgba(inkRgb(0.97), 0.92),
    text2: rgba(inkRgb(0.9), 0.6),
    text3: rgba(inkRgb(0.85), 0.32),
    sep: rgba(inkRgb(0.9), 0.1),
    accent: toHex(accent),
    onAccent,
    glow: rgba(accent, 0.45),
  };
}

/** Palette for a fixed theme, with an optional macOS accent override. */
export function staticPalette(theme: ThemeDef, accent: AccentId): Palette {
  const hex = accent === 'theme' ? theme.accent : ACCENTS[accent];
  return build(theme.bg, fromHex(hex), theme.ink);
}

/** Palette for the Cover theme, derived from the artwork's seed colours. */
export function coverPalette(seeds: Seeds, accent: AccentId): Palette {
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
  return build(bg, accentRgb, ink);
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

export function paletteToCss(p: Palette): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of PALETTE_KEYS) out[`--frost-${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}`] = p[k];
  return out;
}
