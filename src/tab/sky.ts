type RGB = readonly [number, number, number];
/** Hour, then the sky from top to horizon, then the light on it. */
type Hour = readonly [at: number, top: RGB, middle: RGB, low: RGB, sun: RGB];

const HOURS: readonly Hour[] = [
  [0, [7, 11, 30], [17, 24, 56], [38, 46, 86], [214, 224, 255]],
  [4.5, [12, 18, 48], [42, 44, 92], [104, 76, 118], [226, 220, 255]],
  [6.5, [44, 74, 138], [214, 142, 142], [255, 196, 128], [255, 236, 190]],
  [9, [58, 122, 200], [134, 184, 226], [226, 226, 214], [255, 250, 226]],
  [13, [38, 108, 196], [102, 168, 226], [198, 224, 236], [255, 255, 244]],
  [17, [52, 98, 172], [196, 158, 150], [255, 188, 112], [255, 232, 170]],
  [18.75, [36, 42, 104], [182, 78, 112], [255, 128, 84], [255, 206, 150]],
  [20.5, [14, 20, 54], [48, 42, 94], [110, 68, 112], [224, 224, 255]],
  [24, [7, 11, 30], [17, 24, 56], [38, 46, 86], [214, 224, 255]],
];

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB, a = 1) => `rgba(${c.map(Math.round).join(',')},${a})`;

export function skyAt(hour: number): { top: RGB; middle: RGB; low: RGB; sun: RGB } {
  const i = Math.max(0, HOURS.filter((k) => k[0] <= hour).length - 1);
  const [a, b] = [HOURS[i], HOURS[Math.min(i + 1, HOURS.length - 1)]];
  const t = b[0] > a[0] ? (hour - a[0]) / (b[0] - a[0]) : 0;
  return { top: mix(a[1], b[1], t), middle: mix(a[2], b[2], t), low: mix(a[3], b[3], t), sun: mix(a[4], b[4], t) };
}

/** The same numbers every time, so the ridges and stars stay put from tab to tab. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** A sky for the hour, with its sun or moon and three ridges going off into the haze. */
export function paintSky(g: CanvasRenderingContext2D, w: number, h: number, when: Date): void {
  const hour = when.getHours() + when.getMinutes() / 60;
  const { top, middle, low, sun } = skyAt(hour);
  const horizon = h * 0.72;
  const wash = g.createLinearGradient(0, 0, 0, horizon);
  wash.addColorStop(0, css(top));
  wash.addColorStop(0.62, css(middle));
  wash.addColorStop(1, css(low));
  g.fillStyle = wash;
  g.fillRect(0, 0, w, h);

  const day = hour >= 6 && hour < 19;
  const rnd = seeded(2027);
  const dark = Math.max(0, 1 - (top[0] + top[1] + top[2]) / 190);
  for (let i = 0; i < 260; i++) {
    const [x, y, r] = [rnd() * w, rnd() ** 1.6 * horizon, 0.5 + rnd() * 1.4];
    g.fillStyle = css([235, 240, 255], dark * (0.25 + 0.75 * rnd()));
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }

  // Across the sky once a day, and the moon once a night.
  const along = day ? (hour - 6) / 13 : ((hour + 5) % 24) / 11;
  const [x, y] = [w * (0.12 + 0.76 * along), horizon - Math.sin(Math.PI * along) * h * 0.52 - h * 0.03];
  const halo = g.createRadialGradient(x, y, 0, x, y, h * (day ? 0.7 : 0.36));
  halo.addColorStop(0, css(sun, day ? 0.75 : 0.4));
  halo.addColorStop(0.25, css(sun, day ? 0.24 : 0.1));
  halo.addColorStop(1, css(sun, 0));
  g.fillStyle = halo;
  g.fillRect(0, 0, w, h);
  g.fillStyle = css(sun);
  g.beginPath();
  g.arc(x, y, h * (day ? 0.05 : 0.036), 0, 7);
  g.fill();

  for (let ridge = 0; ridge < 3; ridge++) {
    const far = 1 - ridge / 2;
    const base = h * (0.68 + ridge * 0.1);
    const [a, b, c] = [rnd() * 6, rnd() * 6, rnd() * 6];
    g.fillStyle = css(mix(mix(top, [6, 10, 22], 0.72), low, far * 0.5));
    g.beginPath();
    g.moveTo(0, h);
    for (let px = 0; px <= w; px += 4) {
      const u = px / w;
      g.lineTo(px, base - h * (0.075 * Math.sin(u * (5 + ridge) + a) + 0.035 * Math.sin(u * 13 + b) + 0.012 * Math.sin(u * 41 + c)));
    }
    g.lineTo(w, h);
    g.fill();
  }
}
