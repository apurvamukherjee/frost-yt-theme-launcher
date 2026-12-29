import { isPlaying, media } from '../track.ts';
import { FFT_SIZE } from './ear.ts';

export interface Tap {
  ctx: AudioContext;
  analyser: AnalyserNode;
  el: HTMLMediaElement;
}

/**
 * Taps YouTube Music's audio. Web Audio can't hand a media element back once it
 * has taken it, so this happens only after a visual is turned on and shown, and
 * the graph stays connected (to the speakers) for the page's life.
 */
let tap: Tap | null = null;
let opening: Promise<Tap | null> | null = null;
let refused: HTMLMediaElement | null = null;

function connect(ctx: AudioContext, analyser: AnalyserNode, el: HTMLMediaElement): void {
  const source = ctx.createMediaElementSource(el);
  source.connect(analyser);
  source.connect(ctx.destination);
}

async function open(): Promise<Tap | null> {
  const el = media();
  if (!el || el === refused) return null;
  if (tap?.el === el) return tap;
  // Cross-origin media would come out of the graph as silence. YouTube Music plays through MediaSource (blob:).
  if (!el.currentSrc.startsWith('blob:')) return null;
  if (!navigator.userActivation.hasBeenActive) return null;
  const ctx = tap?.ctx ?? new AudioContext();
  await ctx.resume();
  // A suspended context would mute the music the moment the element is connected.
  if (ctx.state !== 'running') {
    if (!tap) await ctx.close();
    return null;
  }
  const analyser = tap?.analyser ?? ctx.createAnalyser();
  analyser.fftSize = FFT_SIZE;
  // The ear does its own smoothing; the analyser's would smear the kicks together.
  analyser.smoothingTimeConstant = 0;
  try {
    connect(ctx, analyser, el);
  } catch (err: unknown) {
    // Only one Web Audio graph may own an element, and another extension got here first.
    refused = el;
    if (!tap) await ctx.close();
    throw err;
  }
  if (!tap) {
    ctx.addEventListener('statechange', () => {
      if (ctx.state === 'suspended' && isPlaying()) void ctx.resume();
    });
  }
  tap = { ctx, analyser, el };
  return tap;
}

/** The tap on whatever is playing, or null while it can't be opened. Safe to call often. */
export function openTap(): Promise<Tap | null> {
  opening ??= open().finally(() => {
    opening = null;
  });
  return opening;
}
