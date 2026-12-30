import type { Reading } from '../shared/clock.ts';
import type { Phrase, Unit } from '../shared/phrase.ts';
import { spring } from '../shared/spring.ts';
import { h } from './dom.ts';
import { Timeline } from './timeline.ts';

const ARRIVE = spring(210, 21);
/** How much a word grows as it's sung, and how much more if it's held for long. */
const ZOOM = 0.025;
const HELD = 0.02;
/** A quick word grows and glows for this many seconds all the same, so it never pops, and a held one has done its growing by the second. */
const RISE = [0.4, 1.4] as const;
/** Then both leave, slowly. */
const FADE = 1.4;
/** What's left of them when the line's turn is over goes faster. */
const BACK = { duration: 620, easing: 'ease-out' };
/** Room around a word for its glow, in em, as in motion.css. */
const ROOM = 0.6;
/** The size of a line whose place isn't showing. */
const HIDDEN = '0 0';

/** True when movement should stay out of the way: the system asks for less of it, or Verglas's own Motion is off. */
export const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches || !document.documentElement.classList.contains('verglas-motion');

/** One line of lyrics that moves with the song: its whole performance is laid out on a timeline that starts when it takes over. */
export class SungLine {
  readonly el: HTMLElement;
  private readonly words: HTMLElement[];
  private readonly time = new Timeline();
  private here: Reading | null = null;
  private watch: ResizeObserver | null = null;
  private size = '';

  /** `arriving` lines appear out of nothing; the others are already on screen, dimmed, before their turn. */
  constructor(
    readonly phrase: Phrase,
    private readonly arriving = false,
  ) {
    this.words = phrase.units.map(word);
    this.el = h('span', { class: 'verglas-sung', dir: 'auto' });
    if (!phrase.text) this.el.append(h('span', { class: 'verglas-dots', hidden: !Number.isFinite(phrase.length) }, h('i'), h('i'), h('i')));
    phrase.units.forEach((u, i) => {
      this.el.append(this.words[i]);
      if (u.text.endsWith(' ')) this.el.append(' ');
    });
  }

  /** Get ready to be sung. The line has to be on the page by now. */
  perform(): void {
    this.rest();
    this.size = this.measure();
    this.layOut();
    // While its place is hidden the browser drops what it's told about the glow, so that's done again once it has a size. Its own
    // window does the watching, since the mini player's goes on drawing while the page behind it doesn't.
    this.watch = new (this.el.ownerDocument.defaultView ?? window).ResizeObserver(() => {
      const before = this.size;
      this.size = this.measure();
      if (this.size === before || this.size === HIDDEN) return;
      this.time.clear();
      this.layOut();
      if (this.here) this.follow(this.here);
    });
    this.watch.observe(this.el);
  }

  private measure(): string {
    return `${this.el.offsetWidth} ${this.el.offsetHeight}`;
  }

  private layOut(): void {
    const still = calm();
    this.el.classList.add('is-singing');
    if (!this.phrase.text) return this.countDown(still);
    const rtl = getComputedStyle(this.el).direction === 'rtl';
    this.el.classList.toggle('is-rtl', rtl);
    this.phrase.units.forEach((u, i) => this.sing(this.words[i], u, rtl, still));
    if (this.arriving) this.time.add(this.el, still ? { opacity: [0, 1] } : { opacity: [0, 1], translate: ['0 0.5em', '0 0'] }, 0, ARRIVE.ms, ARRIVE.easing);
  }

  /** Put every word where it belongs at this moment of the song, moving on from there if the song is. True when it had to move them. */
  follow(song: Reading): boolean {
    this.here = song;
    return this.time.follow({ ...song, t: song.t - this.phrase.cue });
  }

  /** Its turn is over, or hasn't come. */
  rest(): void {
    // Whatever is still glowing eases out from where it has got to.
    const glowing = this.time.empty || calm() ? [] : this.words.map((el) => ({ el, scale: getComputedStyle(el).scale, glow: getComputedStyle(el, '::after').opacity })).filter((w) => w.glow !== '0');
    this.time.clear();
    this.watch?.disconnect();
    this.here = null;
    this.el.classList.remove('is-singing');
    for (const { el, scale, glow } of glowing) {
      el.animate({ scale: [scale, '1'] }, BACK);
      el.animate({ opacity: [glow, '0'] }, { ...BACK, pseudoElement: '::after' });
    }
  }

  /**
   * Light runs through a word letter by letter, for as long as the word takes, and uncovers its glow on the way. While it's sung
   * the word swells a little where it stands; nothing around it moves.
   */
  private sing(el: HTMLElement, u: Unit, rtl: boolean, still: boolean): void {
    // The strip in motion.css, placed so that its edge meets the first letter as the word starts and leaves the last as it ends.
    const place = (share: number): string => {
      const s = rtl ? 1 - share : share;
      return `calc(${((1 - s) * 100).toFixed(2)}% + ${((1 - 2 * s) * ROOM).toFixed(3)}em) 0`;
    };
    const steps = u.steps ?? [{ at: u.at, share: 0 }, { at: u.at + u.len, share: 1 }];
    const light: Keyframe[] = steps.map((s, i) => {
      const at = place(s.share);
      // The last must be at 1 exactly. If rounding leaves it a crumb short, the browser puts the word back in the dark once it's sung.
      return { offset: i < steps.length - 1 ? Math.min(1, (s.at - u.at) / u.len) : 1, maskPosition: at, webkitMaskPosition: at };
    });
    this.time.add(el, light, u.at, u.len * 1000);
    if (still) return;
    this.time.add(el, light, u.at, u.len * 1000, 'linear', '::after');
    const rise = Math.min(Math.max(u.len, RISE[0]), RISE[1]);
    const stay = Math.max(u.len, rise);
    const all = stay + FADE;
    const swell = (off: Keyframe, on: Keyframe): Keyframe[] => [
      { ...off, offset: 0, easing: 'ease-in-out' },
      { ...on, offset: rise / all },
      { ...on, offset: stay / all, easing: 'ease-in-out' },
      { ...off, offset: 1 },
    ];
    this.time.add(el, swell({ opacity: 0 }, { opacity: 1 }), u.at, all * 1000, 'linear', '::after');
    this.time.add(el, swell({ scale: 1 }, { scale: 1 + ZOOM + HELD * u.hold }), u.at, all * 1000);
  }

  /** Three dots that fill as a break runs down, breathe while they wait, and gather themselves just before the singing. */
  private countDown(still: boolean): void {
    const { length } = this.phrase;
    if (!Number.isFinite(length)) return;
    const dots = this.el.firstElementChild!;
    const last = Math.min(0.9, length * 0.25);
    const third = (length - last) / 3;
    [...dots.children].forEach((d, i) => this.time.add(d, { opacity: [0.28, 1] }, i * third, third * 1000));
    if (still) return;
    const ms = length * 1000;
    const wait = (length - last) / length;
    const breaths = Math.max(1, Math.round((length - last) / 2.4));
    const frames: Keyframe[] = [];
    for (let i = 0; i <= breaths * 2; i++) frames.push({ offset: (wait * i) / (breaths * 2), scale: i % 2 ? '1.14' : '1', opacity: 1, easing: 'ease-in-out' });
    frames.push({ offset: wait + (1 - wait) * 0.45, scale: '1.32', opacity: 1, easing: 'ease-in' }, { offset: 1, scale: '0.5', opacity: 0 });
    this.time.add(dots, frames, 0, ms);
  }
}

function word(u: Unit): HTMLElement {
  const text = u.text.trimEnd();
  return h('span', { class: `verglas-w${u.aside ? ' is-aside' : ''}`, 'data-text': text }, text);
}
