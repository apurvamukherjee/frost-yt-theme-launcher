import { turned, type Reading } from '../shared/clock.ts';

/**
 * Animations laid out along the song and held to it. They're made once, stopped, in seconds from wherever the timeline
 * starts; following the song then only means putting them where it is. A jump, a pause or a new speed lands everything
 * exactly where it belongs, and in between the browser runs it all without this script.
 */
export class Timeline {
  private moves: Animation[] = [];
  private placed: Reading | null = null;

  get empty(): boolean {
    return this.moves.length === 0;
  }

  add(el: Element, frames: PropertyIndexedKeyframes | Keyframe[], at: number, ms: number, easing = 'linear', pseudoElement?: string): void {
    const a = el.animate(frames, { delay: at * 1000, duration: Math.max(1, ms), easing, fill: 'both', pseudoElement });
    a.pause();
    this.moves.push(a);
  }

  /** `here.t` counts from the timeline's own start. True when everything had to be moved. */
  follow(here: Reading): boolean {
    if (this.placed && !turned(this.placed, here)) return false;
    this.placed = here;
    for (const a of this.moves) {
      if (here.running) {
        // The mini player's window has a clock of its own.
        const own = ((a.effect as KeyframeEffect).target?.ownerDocument.defaultView ?? window).performance.now();
        a.playbackRate = here.rate;
        a.startTime = own - (performance.now() - here.at) - (here.t * 1000) / here.rate;
      } else {
        a.pause();
        a.currentTime = here.t * 1000;
      }
    }
    return true;
  }

  clear(): void {
    for (const a of this.moves) a.cancel();
    this.moves = [];
    this.placed = null;
  }
}
