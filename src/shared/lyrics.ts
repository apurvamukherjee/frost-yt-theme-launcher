/** Lyrics from LRCLIB (lrclib.net): parsing, matching and the shapes passed between the worker and the page. */

export interface LyricLine {
  /** Seconds from the start of the song. */
  time: number;
  /** Empty for an instrumental break. */
  text: string;
}

export type Lyrics =
  | { kind: 'synced'; lines: LyricLine[] }
  | { kind: 'plain'; text: string }
  | { kind: 'instrumental' }
  | { kind: 'none' }
  | { kind: 'error' };

export interface LyricsQuery {
  title: string;
  artist: string;
  album: string;
  /** Seconds; 0 when unknown. */
  duration: number;
}

export interface LrclibRecord {
  trackName: string;
  artistName: string;
  duration: number;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
}

/** How far a record's length may be from the song's before its timings stop lining up. */
export const DURATION_TOLERANCE = 3;

const STAMP = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;

/** Parse LRC text into time-ordered lines. Handles repeated stamps, [offset:] and word-level <mm:ss.xx> tags. */
export function parseLrc(lrc: string): LyricLine[] {
  const offsetTag = /^\[offset:\s*([+-]?\d+)\s*\]/im.exec(lrc);
  // LRC offset is in ms; a positive offset makes lyrics appear sooner.
  const shift = offsetTag ? Number(offsetTag[1]) / 1000 : 0;
  const out: LyricLine[] = [];
  for (const raw of lrc.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(STAMP)];
    if (!stamps.length) continue;
    const text = raw
      .replace(STAMP, '')
      .replace(/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    for (const m of stamps) {
      const time = Number(m[1]) * 60 + Number(m[2]) + (m[3] ? Number(`0.${m[3]}`) : 0) - shift;
      out.push({ time: Math.max(0, time), text });
    }
  }
  out.sort((a, b) => a.time - b.time);
  return out.filter((l, i) => l.text || (i > 0 && out[i - 1].text));
}

/** Index of the line being sung at `t` seconds, or -1 before the first line. */
export function lineAt(lines: readonly LyricLine[], t: number): number {
  let lo = 0;
  let hi = lines.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].time <= t) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

/** A wait before the first line longer than this shows as a break, so the screen isn't blank. */
const INTRO = 4;

/** Lines with a break added in front when the singing takes a while to start. */
export function withIntro(lines: readonly LyricLine[]): LyricLine[] {
  return lines.length && lines[0].time > INTRO ? [{ time: 0, text: '' }, ...lines] : [...lines];
}

/** Seconds a line is held before the next one, or null for the last. */
export function lineLength(lines: readonly LyricLine[], i: number): number | null {
  const [now, next] = [lines[i], lines[i + 1]];
  return now && next ? next.time - now.time : null;
}

/* Timing nudges: some lyrics run a little early or late for the recording you're hearing. */

export const NUDGES_KEY = 'frost:nudges';
export const NUDGE_STEP = 0.25;
const NUDGE_MAX = 15;
const NUDGE_SONGS = 400;

/** Seconds to move each song's lyrics; positive shows them later. */
export type Nudges = Record<string, number>;

export const songKey = (title: string, artist: string): string => `${title}\u0000${artist}`.toLowerCase();

export function parseNudges(v: unknown): Nudges {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const fine = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n !== 0 && Math.abs(n) <= NUDGE_MAX;
  return Object.fromEntries(Object.entries(v).filter((e): e is [string, number] => fine(e[1])));
}

export const nudged = (now: number, dir: 1 | -1): number => Math.min(NUDGE_MAX, Math.max(-NUDGE_MAX, Math.round((now + dir * NUDGE_STEP) * 100) / 100));

/** The nudges with one song's changed; back at zero it's forgotten, and the oldest go first when there are too many. */
export function withNudge(all: Nudges, key: string, seconds: number): Nudges {
  const rest = Object.entries(all).filter(([k]) => k !== key);
  if (seconds) rest.push([key, seconds]);
  return Object.fromEntries(rest.slice(-NUDGE_SONGS));
}

const NOISE = /\s*[([](?:[^)\]]*\b(?:official|video|audio|lyrics?|visuali[sz]er|mv|m\/v|hd|hq|4k|remaster(?:ed)?|explicit|clean)\b[^)\]]*)[)\]]/gi;

/** Strip the extras music videos add, such as "Artist - Song (Official Video) [4K]". */
export function cleanTitle(title: string, artist = ''): string {
  let t = title.replace(NOISE, '').trim();
  const dash = /^(.+?)\s+[-–—]\s+(.+)$/.exec(t);
  if (dash && artist) {
    if (sameArtist(dash[1], primaryArtist(artist))) t = dash[2];
  }
  return t.replace(/\s+/g, ' ').trim() || title.trim();
}

/** Whole-word prefix either way round: channels are often "Queen Official" while titles say "Queen - …", but "Prince" ≠ "Princess". */
export function sameArtist(a: string, b: string): boolean {
  const x = a.trim().toLowerCase();
  const y = b.trim().toLowerCase();
  return !!x && !!y && (x === y || x.startsWith(`${y} `) || y.startsWith(`${x} `));
}

/** "A, B & C" or "A feat. B" → "A". */
export function primaryArtist(artist: string): string {
  return artist.split(/\s*(?:,|&|\bx\b|\band\b|\bfeat\.?|\bft\.?|\bwith\b)\s*/i)[0].trim() || artist.trim();
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const lyricText = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.slice(0, 100_000) : null);

/** LRCLIB search results, validated: anything malformed is dropped. */
export function parseRecords(json: unknown): LrclibRecord[] {
  if (!Array.isArray(json)) return [];
  const out: LrclibRecord[] = [];
  for (const r of json.slice(0, 50)) {
    if (!r || typeof r !== 'object') continue;
    const o = r as Record<string, unknown>;
    out.push({
      trackName: str(o.trackName),
      artistName: str(o.artistName),
      duration: typeof o.duration === 'number' && Number.isFinite(o.duration) ? o.duration : 0,
      instrumental: o.instrumental === true,
      plainLyrics: lyricText(o.plainLyrics),
      syncedLyrics: lyricText(o.syncedLyrics),
    });
  }
  return out;
}

/** The best lyrics among search results for a song of `duration` seconds (0 = unknown) by `artist`. */
export function pickLyrics(records: readonly LrclibRecord[], duration: number, artist: string): Lyrics {
  const fits = (r: LrclibRecord) => !duration || !r.duration || Math.abs(r.duration - duration) <= DURATION_TOLERANCE;
  const gap = (r: LrclibRecord) => (duration && r.duration ? Math.abs(r.duration - duration) : 0);
  const near = records.filter(fits).sort((a, b) => gap(a) - gap(b));
  const synced = near.find((r) => r.syncedLyrics);
  if (synced) {
    const lines = parseLrc(synced.syncedLyrics!);
    if (lines.some((l) => l.text)) return { kind: 'synced', lines };
  }
  // Untimed words are safe to show at another length (a video with an intro, say), but only by the same artist.
  const lead = primaryArtist(artist);
  const plain = near.find((r) => r.plainLyrics) ?? records.find((r) => r.plainLyrics && sameArtist(primaryArtist(r.artistName), lead));
  if (plain) return { kind: 'plain', text: plain.plainLyrics! };
  if (near.some((r) => r.instrumental)) return { kind: 'instrumental' };
  return { kind: 'none' };
}

/** Accept a query from a message and return it cleaned, or null if it isn't one. */
export function parseQuery(v: unknown): LyricsQuery | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const title = str(o.title).trim().slice(0, 300);
  const artist = str(o.artist).trim().slice(0, 300);
  if (!title) return null;
  const d = typeof o.duration === 'number' && Number.isFinite(o.duration) && o.duration > 0 && o.duration < 36_000 ? o.duration : 0;
  return { title, artist, album: str(o.album).trim().slice(0, 300), duration: d };
}

/** Accept lyrics from a message; anything unexpected becomes an error result. */
export function parseLyrics(v: unknown): Lyrics {
  if (!v || typeof v !== 'object') return { kind: 'error' };
  const o = v as Record<string, unknown>;
  switch (o.kind) {
    case 'synced':
      if (!Array.isArray(o.lines)) return { kind: 'error' };
      return {
        kind: 'synced',
        lines: o.lines
          .filter((l): l is { time: number; text: string } => !!l && typeof l === 'object' && typeof l.time === 'number' && typeof l.text === 'string')
          .map((l) => ({ time: l.time, text: l.text })),
      };
    case 'plain':
      return typeof o.text === 'string' ? { kind: 'plain', text: o.text } : { kind: 'error' };
    case 'instrumental':
    case 'none':
      return { kind: o.kind };
    default:
      return { kind: 'error' };
  }
}

/** "1:23 / 3:45" (the player bar's time readout) → 225. */
export function totalFromTimeInfo(text: string): number {
  const m = /\/\s*(?:(\d+):)?(\d{1,2}):(\d{2})/.exec(text);
  if (!m) return 0;
  return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}
