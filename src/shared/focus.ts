/** A stretch of work, and the break after it. The page starts one; the worker's alarm ends it, whatever tabs are open. */
export const FOCUS_KEY = 'verglas:focus';
export const FOCUS_LOG_KEY = 'verglas:focus-log';
export const FOCUS_ALARM = 'verglas:focus';
/** The sleep timer's own lengths, because it's what fades the music out at the end. */
export const FOCUS_MINUTES = [15, 30, 45, 60] as const;
export type FocusMinutes = (typeof FOCUS_MINUTES)[number];
export const BREAK_MINUTES = 5;

export type FocusState = { mode: 'off' } | { mode: 'focus'; endsAt: number; minutes: FocusMinutes } | { mode: 'break'; endsAt: number };

export function parseFocus(v: unknown): FocusState {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  if (typeof o.endsAt !== 'number') return { mode: 'off' };
  if (o.mode === 'break') return { mode: 'break', endsAt: o.endsAt };
  const minutes = FOCUS_MINUTES.find((m) => m === o.minutes);
  return o.mode === 'focus' && minutes ? { mode: 'focus', endsAt: o.endsAt, minutes } : { mode: 'off' };
}

/** What follows a stretch that has run out: work, then a break, then nothing. The break is timed from when it's noticed. */
export const after = (s: FocusState, now: number): FocusState => (s.mode === 'focus' ? { mode: 'break', endsAt: now + BREAK_MINUTES * 60_000 } : { mode: 'off' });

/** "24:07" */
export function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
