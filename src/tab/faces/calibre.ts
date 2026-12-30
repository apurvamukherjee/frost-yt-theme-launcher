import { h } from '../../content/dom.ts';
import { calm } from '../../content/sung-line.ts';
import { train, WAY } from '../../shared/gear-train.ts';
import { plainDigits, svg, type Face, type Wanted } from './face.ts';

type Spot = readonly [number, number];
const TAU = Math.PI * 2;
/** 21,600 beats an hour, like most mechanical watches. */
const BEATS = 6;
const at = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;

/** A toothed wheel: `n` teeth at radius `r`, with windows cut between its spokes. */
function gear(n: number, r: number, deep: number, spokes = 0, hub = 0.2): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const w = TAU / n;
    d += `${i ? 'L' : 'M'}${at(r - deep, a - w * 0.3)}L${at(r + deep, a - w * 0.13)}L${at(r + deep, a + w * 0.13)}L${at(r - deep, a + w * 0.3)}`;
  }
  d += 'Z';
  const [inner, outer] = [r * hub, (r - deep) * 0.8];
  for (let i = 0; i < spokes; i++) {
    const [a, b] = [((i + 0.5) / spokes) * TAU - TAU / spokes / 2, ((i + 0.5) / spokes) * TAU + TAU / spokes / 2];
    const [o, u] = [r * 0.045 / (outer / r) / (r * 0.5) * 2.2, r * 0.045 / (inner / r) / (r * 0.5) * 2.2];
    d += `M${at(outer, a + o)}A${outer} ${outer} 0 0 1 ${at(outer, b - o)}L${at(inner, b - u)}A${inner} ${inner} 0 0 0 ${at(inner, a + u)}Z`;
  }
  return d;
}

/** The escape wheel's teeth lean forward, to push and then be caught. */
function escapeWheel(n: number, r: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    d += `${i ? 'L' : 'M'}${at(r * 0.74, a)}L${at(r, a + 0.12)}L${at(r * 0.97, a + 0.19)}L${at(r * 0.72, a + 0.17)}`;
  }
  return `${d}ZM${at(r * 0.56, 0)}A${r * 0.56} ${r * 0.56} 0 1 0 ${at(r * 0.56, Math.PI)}A${r * 0.56} ${r * 0.56} 0 1 0 ${at(r * 0.56, 0)}Z`;
}

function spiral(from: number, to: number, turns: number): string {
  const steps = Math.round(turns * 40);
  return Array.from({ length: steps + 1 }, (_, i) => `${i ? 'L' : 'M'}${at(from + ((to - from) * i) / steps, (i / 40) * TAU)}`).join('');
}

/** A bridge that holds one pivot: a finger from a screw near the rim, waisted, with rounded ends. */
function finger([ax, ay]: Spot, [bx, by]: Spot, ra: number, rb: number): string {
  const long = Math.hypot(bx - ax, by - ay);
  const [nx, ny] = [-(by - ay) / long, (bx - ax) / long];
  const [mx, my] = [(ax + bx) / 2, (ay + by) / 2];
  const waist = Math.min(ra, rb) * 0.35;
  const to = (x: number, y: number, r: number) => `${(x + nx * r).toFixed(2)} ${(y + ny * r).toFixed(2)}`;
  return `M${to(ax, ay, ra)}Q${to(mx, my, waist)} ${to(bx, by, rb)}A${rb} ${rb} 0 1 0 ${to(bx, by, -rb)}Q${to(mx, my, -waist)} ${to(ax, ay, -ra)}A${ra} ${ra} 0 1 0 ${to(ax, ay, ra)}Z`;
}

/**
 * A skeleton watch whose train is cut to real ratios. The centre wheel's 64 teeth drive a pinion of 8, that wheel's 60 the next
 * pinion of 8, and so on: once an hour becomes once a minute, and then ten times a minute at the escape wheel.
 */
export function calibre({ twelve }: Wanted): Face {
  const digits = plainDigits(twelve);
  const from = (p: Spot, r: number, a: number): Spot => [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)];
  const centre: Spot = [0, 0];
  const barrel = from(centre, 80, WAY.barrel);
  const third = from(centre, 55.1, WAY.third);
  const fourth = from(third, 54.4, WAY.fourth);
  const escape = from(fourth, 52.8, WAY.escape);
  const balance = from(escape, 78, WAY.balance);

  const wheel = (p: Spot, cls: string, ...parts: Element[]) => {
    const spin = svg('g', { class: cls }, ...parts);
    return { spin, g: svg('g', { transform: `translate(${p[0].toFixed(2)} ${p[1].toFixed(2)})` }, spin) };
  };
  const cut = (d: string, fill: string) => svg('path', { d, fill: `url(#${fill})`, 'fill-rule': 'evenodd' });
  const ruby = (p: Spot, r: number) => svg('g', { transform: `translate(${p[0].toFixed(2)} ${p[1].toFixed(2)})` }, svg('circle', { r: r + 1.7, fill: 'url(#cal-brass)' }), svg('circle', { r, fill: 'url(#cal-ruby)' }), svg('circle', { r: r * 0.28, fill: '#2a0610' }));

  const wheels = {
    barrel: wheel(barrel, 'cal-low', cut(gear(72, 68.5, 1.9), 'cal-steel'), svg('circle', { r: 60, fill: 'url(#cal-plate)' }), svg('path', { d: spiral(15, 57, 8), class: 'cal-spring' }), svg('circle', { r: 13, fill: 'url(#cal-steel)' })),
    centre: wheel(centre, 'cal-low', cut(gear(64, 49, 1.5, 5), 'cal-brass'), cut(gear(12, 11.4, 1.9), 'cal-steel')),
    third: wheel(third, '', cut(gear(60, 48, 1.6, 5), 'cal-brass'), cut(gear(8, 6.1, 1.5), 'cal-steel')),
    fourth: wheel(fourth, '', cut(gear(70, 48, 1.4, 4), 'cal-brass'), cut(gear(8, 6.4, 1.5), 'cal-steel')),
    escape: wheel(escape, '', cut(escapeWheel(18, 26), 'cal-steel'), svg('path', { d: `M-19 0H19M0 -19V19`, stroke: 'url(#cal-steel)', 'stroke-width': 3 }), cut(gear(7, 4.8, 1.3), 'cal-brass')),
    balance: wheel(balance, '', svg('circle', { r: 49, class: 'cal-rim' }), svg('path', { d: 'M-47 0H47M0 -47V47', class: 'cal-arms' }), ...Array.from({ length: 12 }, (_, i) => svg('circle', { cx: 52.6 * Math.cos((i / 12) * TAU), cy: 52.6 * Math.sin((i / 12) * TAU), r: 2.6, fill: 'url(#cal-brass)' }))),
    pallet: wheel(from(escape, 34, WAY.balance), '', svg('path', { d: 'M-4 -15L3 -11L2 -2L26 -1.6V1.6L2 2L3 11L-4 15L-8 12L-3 7L-4 0L-3 -7L-8 -12Z', fill: 'url(#cal-steel)' })),
  };
  const HOLLOWS: readonly (readonly [Spot, number])[] = [[barrel, 72], [centre, 52.5], [third, 51.5], [fourth, 51.5], [escape, 31], [balance, 57.5]];
  /** Where each bridge is screwed down, the pivot it holds, and how broad it is there. */
  const BRIDGES: readonly (readonly [number, Spot, number])[] = [[-2.15, barrel, 10], [3.72, third, 8], [2.62, fourth, 8], [1.86, escape, 7], [0.1, balance, 9.5]];
  const hair = svg('path', { d: spiral(5, 29, 8), class: 'cal-hair' });
  const hairspring = svg('g', { transform: `translate(${balance[0].toFixed(2)} ${balance[1].toFixed(2)})` }, hair);

  const ring = Array.from({ length: 60 }, (_, i) => {
    const hour = i % 5 === 0;
    return svg('path', { d: `M0 ${hour ? -171 : -171}V${hour ? -153 : -165}`, transform: `rotate(${i * 6})`, class: hour ? 'cal-hour' : 'cal-minute' });
  });
  const hand = (d: string, cls: string) => svg('path', { d, class: cls });
  const hourHand = hand('M-5.2 14L-6.4 -58L0 -104L6.4 -58L5.2 14ZM-2.4 -10L-3.1 -56L0 -82L3.1 -56L2.4 -10Z', 'cal-hand');
  const minuteHand = hand('M-4 16L-4.8 -92L0 -156L4.8 -92L4 16ZM-1.8 -10L-2.3 -90L0 -132L2.3 -90L1.8 -10Z', 'cal-hand');
  const secondHand = svg('g', {}, hand('M-.9 38L-.55 -164H.55L.9 38Z', 'cal-sweep'), svg('circle', { cy: 34, r: 6.5, class: 'cal-sweep' }), svg('circle', { r: 5, class: 'cal-sweep' }));

  const stops = (id: string, tag: string, attrs: Record<string, string>, ...list: [string, string][]) => svg(tag, { id, ...attrs }, ...list.map(([offset, colour]) => svg('stop', { offset, 'stop-color': colour })));
  const defs = svg(
    'defs',
    {},
    stops('cal-brass', 'linearGradient', { x1: '0', y1: '0', x2: '1', y2: '1' }, ['0', '#ffeec2'], ['.45', '#d9ac5f'], ['1', '#7a5322']),
    stops('cal-steel', 'linearGradient', { x1: '0', y1: '0', x2: '1', y2: '1' }, ['0', '#ffffff'], ['.5', '#aab3c2'], ['1', '#5b6474']),
    stops('cal-ruby', 'radialGradient', { cx: '.36', cy: '.3' }, ['0', '#ffb3c4'], ['.4', '#e0265a'], ['1', '#6d0a29']),
    stops('cal-plate', 'radialGradient', { cx: '.4', cy: '.3' }, ['0', '#3a4152'], ['1', '#141822']),
    stops('cal-bezel', 'linearGradient', { x1: '0', y1: '0', x2: '1', y2: '1' }, ['0', '#fbfcff'], ['.28', '#8b94a5'], ['.5', '#e9edf5'], ['.72', '#6b7486'], ['1', '#d3dae6']),
    stops('cal-blue', 'linearGradient', { x1: '0', y1: '0', x2: '1', y2: '1' }, ['0', '#8fc0ff'], ['.5', '#2a5fd0'], ['1', '#12265e']),
    stops('cal-stripe', 'linearGradient', {}, ['0', '#2b313e'], ['.5', '#4d566a'], ['.94', '#343b4a'], ['1', '#1e222c']),
    svg('pattern', { id: 'cal-waves', width: 21, height: 21, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-38)' }, svg('rect', { width: 21, height: 21, fill: 'url(#cal-stripe)' })),
  );
  const watch = svg(
    'svg',
    { viewBox: '-204 -204 408 408', class: 'watch' },
    defs,
    svg('circle', { r: 190, fill: 'url(#cal-plate)' }),
    svg('circle', { r: 150, fill: 'url(#cal-waves)', class: 'cal-edge' }),
    // Every wheel sits in a hollow cut for it. All the rims first, so that where hollows meet they open into each other.
    ...HOLLOWS.map(([p, r]) => svg('circle', { cx: p[0], cy: p[1], r: r + 1.3, fill: '#8d98ad' })),
    ...HOLLOWS.map(([p, r]) => svg('circle', { cx: p[0], cy: p[1], r, fill: '#0f1219' })),
    wheels.barrel.g,
    wheels.centre.g,
    wheels.third.g,
    wheels.fourth.g,
    wheels.escape.g,
    wheels.pallet.g,
    hairspring,
    wheels.balance.g,
    ...BRIDGES.map(([a, p, r]) => {
      const foot = from(centre, 139, a);
      return svg('g', { class: 'cal-bridge' }, svg('path', { d: finger(foot, p, 9.5, r) }), svg('g', { transform: `translate(${foot[0].toFixed(2)} ${foot[1].toFixed(2)}) rotate(${(a * 97).toFixed(0)})` }, svg('circle', { r: 5.4, fill: 'url(#cal-blue)' }), svg('path', { d: 'M-5 0H5', class: 'cal-slot' })));
    }),
    ruby(barrel, 5),
    ruby(third, 3.6),
    ruby(fourth, 3.6),
    ruby(escape, 3),
    ruby(balance, 4.6),
    svg('circle', { r: 193, class: 'cal-bezel' }),
    svg('circle', { r: 181, class: 'cal-lip' }),
    ...ring,
    svg('g', { class: 'cal-hands' }, hourHand, minuteHand, svg('circle', { r: 8.5, fill: 'url(#cal-steel)' })),
    secondHand,
    svg('path', { d: 'M-150 -96A178 178 0 0 1 96 -150A220 220 0 0 0 -150 -96Z', class: 'cal-glare' }),
  );

  const turn = (el: SVGElement, a: number) => el.setAttribute('transform', `rotate(${((a * 360) / TAU).toFixed(3)})`);
  return {
    el: h('div', { class: 'face calibre', 'aria-hidden': 'true' }, watch as unknown as Node, digits.el),
    tick: (now) => digits.show(now),
    frame(now) {
      const s = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000;
      // The whole train waits, then jumps one tooth's worth on every beat.
      const b = s * BEATS;
      const beat = calm() ? Math.floor(b) : Math.floor(b) + Math.min(1, (b % 1) * 3.2) ** 2;
      const t = beat / BEATS;
      const at = train(t);
      for (const k of ['barrel', 'centre', 'third', 'fourth', 'escape'] as const) turn(wheels[k].spin, at[k]);
      const swing = calm() ? 0 : Math.sin((b * TAU) / 2);
      turn(wheels.balance.spin, swing * 2.3);
      turn(wheels.pallet.spin, WAY.balance + 0.13 * Math.max(-1, Math.min(1, Math.cos((b * TAU) / 2) * 4)));
      hair.setAttribute('transform', `rotate(${(swing * 24).toFixed(2)}) scale(${(1 + swing * 0.07).toFixed(4)})`);
      turn(hourHand, (s / 43_200) * TAU);
      turn(minuteHand, (s / 3600) * TAU);
      turn(secondHand, (t / 60) * TAU);
    },
  };
}
