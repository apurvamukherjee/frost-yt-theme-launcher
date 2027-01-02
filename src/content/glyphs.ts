import { spring } from '../shared/spring.ts';
import { h } from './dom.ts';
import { calm } from './sung-line.ts';

/*
 * Button faces drawn in parts, so the parts can move. How they rest is in motion.css;
 * what a click does to them is here.
 */

const NS = 'http://www.w3.org/2000/svg';
const POP = spring(420, 15);
const SLIDE = spring(300, 24);

function draw(cls: string, ...parts: [cls: string, d: string][]): SVGSVGElement {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `verglas-glyph ${cls}`);
  for (const [name, d] of parts) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('class', name);
    p.setAttribute('d', d);
    svg.append(p);
  }
  return svg;
}

const TRIANGLE = 'M-3.4 -5.3 L4.1 0 L-3.4 5.3 Z';
const HEART = 'M12 20.2C5.4 15.9 2.9 12.7 2.9 9.1c0-2.8 2.1-4.8 4.6-4.8 1.9 0 3.6 1 4.5 2.7.9-1.7 2.6-2.7 4.5-2.7 2.5 0 4.6 2 4.6 4.8 0 3.6-2.5 6.8-9.1 11.1Z';

/** Two halves of a triangle that become two bars. Bars while its button is `.is-on`. */
export const playGlyph = (): SVGSVGElement => draw('is-play', ['is-l', 'M8.4 5.6 L13.7 8.8 L13.7 15.2 L8.4 18.4 Z'], ['is-r', 'M13.7 8.8 L19 12 L19 12 L13.7 15.2 Z']);

/** Two arrowheads, and a third waiting out of sight to take the first one's place. */
export const skipGlyph = (back = false): SVGSVGElement => draw(`is-skip${back ? ' is-back' : ''}`, ['is-0', TRIANGLE], ['is-1', TRIANGLE], ['is-2', TRIANGLE]);

export const heartGlyph = (): SVGSVGElement => draw('is-heart', ['is-line', HEART], ['is-fill', HEART]);

export const wordsGlyph = (): SVGSVGElement => draw('is-lines', ['', 'M5.3 4.8H18.7A1.8 1.8 0 0 1 20.5 6.6V14.4A1.8 1.8 0 0 1 18.7 16.2H12L7.8 19.8V16.2H5.3A1.8 1.8 0 0 1 3.5 14.4V6.6A1.8 1.8 0 0 1 5.3 4.8Z'], ['', 'M7.8 8.9H16.2M7.8 12.1H12.6']);

export const queueGlyph = (): SVGSVGElement => draw('is-lines', ['', 'M4 6.5H20M4 12H12.5M4 17.5H12.5'], ['is-solid', 'M16.6 12.2L20.6 14.75L16.6 17.3Z']);

/** Four corners that turn to face the other way in full screen. */
export const screenGlyph = (): SVGSVGElement =>
  draw('is-screen', ['is-c', 'M4.5 9.5V6A1.5 1.5 0 0 1 6 4.5H9.5'], ['is-c', 'M14.5 4.5H18A1.5 1.5 0 0 1 19.5 6V9.5'], ['is-c', 'M19.5 14.5V18A1.5 1.5 0 0 1 18 19.5H14.5'], ['is-c', 'M9.5 19.5H6A1.5 1.5 0 0 1 4.5 18V14.5']);

/** A speaker with three waves that draw themselves in one after another as `--at` goes from 0 to 1, and a stroke through it while muted. */
export function volumeGlyph(): SVGSVGElement {
  const svg = draw('is-volume', ['is-cone', 'M3.4 9.7H6.2L10.4 6.1V17.9L6.2 14.3H3.4Z'], ['is-wave', 'M13.6 9.3A4 4 0 0 1 13.6 14.7'], ['is-wave', 'M16 6.9A7.3 7.3 0 0 1 16 17.1'], ['is-wave', 'M18.4 4.5A10.6 10.6 0 0 1 18.4 19.5'], ['is-strike', 'M4.2 4.2L19.8 19.8']);
  svg.querySelectorAll('.is-wave, .is-strike').forEach((p) => p.setAttribute('pathLength', '1'));
  // The stroke is the colour of the speaker, so the speaker is cut clear of it. The cut is wider above, where only a sliver would be left.
  const mask = document.createElementNS(NS, 'mask');
  mask.id = 'verglas-strike';
  mask.setAttribute('maskUnits', 'userSpaceOnUse');
  for (const [cls, d] of [
    ['is-keep', 'M-2 -2H26V26H-2Z'],
    ['is-strike', 'M4.75 3.65L20.35 19.25'],
  ]) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('class', cls);
    p.setAttribute('d', d);
    p.setAttribute('pathLength', '1');
    mask.append(p);
  }
  svg.append(mask);
  svg.querySelector('.is-cone')!.setAttribute('mask', 'url(#verglas-strike)');
  return svg;
}

/** The arrowheads run along: the leading one leaves, the other takes its place, and a new one comes in behind. */
export function runSkip(button: Element): void {
  if (calm()) return;
  const [a, b, c] = ['is-0', 'is-1', 'is-2'].map((n) => button.querySelector(`.${n}`));
  const at = (x: number, scale: number) => `translate(${x}px, 12px) scale(${scale})`;
  const move = (el: Element | null, frames: PropertyIndexedKeyframes) => el?.animate(frames, { duration: SLIDE.ms, easing: SLIDE.easing });
  move(a, { transform: [at(1.5, 0), at(8.1, 1)], opacity: [0, 1] });
  move(b, { transform: [at(8.1, 1), at(15.6, 1)] });
  move(c, { transform: [at(15.6, 1), at(23, 0)], opacity: [1, 0] });
}

/** A heart given: it jumps, a ring runs out of it, and sparks fly. Taken back, it only sighs. */
export function runHeart(button: HTMLElement, liked: boolean): void {
  if (calm()) return;
  const heart = button.querySelector('.verglas-glyph');
  if (!liked) return void heart?.animate({ scale: ['1', '0.82', '1'] }, { duration: 260, easing: 'ease-out' });
  heart?.animate({ scale: ['0.55', '1'] }, { duration: POP.ms, easing: POP.easing });
  const sparks = Array.from({ length: 10 }, (_, i) => {
    const s = h('i', { class: `verglas-spark${i % 2 ? ' is-small' : ''}` });
    const turn = (i / 10) * 2 * Math.PI - Math.PI / 2;
    const far = i % 2 ? 19 : 25;
    const out = `${(Math.cos(turn) * far).toFixed(1)}px ${(Math.sin(turn) * far).toFixed(1)}px`;
    button.append(s);
    s.animate([{ translate: '0 0', scale: '0.2', opacity: 1 }, { translate: out, scale: '1', opacity: 1, offset: 0.55 }, { translate: out, scale: '0', opacity: 0 }], { duration: 620, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)' });
    return s;
  });
  window.setTimeout(() => sparks.forEach((s) => s.remove()), 640);
}

/** The ring of light every press sends out from under the button. A press from the keyboard also dips it, as a finger would. */
export function runPress(button: HTMLElement, byKey = false): void {
  if (calm()) return;
  if (byKey) button.animate([{ scale: '1', easing: 'ease-out' }, { scale: '0.86', offset: 0.14, easing: POP.easing }, { scale: '1' }], { duration: POP.ms });
  const ring = h('i', { class: 'verglas-ring' });
  button.append(ring);
  const a = ring.animate({ scale: ['0.7', '1.45'], opacity: [0.55, 0] }, { duration: 520, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)' });
  a.onfinish = () => ring.remove();
}

/** The old words roll out and the new ones roll in after them; `dir` is 1 for up. */
export function roll(el: HTMLElement, text: string, dir: 1 | -1 = 1, axis: 'x' | 'y' = 'y'): void {
  const old = el.lastElementChild;
  if (old?.textContent === text) return;
  const next = h('span', {}, text);
  if (!old || calm() || !el.offsetWidth) return el.replaceChildren(next);
  const at = (d: number) => (axis === 'y' ? `0 ${d}em` : `${d}em 0`);
  el.replaceChildren(old, next);
  old.setAttribute('aria-hidden', 'true');
  const a = old.animate({ translate: ['0 0', at(-0.7 * dir)], opacity: [1, 0] }, { duration: 170, easing: 'ease-in', fill: 'forwards' });
  a.onfinish = () => old.remove();
  next.animate({ translate: [at(0.9 * dir), '0 0'], opacity: [0, 1] }, { duration: SLIDE.ms, easing: SLIDE.easing, delay: 60, fill: 'backwards' });
}

/** Let the light inside a button follow the pointer, as it does across real glass. */
export function followPointer(root: HTMLElement): void {
  root.addEventListener(
    'pointermove',
    (e) => {
      const b = e.target instanceof Element ? e.target.closest<HTMLElement>('.verglas-key') : null;
      if (!b) return;
      const r = b.getBoundingClientRect();
      b.style.setProperty('--mx', ((e.clientX - r.left) / r.width).toFixed(3));
      b.style.setProperty('--my', ((e.clientY - r.top) / r.height).toFixed(3));
    },
    { passive: true },
  );
}
