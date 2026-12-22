/** Sleep timer maths. The page runs the timer; these stay pure so they can be tested. */

export type SleepState = { mode: 'off' } | { mode: 'timer'; endsAt: number } | { mode: 'track' };

/** Minutes, or 'track' to stop when the song playing ends. */
export type SleepChoice = 'off' | 'track' | 15 | 30 | 45 | 60;

export const SLEEP_CHOICES: readonly SleepChoice[] = ['off', 15, 30, 45, 60, 'track'];

/** The music fades out over this long before it pauses. */
export const FADE_MS = 12_000;

export function startSleep(choice: SleepChoice, now: number): SleepState {
  if (choice === 'off') return { mode: 'off' };
  if (choice === 'track') return { mode: 'track' };
  return { mode: 'timer', endsAt: now + choice * 60_000 };
}

/**
 * Milliseconds until the music should stop, or null when the timer is off.
 * `trackLeftMs` is what remains of the song playing (null if unknown).
 */
export function sleepLeft(s: SleepState, now: number, trackLeftMs: number | null): number | null {
  if (s.mode === 'off') return null;
  if (s.mode === 'timer') return Math.max(0, s.endsAt - now);
  return trackLeftMs === null ? null : Math.max(0, trackLeftMs);
}

/** Volume multiplier for the fade: 1 until the last FADE_MS, then easing down to 0. */
export function fadeFactor(leftMs: number, fadeMs = FADE_MS): number {
  if (leftMs >= fadeMs) return 1;
  if (leftMs <= 0) return 0;
  const x = leftMs / fadeMs;
  // Ears hear loudness logarithmically, so fall faster at first and settle gently.
  return x * x;
}

export function parseSleepChoice(v: unknown): SleepChoice | null {
  return (SLEEP_CHOICES as readonly unknown[]).includes(v) ? (v as SleepChoice) : null;
}

/** "23 min", "45 s" for a remaining time. */
export function formatLeft(ms: number): string {
  const s = Math.ceil(ms / 1000);
  if (s < 60) return `${s} s`;
  return `${Math.ceil(s / 60)} min`;
}
