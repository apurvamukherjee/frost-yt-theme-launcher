import { h } from '../../content/dom.ts';
import { calm } from '../../content/sung-line.ts';
import type { RGB } from '../../shared/color.ts';
import { clockDigits } from '../../shared/time-words.ts';
import { drawing, plainDigits, wearing, type Face, type Wanted } from './face.ts';
import { PER_SPARK, put, sparks } from './sparks.ts';

const MANY = 5600;
/** Room round the digits for sparks to fly in. */
const MARGIN = 40;
const REACH = 95;
/** A spark in flight is drawn this many times along its way. */
const TAIL = 4;

/** Sparks that hold the shape of the time. Each minute they let go and fly to the next one. */
export function swarm({ twelve, pane }: Wanted): Face {
  if (!pane) {
    // No window means no WebGL, so there's nothing to draw sparks with.
    const digits = plainDigits(twelve);
    return { el: h('div', { class: 'face groove', 'aria-hidden': 'true' }, digits.el), tick: digits.show };
  }
  const { canvas, g, fit } = drawing('swarm-sky');
  const [x, y, vx, vy, tx, ty, wait, own] = Array.from({ length: 8 }, () => new Float32Array(MANY));
  for (let i = 0; i < MANY; i++) own[i] = Math.random();
  let text = '';
  let half = '';
  /** Where AM or PM goes. Too small to be made of sparks. */
  let beside: [number, number] = [0, 0];
  let placed = false;
  let time = 0;
  let pointer: [number, number] | null = null;
  let colours = wearing();
  const sheet = new Float32Array(MANY * TAIL * PER_SPARK);
  const el = h('div', { class: 'face swarm', 'aria-hidden': 'true' }, canvas);
  const follow = (e: PointerEvent) => {
    if (!el.isConnected) return window.removeEventListener('pointermove', follow);
    const box = canvas.getBoundingClientRect();
    pointer = [e.clientX - box.left, e.clientY - box.top];
  };
  window.addEventListener('pointermove', follow, { passive: true });

  /** Give every spark a place in the digits as they are now. */
  function aim(w: number, high: number): void {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = high;
    const p = c.getContext('2d', { willReadFrequently: true });
    if (!p) throw new Error('No 2D context');
    let size = high * 0.92;
    const face = () => (p.font = `800 ${size}px "Verglas Figtree"`);
    face();
    p.letterSpacing = '-0.03em';
    const wide = p.measureText(text).width;
    if (wide > w - MARGIN * 2) {
      size *= (w - MARGIN * 2) / wide;
      face();
    }
    const m = p.measureText(text);
    const base = high / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    p.fillText(text, MARGIN, base);
    beside = [MARGIN + m.width + 14, base];
    const { data } = p.getImageData(0, 0, w, high);
    const spots: number[] = [];
    for (let i = 3, n = 0; i < data.length; i += 4, n++) if (data[i] > 140) spots.push(n);
    if (!spots.length) return;
    for (let i = 0; i < MANY; i++) {
      const n = spots[Math.floor(((i + Math.random()) / MANY) * spots.length)];
      // Neighbours part company, so the shape comes undone rather than sliding across.
      const k = (i * 2047) % MANY;
      tx[k] = (n % w) + Math.random();
      ty[k] = Math.floor(n / w) + Math.random();
      wait[k] = placed ? time + 0.15 + own[k] * 0.55 + (tx[k] / w) * 0.7 : 0;
      if (placed) {
        const a = own[k] * 40;
        vx[k] += Math.cos(a) * (60 + own[k] * 190);
        vy[k] += Math.sin(a) * (60 + own[k] * 190) - 70;
      } else {
        x[k] = calm() ? tx[k] : MARGIN + (own[k] - 0.2) * w;
        y[k] = calm() ? ty[k] : high * (0.5 + (Math.random() - 0.5) * 2.4);
      }
    }
    placed = true;
  }

  return {
    el,
    tick(now) {
      colours = wearing();
      const d = clockDigits(now, twelve);
      const next = `${d.hours}:${d.minutes}`;
      if (next === text) return;
      text = next;
      half = d.half;
      const { w, h: high } = fit();
      if (w && high) aim(w, high);
    },
    frame(_now, dt) {
      const { w, h: high, changed } = fit();
      if (!w || !high) return;
      if (changed || !placed) aim(w, high);
      time += dt;
      const still = calm();
      const { accent, light } = colours;
      const ink: RGB = light ? [22, 26, 40] : [255, 255, 255];
      const tints = [ink, accent].map((c) => c.map((v) => v / 255));
      let n = 0;
      // A breath of wind crosses every few seconds and lifts what it passes.
      const gust = ((time * 0.13) % 1) * (w + 500) - 250;
      const drag = Math.exp(-dt * 6.2);
      for (let i = 0; i < MANY; i++) {
        if (still) {
          x[i] = tx[i];
          y[i] = ty[i];
        } else {
          const free = time < wait[i];
          const pull = free ? 0 : 34 + own[i] * 26;
          let ax = (tx[i] - x[i]) * pull + Math.sin(y[i] * 0.031 + time * 1.7 + own[i] * 6) * 46;
          let ay = (ty[i] - y[i]) * pull + Math.cos(x[i] * 0.027 - time * 1.4 + own[i] * 6) * 46;
          const g0 = (x[i] - gust) / 60;
          if (g0 > -2 && g0 < 2) {
            const push = Math.exp(-g0 * g0) * (own[i] > 0.72 ? 900 : 90);
            ax += push;
            ay -= push * (0.5 + own[i] * 0.6);
          }
          if (pointer) {
            const [dx, dy] = [x[i] - pointer[0], y[i] - pointer[1]];
            const d = Math.hypot(dx, dy);
            if (d < REACH) {
              const push = (1 - d / REACH) ** 2 * 9000;
              ax += (dx / (d + 1)) * push - dy * 14;
              ay += (dy / (d + 1)) * push + dx * 14;
            }
          }
          vx[i] = (vx[i] + ax * dt) * drag;
          vy[i] = (vy[i] + ay * dt) * drag;
          x[i] += vx[i] * dt;
          y[i] += vy[i] * dt;
        }
        const size = 6 + own[i] * 5;
        const speed = Math.abs(vx[i]) + Math.abs(vy[i]);
        // What's moving burns in the theme's colour, drawn out along its way.
        if (speed > 55) for (let t = 0; t < TAIL; t++) put(sheet, n++, x[i] - vx[i] * 0.007 * t, y[i] - vy[i] * 0.007 * t, size, tints[1], 0.9 - t * 0.2);
        else put(sheet, n++, x[i], y[i], size, tints[own[i] > 0.93 ? 1 : 0], 0.95);
      }
      g.clearRect(0, 0, w, high);
      g.drawImage(sparks().draw(sheet, n, w, high, light ? ink : accent, light), 0, 0, w, high);
      if (half) {
        g.font = '650 19px "Verglas Figtree"';
        g.fillStyle = light ? '#1a1e2c' : '#fff';
        g.fillText(half, ...beside);
      }
    },
  };
}
