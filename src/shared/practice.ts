/** Slowing a song down and looping part of it: the sums, with no page in sight. */

export interface Loop {
  /** Seconds. Null until marked. */
  a: number | null;
  b: number | null;
}

export const NO_LOOP: Readonly<Loop> = { a: null, b: null };

/** Anything shorter is a double press, not a section. */
const MIN_LOOP = 1;

/** One key does it all: the first press marks the start, the second the end, the third lets go. */
export function markLoop(loop: Loop, t: number): Loop {
  if (loop.a !== null && loop.b !== null) return { ...NO_LOOP };
  if (loop.a === null || t - loop.a < MIN_LOOP) return { a: t, b: null };
  return { a: loop.a, b: t };
}

/**
 * Seconds of music until playback should jump back to the start, or null when it shouldn't.
 * Seeking past the end steps out of the loop rather than fighting you.
 */
export function untilJump(loop: Loop, t: number): number | null {
  if (loop.a === null || loop.b === null) return null;
  if (t < loop.a - 0.5 || t > loop.b + 0.75) return null;
  return Math.max(0, loop.b - t);
}

export const SPEEDS: readonly number[] = [0.5, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];

/** The next speed up or down from `rate`, wherever it is now. */
export function stepSpeed(rate: number, dir: 1 | -1): number {
  const next = dir > 0 ? SPEEDS.find((s) => s > rate + 0.001) : SPEEDS.filter((s) => s < rate - 0.001).at(-1);
  return next ?? (dir > 0 ? SPEEDS[SPEEDS.length - 1] : SPEEDS[0]);
}

export function parseSpeed(v: unknown): number | null {
  return SPEEDS.includes(v as number) ? (v as number) : null;
}

/** "1×", "1.25×". */
export const formatSpeed = (rate: number): string => `${+rate.toFixed(2)}×`;
