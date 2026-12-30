import { Ear } from '../content/visuals/ear.ts';
import type { Gfx, Pair, Target } from '../content/visuals/gl.ts';
import { STAGE } from '../content/visuals/shaders.ts';
import { Stage } from '../content/visuals/stage.ts';
import type { GlassId, Scene } from '../shared/home.ts';
import { FIT, GROW, WARM, windowOf } from './glass.ts';

export interface Picture {
  /** Square, for the visualizer's looks. */
  square: HTMLCanvasElement;
  /** A small copy's pixels, for the looks' colours. */
  pixels: Uint8ClampedArray;
  /** The whole picture, for when it's shown as it is. */
  full: HTMLCanvasElement;
}

/** Draws the clock's digits, in CSS pixels, onto a canvas the size of the window, blurred by a share of their own size. Returns where they are, and that size. */
export type DrawDigits = (g: CanvasRenderingContext2D, blur: number) => { left: number; top: number; right: number; bottom: number; size: number };

/** How each glass treats warmth: how fast it's lost, for how many seconds at most, and how freely water runs down it. */
const WARMTH: Readonly<Record<GlassId, { cool: readonly [number, number]; lasts: number; wet: number }>> = {
  ice: { cool: [0.24, 0.025], lasts: 9, wet: 0 },
  rain: { cool: [0.16, 0.02], lasts: 11, wet: 0.7 },
  mist: { cool: [0.07, 0.009], lasts: 20, wet: 1 },
  stained: { cool: [0.75, 0.05], lasts: 5, wet: 0 },
  kintsugi: { cool: [0.4, 0.035], lasts: 7, wet: 0 },
};
/** How far the second copy of the digits is blurred: it's the depth of the metal, and the lead round them. */
const DEEP = 0.045;
const PICTURE_FADE_S = 1.2;
const FPS = 30;
const MAX_PIXELS = 2.4e6;
/** How long a minute takes to turn. */
const TURN_S = 2.6;

interface Hung {
  tex: WebGLTexture;
  shape: number;
}

/**
 * The window a new tab looks out of: a wallpaper, and glass over it that answers the pointer.
 * It draws only while something moves, and not at all in a tab you can't see.
 */
export class Pane {
  private readonly stage: Stage;
  private readonly g: Gfx;
  /** Never fed, so every look stays at its calmest: a new tab can't hear the music. */
  private readonly ear = new Ear();
  private readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  private scene: Scene = 'drift';
  private glass: GlassId = 'ice';
  private ice = 0.7;
  private light = false;
  private glow: readonly number[] = [1, 1, 1];

  private picture: Hung | null = null;
  private oldPicture: Hung | null = null;
  private pictureFade = 1;
  private view: Target | null = null;
  private blurred: Pair | null = null;
  private frost: Target | null = null;
  private grown: GlassId | null = null;
  private heat: Pair | null = null;
  private was: WebGLTexture;
  private is: WebGLTexture;
  private draw: DrawDigits | null = null;
  private turn = 1;
  private metal = false;
  private size = 0;
  private box: readonly [number, number, number, number] = [0, 0, 0, 0];
  private scale = 1;
  private time = 0;

  private path: [number, number, number, number] | null = null;
  private pointer: [number, number] | null = null;
  /** Where the light on the glass is, on its way to the pointer or wandering by itself. */
  private lamp: [number, number] = [0.5, 0.7];
  private pointedAt = -Infinity;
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
    if (this.oldPicture) this.g.gl.deleteTexture(this.oldPicture.tex);
    this.oldPicture = this.picture;
    this.picture = { tex: this.g.picture(p.full), shape: p.full.width / p.full.height };
    this.pictureFade = this.oldPicture && !this.calm.matches ? 0 : 1;
    this.stage.setCover(p.square, p.pixels);
    this.wake();
  }

  configure(v: { scene: Scene; glass: GlassId; ice: number; light: boolean; glow: readonly number[] }): void {
    this.scene = v.scene;
    this.glass = v.glass;
    this.ice = v.ice / 100;
    this.light = v.light;
    this.glow = v.glow;
    if (v.scene !== 'still') this.stage.setLook(v.scene);
    this.wake();
  }

  /** The digits to melt through the glass or cast in metal on it, or null for a clock that stands in front of it. `turning` when a minute has passed. */
  setDigits(draw: DrawDigits | null, turning: boolean, metal = false): void {
    this.draw = draw;
    this.metal = metal;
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
    g.fillRect(0, 0, c.width, c.height);
    g.scale(s, s);
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = '#0f0';
    draw(g, 0.011);
    g.fillStyle = '#f00';
    const at = draw(g, DEEP);
    const room = at.size * 0.16;
    this.size = at.size;
    this.box = [(at.left - room) / innerWidth, 1 - (at.bottom + room) / innerHeight, (at.right + room) / innerWidth, 1 - (at.top - room) / innerHeight];
    return c;
  }

  private density(): number {
    return Math.min(devicePixelRatio, 1.5, Math.sqrt(MAX_PIXELS / (innerWidth * innerHeight)));
  }

  private touch(e: PointerEvent): void {
    if (this.calm.matches || (!this.ice && !this.metal)) return;
    const now: [number, number] = [e.clientX / innerWidth, 1 - e.clientY / innerHeight];
    const [x, y] = this.path ? [this.path[0], this.path[1]] : (this.pointer ?? now);
    this.path = [x, y, ...now];
    this.pointer = now;
    this.pointedAt = this.time;
    this.warmFor = WARMTH[this.glass].lasts;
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
    // Ice is the one glass with nothing going on in it by itself.
    const alive = this.metal || (this.glass !== 'ice' && this.ice > 0);
    return !this.calm.matches && (alive || this.scene !== 'still' || this.turn < 1 || this.warmFor > 0 || this.pictureFade < 1);
  }

  private fit(): void {
    const s = this.density();
    const [w, h] = [Math.round(innerWidth * s), Math.round(innerHeight * s)];
    this.stage.resize(w, h);
    const { g } = this;
    if (this.view && this.frost && this.view.w === w && this.view.h === h) {
      if (this.grown !== this.glass) this.grow(this.frost);
      return;
    }
    if (this.view) g.free(this.view);
    if (this.frost) g.free(this.frost);
    this.blurred?.free();
    this.heat?.free();
    this.scale = s;
    this.view = g.target(w, h);
    this.frost = g.target(w, h);
    this.blurred = g.pair(Math.ceil(w / 6), Math.ceil(h / 6));
    this.heat = g.pair(Math.ceil(w / 5), Math.ceil(h / 5));
    this.grow(this.frost);
  }

  private grow(into: Target): void {
    this.g.draw(this.g.program(GROW[this.glass]), { uAspect: into.w / into.h }, into);
    this.grown = this.glass;
  }

  private moveLamp(dt: number): void {
    const { time, pointer, lamp } = this;
    const held = pointer && time - this.pointedAt < 3;
    const [x, y] = held ? pointer : [0.5 + 0.42 * Math.sin(time * 0.21), 0.62 + 0.25 * Math.sin(time * 0.33)];
    const k = 1 - Math.exp(-dt * (held ? 7 : 0.9));
    this.lamp = [lamp[0] + (x - lamp[0]) * k, lamp[1] + (y - lamp[1]) * k];
  }

  private paint(dt: number): void {
    const { g, stage, view, blurred, frost, heat, picture } = this;
    if (!view || !blurred || !frost || !heat || !picture) return;
    const uAspect = view.w / view.h;
    const { cool, wet } = WARMTH[this.glass];
    if (!this.calm.matches) this.time += dt;
    this.moveLamp(dt);
    this.pictureFade = Math.min(1, this.pictureFade + dt / PICTURE_FADE_S);
    const old = this.oldPicture ?? picture;
    if (this.scene === 'still') g.draw(g.program(FIT), { uAspect, uTex: picture.tex, uShape: picture.shape, uOld: old.tex, uOldShape: old.shape, uT: this.pictureFade ** 2 * (3 - 2 * this.pictureFade) }, view);
    else stage.frame(this.calm.matches ? (stage.isFading ? 2 : 0) : dt, this.ear, view);

    const blur = g.program(STAGE.blur);
    blurred.step(blur, { uTex: view.tex, uDir: [0.7 / blurred.read.w, 0] });
    blurred.step(blur, { uTex: blurred.read.tex, uDir: [0, 0.7 / blurred.read.h] });

    this.warmFor = Math.max(0, this.warmFor - dt);
    const uScroll = (scrollY * this.scale) / view.h;
    // Wet glass keeps running after the pointer has gone.
    if (this.warmFor > 0 || (wet && this.ice > 0 && !this.calm.matches)) {
      const at = this.path ?? [0, 0, 0, 0];
      heat.step(g.program(WARM), { uAspect, uHeat: heat.read.tex, uPx: [1 / heat.read.w, 1 / heat.read.h], uPath: at, uDt: dt, uWarm: this.path ? 1 : 0, uCool: cool, uWet: wet * Math.min(1, this.ice * 2), uTime: this.time, uIs: this.is, uScroll });
      this.path = null;
    }
    this.turn = Math.min(1, this.turn + dt / TURN_S);
    g.draw(
      g.program(windowOf(this.glass)),
      {
        uAspect,
        uTime: this.time,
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
        uScroll,
        uAim: this.lamp,
        uMetal: this.metal ? 1 : 0,
        uBulge: 2.5 * DEEP * this.size * this.scale,
        uBox: this.box,
      },
      null,
    );
  }
}
