import { formatTime } from '../shared/art.ts';
import type { Loop } from '../shared/practice.ts';
import { spring } from '../shared/spring.ts';
import { onSong, readSong } from './clock.ts';
import { h } from './dom.ts';
import { calm } from './sung-line.ts';
import { Timeline } from './timeline.ts';
import { seek, songLength } from './track.ts';

const CATCH_UP = spring(170, 24);
/** Seconds: a bigger change than this is a jump, and the line runs to it rather than appearing there. */
const JUMP = 1.5;

/**
 * The song as a line you can hold. It fills smoothly rather than four times a second, swells under the pointer, and
 * shows the time and the words at any point before you go there.
 */
export class SeekBar {
  readonly el: HTMLElement;
  private readonly now = h('span', { class: 'verglas-time' }, '0:00');
  private readonly total = h('span', { class: 'verglas-time' }, '0:00');
  private readonly input = h('input', { class: 'verglas-seek-input', type: 'range', min: 0, max: 1, step: 'any', value: 0, 'aria-label': 'Seek' });
  private readonly fill = h('i', { class: 'verglas-seek-fill' });
  private readonly run = h('span', { class: 'verglas-seek-run' }, this.fill);
  private readonly section = h('span', { class: 'verglas-seek-section', 'aria-hidden': 'true', hidden: true }, h('b', {}, 'A'), h('b', {}, 'B'));
  private readonly tip = h('span', { class: 'verglas-seek-tip', 'aria-hidden': 'true', hidden: true }, h('b'), h('span'));
  private readonly time = new Timeline();
  private length = 0;
  private at = 0;
  private on = false;
  private holding = false;

  /** `wordsAt` gives the lyric at a number of seconds, or ''. */
  constructor(private readonly wordsAt: (seconds: number) => string) {
    const bar = h('span', { class: 'verglas-seek-bar' }, h('span', { class: 'verglas-seek-rail' }, this.run), this.section, this.input, this.tip);
    this.el = h('div', { class: 'verglas-seek' }, this.now, bar, this.total);
    this.input.addEventListener('input', () => {
      const from = this.at;
      const first = !this.holding;
      this.holding = true;
      this.paint(Number(this.input.value) * this.length);
      if (first) this.catchUp(from);
    });
    this.input.addEventListener('change', () => {
      this.holding = false;
      seek(Number(this.input.value) * this.length);
      this.follow();
      // Let go off the end of the bar: nothing is being pointed at any more.
      if (!bar.matches(':hover')) this.tip.hidden = true;
    });
    bar.addEventListener('pointermove', (e) => this.look(e), { passive: true });
    bar.addEventListener('pointerleave', () => {
      if (!this.holding) this.tip.hidden = true;
    });
    onSong(() => this.follow());
  }

  get isHeld(): boolean {
    return this.holding;
  }

  owns(t: EventTarget | null): boolean {
    return t === this.input;
  }

  /** Nothing runs while the bar is out of sight. */
  setOn(on: boolean): void {
    this.on = on;
    if (on) this.follow();
    else {
      this.time.clear();
      this.length = 0;
    }
  }

  setSection({ a, b }: Loop): void {
    const d = songLength();
    this.section.hidden = a === null || !d;
    if (a === null || !d) return;
    this.section.classList.toggle('is-open', b === null);
    this.section.style.left = `${(a / d) * 100}%`;
    this.section.style.width = `${(((b ?? a) - a) / d) * 100}%`;
  }

  follow(): void {
    if (!this.on || this.holding) return;
    const song = readSong();
    const length = songLength();
    const before = this.at;
    if (length !== this.length || this.time.empty) {
      this.time.clear();
      this.length = length;
      this.input.disabled = !length;
      say(this.total, formatTime(length));
      if (length) this.time.add(this.fill, { translate: ['-100% 0', '0 0'] }, 0, length * 1000);
    }
    if (!length) return this.paint(0);
    this.time.follow(song);
    this.paint(song.t);
    this.catchUp(before);
  }

  /** The line is already right; this only draws it running there from `from`. */
  private catchUp(from: number): void {
    const by = from - this.at;
    if (Math.abs(by) < JUMP || !this.length || calm()) return;
    this.run.animate({ translate: [`${Math.max(-100, Math.min(100, (by / this.length) * 100))}% 0`, '0 0'] }, { duration: CATCH_UP.ms, easing: CATCH_UP.easing });
  }

  private paint(t: number): void {
    this.at = t;
    say(this.now, formatTime(t));
    const share = this.length ? Math.min(1, t / this.length) : 0;
    if (this.holding) this.time.follow({ t, at: performance.now(), rate: 1, running: false });
    else this.input.value = String(share);
    this.input.setAttribute('aria-valuetext', `${formatTime(t)} of ${formatTime(this.length)}`);
  }

  private look(e: PointerEvent): void {
    const r = this.input.getBoundingClientRect();
    if (!this.length || !r.width) return;
    const share = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const t = share * this.length;
    const [time, words] = this.tip.children;
    say(time, formatTime(t));
    say(words, this.wordsAt(t));
    this.tip.hidden = false;
    // Kept inside the ends of the bar, with its point still on the pointer.
    const half = this.tip.offsetWidth / 2;
    const x = share * r.width;
    this.tip.style.left = `${Math.min(r.width - half, Math.max(half, x))}px`;
    this.tip.style.setProperty('--point', `${x}px`);
  }
}

function say(el: Element, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}
