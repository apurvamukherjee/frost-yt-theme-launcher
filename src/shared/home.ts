import { LOOKS, type LookId } from './visuals.ts';

/** The home page: what a new tab shows. Its layout is synced; a photo stays on this computer. */
export const HOME_KEY = 'verglas:home';
export const PHOTO_KEY = 'verglas:photo';

export const FACES = [
  { id: 'thaw', name: 'Thaw', blurb: 'Digits melted through the glass. Each minute they freeze over and melt again.' },
  { id: 'mercury', name: 'Mercury', blurb: 'Liquid metal that runs from one minute into the next. It swells toward your pointer.' },
  { id: 'orbit', name: 'Orbit', blurb: 'Three worlds round a sun: seconds, minutes and hours. Every second sends a wave through the dust.' },
  { id: 'swarm', name: 'Swarm', blurb: 'Thousands of sparks that hold the time, scatter from your pointer and fly to the next minute.' },
  { id: 'calibre', name: 'Calibre', blurb: 'A skeleton watch. The gears are cut to real ratios, so the train keeps the time.' },
  { id: 'nixie', name: 'Nixie', blurb: 'Glowing wire numerals in glass tubes. They run through every digit on the hour.' },
  { id: 'flip', name: 'Flip', blurb: 'A station board that turns its leaves.' },
  { id: 'groove', name: 'Groove', blurb: 'A record with your last cover. The arm crosses it once an hour.' },
  { id: 'words', name: 'Words', blurb: 'The time as a sentence, lit letter by letter like a lyric.' },
] as const;
export type FaceId = (typeof FACES)[number]['id'];

export const SOURCES = [
  { id: 'song', name: 'Cover' },
  { id: 'albums', name: 'Albums' },
  { id: 'sky', name: 'Sky' },
  { id: 'photo', name: 'Photo' },
] as const;
export type SourceId = (typeof SOURCES)[number]['id'];

/** What the window is made of. */
export const GLASSES = [
  { id: 'ice', name: 'Ice', blurb: 'Your pointer melts it, and it freezes over again.' },
  { id: 'rain', name: 'Rain', blurb: 'Drops run down a misted window. Your pointer wipes it clear.' },
  { id: 'mist', name: 'Mist', blurb: 'Breath on cold glass. Draw on it, and the drawing runs.' },
  { id: 'stained', name: 'Stained', blurb: 'Leaded panes in the wallpaper’s colours. They light up as you pass.' },
  { id: 'kintsugi', name: 'Kintsugi', blurb: 'Broken glass mended with gold, which glows where you warm it.' },
] as const;
export type GlassId = (typeof GLASSES)[number]['id'];

/** How the wallpaper moves: one of the visualizer's looks, or not at all. */
export type Scene = LookId | 'still';

export const WIDGETS = [
  { id: 'now', name: 'Now playing' },
  { id: 'today', name: 'Today' },
  { id: 'focus', name: 'Focus' },
  { id: 'music', name: 'Play something' },
  { id: 'time', name: 'Screen time' },
  { id: 'mail', name: 'Mail' },
  { id: 'tabs', name: 'Open tabs' },
  { id: 'listening', name: 'Listening' },
  { id: 'links', name: 'Links' },
] as const;
export type WidgetId = (typeof WIDGETS)[number]['id'];

export interface Home {
  /** Off hands new tabs back to the browser. */
  on: boolean;
  face: FaceId;
  hours: 'auto' | '12' | '24';
  /** Time zones shown beside the date. */
  zones: string[];
  source: SourceId;
  scene: Scene;
  glass: GlassId;
  /** 0-100. How much of the glass there is. Named for the first kind, which was the only one in 3.0. */
  ice: number;
  order: WidgetId[];
  hidden: WidgetId[];
  /** Widgets that take two places. */
  wide: WidgetId[];
}

const IDS = WIDGETS.map((w) => w.id);
export const MAX_ZONES = 3;

export const HOME_DEFAULTS: Readonly<Home> = {
  on: true,
  face: 'thaw',
  hours: 'auto',
  zones: [],
  source: 'song',
  scene: 'still',
  glass: 'ice',
  ice: 70,
  order: IDS,
  hidden: [],
  wide: ['now', 'music', 'tabs'],
};

export function isZone(zone: unknown): zone is string {
  if (typeof zone !== 'string' || !zone) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return true;
  } catch {
    // How Intl says it doesn't know a zone.
    return false;
  }
}

const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T => options.find((o) => o === v) ?? fallback;
const some = (v: unknown): WidgetId[] => (Array.isArray(v) ? IDS.filter((id) => v.includes(id)) : []);

/** Accept anything from storage and return a complete, valid Home. */
export function sanitizeHome(raw: unknown): Home {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const order = Array.isArray(r.order) ? [...new Set(r.order.filter((id): id is WidgetId => (IDS as readonly unknown[]).includes(id)))] : [];
  return {
    on: typeof r.on === 'boolean' ? r.on : HOME_DEFAULTS.on,
    face: oneOf(r.face, FACES.map((f) => f.id), HOME_DEFAULTS.face),
    hours: oneOf(r.hours, ['auto', '12', '24'] as const, HOME_DEFAULTS.hours),
    zones: Array.isArray(r.zones) ? r.zones.filter(isZone).slice(0, MAX_ZONES) : [],
    source: oneOf(r.source, SOURCES.map((s) => s.id), HOME_DEFAULTS.source),
    scene: oneOf<Scene>(r.scene, ['still', ...LOOKS.map((l) => l.id)], HOME_DEFAULTS.scene),
    glass: oneOf(r.glass, GLASSES.map((g) => g.id), HOME_DEFAULTS.glass),
    ice: typeof r.ice === 'number' && Number.isFinite(r.ice) ? Math.round(Math.min(100, Math.max(0, r.ice))) : HOME_DEFAULTS.ice,
    // A widget added in a later version goes at the end of an older layout.
    order: [...order, ...IDS.filter((id) => !order.includes(id))],
    hidden: some(r.hidden),
    wide: Array.isArray(r.wide) ? some(r.wide) : [...HOME_DEFAULTS.wide],
  };
}

export async function loadHome(): Promise<Home> {
  return sanitizeHome((await chrome.storage.sync.get(HOME_KEY))[HOME_KEY]);
}
export async function saveHome(home: Home): Promise<void> {
  await chrome.storage.sync.set({ [HOME_KEY]: home });
}

/** `order` with `id` moved to where `at` is. */
export function moveTo(order: readonly WidgetId[], id: WidgetId, at: WidgetId): WidgetId[] {
  const to = order.indexOf(at);
  const rest = order.filter((o) => o !== id);
  return to < 0 ? [...order] : [...rest.slice(0, to), id, ...rest.slice(to)];
}

/** `order` with `id` moved one place among the widgets that show. */
export function nudge(order: readonly WidgetId[], hidden: readonly WidgetId[], id: WidgetId, by: 1 | -1): WidgetId[] {
  const shown = order.filter((o) => !hidden.includes(o));
  const next = shown[shown.indexOf(id) + by];
  return next ? moveTo(order, id, next) : [...order];
}

/** The fewest different covers that make an album wall. */
export const WALL_FEWEST = 4;

/** Which of `many` covers hangs at a place on the album wall. No cover hangs beside, above or below itself. */
export function coverAt(row: number, col: number, many: number): number {
  // How far each row starts from the one before: as near a full row of eleven as leaves the same cover out of reach.
  const step = [11, 5, 2].find((s) => s % many > 1 && s % many < many - 1) ?? 2;
  return (((row * step + col) % many) + many) % many;
}
