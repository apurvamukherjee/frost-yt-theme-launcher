import { audio } from './audio.ts';
import { h } from './dom.ts';
import { media } from './track.ts';

type Drawer = (data: Uint8Array | null, level: number) => void;

/**
 * One animation loop for every audio-reactive element: the bars over the player
 * dock, the glow behind the cover on the player page, and the Listening Room ring.
 * It only runs while something is playing, the tab is visible and the feature is on.
 */
export class Visualizer {
  private canvas = h('canvas', { id: 'frost-viz', 'aria-hidden': 'true' });
  private g = this.canvas.getContext('2d');
  private raf = 0;
  private enabled = false;
  private accent = '#9db4ff';
  private drawers = new Set<Drawer>();
  private smooth: Float32Array = new Float32Array(48);
  private pulseEl: HTMLElement | null = null;

  constructor() {
    const kick = () => this.sync();
    document.addEventListener('play', kick, true);
    document.addEventListener('pause', kick, true);
    document.addEventListener('visibilitychange', kick);
    window.addEventListener('pointerdown', () => setTimeout(kick, 50), true);
  }

  mount(): void {
    if (!this.canvas.isConnected) document.body.append(this.canvas);
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    this.sync();
  }

  setAccent(color: string): void {
    this.accent = color;
  }

  /** Extra per-frame drawers (the Listening Room). */
  add(d: Drawer): () => void {
    this.drawers.add(d);
    this.sync();
    return () => {
      this.drawers.delete(d);
      this.sync();
    };
  }

  private playing(): boolean {
    const m = media();
    return !!m && !m.paused && !m.ended;
  }

  sync(): void {
    const want = this.enabled && !document.hidden && this.playing();
    if (want && !audio.live) void audio.connect().then((ok) => ok && this.sync());
    if (want && !this.raf) this.raf = requestAnimationFrame(this.frame);
    if (!want) this.stop();
  }

  private stop(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.canvas.classList.remove('is-live');
    this.clearPulse();
    for (const d of this.drawers) d(null, 0);
  }

  private clearPulse(): void {
    if (this.pulseEl) {
      this.pulseEl.classList.remove('frost-pulse');
      this.pulseEl.style.removeProperty('--frost-level');
      this.pulseEl = null;
    }
  }

  private frame = (): void => {
    this.raf = 0;
    if (!(this.enabled && !document.hidden && this.playing())) return this.stop();
    const data = audio.sample();
    const level = audio.level(data);
    this.drawBars(data);
    this.pulse(level, !!data);
    for (const d of this.drawers) d(data, level);
    this.raf = requestAnimationFrame(this.frame);
  };

  private pulse(level: number, live: boolean): void {
    const open = document.documentElement.classList.contains('frost-page-open');
    const el = open && live ? document.querySelector<HTMLElement>('ytmusic-player-page ytmusic-player#player') : null;
    if (el !== this.pulseEl) this.clearPulse();
    if (!el) return;
    this.pulseEl = el;
    el.classList.add('frost-pulse');
    el.style.setProperty('--frost-level', level.toFixed(3));
  }

  private drawBars(data: Uint8Array | null): void {
    const g = this.g;
    const bar = document.querySelector('ytmusic-player-bar');
    if (!g || !bar || !data || document.documentElement.classList.contains('frost-room-open')) {
      this.canvas.classList.remove('is-live');
      return;
    }
    const r = bar.getBoundingClientRect();
    if (r.height === 0) return;
    const H = 34;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(r.width * 0.5);
    const left = r.left + (r.width - W) / 2;
    const st = this.canvas.style;
    st.left = `${left}px`;
    st.top = `${r.top - H}px`;
    st.width = `${W}px`;
    st.height = `${H}px`;
    if (this.canvas.width !== Math.round(W * dpr) || this.canvas.height !== Math.round(H * dpr)) {
      this.canvas.width = Math.round(W * dpr);
      this.canvas.height = Math.round(H * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    const n = this.smooth.length;
    const usable = Math.floor(data.length * 0.62);
    for (let i = 0; i < n; i++) {
      // Log-ish spread so bass doesn't hog the row.
      const a = Math.floor(Math.pow(i / n, 1.6) * usable);
      const b = Math.max(a + 1, Math.floor(Math.pow((i + 1) / n, 1.6) * usable));
      let s = 0;
      for (let k = a; k < b; k++) s += data[k];
      const v = s / (b - a) / 255;
      this.smooth[i] += (v - this.smooth[i]) * 0.35;
    }
    const grad = g.createLinearGradient(0, H, 0, 0);
    grad.addColorStop(0, this.accent);
    grad.addColorStop(1, 'transparent');
    g.fillStyle = grad;
    const slot = W / 2 / n;
    const bw = Math.max(1.5, slot * 0.55);
    for (let i = 0; i < n; i++) {
      const bh = Math.max(1.5, Math.pow(this.smooth[i], 1.3) * (H - 4));
      for (const side of [-1, 1]) {
        const x = W / 2 + side * (i * slot + slot / 2) - bw / 2;
        g.beginPath();
        g.roundRect(x, H - bh, bw, bh, bw / 2);
        g.fill();
      }
    }
    this.canvas.classList.add('is-live');
  }
}
