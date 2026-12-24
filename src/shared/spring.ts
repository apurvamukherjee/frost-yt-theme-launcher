/** Springs as CSS easings, so the browser can run them off the main thread like any other animation. */
export interface Spring {
  /** For `animation-timing-function` or an animate() call. */
  readonly easing: string;
  /** Milliseconds until it has settled. */
  readonly ms: number;
}

/** How far a spring let go at 0 has come toward 1 after `t` seconds. */
export function springAt(t: number, stiffness: number, damping: number): number {
  const w = Math.sqrt(stiffness);
  const z = damping / (2 * w);
  if (z >= 1) return 1 - Math.exp(-w * t) * (1 + w * t);
  const wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
}

const POINTS = 36;

/** A spring for a mass of one. Damping under twice the square root of the stiffness overshoots. */
export function spring(stiffness: number, damping: number): Spring {
  const w = Math.sqrt(stiffness);
  // The envelope is down to a third of a percent: nothing left to see.
  const seconds = 5.8 / (Math.min(1, damping / (2 * w)) * w);
  const at = Array.from({ length: POINTS - 1 }, (_, i) => Number(springAt((i / (POINTS - 1)) * seconds, stiffness, damping).toFixed(4)));
  return { easing: `linear(${[...at, 1].join(', ')})`, ms: Math.round(seconds * 1000) };
}
