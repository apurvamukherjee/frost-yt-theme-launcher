/** Lyrics from LRCLIB (lrclib.net): parsing, matching and the shapes passed between the worker and the page. */

/** One word, or part of one, and when it's sung. */
export interface Word {
  /** With the space after it, when there is one: a word without is joined to the next. */
  text: string;
  /** Seconds from the start of the song. */
  start: number;
  end?: number;
}

export interface LyricLine {
  /** Seconds from the start of the song. */
  time: number;
  /** Empty for an instrumental break. */
  text: string;
  /** When the singing of it stops, for the few songs that say. */
  end?: number;
  /** Present only when every word has a time of its own. */
  words?: Word[];
}

/** In English letters wherever they could be had. `native` is then the same thing, line for line, in the script it's written in. */
export type Lyrics =
  | { kind: 'synced'; lines: LyricLine[]; native?: LyricLine[] }
  | { kind: 'plain'; text: string; native?: string }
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
  id: number;
  trackName: string;
  artistName: string;
  albumName: string;
  duration: number;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
  /** The newer format, which can time every word. */
  lyricsfile: string | null;
}

/** How far a record's length may be from the song's before its timings stop lining up. */
export const DURATION_TOLERANCE = 3;

const STAMP = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;

const WORD_STAMP = /<(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?>/;

const seconds = (min: string, sec: string, frac: string | undefined): number => Number(min) * 60 + Number(sec) + (frac ? Number(`0.${frac}`) : 0);

/** Parse LRC text into time-ordered lines. Handles repeated stamps, [offset:] and word-level <mm:ss.xx> tags. */
export function parseLrc(lrc: string): LyricLine[] {
  const offsetTag = /^\[offset:\s*([+-]?\d+)\s*\]/im.exec(lrc);
  // LRC offset is in ms; a positive offset makes lyrics appear sooner.
  const shift = offsetTag ? Number(offsetTag[1]) / 1000 : 0;
  const out: LyricLine[] = [];
  for (const raw of lrc.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(STAMP)];
    if (!stamps.length) continue;
    const body = raw.replace(STAMP, '');
    const times = stamps.map((m) => Math.max(0, seconds(m[1], m[2], m[3]) - shift));
    const { text, words, end } = parseWords(body, times[0], shift);
    for (const time of times) {
      // A repeated line's words are only timed for the first of its stamps.
      if (words && stamps.length === 1) out.push({ time, text, ...(end === undefined ? {} : { end }), words });
      else out.push({ time, text });
    }
  }
  out.sort((a, b) => a.time - b.time);
  return out.filter((l, i) => l.text || (i > 0 && out[i - 1].text));
}

/** "<00:01.00>One <00:01.50>two <00:02.00>": each tag starts the words after it and ends the ones before. */
function parseWords(body: string, start: number, shift: number): { text: string; words?: Word[]; end?: number } {
  const tidy = (s: string) => s.replace(/\s+/g, ' ');
  // The odd pieces are the parts of each tag: text, min, sec, frac, text, …
  const pieces = body.split(WORD_STAMP);
  const text = tidy(pieces.filter((_, i) => i % 4 === 0).join('')).trim();
  if (pieces.length === 1 || !text) return { text };
  const words: Word[] = [];
  let at = start;
  let end: number | undefined;
  for (let i = 0; i < pieces.length; i += 4) {
    if (i) at = Math.max(0, seconds(pieces[i - 3], pieces[i - 2], pieces[i - 1]) - shift);
    const said = tidy(pieces[i]);
    const last = words.at(-1);
    if (last && last.end === undefined) last.end = at;
    if (said.trim()) words.push({ text: words.length ? said : said.trimStart(), start: at });
    else if (i === pieces.length - 1 && i) end = at;
  }
  return { text, words, end };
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
/** Silence after a line that says where it ends, long enough to be worth showing. */
const REST = 5;

/** When a line's last word is over, or null when the lyrics don't say. */
export const lineEnd = (l: LyricLine): number | null => l.words?.at(-1)?.end ?? l.end ?? null;

/** Lines with breaks added where the singing takes a while to start, or is known to stop. */
export function withBreaks(lines: readonly LyricLine[]): LyricLine[] {
  const out: LyricLine[] = lines.length && lines[0].time > INTRO ? [{ time: 0, text: '' }] : [];
  lines.forEach((l, i) => {
    out.push(l);
    const end = lineEnd(l);
    const next = lines[i + 1];
    if (end !== null && l.text && next?.text && next.time - end > REST) out.push({ time: end + 0.4, text: '' });
  });
  return out;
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

/** "A, B & C" or "A feat. B" → ["A", "B", "C"]. */
export function artistsOf(artist: string): string[] {
  return artist
    .split(/\s*(?:,|&|\bx\b|\band\b|\bfeat\.?|\bft\.?|\bwith\b)\s*/i)
    .map((a) => a.trim())
    .filter(Boolean);
}

/** The first of them. */
export const primaryArtist = (artist: string): string => artistsOf(artist)[0] ?? artist.trim();

/** Where a song comes from or who else is on it, which the people adding lyrics seldom write: '(From "Some Film")', "(feat. Someone)". */
const CREDITS = /\s*[([](?:from|feat\.?|ft\.?|with|original|theme from)\b[^)\]]*[)\]]/gi;

/**
 * The searches worth making for a song, likeliest first. Indian songs are credited to the composer first and the singers
 * after, or the other way round, so the later ones go by the album, the title alone and the other names.
 */
export function searchesFor(q: LyricsQuery): Record<string, string>[] {
  const title = cleanTitle(q.title, q.artist);
  const bare = title.replace(CREDITS, '').trim() || title;
  const album = q.album.replace(/\s*[([].*$/, '').replace(CREDITS, '').trim();
  const [lead = '', ...others] = artistsOf(q.artist);
  const all: Record<string, string>[] = [
    { track_name: title, artist_name: q.artist },
    { track_name: bare, artist_name: lead },
    ...(album && album.toLowerCase() !== bare.toLowerCase() ? [{ q: `${bare} ${album}` }] : []),
    { q: `${lead} ${bare}`.trim() },
    ...others.slice(0, 2).map((a) => ({ track_name: bare, artist_name: a })),
    { track_name: bare },
  ];
  const seen = new Set<string>();
  return all.flatMap((p) => {
    const full = Object.fromEntries(Object.entries(p).filter(([, v]) => v));
    const key = JSON.stringify(full).toLowerCase();
    return seen.has(key) || !Object.keys(full).length ? [] : (seen.add(key), [full]);
  });
}

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const lyricText = (v: unknown, max = 100_000): string | null => (typeof v === 'string' && v.trim() ? v.slice(0, max) : null);

/** LRCLIB search results, validated: anything malformed is dropped. */
export function parseRecords(json: unknown): LrclibRecord[] {
  if (!Array.isArray(json)) return [];
  const out: LrclibRecord[] = [];
  for (const r of json.slice(0, 50)) {
    if (!r || typeof r !== 'object') continue;
    const o = r as Record<string, unknown>;
    out.push({
      id: typeof o.id === 'number' ? o.id : -1,
      trackName: str(o.trackName),
      artistName: str(o.artistName),
      albumName: str(o.albumName),
      duration: typeof o.duration === 'number' && Number.isFinite(o.duration) ? o.duration : 0,
      instrumental: o.instrumental === true,
      plainLyrics: lyricText(o.plainLyrics),
      syncedLyrics: lyricText(o.syncedLyrics),
      // Cut short it would lose its last lines, so one that's too long isn't used at all.
      lyricsfile: typeof o.lyricsfile === 'string' && o.lyricsfile.length < 600_000 ? lyricText(o.lyricsfile, 600_000) : null,
    });
  }
  return out;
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

const isWord = (w: unknown): w is Word => {
  const o = w as Partial<Word> | null;
  return !!o && typeof o === 'object' && typeof o.text === 'string' && typeof o.start === 'number' && (o.end === undefined || typeof o.end === 'number');
};

const parseLines = (lines: readonly unknown[]): LyricLine[] =>
  lines
    .filter((l): l is LyricLine => !!l && typeof l === 'object' && typeof (l as LyricLine).time === 'number' && typeof (l as LyricLine).text === 'string')
    .map((l) => ({
      time: l.time,
      text: l.text,
      ...(typeof l.end === 'number' ? { end: l.end } : {}),
      ...(Array.isArray(l.words) && l.words.length && l.words.every(isWord) ? { words: l.words.map(({ text, start, end }) => ({ text, start, ...(end === undefined ? {} : { end }) })) } : {}),
    }));

/** Accept lyrics from a message; anything unexpected becomes an error result. */
export function parseLyrics(v: unknown): Lyrics {
  if (!v || typeof v !== 'object') return { kind: 'error' };
  const o = v as Record<string, unknown>;
  switch (o.kind) {
    case 'synced':
      if (!Array.isArray(o.lines)) return { kind: 'error' };
      return { kind: 'synced', lines: parseLines(o.lines), ...(Array.isArray(o.native) ? { native: parseLines(o.native) } : {}) };
    case 'plain':
      return typeof o.text === 'string' ? { kind: 'plain', text: o.text, ...(typeof o.native === 'string' ? { native: o.native } : {}) } : { kind: 'error' };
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
