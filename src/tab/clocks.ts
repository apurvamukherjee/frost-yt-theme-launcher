import { h } from '../content/dom.ts';
import { calm } from '../content/sung-line.ts';
import type { FaceId, Home } from '../shared/home.ts';
import { clockDigits, timeInWords } from '../shared/time-words.ts';
import { calibre } from './faces/calibre.ts';
import { plainDigits, type Face, type Wanted } from './faces/face.ts';
import { nixie } from './faces/nixie.ts';
import { orbit } from './faces/orbit.ts';
import { swarm } from './faces/swarm.ts';
import { showCover } from './kit.ts';
import type { DrawDigits, Pane } from './pane.ts';

/** Text the pane draws, melted through its glass or cast in metal. The words stay in the page, unseen, to be measured, and shown where there's no pane. */
function inGlass({ twelve, pane }: Wanted, metal: boolean): Face {
  const digits = h('span', { class: 'thaw-digits' });
  const half = h('span', { class: 'half' });
  const draw: DrawDigits = (g, blur) => {
    const [box, css] = [digits.getBoundingClientRect(), getComputedStyle(digits)];
    const size = Number.parseFloat(css.fontSize);
    g.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    g.letterSpacing = css.letterSpacing;
    // Blurred here and sharpened again in the shader, which leaves the corners round, as melting does.
    g.filter = `blur(${size * blur * g.getTransform().a}px)`;
    const m = g.measureText(digits.textContent ?? '');
    const top = box.top + scrollY;
    g.fillText(digits.textContent ?? '', box.left, top + (box.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent);
    return { left: box.left, top, right: box.right, bottom: top + box.height, size };
  };
  return {
    el: h('div', { class: 'face thaw' }, digits, half),
    tick(now) {
      const d = clockDigits(now, twelve);
      const text = `${d.hours}:${d.minutes}`;
      if (digits.textContent === text) return;
      const turning = digits.textContent !== '';
      digits.textContent = text;
      half.textContent = d.half;
      pane?.setDigits(draw, turning, metal);
    },
  };
}

/** One leaf of a station board: the old top falls, and the new bottom lands after it. */
function leaf(): { el: HTMLElement; show(text: string): void } {
  const [top, bottom, fall, land] = ['is-top', 'is-bottom', 'is-top is-moving', 'is-bottom is-moving'].map((c) => h('b', { class: c }, h('span')));
  const el = h('span', { class: 'leaf' }, top, bottom, fall, land);
  const set = (b: HTMLElement, t: string) => (b.firstElementChild!.textContent = t);
  let shown = '';
  return {
    el,
    show(text) {
      if (text === shown) return;
      const was = shown;
      shown = text;
      if (!was || calm()) return [top, bottom, fall, land].forEach((b) => set(b, text));
      set(top, text);
      set(bottom, was);
      set(fall, was);
      set(land, text);
      fall.animate({ transform: ['rotateX(0)', 'rotateX(-90deg)'], filter: ['brightness(1)', 'brightness(0.6)'] }, { duration: 200, easing: 'ease-in', fill: 'forwards' });
      land.animate({ transform: ['rotateX(90deg)', 'rotateX(0)'], filter: ['brightness(1.4)', 'brightness(1)'] }, { duration: 260, delay: 200, easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)', fill: 'both' }).onfinish = () => set(bottom, text);
    },
  };
}

function flip({ twelve }: Wanted): Face {
  const pairs = Array.from({ length: 3 }, () => [leaf(), leaf()]);
  const half = h('span', { class: 'half' });
  return {
    el: h('div', { class: 'face flip', 'aria-hidden': 'true' }, ...pairs.map((p, i) => h('span', { class: `pair${i === 2 ? ' is-seconds' : ''}` }, ...p.map((l) => l.el))), half),
    tick(now) {
      const d = clockDigits(now, twelve);
      [d.hours.padStart(2, ' '), d.minutes, String(now.getSeconds()).padStart(2, '0')].forEach((text, i) => pairs[i].forEach((l, k) => l.show(text[k] === ' ' ? '\u2007' : text[k])));
      half.textContent = d.half;
    },
  };
}

/** A record for the hour: the arm starts at its edge on the hour and reaches the label as the next one comes round. */
function groove({ twelve, cover }: Wanted): Face {
  const label = h('img', { class: 'record-label', alt: '' });
  const arm = h('i', { class: 'arm' });
  const digits = plainDigits(twelve);
  const wear = (url: string | null) => showCover(label, url);
  wear(cover);
  return {
    el: h('div', { class: 'face groove', 'aria-hidden': 'true' }, h('div', { class: 'deck' }, h('div', { class: 'record' }, label), arm), digits.el),
    wear,
    tick(now) {
      arm.style.rotate = `${(14 + ((now.getMinutes() * 60 + now.getSeconds()) / 3600) * 23).toFixed(2)}deg`;
      digits.show(now);
    },
  };
}

/** The time in words. Light runs through the letters over the five minutes that the sentence is true for. */
function words(): Face {
  const el = h('div', { class: 'face words', 'aria-hidden': 'true' });
  let said = '';
  let letters: HTMLElement[] = [];
  return {
    el,
    tick(now) {
      const text = timeInWords(now.getHours(), now.getMinutes());
      if (text !== said) {
        said = text;
        // A word to a span, so a line only breaks between them.
        el.replaceChildren(...text.split(' ').flatMap((w) => [h('span', { class: 'word' }, ...[...w].map((c) => h('span', {}, c))), ' ']));
        letters = [...el.querySelectorAll<HTMLElement>('.word > span')];
      }
      const lit = Math.ceil((((now.getMinutes() % 5) * 60 + now.getSeconds() + 1) / 300) * letters.length);
      letters.forEach((l, i) => l.classList.toggle('is-lit', i < lit));
    },
  };
}

const MAKE: Readonly<Record<FaceId, (w: Wanted) => Face>> = {
  thaw: (w) => inGlass(w, false),
  mercury: (w) => inGlass(w, true),
  orbit,
  swarm,
  calibre,
  nixie,
  flip,
  groove,
  words,
};
/** The faces whose digits the pane draws. */
const IN_GLASS: readonly FaceId[] = ['thaw', 'mercury'];

const twelveHere = () => new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 === true;
export const isTwelve = (hours: Home['hours']): boolean => (hours === 'auto' ? twelveHere() : hours === '12');

const zoneName = (zone: string) => zone.split('/').at(-1)!.replace(/_/g, ' ');

const LIVELY_MS = 1200;
/** A little under two frames at 60 a second, so a frame that's early isn't skipped. */
const HALF_RATE_MS = 30;

/** The clock, the date, and the time elsewhere. */
export class Clock {
  private face: Face | null = null;
  private home: Home | null = null;
  private readonly host = h('div', { class: 'clock-face' });
  /** What a screen reader hears, whichever face is showing. */
  private readonly time = h('time', { class: 'sr' });
  private readonly date = h('p', { class: 'date' });

  constructor(
    readonly el: HTMLElement,
    private readonly pane: Pane | null,
  ) {
    el.append(this.time, this.host, this.date);
    const beat = () => {
      if (!document.hidden) this.tick();
      window.setTimeout(beat, 1000 - (Date.now() % 1000));
    };
    beat();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) this.tick();
    });
    let last = performance.now();
    // Every frame while the pointer moves or a minute turns, and every other one the rest of the time: this page stays open all day.
    let lively = last + LIVELY_MS;
    window.addEventListener('pointermove', () => (lively = performance.now() + LIVELY_MS), { passive: true });
    const roll = (t: number) => {
      requestAnimationFrame(roll);
      const now = new Date();
      if (t - last < (t < lively || now.getSeconds() < 3 ? 0 : HALF_RATE_MS)) return;
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (!calm()) this.face?.frame?.(now, dt);
    };
    requestAnimationFrame(roll);
  }

  wear(cover: string | null): void {
    this.face?.wear?.(cover);
  }

  set(home: Home, cover: string | null): void {
    this.home = home;
    this.face = MAKE[home.face]({ twelve: isTwelve(home.hours), cover, pane: this.pane });
    this.host.replaceChildren(this.face.el);
    if (!IN_GLASS.includes(home.face)) this.pane?.setDigits(null, false);
    this.tick();
  }

  private tick(): void {
    const { home, face } = this;
    if (!home || !face) return;
    const now = new Date();
    face.tick(now);
    if (calm()) face.frame?.(now, 0);
    const hour12 = isTwelve(home.hours);
    const at = (timeZone?: string) => now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12, timeZone });
    const line = [now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }), ...home.zones.map((z) => `${zoneName(z)} ${at(z)}`)];
    if (this.date.dataset.line === line.join()) return;
    this.date.dataset.line = line.join();
    this.date.replaceChildren(...line.map((l) => h('span', {}, l)));
    this.time.textContent = at();
    this.time.dateTime = now.toISOString();
  }
}
