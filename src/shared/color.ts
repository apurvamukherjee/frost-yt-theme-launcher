// Colour maths used by the theme engine. Pure functions, no DOM, so they run in
// the service worker, the content script, the popup and the tests alike.

export type RGB = readonly [number, number, number];
export interface HSL {
  h: number; // 0-360
  s: number; // 0-1
  l: number; // 0-1
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function rgbToHsl([r, g, b]: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h * 60, s, l };
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const hh = (((h % 360) + 360) % 360) / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const ch = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [Math.round(ch(hh + 1 / 3) * 255), Math.round(ch(hh) * 255), Math.round(ch(hh - 1 / 3) * 255)];
}

export function toHex([r, g, b]: RGB): string {
  return '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
}

export function fromHex(hex: string): RGB {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) throw new Error(`Not a 6-digit hex colour: ${hex}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgba([r, g, b]: RGB, a: number): string {
  return `rgba(${r}, ${g}, ${b}, ${+a.toFixed(3)})`;
}

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function luminance([r, g, b]: RGB): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a: RGB, b: RGB): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Move lightness away from `bg` (up on dark, down on light) until `fg` reads at the given WCAG ratio. */
export function pushToContrast(fg: HSL, bg: RGB, min: number): HSL {
  const step = luminance(bg) > 0.4 ? -0.02 : 0.02;
  let c = { ...fg };
  const room = () => (step > 0 ? c.l < 0.95 : c.l > 0.05);
  while (contrast(hslToRgb(c), bg) < min && room()) c = { ...c, l: clamp(c.l + step, 0.05, 0.95) };
  return c;
}

export interface Seeds {
  /** Most common colour in the image. */
  dominant: RGB;
  /** Most striking saturated colour, or null for grey or near-grey artwork. */
  vibrant: RGB | null;
}

/**
 * Pick two seed colours from raw RGBA pixels (a small downscaled image is enough).
 * Pixels are grouped into 4-bit-per-channel buckets; the dominant seed is the fullest
 * bucket, the vibrant seed is the bucket that best trades size for saturation.
 */
export function pickSeeds(data: Uint8ClampedArray | Uint8Array): Seeds {
  const count = new Uint32Array(4096);
  const sum = new Float64Array(4096 * 3);
  let total = 0;
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    count[k]++;
    sum[k * 3] += r;
    sum[k * 3 + 1] += g;
    sum[k * 3 + 2] += b;
    total++;
  }
  if (total === 0) return { dominant: [24, 24, 28], vibrant: null };

  const avg = (k: number): RGB => [sum[k * 3] / count[k], sum[k * 3 + 1] / count[k], sum[k * 3 + 2] / count[k]];
  let domKey = 0;
  let vibKey = -1;
  let vibScore = 0;
  const minCount = Math.max(1, total * 0.004);
  for (let k = 0; k < 4096; k++) {
    if (count[k] === 0) continue;
    if (count[k] > count[domKey]) domKey = k;
    if (count[k] < minCount) continue;
    const { s, l } = rgbToHsl(avg(k));
    if (s < 0.28 || l < 0.18 || l > 0.86) continue;
    const score = Math.pow(count[k], 0.55) * s * (1 - Math.abs(l - 0.55));
    if (score > vibScore) {
      vibScore = score;
      vibKey = k;
    }
  }
  const round = (c: RGB): RGB => [Math.round(c[0]), Math.round(c[1]), Math.round(c[2])];
  return { dominant: round(avg(domKey)), vibrant: vibKey >= 0 ? round(avg(vibKey)) : null };
}

export { clamp };
