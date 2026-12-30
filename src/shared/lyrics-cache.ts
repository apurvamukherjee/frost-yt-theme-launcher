import { parseLyrics, type Lyrics } from './lyrics.ts';

/**
 * Lyrics already looked up, kept on this computer. Chrome stops an extension's worker after half a
 * minute of quiet, so anything only in its memory is looked up again for nearly every song.
 */
export const LYRICS_KEY = 'frost:lyrics-3';
/** Where they were kept before Verglas read a time for every word, and before it looked for English letters. Those would hide the better ones for months. */
export const OLD_LYRICS_KEYS = ['frost:lyrics', 'frost:lyrics-2'];

interface Entry {
  t: number;
  lyrics: Lyrics;
}
export type LyricsCache = Record<string, Entry>;

const DAY = 86_400_000;
const MAX = 200;
/** Someone may add the song to LRCLIB, so a miss is only believed for a while. */
const MISS_DAYS = 2;
const HIT_DAYS = 90;

export function parseCache(v: unknown): LyricsCache {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const out: LyricsCache = {};
  for (const [k, e] of Object.entries(v as Record<string, unknown>)) {
    const o = e as Partial<Entry> | null;
    if (!o || typeof o !== 'object' || typeof o.t !== 'number') continue;
    const lyrics = parseLyrics(o.lyrics);
    if (lyrics.kind !== 'error') out[k] = { t: o.t, lyrics };
  }
  return out;
}

export function fromCache(cache: LyricsCache, key: string, now: number): Lyrics | null {
  const e = Object.hasOwn(cache, key) ? cache[key] : undefined;
  if (!e) return null;
  const days = e.lyrics.kind === 'none' ? MISS_DAYS : HIT_DAYS;
  return now - e.t < days * DAY ? e.lyrics : null;
}

/** The cache with one more song, dropping the oldest once it's full. Errors are never kept. */
export function withLyrics(cache: LyricsCache, key: string, lyrics: Lyrics, now: number): LyricsCache {
  if (lyrics.kind === 'error') return cache;
  const all = Object.entries({ ...cache, [key]: { t: now, lyrics } });
  if (all.length > MAX) all.sort((a, b) => b[1].t - a[1].t).length = MAX;
  return Object.fromEntries(all);
}
