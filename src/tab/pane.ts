import { Ear } from '../content/visuals/ear.ts';
import type { Gfx, Pair, Target } from '../content/visuals/gl.ts';
import { STAGE } from '../content/visuals/shaders.ts';
import { Stage } from '../content/visuals/stage.ts';
import type { Scene } from '../shared/home.ts';
import { FIT, GROW, WARM, WINDOW } from './ice.ts';

export interface Picture {
  /** Square, for the visualizer's looks. */
  square: HTMLCanvasElement;
  /** A small copy's pixels, for the looks' colours. */
  pixels: Uint8ClampedArray;
  /** The whole picture, for when it's shown as it is. */
  full: HTMLCanvasElement;
}

/** Draws the clock's digits, in CSS pixels, onto a canvas the size of the window. */
export type DrawDigits = (g: CanvasRenderingContext2D) => void;

const FPS = 30;
const MAX_PIXELS = 2.4e6;
/** How long a minute takes to turn. */
const TURN_S = 2.6;
/** How long warmth can take to leave the glass. */
const COOL_S = 9;

/**
 * The window a new tab looks out of: a wallpaper, and a sheet of ice over it that the pointer melts.
 * It draws only while something moves, and not at all in a tab you can't see.
 */
export class Pane {
  private readonly stage: Stage;
  private readonly g: Gfx;
  /** Never fed, so every look stays at its calmest: a new tab can't hear the music. */
  private readonly ear = new Ear();
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  private scene: Scene = 'drift';
  private ice = 0.7;
  private light = false;
  private glow: readonly number[] = [1, 1, 1];

  private picture: { tex: WebGLTexture; shape: number } | null = null;
  private view: Target | null = null;
  private blurred: Pair | null = null;
  private frost: Target | null = null;
  private heat: Pair | null = null;
  private was: WebGLTexture;
  private is: WebGLTexture;
  private draw: DrawDigits | null = null;
  private turn = 1;
  private scale = 1;

  private path: [number, number, number, number] | null = null;
  private pointer: [number, number] | null = null;
  private warmFor = 0;
  private stale = true;
  private raf = 0;
  private last = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.stage = new Stage(canvas);
    this.g = this.stage.g;
    this.was = this.g.picture(this.sheet(null));
    this.is = this.g.picture(this.sheet(null));
    window.addEventListener('resize', () => {
      this.redraw();
      this.wake();
    });
    window.addEventListener('scroll', () => this.wake(), { passive: true });
    window.addEventListener('pointermove', (e) => this.touch(e), { passive: true });
    document.addEventListener('visibilitychange', () => this.wake());
    this.calm.addEventListener('change', () => this.wake());
  }

  setPicture(p: Picture): void {
    if (this.picture) this.g.gl.deleteTexture(this.picture.tex);
    this.picture = { tex: this.g.picture(p.full), shape: p.full.width / p.full.height };
    this.stage.setCover(p.square, p.pixels);
    this.wake();
  }

  configure(v: { scene: Scene; ice: number; light: boolean; glow: readonly number[] }): void {
    this.scene = v.scene;
    this.ice = v.ice / 100;
    this.light = v.light;
    this.glow = v.glow;
    if (v.scene !== 'still') this.stage.setLook(v.scene);
    this.wake();
  }

  /** The digits to melt through the ice, or null for a clock that stands in front of it. `turning` when a minute has passed. */
  setDigits(draw: DrawDigits | null, turning: boolean): void {
    this.draw = draw;
    this.g.gl.deleteTexture(this.was);
    this.was = this.is;
    this.is = this.g.picture(this.sheet(draw));
    this.turn = turning && !this.calm.matches ? 0 : 1;
    this.wake();
  }

  /** The same digits again, where they stand now. */
  private redraw(): void {
    this.g.gl.deleteTexture(this.is);
    this.is = this.g.picture(this.sheet(this.draw));
    this.turn = 1;
  }

  private sheet(draw: DrawDigits | null): HTMLCanvasElement {
    const c = document.createElement('canvas');
    if (!draw) {
      c.width = c.height = 1;
      return c;
    }
    const s = this.density();
    c.width = Math.round(innerWidth * s);
    c.height = Math.round(innerHeight * s);
    const g = c.getContext('2d');
    if (!g) return c;
    g.scale(s, s);
    draw(g);
    return c;
  }

  private density(): number {
    return Math.min(devicePixelRatio, 1.5, Math.sqrt(MAX_PIXELS / (innerWidth * innerHeight)));
  }

  private touch(e: PointerEvent): void {
    if (this.calm.matches || !this.ice) return;
    const now: [number, number] = [e.clientX / innerWidth, 1 - e.clientY / innerHeight];
    const [x, y] = this.path ? [this.path[0], this.path[1]] : (this.pointer ?? now);
    this.path = [x, y, ...now];
    this.pointer = now;
    this.warmFor = COOL_S;
    this.wake();
  }

  private wake(): void {
    this.stale = true;
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    this.raf = 0;
    if (document.hidden) return;
    const elapsed = (now - this.last) / 1000;
    // A little early is on time: frames arrive a hair before or after the interval.
    if (!this.stale && elapsed < 1 / FPS - 0.004) {
      this.raf = requestAnimationFrame(this.tick);
      return;
    }
    this.last = now;
    this.stale = false;
    const dt = Math.min(Math.max(elapsed, 1 / 120), 0.1);
    this.fit();
    this.paint(dt);
    if (this.canvas.dataset.live === undefined && this.picture) this.canvas.dataset.live = '';
    if (this.moving) this.raf = requestAnimationFrame(this.tick);
  };

  private get moving(): boolean {
    // The stage only fades while it's drawn, so behind a still picture it would never finish.
    if (this.scene !== 'still' && this.stage.isFading) return true;
    return !this.calm.matches && (this.scene !== 'still' || this.turn < 1 || this.warmFor > 0);
  }

  private fit(): void {
    const s = this.density();
    const [w, h] = [Math.round(innerWidth * s), Math.round(innerHeight * s)];
    this.stage.resize(w, h);
    if (this.view && this.view.w === w && this.view.h === h) return;
    const { g } = this;
    if (this.view) g.free(this.view);
    if (this.frost) g.free(this.frost);
    this.blurred?.free();
    this.heat?.free();
    this.scale = s;
    this.view = g.target(w, h);
    this.frost = g.target(w, h);
    this.blurred = g.pair(Math.ceil(w / 6), Math.ceil(h / 6));
    this.heat = g.pair(Math.ceil(w / 5), Math.ceil(h / 5));
    g.draw(g.program(GROW), { uAspect: w / h }, this.frost);
  }

  private paint(dt: number): void {
    const { g, stage, view, blurred, frost, heat, picture } = this;
    if (!view || !blurred || !frost || !heat || !picture) return;
    const uAspect = view.w / view.h;
    if (this.scene === 'still') g.draw(g.program(FIT), { uAspect, uTex: picture.tex, uShape: picture.shape }, view);
    else stage.frame(this.calm.matches ? (stage.isFading ? 2 : 0) : dt, this.ear, view);

    const blur = g.program(STAGE.blur);
    blurred.step(blur, { uTex: view.tex, uDir: [0.7 / blurred.read.w, 0] });
    blurred.step(blur, { uTex: blurred.read.tex, uDir: [0, 0.7 / blurred.read.h] });

    this.warmFor = Math.max(0, this.warmFor - dt);
    if (this.warmFor > 0) {
      const at = this.path ?? [0, 0, 0, 0];
      heat.step(g.program(WARM), { uAspect, uHeat: heat.read.tex, uPx: [1 / heat.read.w, 1 / heat.read.h], uPath: at, uDt: dt, uWarm: this.path ? 1 : 0 });
      this.path = null;
    }
    this.turn = Math.min(1, this.turn + dt / TURN_S);
    g.draw(
      g.program(WINDOW),
      {
        uScene: view.tex,
        uBlurred: blurred.read.tex,
        uFrost: frost.tex,
        uHeat: heat.read.tex,
        uWas: this.was,
        uIs: this.is,
        uPx: [view.w, view.h],
        uHeatPx: [1 / heat.read.w, 1 / heat.read.h],
        uGlow: this.glow,
        uIce: this.ice,
        uLight: this.light ? 1 : 0,
        uTurn: this.turn,
        uScroll: (scrollY * this.scale) / view.h,
      },
      null,
    );
  }
}
