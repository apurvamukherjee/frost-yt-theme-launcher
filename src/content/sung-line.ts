import type { Reading } from '../shared/clock.ts';
import type { Phrase, Unit } from '../shared/phrase.ts';
import { spring } from '../shared/spring.ts';
import { h } from './dom.ts';
import { Timeline } from './timeline.ts';

/** How visible a word is before it's sung. The sweep in motion.css fades to the same value. */
const UNLIT = 0.34;
const HOP = spring(260, 17);
const RISE = spring(210, 21);

/** True when movement should stay out of the way: the system asks for less of it, or Frost's own Motion is off. */
export const calm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches || !document.documentElement.classList.contains('frost-motion');

/** Scripts whose letters stand alone, so a word can be moved letter by letter without breaking it. */
const LOOSE = /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Common}\p{Script=Inherited}]+$/u;

/** One line of lyrics that moves with the song: its whole performance is laid out on a timeline that starts when it takes over. */
export class SungLine {
  readonly el: HTMLElement;
  private readonly words: HTMLElement[];
  private readonly time = new Timeline();

  /** `arriving` lines appear out of nothing; the others are already on screen, dimmed, before their turn. */
  constructor(
    readonly phrase: Phrase,
    private readonly arriving = false,
  ) {
    this.words = phrase.units.map(word);
    this.el = h('span', { class: `frost-sung${phrase.timed ? ' is-timed' : ''}`, dir: 'auto' });
    if (!phrase.text) this.el.append(h('span', { class: 'frost-dots', hidden: !Number.isFinite(phrase.length) }, h('i'), h('i'), h('i')));
    phrase.units.forEach((u, i) => {
      this.el.append(this.words[i]);
      if (u.text.endsWith(' ')) this.el.append(' ');
    });
  }

  /** Get ready to be sung. The line has to be on the page by now. */
  perform(): void {
    this.rest();
    const still = calm();
    this.el.classList.add('is-singing');
    if (!this.phrase.text) return this.countDown(still);
    this.phrase.units.forEach((u, i) => {
      if (this.phrase.timed) this.sing(this.words[i], u, still);
      else this.bloom(this.words[i], u, still);
    });
    if (this.phrase.timed && this.arriving) this.time.add(this.el, { opacity: [0, 1], translate: still ? ['0 0', '0 0'] : ['0 0.5em', '0 0'] }, 0, RISE.ms, RISE.easing);
    if (!still) this.shine();
  }

  /** Put every word where it belongs at this moment of the song, moving on from there if the song is. True when it had to move them. */
  follow(song: Reading): boolean {
    return this.time.follow({ ...song, t: song.t - this.phrase.cue });
  }

  /** Its turn is over, or hasn't come. */
  rest(): void {
    const raised = this.phrase.timed && !this.time.empty && !calm();
    this.time.clear();
    this.el.classList.remove('is-singing');
    // Words that rose as they were sung come back down together.
    if (raised) for (const w of this.words) w.animate({ translate: [LIFT, '0 0'] }, { duration: 420, easing: 'ease-out' });
  }

  /** A word in a line that only has a start: it lights in a wave that belongs to the line, not to the word. */
  private bloom(el: HTMLElement, u: Unit, still: boolean): void {
    if (still) return this.time.add(el, { opacity: [this.arriving ? 0 : UNLIT, 1] }, 0, 240);
    if (this.arriving) {
      this.time.add(el, { opacity: [0, 1] }, u.at, u.len * 700, 'ease-out');
      this.time.add(el, { translate: ['0 0.55em', '0 0'], scale: ['0.94', '1'] }, u.at, RISE.ms, RISE.easing);
      return;
    }
    this.time.add(el, { opacity: [UNLIT, 1] }, u.at, u.len * 1000, 'cubic-bezier(0.3, 0, 0.2, 1)');
    const up = u.len * 380;
    const ms = up + HOP.ms;
    this.time.add(el, [{ translate: '0 0', easing: 'cubic-bezier(0.3, 0, 0.4, 1)' }, { translate: '0 -0.13em', offset: up / ms, easing: HOP.easing }, { translate: '0 0' }], u.at, ms);
  }

  /** A word with a time of its own: light runs through it as it's sung, and it rises with the voice. */
  private sing(el: HTMLElement, u: Unit, still: boolean): void {
    const ms = u.len * 1000;
    const place = (share: number) => `${((1 - share) * 100).toFixed(2)}% 0`;
    const sweep: Keyframe[] = (u.steps ?? [{ at: u.at, share: 0 }, { at: u.at + u.len, share: 1 }]).map((s) => {
      const at = place(s.share);
      return { offset: Math.min(1, Math.max(0, (s.at - u.at) / u.len)), maskPosition: at, webkitMaskPosition: at };
    });
    this.time.add(el, sweep, u.at, ms);
    if (still) return;
    this.time.add(el, { translate: ['0 0', LIFT] }, u.at, Math.max(ms, 380), 'cubic-bezier(0.3, 0, 0.2, 1)');
    if (!u.hold) return;
    // A held word swells while the voice is on it, letter after letter, with a glow around it.
    const grow = 1 + 0.13 * u.hold;
    const letters = el.children.length ? [...el.children] : [el];
    const each = ms * (letters.length > 1 ? 0.7 : 1);
    letters.forEach((l, i) => {
      const at = u.at + ((ms - each) * i) / Math.max(1, letters.length - 1) / 1000;
      this.time.add(l, { scale: ['1', String(grow), '1'], ...(l === el ? {} : { translate: ['0 0', `0 ${-0.07 * u.hold}em`, '0 0'] }) }, at, each, 'ease-in-out');
    });
    this.time.add(el, { opacity: [0, 0.35 + 0.55 * u.hold, 0] }, u.at, ms, 'ease-in-out', '::after');
  }

  /** The light behind the line, and the slow swell of one that's held. */
  private shine(): void {
    const { length, swell } = this.phrase;
    if (!Number.isFinite(length)) return this.time.add(this.el, { opacity: [0, 1] }, 0, 700, 'ease-out', '::before');
    const ms = length * 1000;
    const rise = Math.min(0.3, 450 / ms);
    const fall = Math.max(0.6, 1 - 500 / ms);
    this.time.add(this.el, [{ opacity: 0 }, { opacity: 1, offset: rise }, { opacity: 0.75, offset: fall }, { opacity: 0 }], 0, ms, 'linear', '::before');
    if (swell > 0.05) this.time.add(this.el, { scale: ['1', String(1 + 0.07 * swell), '1'] }, 0, ms, 'cubic-bezier(0.4, 0, 0.3, 1)');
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

const LIFT = '0 -0.07em';

function word(u: Unit): HTMLElement {
  const text = u.text.trimEnd();
  const loose = u.hold > 0 && LOOSE.test(text);
  return h('span', { class: `frost-w${u.aside ? ' is-aside' : ''}`, 'data-text': u.hold ? text : undefined }, ...(loose ? [...text].map((c) => h('i', {}, c)) : [text]));
}
