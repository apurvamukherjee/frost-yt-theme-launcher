import { h } from './dom.ts';
import { isPlaying, media } from './track.ts';

interface Graph {
  ctx: AudioContext;
  analyser: AnalyserNode;
  el: HTMLMediaElement;
}

/**
 * Taps YouTube Music's audio. Web Audio can't hand a media element back once it
 * has taken it, so this happens only after the visualizer is turned on and
 * shown, and the graph stays connected (to the speakers) for the page's life.
 */
let graph: Graph | null = null;
let hooking: Promise<Graph | null> | null = null;

async function hook(): Promise<Graph | null> {
  const el = media();
  if (!el) return null;
  if (graph) return graph.el === el ? graph : null;
  // Cross-origin media would come out of the graph as silence. YouTube Music plays through MediaSource (blob:).
  if (!el.currentSrc.startsWith('blob:')) return null;
  if (!navigator.userActivation.hasBeenActive) return null;
  const ctx = new AudioContext();
  await ctx.resume();
  // A suspended context would mute the music the moment the element is connected.
  if (ctx.state !== 'running') {
    await ctx.close();
    return null;
  }
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  analyser.smoothingTimeConstant = 0.82;
  ctx.createMediaElementSource(el).connect(analyser);
  analyser.connect(ctx.destination);
  ctx.addEventListener('statechange', () => {
    if (ctx.state === 'suspended' && isPlaying()) void ctx.resume();
  });
  graph = { ctx, analyser, el };
  return graph;
}

const BARS = 48;

/** Soft mirrored bars in the cover's accent colour, rising from the floor of the Listening Room. */
export class Visualizer {
  readonly el: HTMLCanvasElement;
  private enabled = false;
  private visible = false;
  private raf = 0;
  private bins: Uint8Array<ArrayBuffer> | null = null;
  private accent = '#9db4ff';
  private readonly onPlay = () => this.start();

  constructor() {
    this.el = h('canvas', { class: 'frost-viz', 'aria-hidden': 'true' });
    document.addEventListener('play', this.onPlay, true);
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    this.el.hidden = !on;
    this.start();
  }

  setVisible(on: boolean): void {
    this.visible = on;
    this.start();
  }

  private start(): void {
    if (this.raf || !this.enabled || !this.visible || !isPlaying()) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    hooking ??= hook().finally(() => {
      hooking = null;
    });
    void hooking
      .then((g) => {
        if (!g || this.raf) return;
        this.bins = new Uint8Array(g.analyser.frequencyBinCount);
        this.accent = getComputedStyle(document.documentElement).getPropertyValue('--frost-accent').trim() || this.accent;
        const step = () => {
          this.raf = 0;
          if (!this.enabled || !this.visible || !isPlaying()) return this.clear();
          this.draw(g.analyser);
          this.raf = requestAnimationFrame(step);
        };
        this.raf = requestAnimationFrame(step);
      })
      .catch((err: unknown) => console.warn('Frost: the visualizer could not tap the audio', err));
  }

  private clear(): void {
    this.el.getContext('2d')?.clearRect(0, 0, this.el.width, this.el.height);
  }

  private draw(analyser: AnalyserNode): void {
    const c = this.el;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(c.clientWidth * dpr);
    const hgt = Math.round(c.clientHeight * dpr);
    if (!w || !hgt) return;
    if (c.width !== w || c.height !== hgt) {
      c.width = w;
      c.height = hgt;
    }
    const g = c.getContext('2d');
    if (!g || !this.bins) return;
    analyser.getByteFrequencyData(this.bins);
    g.clearRect(0, 0, w, hgt);
    const grad = g.createLinearGradient(0, hgt, 0, 0);
    grad.addColorStop(0, this.accent);
    grad.addColorStop(1, 'transparent');
    g.fillStyle = grad;
    // Music lives in the low bins; the top third of the spectrum is mostly empty.
    const usable = Math.floor(this.bins.length * 0.62);
    const slot = w / (BARS * 2);
    const barW = slot * 0.56;
    for (let i = 0; i < BARS; i++) {
      const v = this.bins[Math.floor((i / BARS) ** 1.4 * usable)] / 255;
      const bh = Math.max(2 * dpr, v * v * hgt);
      for (const x of [w / 2 + i * slot, w / 2 - (i + 1) * slot]) {
        g.beginPath();
        g.roundRect(x + (slot - barW) / 2, hgt - bh, barW, bh, barW / 2);
        g.fill();
      }
    }
  }
}
