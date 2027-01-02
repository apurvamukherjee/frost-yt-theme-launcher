import { h } from './dom.ts';
import { roll } from './glyphs.ts';
import { setVolume, toggleMute, volume } from './track.ts';

/** How long the fader stays up after a key moved it. */
const SHOW_MS = 1600;
/** One tick for every 5%. */
const TICKS = 21;
/** Pixels of scrolling for 1%: a notch of a mouse wheel is about 100. */
const SCROLL = 50;
/** Changes closer together than this are one movement, and the number just counts. */
const STEADY_MS = 140;

/**
 * The volume: a speaker button that mutes, and a fader that rises out of it. The fader shows what YouTube Music's own slider
 * says and moves it, so the two never disagree.
 */
export class Fader {
  readonly el: HTMLElement;
  private readonly say = h('span', { class: 'verglas-fader-say verglas-roll', 'aria-hidden': 'true' });
  private readonly input = h('input', { type: 'range', min: 0, max: 100, step: 1, value: 0, 'aria-label': 'Volume', 'aria-orientation': 'vertical' });
  private readonly body = h('span', { class: 'verglas-fader-body' }, h('i', { class: 'verglas-fader-fill' }), h('i', { class: 'verglas-fader-mark' }), this.input);
  private readonly ticks = Array.from({ length: TICKS }, () => h('i'));
  /** What's on show, 0-100; nothing yet at -1. */
  private at = -1;
  /** The level muting took away, to go back to. */
  private before: number | null = null;
  /** Where the fader's body is while it's held: it's stretched then, so it can't be measured. */
  private held: DOMRect | null = null;
  private scrolled = 0;
  private painted = -Infinity;
  private timer = 0;

  constructor(private readonly button: HTMLButtonElement) {
    const pane = h('div', { class: 'verglas-fader' }, this.say, h('div', { class: 'verglas-fader-run' }, this.body, h('span', { class: 'verglas-fader-scale', 'aria-hidden': 'true' }, ...this.ticks)));
    this.el = h('div', { class: 'verglas-volume', role: 'group', 'aria-label': 'Volume' }, button, pane);
    this.body.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      this.held = this.body.getBoundingClientRect();
      this.body.setPointerCapture(e.pointerId);
      this.el.classList.add('is-held');
      this.pull(e);
    });
    this.body.addEventListener('pointermove', (e) => this.pull(e));
    this.body.addEventListener('lostpointercapture', () => {
      this.held = null;
      this.el.classList.remove('is-held');
      this.body.style.setProperty('--pull', '0');
    });
    this.input.addEventListener('input', () => this.set(Number(this.input.value)));
    this.el.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.scrolled -= e.deltaY / SCROLL;
        const by = Math.trunc(this.scrolled);
        this.scrolled -= by;
        if (by) this.nudge(by);
      },
      { passive: false },
    );
    document.addEventListener('volumechange', () => this.follow(), true);
  }

  get isHeld(): boolean {
    return !!this.held;
  }

  owns(t: EventTarget | null): boolean {
    return t === this.input;
  }

  /** Louder from muted starts at the level it was muted at. */
  nudge(by: number): void {
    this.show();
    this.set((by > 0 ? (this.before ?? this.at) : this.at) + by);
  }

  mute(): void {
    this.show();
    if (this.at === 0 && this.before) this.set(this.before);
    else toggleMute();
  }

  /** Catch up with YouTube Music's slider, which its own keys and button move too. */
  follow(): void {
    const now = volume();
    if (now === null || now === this.at || this.held) return;
    const before = now === 0 && this.at > 0 ? this.at : null;
    if (this.at >= 0) this.show();
    this.paint(now, before);
  }

  private set(to: number): void {
    const level = Math.min(100, Math.max(0, Math.round(to)));
    if (level === this.at || this.at < 0) return;
    this.paint(level, null);
    setVolume(level);
  }

  private pull(e: PointerEvent): void {
    if (!this.held) return;
    const { bottom, height } = this.held;
    const share = (bottom - e.clientY) / height;
    this.set(share * 100);
    // Past an end it gives a little, and less the further it's pulled.
    const over = share > 1 ? share - 1 : Math.min(0, share);
    this.body.style.setProperty('--pull', ((0.07 * over) / (Math.abs(over) + 0.35)).toFixed(4));
    this.body.style.setProperty('--from', over > 0 ? '100%' : '0%');
  }

  private paint(level: number, before: number | null): void {
    const was = this.at;
    this.at = level;
    this.before = before;
    const muted = level === 0;
    this.el.style.setProperty('--at', String(level / 100));
    this.el.style.setProperty('--mark', String((before ?? 0) / 100));
    this.el.classList.toggle('is-muted', muted);
    this.el.classList.toggle('has-mark', !!before);
    this.ticks.forEach((t, i) => t.classList.toggle('is-lit', level > 0 && level >= i * 5));
    this.input.value = String(level);
    this.input.setAttribute('aria-valuetext', muted ? 'Muted' : `${level}%`);
    this.button.setAttribute('aria-pressed', String(muted));
    this.button.title = muted ? 'Unmute (M)' : 'Mute (M)';
    const words = muted ? 'Muted' : String(level);
    const now = performance.now();
    if (now - this.painted < STEADY_MS) this.say.replaceChildren(h('span', {}, words));
    else roll(this.say, words, level >= was ? 1 : -1);
    this.painted = now;
  }

  /** Up for a moment, for when a key moved it and nothing is pointing at it. */
  private show(): void {
    this.el.classList.add('is-shown');
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.el.classList.remove('is-shown'), SHOW_MS);
  }
}
