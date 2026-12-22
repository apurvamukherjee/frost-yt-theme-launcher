/** Frost Replay: listening history kept only in this browser, and the sums the Replay page shows. */

export const PLAYS_KEY = 'frost:plays';

export interface Play {
  /** When the play counted, epoch ms. */
  t: number;
  title: string;
  artist: string;
  art: string | null;
  /** Seconds actually listened. */
  s: number;
}

const DAY = 86_400_000;
/** History older than this is dropped, so storage stays small. */
const KEEP_DAYS = 400;

/** Last.fm's rule, which listeners already know: half the song or four minutes, and nothing under 30 s. */
export function countsAsPlay(listened: number, duration: number): boolean {
  if (duration > 0 && duration < 30) return false;
  const need = duration > 0 ? Math.min(240, duration / 2) : 240;
  return listened >= need;
}

/** One timeupdate, from the last position to `now` (seconds): what counts as listening, and whether the song started over. */
export function listenStep(last: number | null, now: number): { add: number; restart: boolean } {
  if (last === null) return { add: 0, restart: false };
  // Back to the start of the same song (repeat one): a new play.
  if (now < 3 && last - now > 10) return { add: 0, restart: true };
  const d = now - last;
  // Only time that passes while playing counts, not seeks.
  return { add: d > 0 && d < 1.5 ? d : 0, restart: false };
}

export function prune(plays: readonly Play[], now: number): Play[] {
  return plays.filter((p) => p.t >= now - KEEP_DAYS * DAY);
}

/** Accept stored history and drop anything malformed. */
export function parsePlays(v: unknown): Play[] {
  if (!Array.isArray(v)) return [];
  return v.filter(
    (p): p is Play =>
      !!p && typeof p === 'object' && typeof p.t === 'number' && typeof p.title === 'string' && typeof p.artist === 'string' && typeof p.s === 'number',
  ).map((p) => ({ t: p.t, title: p.title, artist: p.artist, art: typeof p.art === 'string' ? p.art : null, s: p.s }));
}

export interface Ranked {
  title: string;
  artist: string;
  art: string | null;
  plays: number;
}

export interface Summary {
  plays: number;
  minutes: number;
  /** Days in a row, ending today or yesterday, with at least one play. */
  streak: number;
  topSongs: Ranked[];
  topArtists: { artist: string; plays: number; minutes: number }[];
}

/** Local calendar day, as a number, so streaks follow the listener's own midnight. */
const dayOf = (t: number) => {
  const d = new Date(t);
  return Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / DAY);
};

export function summarize(all: readonly Play[], days: number, now: number, top = 5): Summary {
  const plays = all.filter((p) => p.t > now - days * DAY && p.t <= now);
  const songs = new Map<string, Ranked>();
  const artists = new Map<string, { artist: string; plays: number; minutes: number }>();
  for (const p of plays) {
    const sk = `${p.title}\u0000${p.artist}`.toLowerCase();
    const song = songs.get(sk) ?? { title: p.title, artist: p.artist, art: p.art, plays: 0 };
    song.plays++;
    song.art ??= p.art;
    songs.set(sk, song);
    const ak = p.artist.toLowerCase();
    if (!ak) continue;
    const a = artists.get(ak) ?? { artist: p.artist, plays: 0, minutes: 0 };
    a.plays++;
    a.minutes += p.s / 60;
    artists.set(ak, a);
  }
  const playedDays = new Set(all.map((p) => dayOf(p.t)));
  let day = dayOf(now);
  if (!playedDays.has(day)) day--; // A streak isn't broken until today ends without music.
  let streak = 0;
  while (playedDays.has(day - streak)) streak++;
  const byPlays = <T extends { plays: number }>(a: T, b: T) => b.plays - a.plays;
  return {
    plays: plays.length,
    minutes: Math.round(plays.reduce((m, p) => m + p.s, 0) / 60),
    streak,
    topSongs: [...songs.values()].sort(byPlays).slice(0, top),
    topArtists: [...artists.values()]
      .sort((a, b) => b.plays - a.plays || b.minutes - a.minutes)
      .slice(0, top)
      .map((a) => ({ ...a, minutes: Math.round(a.minutes) })),
  };
}
