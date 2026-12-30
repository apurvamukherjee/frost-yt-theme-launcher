import { LOOKS, type LookId } from './visuals.ts';

/** The home page: what a new tab shows. Its layout is synced; a photo stays on this computer. */
export const HOME_KEY = 'verglas:home';
export const PHOTO_KEY = 'verglas:photo';

export const FACES = [
  { id: 'thaw', name: 'Thaw', blurb: 'Digits melted through the ice. Each minute they freeze over and melt again.' },
  { id: 'flip', name: 'Flip', blurb: 'A station board that turns its leaves.' },
  { id: 'orbit', name: 'Orbit', blurb: 'Hours, minutes and seconds, each on its own ring.' },
  { id: 'groove', name: 'Groove', blurb: 'A record with your last cover. The arm crosses it once an hour.' },
  { id: 'words', name: 'Words', blurb: 'The time as a sentence, lit letter by letter like a lyric.' },
] as const;
export type FaceId = (typeof FACES)[number]['id'];

export const SOURCES = [
  { id: 'song', name: 'Song cover' },
  { id: 'sky', name: 'Sky' },
  { id: 'photo', name: 'Your photo' },
] as const;
export type SourceId = (typeof SOURCES)[number]['id'];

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
  /** 0-100. How thick the ice is. */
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
  scene: 'drift',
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
