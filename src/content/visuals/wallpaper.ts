import { artAtSize } from '../../shared/art.ts';
import { MSG } from '../../shared/player.ts';
import type { VisualChoice } from '../../shared/visuals.ts';
import { h } from '../dom.ts';
import { isPlaying, media } from '../track.ts';
import { Ear, FFT_SIZE } from './ear.ts';
import { Stage } from './stage.ts';
import { openTap, type Tap } from './tap.ts';

export interface VisualSettings {
  on: boolean;
  room: VisualChoice;
  app: VisualChoice;
  /** 0-100. */
  reaction: number;
}

type Place = 'room' | 'app';

/** Behind the app every frame also makes Verglas's glass blur again, so it draws half as often and smaller. */
const COST: Readonly<Record<Place, { fps: number; density: number; pixels: number; reaction: number }>> = {
  room: { fps: 60, density: 1.5, pixels: 2.4e6, reaction: 1 },
  app: { fps: 30, density: 1, pixels: 1.2e6, reaction: 0.6 },
};
/** How long to keep drawing after the music stops, for everything to settle. */
const SETTLE_S = 5;
const SQUARE = 768;
/** How often to ask again for a cover that didn't load. */
const ART_TRIES = 3;

/**
 * The visualizer: one canvas that fills the Listening Room while it's open and
 * sits behind YouTube Music otherwise. Until it has a picture to show, or if this
 * browser can't draw it, its place stays empty and Verglas's still backdrop shows.
 */
export class Wallpaper {
  /** Goes behind the app. */
  readonly appHost = h('div', { class: 'verglas-viz' });
  /** Goes behind the Listening Room. */
  readonly roomHost = h('div', { class: 'verglas-viz' });

  private want: VisualSettings = { on: false, room: 'off', app: 'off', reaction: 60 };
  private roomOpen = false;
  private canvas: HTMLCanvasElement | null = null;
  private stage: Stage | null = null;
  private broken = false;
  private art: string | null = null;
  private shownArt: string | null = null;
  private artTries = 0;

  private readonly ear = new Ear();
  private readonly spectrum = new Float32Array(FFT_SIZE / 2);
  private tap: Tap | null = null;
  private sinceTap = 9;

  private raf = 0;
  private last = 0;
  private quiet = 0;
  private size = '';
  private sizeSince = 0;
  /** Lowered when this machine can't keep up. */
  private detail = 1;
  private late = 0;
  private lastPointer: { x: number; y: number } | null = null;
  private readonly still = window.matchMedia('(prefers-reduced-motion: reduce)');

  constructor() {
    document.addEventListener('play', () => this.wake(), true);
    window.addEventListener('resize', () => this.wake());
    window.addEventListener('pointermove', (e) => this.stir(e), { passive: true });
    this.still.addEventListener('change', () => this.wake());
  }

  configure(v: VisualSettings): void {
    this.want = v;
    this.wake();
  }

  setRoomOpen(open: boolean): void {
    this.roomOpen = open;
    this.wake();
  }

  setArt(url: string | null): void {
    // The bar drops its cover for a moment between songs; keep the last one up until the next arrives.
    if (!url) return;
    this.art = url;
    this.artTries = 0;
    this.wake();
  }

  private get place(): Place {
    return this.roomOpen ? 'room' : 'app';
  }

  /** The look to draw right now, or null when there's nothing to draw. */
  private get look() {
    const choice = this.want[this.place];
    return this.want.on && !this.broken && !this.still.matches && this.art && choice !== 'off' ? choice : null;
  }

  private wake(): void {
    this.quiet = 0;
    if (!this.look) {
      this.appHost.classList.remove('is-live');
      this.roomHost.classList.remove('is-live');
      return;
    }
    this.loadArt();
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    this.raf = 0;
    const look = this.look;
    if (!look) return;
    const cost = COST[this.place];
    const elapsed = (now - this.last) / 1000;
    // A little early is on time: frames arrive a hair before or after the interval.
    if (elapsed < 1 / cost.fps - 0.004) {
      this.raf = requestAnimationFrame(this.tick);
      return;
    }
    this.last = now;
    try {
      const stage = this.prepare(now);
      if (stage?.hasCover) {
        const dt = Math.min(elapsed, 0.1);
        stage.amount = (0.1 + this.want.reaction * 0.015) * cost.reaction;
        stage.setLook(look);
        this.listen(dt);
        stage.frame(dt, this.ear);
        this.reveal();
        this.keepUp(elapsed, 1 / cost.fps);
        this.quiet = isPlaying() ? 0 : this.quiet + dt;
        // Everything has settled; the last frame stays up without costing anything.
        if (this.quiet > SETTLE_S && !stage.isFading) return;
      }
    } catch (err: unknown) {
      this.giveUp(err);
      return;
    }
    this.raf = requestAnimationFrame(this.tick);
  };

  /** The stage, in the right place at the right size. */
  private prepare(now: number): Stage | null {
    const host = this.place === 'room' ? this.roomHost : this.appHost;
    if (!this.canvas || !this.stage) {
      this.canvas = h('canvas', { 'aria-hidden': 'true' });
      this.canvas.addEventListener('webglcontextlost', () => this.reset());
      this.stage = new Stage(this.canvas);
      this.shownArt = null;
      this.loadArt();
    }
    if (this.canvas.parentElement !== host) {
      host.append(this.canvas);
      this.size = '';
    }
    const cost = COST[this.place];
    const w = host.clientWidth;
    const tall = host.clientHeight;
    if (!w || !tall) return null;
    const scale = Math.min(window.devicePixelRatio || 1, cost.density, Math.sqrt(cost.pixels / (w * tall))) * this.detail;
    const size = `${Math.max(2, Math.round(w * scale))}x${Math.max(2, Math.round(tall * scale))}`;
    if (size !== this.size) {
      // Dragging a window edge changes the size every frame; the canvas stretches until it stops.
      const first = this.size === '';
      this.size = size;
      this.sizeSince = first ? -Infinity : now;
    }
    if (now - this.sizeSince > 250) {
      const [cw, ch] = size.split('x').map(Number);
      this.stage.resize(cw, ch);
    }
    return this.stage;
  }

  private reveal(): void {
    const live = this.place === 'room' ? this.roomHost : this.appHost;
    live.classList.add('is-live');
    (live === this.roomHost ? this.appHost : this.roomHost).classList.remove('is-live');
  }

  private listen(dt: number): void {
    const el = media();
    if (!el || !isPlaying()) return this.ear.rest(dt);
    this.sinceTap += dt;
    if (this.tap?.el !== el && this.sinceTap > 1) {
      this.sinceTap = 0;
      openTap()
        .then((t) => (this.tap = t))
        .catch((err: unknown) => console.warn('Verglas: the visualizer cannot hear the music, so it will only drift', err));
    }
    if (this.tap?.el !== el || el.muted || el.volume === 0) return this.ear.rest(dt);
    this.tap.analyser.getFloatFrequencyData(this.spectrum);
    this.ear.feed(this.spectrum, this.tap.ctx.sampleRate, dt, 1 / Math.max(0.02, el.volume));
  }

  /** Draw fewer pixels if frames keep arriving late. */
  private keepUp(elapsed: number, budget: number): void {
    // A long gap is the tab coming back from the background, not a slow frame.
    if (elapsed > 0.5) return;
    this.late = Math.max(0, this.late + (elapsed > budget * 1.6 ? 1 : -0.5));
    if (this.late > 45 && this.detail > 0.5) {
      this.detail = Math.max(0.5, this.detail * 0.75);
      this.late = 0;
    }
  }

  private loadArt(): void {
    const { stage, art } = this;
    if (!stage || !art || art === this.shownArt) return;
    this.shownArt = art;
    squareArt(art)
      .then((square) => {
        if (this.art !== art || this.stage !== stage) return;
        stage.setCover(square.canvas, square.pixels);
        this.wake();
      })
      .catch((err: unknown) => {
        console.warn('Verglas: the visualizer could not load the cover', err);
        if (this.shownArt !== art) return;
        // Left as shown after the last try, so a cover that never loads isn't asked for on every wake.
        if (++this.artTries >= ART_TRIES) return;
        window.setTimeout(() => {
          if (this.shownArt !== art) return;
          this.shownArt = null;
          this.wake();
        }, 2000 * this.artTries);
      });
  }

  private stir(e: PointerEvent): void {
    if (!this.roomOpen || !this.stage || !this.raf) return;
    const p = this.stage.pointer;
    const x = e.clientX / window.innerWidth;
    const y = 1 - e.clientY / window.innerHeight;
    const push = (v: number, d: number) => Math.min(3, Math.max(-3, v + d * 6));
    if (this.lastPointer) {
      p[2] = push(p[2], (x - this.lastPointer.x) * this.stage.aspect);
      p[3] = push(p[3], y - this.lastPointer.y);
    }
    p[0] = x;
    p[1] = y;
    this.lastPointer = { x, y };
  }

  /** The browser took the graphics context back (the GPU restarted, or too many tabs use one). Start over. */
  private reset(): void {
    this.canvas?.remove();
    this.canvas = null;
    this.stage = null;
    this.size = '';
    this.wake();
  }

  private giveUp(err: unknown): void {
    this.broken = true;
    this.canvas?.remove();
    this.wake();
    console.warn('Verglas: the visualizer cannot run here, so the still backdrop stays', err);
  }
}

/** The cover as a square canvas, centre-cropped, with a small copy of its pixels for picking colours. */
async function squareArt(url: string): Promise<{ canvas: HTMLCanvasElement; pixels: Uint8ClampedArray }> {
  // Read by the service worker: pixels from another site can't be used in WebGL.
  const res = (await chrome.runtime.sendMessage({ type: MSG.art, url: artAtSize(url, SQUARE) })) as { art?: string | null } | undefined;
  if (!res?.art) throw new Error('No artwork came back');
  const img = new Image();
  img.src = res.art;
  await img.decode();
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const paint = (size: number) => {
    const canvas = h('canvas', { width: size, height: size });
    const g = canvas.getContext('2d');
    if (!g) throw new Error('No 2D context');
    g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
    return { canvas, g };
  };
  return { canvas: paint(SQUARE).canvas, pixels: paint(40).g.getImageData(0, 0, 40, 40).data };
}
