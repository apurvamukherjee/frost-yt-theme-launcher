/** Turns the audio spectrum into the few numbers the looks move to. Pure, so it runs in the tests. */

export const FFT_SIZE = 2048;
export const BANDS = 48;

const LOW_HZ = 45;
const HIGH_HZ = 11000;
/** Quietest level that counts as each range's peak, so silence isn't amplified into movement. */
const FLOOR = { bass: 0.03, mid: 0.012, high: 0.0015 } as const;
type Range = keyof typeof FLOOR;

/** Move toward a target at a rate that doesn't depend on the frame rate. */
export function ease(from: number, to: number, dt: number, up: number, down = up): number {
  return from + (to - from) * (1 - Math.exp(-dt / (to > from ? up : down)));
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export class Ear {
  /** How busy the song is, 0-1, over a second or so. */
  energy = 0;
  bass = 0;
  mid = 0;
  high = 0;
  /** Jumps on a kick and falls away. */
  kick = 0;
  /** Strength of a kick or hat, only on the frame it lands. */
  kickHit = 0;
  hatHit = 0;
  readonly bands = new Float32Array(BANDS);

  private readonly peak = { ...FLOOR } as Record<Range, number>;
  private readonly bandPeak = new Float32Array(BANDS).fill(0.004);
  private slowBass = 0;
  private slowHigh = 0;
  private meanJump = 0.05;
  private meanTick = 0.05;
  private sinceKick = 9;
  private sinceHat = 9;

  /**
   * `db` is AnalyserNode.getFloatFrequencyData with smoothing off. `gain` undoes the
   * player's volume, which scales what Web Audio hears.
   */
  feed(db: Float32Array, rate: number, dt: number, gain = 1): void {
    const amp = (lo: number, hi: number) => {
      const hz = rate / FFT_SIZE;
      let sum = 0;
      for (let i = Math.max(1, Math.round(lo / hz)); i <= Math.round(hi / hz) && i < db.length; i++) sum += 10 ** (db[i] / 10);
      return Math.sqrt(sum) * gain;
    };
    // Measured against the loudest it has been lately, so a quiet master moves as much as a loud one.
    const level = (range: Range, lo: number, hi: number) => {
      const v = amp(lo, hi);
      this.peak[range] = Math.max(v, FLOOR[range], this.peak[range] * Math.exp(-dt / 25));
      return v / this.peak[range];
    };
    const bass = level('bass', 36, 130);
    const mid = level('mid', 300, 2600);
    const high = level('high', 6000, 14000);

    this.bass = ease(this.bass, bass, dt, 0.03, 0.26);
    this.mid = ease(this.mid, mid, dt, 0.09, 0.45);
    this.high = ease(this.high, high, dt, 0.015, 0.14);
    // A full mix fills all three ranges; a lone pad only the mids.
    // Mastered songs measure 0.43-0.66 here; the top sits above that so a chorus still rises over its verse.
    this.energy = ease(this.energy, smoothstep(0.17, 0.75, 0.5 * this.bass + 0.35 * this.mid + 0.15 * this.high), dt, 0.5, 1.2);

    // A kick is bass that jumps clear of where it was a moment ago, not bass that is merely loud.
    const jump = Math.max(0, bass - this.slowBass);
    this.sinceKick += dt;
    this.kickHit = 0;
    if (jump > 0.14 + 1.5 * this.meanJump && this.sinceKick > 0.2) {
      this.kickHit = Math.min(1, 0.35 + jump);
      this.sinceKick = 0;
    }
    this.slowBass = ease(this.slowBass, bass, dt, 0.09);
    this.meanJump = ease(this.meanJump, jump, dt, 1.4);
    this.kick = Math.max(this.kickHit, this.kick * Math.exp(-dt / 0.24));

    const tick = Math.max(0, high - this.slowHigh);
    this.sinceHat += dt;
    this.hatHit = 0;
    if (tick > 0.12 + 1.4 * this.meanTick && this.sinceHat > 0.1) {
      this.hatHit = Math.min(1, 0.3 + tick);
      this.sinceHat = 0;
    }
    this.slowHigh = ease(this.slowHigh, high, dt, 0.06);
    this.meanTick = ease(this.meanTick, tick, dt, 1.2);

    const span = HIGH_HZ / LOW_HZ;
    for (let b = 0; b < BANDS; b++) {
      const lo = LOW_HZ * span ** (b / BANDS);
      const v = amp(lo, Math.max(lo + rate / FFT_SIZE, LOW_HZ * span ** ((b + 1) / BANDS)));
      this.bandPeak[b] = Math.max(v, 0.012 / (1 + b * 0.25), this.bandPeak[b] * Math.exp(-dt / 14));
      this.bands[b] = ease(this.bands[b], (v / this.bandPeak[b]) ** 1.3, dt, 0.03, 0.22);
    }
  }

  /** Nothing playing, or nothing to hear: let everything settle. */
  rest(dt: number): void {
    this.kickHit = this.hatHit = 0;
    this.energy = ease(this.energy, 0, dt, 1.1);
    for (const k of ['bass', 'mid', 'high', 'kick'] as const) this[k] = ease(this[k], 0, dt, 0.4);
    for (let b = 0; b < BANDS; b++) this.bands[b] = ease(this.bands[b], 0, dt, 0.5);
  }
}
