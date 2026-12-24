import { formatTime } from '../shared/art.ts';
import { formatSpeed, markLoop, NO_LOOP, untilJump, type Loop } from '../shared/practice.ts';
import { h, icon, ICONS } from './dom.ts';
import { isAd, media, seek, songLength } from './track.ts';

/**
 * Playback speed and a looping section. Both work through the video element's own position and rate,
 * never through Web Audio, and at normal speed with no loop Frost leaves the element alone.
 */
export class Practice {
  loop: Loop = { ...NO_LOOP };
  speed = 1;
  /** Shows the section on the dock's progress line. */
  readonly marks = h('div', { class: 'frost-loop-marks', 'aria-hidden': 'true', hidden: true }, h('i'));
  readonly loopChip = h('button', { class: 'frost-chip', type: 'button', hidden: true });
  readonly speedChip = h('button', { class: 'frost-chip', type: 'button', hidden: true });
  private song = '';
  private timer = 0;

  constructor(private readonly onChange: () => void) {
    document.addEventListener('timeupdate', () => this.tick(), true);
    // YouTube Music sets the rate back to normal as each song loads.
    for (const e of ['ratechange', 'loadeddata', 'playing']) document.addEventListener(e, () => this.holdSpeed(), true);
    this.loopChip.addEventListener('click', (e) => {
      e.stopPropagation();
      this.clearLoop();
    });
    this.speedChip.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setSpeed(1);
    });
  }

  setSpeed(rate: number): void {
    this.speed = rate;
    const m = media();
    if (m && !isAd()) m.playbackRate = rate;
    this.render();
  }

  /** Mark the start, then the end, then let go. */
  mark(): void {
    const m = media();
    if (!m) return;
    const next = markLoop(this.loop, m.currentTime);
    // A section that ran right to the end would let the next song start before it could jump back.
    if (next.b !== null && next.a !== null) next.b = Math.max(next.a + 0.5, Math.min(next.b, (songLength() || Infinity) - 0.5));
    this.loop = next;
    if (next.b !== null && next.a !== null) seek(next.a);
    this.render();
  }

  clearLoop(): void {
    this.loop = { ...NO_LOOP };
    this.render();
  }

  setTrack(song: string): void {
    if (song === this.song) return;
    this.song = song;
    if (this.loop.a !== null) this.clearLoop();
  }

  private holdSpeed(): void {
    const m = media();
    if (m && this.speed !== 1 && !isAd() && m.playbackRate !== this.speed) m.playbackRate = this.speed;
  }

  private tick(): void {
    const m = media();
    if (!m || m.paused) return;
    const left = untilJump(this.loop, m.currentTime);
    if (left === null || this.timer) return;
    // timeupdate comes about four times a second; the last stretch is timed, so the jump lands on the mark.
    const ms = (left / (m.playbackRate || 1)) * 1000;
    if (ms > 350) return;
    this.timer = window.setTimeout(() => {
      this.timer = 0;
      const { a } = this.loop;
      if (a !== null && !m.paused && untilJump(this.loop, m.currentTime) !== null) seek(a);
    }, ms);
  }

  private render(): void {
    const { a, b } = this.loop;
    const d = songLength();
    this.loopChip.hidden = a === null;
    if (a !== null) {
      const span = `${formatTime(a)}–${b === null ? '…' : formatTime(b)}`;
      this.loopChip.replaceChildren(icon(ICONS.loop), h('span', {}, span));
      this.loopChip.title = b === null ? 'Mark the end of the section, or click to cancel' : 'Click to stop repeating';
      this.loopChip.setAttribute('aria-label', b === null ? `Section starts at ${formatTime(a)}. Cancel` : `Repeating ${span}. Stop repeating`);
    }
    this.marks.hidden = a === null || !d;
    if (a !== null && d) {
      this.marks.style.setProperty('--from', String(a / d));
      this.marks.style.setProperty('--to', String((b ?? a) / d));
      this.marks.classList.toggle('is-open', b === null);
    }
    this.speedChip.hidden = this.speed === 1;
    if (this.speed !== 1) {
      this.speedChip.replaceChildren(icon(ICONS.speed), h('span', {}, formatSpeed(this.speed)));
      this.speedChip.title = 'Click for normal speed';
      this.speedChip.setAttribute('aria-label', `Playing at ${formatSpeed(this.speed)}. Back to normal speed`);
    }
    this.onChange();
  }
}
