import { h } from '../../content/dom.ts';
import { calm } from '../../content/sung-line.ts';
import { clockDigits } from '../../shared/time-words.ts';
import type { Face, Wanted } from './face.ts';

/** The order the ten wires are stacked in, front to back, as they are in a real tube. */
const STACK = '1 0 2 3 9 4 8 5 7 6'.split(' ');
const RUN_MS = 75;

/** One glass tube: ten wire numerals behind a mesh, one of them glowing. */
function tube(): { el: HTMLElement; show(text: string): void; run(to: string, wait: number): void } {
  const wires = new Map(STACK.map((d, i) => {
    const wire = h('i', {}, d);
    wire.style.setProperty('--deep', String(i / 9 - 0.5));
    return [d, wire];
  }));
  const el = h('span', { class: 'tube' }, ...wires.values(), h('b'));
  let lit = '';
  let running = 0;
  const light = (d: string) => {
    if (d === lit) return;
    wires.get(lit)?.classList.remove('is-lit');
    wires.get(d)?.classList.add('is-lit');
    lit = d;
    el.classList.toggle('is-dark', !wires.has(d));
  };
  return {
    el,
    show(text) {
      if (!running) light(text);
    },
    /** Through every wire and back, which is how these tubes are kept from wearing out. */
    run(to, wait) {
      window.clearTimeout(running);
      let left = 10;
      const step = () => {
        light(left ? String((Number(to) + left) % 10) : to);
        running = left-- ? window.setTimeout(step, RUN_MS) : 0;
      };
      running = window.setTimeout(step, wait);
    },
  };
}

export function nixie({ twelve }: Wanted): Face {
  const tubes = Array.from({ length: 6 }, tube);
  const colon = () => h('span', { class: 'neon' }, h('i'), h('i'));
  const half = h('span', { class: 'half' });
  let started = false;
  return {
    el: h('div', { class: 'face nixie', 'aria-hidden': 'true' }, tubes[0].el, tubes[1].el, colon(), tubes[2].el, tubes[3].el, h('span', { class: 'small-tubes' }, tubes[4].el, tubes[5].el), half),
    tick(now) {
      const d = clockDigits(now, twelve);
      const all = `${d.hours.padStart(2, ' ')}${d.minutes}${String(now.getSeconds()).padStart(2, '0')}`;
      const run = !calm() && (!started || (now.getMinutes() === 0 && now.getSeconds() === 0));
      started = true;
      tubes.forEach((t, i) => (run && all[i] !== ' ' && i < 4 ? t.run(all[i], i * 90) : t.show(all[i])));
      half.textContent = d.half;
    },
  };
}
