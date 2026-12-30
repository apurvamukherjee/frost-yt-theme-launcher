import { calm } from '../../content/sung-line.ts';
import { hslToRgb, rgba, rgbToHsl, type RGB } from '../../shared/color.ts';
import { h } from '../../content/dom.ts';
import { drawing, plainDigits, wearing, type Face, type Wanted } from './face.ts';
import { PER_SPARK, put, sparks as glowing } from './sparks.ts';

const TAU = Math.PI * 2;
/** How far the plane of the orbits leans back from facing you. */
const TILT = 1.27;
/** Seconds the whole thing takes to gather when it first appears. */
const GATHER = 2.2;
const WHITE: RGB = [255, 255, 255];

/** A world for each hand: how far out it is, how long it takes to come round, how big it is, and how much dust shares its ring. */
const WORLDS = [
  { ring: 0.46, round: 43_200, size: 0.072, dust: 700, wake: 0.9, drift: 0.05 },
  { ring: 0.72, round: 3600, size: 0.05, dust: 1000, wake: 0.9, drift: 0.034 },
  { ring: 1, round: 60, size: 0.02, dust: 1500, wake: 1.9, drift: 0.022 },
] as const;
const DUST = WORLDS.reduce((n, w) => n + w.dust, 0);
const SPARKS = 110;

const blend = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const flat = ([x, y]: readonly number[]): [number, number] => [x, y];
const settle = (t: number) => 1 - (1 - Math.min(1, t)) ** 4;

/** Three worlds going round a sun, seen from just above their plane. Twelve o'clock is on the far side. */
export function orbit({ twelve, pane }: Wanted): Face {
  const { canvas, g, fit } = drawing('orrery');
  const digits = plainDigits(twelve);

  const world = new Uint8Array(DUST);
  const [angle, off, lift, grain, far] = Array.from({ length: 5 }, () => new Float32Array(DUST));
  const [px, py, pa, ps] = Array.from({ length: 4 }, () => new Float32Array(DUST));
  let n = 0;
  WORLDS.forEach((w, k) => {
    for (let i = 0; i < w.dust; i++, n++) {
      world[n] = k;
      angle[n] = Math.random() * TAU;
      // Two throws of the dice, so the ring is dense in the middle and thins out at its edges.
      off[n] = (Math.random() + Math.random() - 1) * 0.062;
      lift[n] = (Math.random() + Math.random() - 1) * 0.022;
      grain[n] = 0.55 + Math.random() ** 3 * 1.5;
      far[n] = Math.random();
    }
  });
  const sheet = new Float32Array((DUST + SPARKS) * PER_SPARK);
  const shedding = Array.from({ length: SPARKS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, left: 0, life: 1 }));
  let nextSpark = 0;
  /** One goes out from the sun on every second, and a tall one on the minute. */
  let waves: { born: number; power: number }[] = [];
  let age = 0;
  let second = -1;
  const lean: [number, number] = [0, 0];
  const point: [number, number] = [0, 0];
  let colours = wearing();
  const el = h('div', { class: 'face orbit', 'aria-hidden': 'true' }, digits.el, canvas);
  const follow = (e: PointerEvent) => {
    if (!el.isConnected) return window.removeEventListener('pointermove', follow);
    point[0] = e.clientX / innerWidth - 0.5;
    point[1] = e.clientY / innerHeight - 0.5;
  };
  window.addEventListener('pointermove', follow, { passive: true });

  return {
    el,
    tick(now) {
      digits.show(now);
      colours = wearing();
    },
    frame(now, dt) {
      const { w, h: high } = fit();
      if (w < 40) return;
      const still = calm();
      age = still ? 99 : age + dt;
      const come = settle(age / GATHER);
      const s = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000;
      if (Math.floor(s) !== second) {
        second = Math.floor(s);
        if (!still) waves.push({ born: age, power: second % 60 === 0 ? 5 : 1 });
        waves = waves.filter((v) => age - v.born < 3.4);
      }
      const beat = still ? 0 : Math.exp(-(s % 1) * 4.5);
      const ease = 1 - Math.exp(-dt * 3);
      lean[0] += (point[0] - lean[0]) * ease;
      lean[1] += (point[1] - lean[1]) * ease;

      const R = Math.min(w * 0.43, high * 1.1);
      const [cx, cy] = [w / 2, high * 0.4];
      const tilt = TILT - lean[1] * 0.3;
      const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
      const yaw = lean[0] * 0.5 + (still ? 0 : Math.sin(age * 0.11) * 0.05);
      const [sy, cyaw] = [Math.sin(yaw), Math.cos(yaw)];
      const roll = -0.085 + lean[0] * 0.05;
      const [sr, cr] = [Math.sin(roll), Math.cos(roll)];
      const EYE = 2.9;
      /** From the plane (right, away, up, in shares of R) to the screen: x, y, and how much nearer or further it looks. */
      const seen = (x: number, y: number, z: number): [number, number, number] => {
        const [X, Y] = [x * cyaw - y * sy, x * sy + y * cyaw];
        const k = EYE / (EYE + Y * st - z * ct);
        const [u, v] = [X * k, -(Y * ct + z * st) * k];
        return [cx + (u * cr - v * sr) * R, cy + (u * sr + v * cr) * R, k];
      };
      const swell = (r: number): number => {
        let z = 0;
        for (const v of waves) {
          const t = age - v.born;
          const d = (r - t * 0.46) / (0.05 + 0.02 * v.power);
          z += v.power * 0.02 * Math.exp(-d * d) * Math.max(0, 1 - t / 3.2);
        }
        return z;
      };
      const at = WORLDS.map((v) => ((s % v.round) / v.round) * TAU - (1 - come) * (2.6 + 2 * v.ring));

      const { accent, light } = colours;
      const tint = rgbToHsl(accent);
      const ink: RGB = light ? [24, 28, 40] : WHITE;
      const warm = hslToRgb({ h: (tint.h + 40) % 360, s: Math.max(0.5, tint.s), l: light ? 0.5 : 0.74 });
      const glow: GlobalCompositeOperation = light ? 'source-over' : 'lighter';
      g.clearRect(0, 0, w, high);
      g.globalAlpha = come;

      /* Night under the disc, so its light shows on any wallpaper; then the light each hand drags round behind it. */
      g.save();
      g.translate(cx, cy + R * 0.09);
      g.rotate(roll);
      g.scale(1, 0.4);
      const wide = Math.min(R * 1.3, w / 2);
      const night = g.createRadialGradient(0, 0, 0, 0, 0, wide);
      const dark: RGB = light ? WHITE : [3, 6, 16];
      night.addColorStop(0, rgba(dark, 0.62));
      night.addColorStop(0.62, rgba(dark, 0.46));
      night.addColorStop(1, rgba(dark, 0));
      g.fillStyle = night;
      g.fillRect(-wide, -wide, wide * 2, wide * 2);
      g.restore();
      g.globalCompositeOperation = glow;
      WORLDS.forEach((v, k) => {
        const [inner, back, layers] = [k ? WORLDS[k - 1].ring + 0.05 : 0, k === 2 ? 1.7 : 0.95, 14];
        g.fillStyle = rgba([warm, accent, blend(accent, WHITE, light ? 0 : 0.35)][k], (k === 2 ? 0.42 : 0.34) / layers);
        // Laid one over another from the hand back, each longer than the last: side by side, their seams would show.
        for (let l = 1; l <= layers; l++) {
          const long = back * (1 - Math.sqrt(1 - l / layers)) + 0.02;
          const steps = Math.ceil(long * 22);
          g.beginPath();
          for (let i = 0; i <= steps * 2 + 1; i++) {
            const out = i <= steps;
            const a = at[k] - (long * (out ? i : steps * 2 + 1 - i)) / steps;
            const r = out ? v.ring : inner;
            g.lineTo(...flat(seen(r * Math.sin(a), r * Math.cos(a), swell(r))));
          }
          g.fill();
        }
      });
      g.globalCompositeOperation = 'source-over';

      /* The rails, and the hours marked round the outside. */
      g.lineWidth = 1;
      for (const v of WORLDS) {
        g.beginPath();
        for (let i = 0; i <= 96; i++) {
          const a = (i / 96) * TAU;
          const [x, y] = seen(v.ring * Math.sin(a), v.ring * Math.cos(a), swell(v.ring));
          if (i) g.lineTo(x, y);
          else g.moveTo(x, y);
        }
        g.strokeStyle = rgba(ink, light ? 0.3 : 0.32);
        g.stroke();
      }
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = rgba(ink, 0.72);
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * TAU;
        const hour = i % 5 === 0;
        const [x0, y0, k] = seen(1.075 * Math.sin(a), 1.075 * Math.cos(a), 0);
        const [x1, y1] = seen((hour ? 1.125 : 1.09) * Math.sin(a), (hour ? 1.125 : 1.09) * Math.cos(a), 0);
        // A tick lights as the second passes it, and fades behind it.
        const since = (((at[2] - a) % TAU) + TAU) % TAU;
        g.strokeStyle = rgba(ink, (hour ? 0.5 : 0.16) + 0.5 * Math.exp(-since * 5));
        g.lineWidth = (hour ? 1.7 : 1) * k;
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.stroke();
        if (i % 15 === 0) {
          const [tx, ty] = seen(1.2 * Math.sin(a), 1.2 * Math.cos(a), 0);
          g.font = `650 ${Math.max(10, R * 0.043 * k)}px "Verglas Figtree"`;
          g.fillText(String(i / 5 || 12), tx, ty);
        }
      }

      /* Dust: every grain keeps its own slow orbit, and lights up in the wake of the world that shares its ring. */
      for (let i = 0; i < DUST; i++) {
        const v = WORLDS[world[i]];
        const a = angle[i] + age * v.drift;
        const out = (1 - come) * (0.4 + far[i] * 2.2);
        const r = v.ring + off[i] + out;
        const up = swell(r);
        const [x, y, k] = seen(r * Math.sin(a), r * Math.cos(a), lift[i] + up + out * (far[i] - 0.5) * 0.9);
        const behind = (((at[world[i]] - a) % TAU) + TAU) % TAU;
        px[i] = x;
        py[i] = y;
        ps[i] = grain[i] * k * (R / 290) * (1 + up * 14);
        pa[i] = Math.min(1, (0.3 + 0.14 * Math.sin(age * (1 + far[i] * 2) + far[i] * 40) + 0.95 * Math.exp(-behind / v.wake) + up * 12) * k * k);
      }
      if (!still && come > 0.9) {
        for (let i = 0; i < 2; i++) {
          const p = shedding[(nextSpark = (nextSpark + 1) % SPARKS)];
          const [sa, ca] = [Math.sin(at[2]), Math.cos(at[2])];
          Object.assign(p, { x: sa, y: ca, z: swell(1), vx: (Math.random() - 0.5) * 0.09 - ca * 0.03, vy: (Math.random() - 0.5) * 0.09 + sa * 0.03, vz: (Math.random() - 0.3) * 0.12, life: 0.7 + Math.random() * 1.3 });
          p.left = p.life;
        }
      }
      for (const p of shedding) {
        p.left -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }
      const tints = [warm, accent, ink].map((c) => c.map((v) => v / 255));
      const pale = (light ? accent : blend(accent, WHITE, 0.6)).map((v) => v / 255);
      const scatter = (behindSun: boolean) => {
        // The dust needs WebGL. Without it the worlds go round clean rails.
        if (!pane) return;
        let n = 0;
        for (let i = 0; i < DUST; i++) {
          const a = angle[i] + age * WORLDS[world[i]].drift + yaw;
          if (Math.cos(a) > 0 === behindSun) put(sheet, n++, px[i], py[i], ps[i] * 3.9, tints[world[i]], pa[i]);
        }
        // What the comet sheds.
        for (const p of shedding) {
          if (p.left <= 0 || p.y > 0 !== behindSun) continue;
          const [x, y, k] = seen(p.x, p.y, p.z);
          const a = p.left / p.life;
          put(sheet, n++, x, y, 6.5 * k * a * (R / 330) + 1, pale, a);
        }
        g.globalCompositeOperation = glow;
        g.drawImage(glowing().draw(sheet, n, w, high, accent, light), 0, 0, w, high);
        g.globalCompositeOperation = 'source-over';
      };

      const [sunX, sunY] = seen(0, 0, 0);
      const halo = (x: number, y: number, r: number, c: RGB, a: number) => {
        const f = g.createRadialGradient(x, y, 0, x, y, r);
        f.addColorStop(0, rgba(c, a));
        f.addColorStop(0.35, rgba(c, a * 0.32));
        f.addColorStop(1, rgba(c, 0));
        g.fillStyle = f;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      };
      const ball = (x: number, y: number, r: number, c: RGB) => {
        const [dx, dy] = [sunX - x, sunY - y];
        const d = Math.hypot(dx, dy) || 1;
        const f = g.createRadialGradient(x + (dx / d) * r * 0.62, y + (dy / d) * r * 0.62, r * 0.05, x, y, r * 1.05);
        f.addColorStop(0, rgba(blend(c, WHITE, 0.8), 1));
        f.addColorStop(0.42, rgba(c, 1));
        f.addColorStop(0.82, rgba(blend(c, [6, 8, 18], 0.8), 1));
        f.addColorStop(1, rgba(blend(c, [6, 8, 18], 0.62), 1));
        g.fillStyle = f;
        g.beginPath();
        g.arc(x, y, r, 0, TAU);
        g.fill();
      };
      const where = (k: number, a = at[k], r: number = WORLDS[k].ring) => seen(r * Math.sin(a), r * Math.cos(a), swell(r));

      const sun = () => {
        g.globalCompositeOperation = glow;
        halo(sunX, sunY, R * (0.5 + 0.07 * beat), accent, light ? 0.3 : 0.42);
        halo(sunX, sunY, R * (0.17 + 0.05 * beat), light ? accent : WHITE, 0.9);
        // Two flares turning against each other.
        for (const [turn, long] of [[age * 0.16, 0.34], [-age * 0.11 + 0.8, 0.24]] as const) {
          for (let i = 0; i < 4; i++) {
            const a = turn + (i * Math.PI) / 2;
            const reach = R * long * (0.8 + 0.25 * beat);
            const f = g.createLinearGradient(sunX, sunY, sunX + Math.cos(a) * reach, sunY + Math.sin(a) * reach);
            f.addColorStop(0, rgba(light ? accent : WHITE, 0.55));
            f.addColorStop(1, rgba(accent, 0));
            g.strokeStyle = f;
            g.lineWidth = R * 0.006;
            g.beginPath();
            g.moveTo(sunX, sunY);
            g.lineTo(sunX + Math.cos(a) * reach, sunY + Math.sin(a) * reach);
            g.stroke();
          }
        }
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = rgba(light ? blend(accent, WHITE, 0.55) : blend(accent, WHITE, 0.92), 1);
        g.beginPath();
        g.arc(sunX, sunY, R * (0.05 + 0.007 * beat), 0, TAU);
        g.fill();
      };
      const hours = () => {
        const [x, y, k] = where(0);
        const r = R * WORLDS[0].size * k;
        const band = (from: number) => {
          for (const [wide, a, thick] of [[1.62, 0.75, 0.16], [1.98, 0.42, 0.1]] as const) {
            g.strokeStyle = rgba(blend(warm, WHITE, 0.45), a);
            g.lineWidth = r * thick;
            g.beginPath();
            g.ellipse(x, y, r * wide, r * wide * 0.34, roll - 0.32, from, from + Math.PI);
            g.stroke();
          }
        };
        g.globalCompositeOperation = glow;
        halo(x, y, r * 3.4, warm, light ? 0.22 : 0.34);
        g.globalCompositeOperation = 'source-over';
        band(Math.PI);
        ball(x, y, r, warm);
        band(0);
      };
      const minutes = () => {
        const [x, y, k] = where(1);
        const r = R * WORLDS[1].size * k;
        const m = age * 1.25;
        const [mx, my] = [x + Math.cos(m) * r * 2.3, y + Math.sin(m) * r * 0.85];
        const moon = () => ball(mx, my, r * 0.27, light ? [120, 126, 140] : [226, 230, 240]);
        g.globalCompositeOperation = glow;
        halo(x, y, r * 3.6, accent, light ? 0.26 : 0.42);
        g.globalCompositeOperation = 'source-over';
        if (Math.sin(m) < 0) moon();
        ball(x, y, r, accent);
        if (Math.sin(m) >= 0) moon();
      };
      const seconds = () => {
        const [x, y, k] = where(2);
        g.globalCompositeOperation = glow;
        g.lineCap = 'round';
        for (let i = 0; i < 52; i++) {
          const [x0, y0, k0] = where(2, at[2] - (i / 52) * 1.35);
          const [x1, y1] = where(2, at[2] - ((i + 1.2) / 52) * 1.35);
          const left = (1 - i / 52) ** 2;
          g.strokeStyle = rgba(blend(accent, ink, left), left * 0.75);
          g.lineWidth = R * 0.021 * k0 * left + 0.4;
          g.beginPath();
          g.moveTo(x0, y0);
          g.lineTo(x1, y1);
          g.stroke();
        }
        const r = R * WORLDS[2].size * k;
        halo(x, y, r * (6 + beat * 3), light ? accent : blend(accent, WHITE, 0.6), 0.85);
        g.fillStyle = rgba(ink, 1);
        g.beginPath();
        g.arc(x, y, r * 0.62, 0, TAU);
        g.fill();
        g.globalCompositeOperation = 'source-over';
      };

      const bodies = [hours, minutes, seconds].map((draw, k) => ({ draw, away: Math.cos(at[k] + yaw) * WORLDS[k].ring }));
      const inTurn = (behindSun: boolean) => bodies.filter((b) => b.away > 0 === behindSun).sort((a, b) => b.away - a.away);
      scatter(true);
      for (const b of inTurn(true)) b.draw();
      sun();
      scatter(false);
      for (const b of inTurn(false)) b.draw();
      g.globalAlpha = 1;
    },
  };
}
