import type { Reading } from '../shared/clock.ts';
import { media, songTime } from './track.ts';

/**
 * Where the song is, read from the player itself every time. Verglas never counts time on its own,
 * so there is nothing to drift: whatever it draws is worked out again from this.
 */
export function readSong(): Reading {
  const m = media();
  return {
    t: songTime(),
    at: performance.now(),
    rate: m?.playbackRate || 1,
    running: !!m && !m.paused && !m.ended && !m.seeking && m.readyState > 2,
  };
}

/** Milliseconds between looks at the player when nothing else asks for one. */
export const LOOK = 1000;
/** And after anything had to be moved: a player that has just jumped or started takes a moment to get going, which is worth a second look. */
export const LOOK_AGAIN = 120;

/** Everything a player can do that moves the song or holds it up. `timeupdate` comes about four times a second as well. */
const TURNS = ['play', 'playing', 'pause', 'seeking', 'seeked', 'ratechange', 'waiting', 'stalled', 'emptied', 'ended', 'timeupdate'];

/** Calls back whenever the song may have turned, and when the tab comes back into view. */
export function onSong(fn: () => void): void {
  for (const e of TURNS) document.addEventListener(e, fn, true);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) fn();
  });
}
