import { cssUrl, h } from '../content/dom.ts';
import { calm } from '../content/sung-line.ts';
import type { FaceId, Home } from '../shared/home.ts';
import { clockDigits, timeInWords } from '../shared/time-words.ts';
import type { DrawDigits, Pane } from './pane.ts';

interface Face {
  el: HTMLElement;
  tick(now: Date): void;
}
interface Wanted {
  twelve: boolean;
  /** The last song's cover, for the record. */
  cover: string | null;
  pane: Pane | null;
}

const SVG = 'http://www.w3.org/2000/svg';
function svg(tag: string, attrs: Record<string, string | number>, ...children: Element[]): SVGElement {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  el.append(...children);
  return el;
}

/** Text the pane melts through the ice. The words stay in the page, unseen, to be measured, read out, and shown where there's no pane. */
function thaw({ twelve, pane }: Wanted): Face {
  const digits = h('span', { class: 'thaw-digits' });
  const half = h('span', { class: 'half' });
  const draw: DrawDigits = (g) => {
    const [box, css] = [digits.getBoundingClientRect(), getComputedStyle(digits)];
    const size = Number.parseFloat(css.fontSize);
    g.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    g.letterSpacing = css.letterSpacing;
    // Blurred here and sharpened again in the shader, which leaves the corners round, as melting does.
    g.filter = `blur(${size * 0.011 * g.getTransform().a}px)`;
    g.fillStyle = '#fff';
    const m = g.measureText(digits.textContent ?? '');
    g.fillText(digits.textContent ?? '', box.left, box.top + scrollY + (box.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent);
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
      pane?.setDigits(draw, turning);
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

/** Three rings, each carrying a bead. Angles only ever grow, so no ring spins back at the top of the hour. */
function orbit({ twelve }: Wanted): Face {
  const rings = [
    { r: 182, bead: 7, seconds: 60 },
    { r: 146, bead: 10, seconds: 3600 },
    { r: 104, bead: 14, seconds: 43_200 },
  ].map((ring) => {
    const g = svg('g', { class: 'ring' }, svg('circle', { r: ring.r, class: 'track' }), svg('path', { class: 'tail', d: `M ${-ring.r * Math.sin(1.1)} ${-ring.r * Math.cos(1.1)} A ${ring.r} ${ring.r} 0 0 1 0 ${-ring.r}` }), svg('circle', { r: ring.bead, cy: -ring.r, class: 'bead' }));
    return { ...ring, g };
  });
  const digits = h('span', { class: 'big-digits' });
  const half = h('span', { class: 'half' });
  const start = new Date();
  const midnight = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  return {
    el: h('div', { class: 'face orbit', 'aria-hidden': 'true' }, svg('svg', { viewBox: '-200 -200 400 400' }, ...rings.map((r) => r.g)), h('div', { class: 'beside' }, digits, half)),
    tick(now) {
      const s = (now.getTime() - midnight) / 1000;
      for (const r of rings) r.g.style.rotate = `${((s / r.seconds) * 360).toFixed(3)}deg`;
      const d = clockDigits(now, twelve);
      digits.textContent = `${d.hours}:${d.minutes}`;
      half.textContent = d.half;
    },
  };
}

/** A record for the hour: the arm starts at its edge on the hour and reaches the label as the next one comes round. */
function groove({ twelve, cover }: Wanted): Face {
  const label = h('i', { class: 'record-label' });
  if (cover) label.style.backgroundImage = cssUrl(cover);
  const arm = h('i', { class: 'arm' });
  const digits = h('span', { class: 'big-digits' });
  const half = h('span', { class: 'half' });
  return {
    el: h('div', { class: 'face groove', 'aria-hidden': 'true' }, h('div', { class: 'deck' }, h('div', { class: 'record' }, label), arm), h('div', { class: 'beside' }, digits, half)),
    tick(now) {
      arm.style.rotate = `${(14 + ((now.getMinutes() * 60 + now.getSeconds()) / 3600) * 23).toFixed(2)}deg`;
      const d = clockDigits(now, twelve);
      digits.textContent = `${d.hours}:${d.minutes}`;
      half.textContent = d.half;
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

const MAKE: Readonly<Record<FaceId, (w: Wanted) => Face>> = { thaw, flip, orbit, groove, words };

const twelveHere = () => new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 === true;
export const isTwelve = (hours: Home['hours']): boolean => (hours === 'auto' ? twelveHere() : hours === '12');

const zoneName = (zone: string) => zone.split('/').at(-1)!.replace(/_/g, ' ');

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
  }

  set(home: Home, cover: string | null): void {
    this.home = home;
    this.face = MAKE[home.face]({ twelve: isTwelve(home.hours), cover, pane: this.pane });
    this.host.replaceChildren(this.face.el);
    if (home.face !== 'thaw') this.pane?.setDigits(null, false);
    this.tick();
  }

  private tick(): void {
    const { home, face } = this;
    if (!home || !face) return;
    const now = new Date();
    face.tick(now);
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
