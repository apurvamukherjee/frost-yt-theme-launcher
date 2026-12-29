type Colour = readonly [number, number, number];

/** Weighted for how different two colours look; green counts most. */
const distance = (a: Colour, b: Colour) => 2 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 3 * (a[2] - b[2]) ** 2;

export const PALETTE_SIZE = 6;

/** Six colours (0-1 each) that describe a picture, most common first, from raw RGBA pixels. */
export function describe(data: Uint8ClampedArray | Uint8Array): Colour[] {
  const px: Colour[] = [];
  for (let i = 0; i + 3 < data.length; i += 4) px.push([data[i] / 255, data[i + 1] / 255, data[i + 2] / 255]);
  if (!px.length) return Array.from({ length: PALETTE_SIZE }, (): Colour => [0.1, 0.1, 0.12]);

  // Start from the colours farthest apart, so a small bright detail gets a place of its own.
  let centres: Colour[] = [px[px.length >> 1]];
  while (centres.length < PALETTE_SIZE) {
    const gap = (p: Colour) => Math.min(...centres.map((c) => distance(p, c)));
    centres.push(px.reduce((best, p) => (gap(p) > gap(best) ? p : best)));
  }
  let counts: number[] = [];
  for (let round = 0; round < 12; round++) {
    const sums = centres.map(() => [0, 0, 0, 0]);
    for (const p of px) {
      let near = 0;
      for (let j = 1; j < PALETTE_SIZE; j++) if (distance(p, centres[j]) < distance(p, centres[near])) near = j;
      const s = sums[near];
      s[0] += p[0];
      s[1] += p[1];
      s[2] += p[2];
      s[3]++;
    }
    centres = centres.map((c, j): Colour => (sums[j][3] ? [sums[j][0] / sums[j][3], sums[j][1] / sums[j][3], sums[j][2] / sums[j][3]] : c));
    counts = sums.map((s) => s[3]);
  }
  return centres.map((c, j) => ({ c, n: counts[j] })).sort((a, b) => b.n - a.n).map(({ c }) => c);
}
