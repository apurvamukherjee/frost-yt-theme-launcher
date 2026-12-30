/** Verglas Replay: listening history kept only in this browser, and the sums the Replay page shows. */

export const PLAYS_KEY = 'frost:plays';

export interface Play {
  /** When the play counted, epoch ms. */
  t: number;
  title: string;
  artist: string;
  art: string | null;
  /** Seconds actually listened. */
  s: number;
  /** YouTube's id for the song, to play it again. Plays from before 3.0 have none. */
  v?: string;
}

const DAY = 86_400_000;
/** History older than this is dropped, so storage stays small. */
export const KEEP_DAYS = 400;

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
  ).map((p) => ({ t: p.t, title: p.title, artist: p.artist, art: typeof p.art === 'string' ? p.art : null, s: p.s, ...(typeof p.v === 'string' && { v: p.v }) }));
}

export interface Ranked {
  title: string;
  artist: string;
  art: string | null;
  plays: number;
  v?: string;
}

export interface Summary {
  plays: number;
  minutes: number;
  /** Days in a row, ending today or yesterday, with at least one play. */
  streak: number;
  topSongs: Ranked[];
  topArtists: { artist: string; plays: number; minutes: number }[];
}

/** The listener's own midnight, `ahead` days from the day `t` falls on. Goes by the calendar, so clock changes don't shift it. */
const midnight = (t: number, ahead = 0) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + ahead).getTime();
};

/** Local calendar day, as a number, so streaks follow the listener's own midnight. */
const dayOf = (t: number) => Math.round(midnight(t) / DAY);

export function summarize(all: readonly Play[], days: number, now: number, top = 5): Summary {
  const plays = all.filter((p) => p.t > now - days * DAY && p.t <= now);
  const songs = new Map<string, Ranked>();
  const artists = new Map<string, { artist: string; plays: number; minutes: number }>();
  for (const p of plays) {
    const sk = `${p.title}\u0000${p.artist}`.toLowerCase();
    const song = songs.get(sk) ?? { title: p.title, artist: p.artist, art: p.art, plays: 0 };
    song.plays++;
    song.art ??= p.art;
    if (p.v) song.v = p.v;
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

/** Listening in one stretch of days, for a chart. */
export interface Bucket {
  /** Local midnight the stretch starts on, epoch ms. */
  from: number;
  /** Days it covers. */
  days: number;
  minutes: number;
}

const minutesOf = (plays: readonly Play[]) => Math.round(plays.reduce((s, p) => s + p.s, 0) / 60);

/** Minutes per day, or per week once there are too many days to draw. Quiet days are there too, at zero. */
export function overTime(all: readonly Play[], days: number, now: number): Bucket[] {
  const past = all.filter((p) => p.t <= now);
  const first = past.reduce((m, p) => Math.min(m, p.t), now);
  // "All time" starts at the first song, not a year of empty days before it.
  const span = Math.min(days, dayOf(now) - dayOf(first) + 1);
  const shown = days > 60 ? Math.max(7, span) : days;
  const size = shown > 45 ? 7 : 1;
  const count = Math.ceil(shown / size);
  return Array.from({ length: count }, (_, i) => {
    const from = midnight(now, 1 - (count - i) * size);
    const to = midnight(now, 1 - (count - i - 1) * size);
    return { from, days: size, minutes: minutesOf(past.filter((p) => p.t >= from && p.t < to)) };
  });
}

/** Minutes by hour of the day, midnight first. */
export function byHour(all: readonly Play[], days: number, now: number): number[] {
  const hours = Array.from({ length: 24 }, (): Play[] => []);
  for (const p of all) if (p.t > now - days * DAY && p.t <= now) hours[new Date(p.t).getHours()].push(p);
  return hours.map(minutesOf);
}

/** Minutes compared with the same number of days before, or null when Verglas wasn't recording for all of them. */
export function change(all: readonly Play[], days: number, now: number): number | null {
  const start = now - days * DAY;
  if (!all.some((p) => p.t <= start - days * DAY)) return null;
  const within = (from: number, to: number) => minutesOf(all.filter((p) => p.t > from && p.t <= to));
  return within(start, now) - within(start - days * DAY, start);
}

/** Two histories as one, in time order, without counting a play twice. */
export function mergePlays(a: readonly Play[], b: readonly Play[]): Play[] {
  const seen = new Map<string, Play>();
  for (const p of [...a, ...b]) seen.set(`${p.t}\u0000${p.title}`, p);
  return [...seen.values()].sort((x, y) => x.t - y.t);
}
