import { media } from './track.ts';

/**
 * Taps the page's media element for the visualizers.
 *
 * Routing a media element through Web Audio is one-way: once wired, its sound only
 * reaches the speakers through our AudioContext. So Frost wires it only after the
 * context is confirmed running (which needs a user gesture on the page), and resumes
 * the context on the next gesture if Chrome ever suspends it. Otherwise music could
 * go silent.
 */
class AudioTap {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private wired = new WeakSet<HTMLMediaElement>();
  private freq: Uint8Array<ArrayBuffer> = new Uint8Array(0);
  private pending = false;

  constructor() {
    const resume = () => {
      if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    };
    window.addEventListener('pointerdown', resume, true);
    window.addEventListener('keydown', resume, true);
  }

  /** Try to connect; safe to call often. Resolves true once data is flowing. */
  async connect(): Promise<boolean> {
    const el = media();
    if (!el) return false;
    if (this.wired.has(el)) return this.ctx?.state === 'running';
    if (this.pending) return false;
    if (!navigator.userActivation?.hasBeenActive) return false;
    this.pending = true;
    try {
      this.ctx ??= new AudioContext({ latencyHint: 'playback' });
      if (this.ctx.state !== 'running') await this.ctx.resume().catch(() => undefined);
      if (this.ctx.state !== 'running') return false;
      if (!this.analyser) {
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 512;
        this.analyser.smoothingTimeConstant = 0.78;
        this.analyser.connect(this.ctx.destination);
        this.freq = new Uint8Array(this.analyser.frequencyBinCount);
      }
      const src = this.ctx.createMediaElementSource(el);
      src.connect(this.analyser);
      this.wired.add(el);
      return true;
    } catch (err) {
      console.debug('[Frost] visualizer unavailable:', err);
      return false;
    } finally {
      this.pending = false;
    }
  }

  get live(): boolean {
    const el = media();
    return !!el && this.wired.has(el) && this.ctx?.state === 'running';
  }

  /** Frequency magnitudes 0-255, or null when not connected. */
  sample(): Uint8Array | null {
    if (!this.analyser || !this.live) return null;
    this.analyser.getByteFrequencyData(this.freq);
    return this.freq;
  }

  /** Low-end energy 0-1 from the last sample. */
  level(data: Uint8Array | null): number {
    if (!data) return 0;
    let sum = 0;
    const n = Math.min(12, data.length);
    for (let i = 1; i < n; i++) sum += data[i];
    return Math.min(1, sum / ((n - 1) * 255));
  }
}

export const audio = new AudioTap();
