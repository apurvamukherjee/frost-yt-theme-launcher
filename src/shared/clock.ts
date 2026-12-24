/** One look at the player: where the song is, and whether and how fast it's moving. */
export interface Reading {
  /** Seconds into the song. */
  t: number;
  /** Milliseconds, on the page's own clock, when this was read. */
  at: number;
  /** 1 is normal speed. */
  rate: number;
  /** False when paused, and also while the player waits for data or finds its place after a jump. */
  running: boolean;
}

/** Where a reading says the song will be by `now`. */
export const expected = (r: Reading, now: number): number => (r.running ? r.t + ((now - r.at) / 1000) * r.rate : r.t);

/** Seconds the song may be from where it was expected before anything drawn is moved to match: about a frame. */
const SLIP = 0.02;

/** True when the song is no longer doing what the last reading said: it jumped, stalled, stopped, started or changed speed. */
export const turned = (last: Reading, now: Reading): boolean => last.running !== now.running || last.rate !== now.rate || Math.abs(expected(last, now.at) - now.t) > SLIP;
