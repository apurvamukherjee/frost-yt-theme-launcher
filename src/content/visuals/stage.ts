import type { LookId } from '../../shared/visuals.ts';
import type { Ear } from './ear.ts';
import { Gfx, type Pair, type Target, type Uniforms } from './gl.ts';
import { MAKE, type Look } from './looks.ts';
import { describe, PALETTE_SIZE } from './palette.ts';
import { STAGE } from './shaders.ts';

/** Seconds since the kick, its strength, and where it landed (0-1). */
type Kick = [age: number, strength: number, x: number, y: number];
const KICKS = 6;
const COVER_FADE = 1.4;
const LOOK_FADE = 0.8;

/** Owns the canvas's picture: the cover going in, the look drawing it, and the final grade. */
export class Stage {
  aspect = 1;
  time = 0;
  /** How strongly everything reacts; 1 is the look as designed. */
  amount = 1;
  kickCount = 0;
  /** x, y (0-1, up) and velocity of the pointer over the picture. */
  readonly pointer: [number, number, number, number] = [0.5, 0.5, 0, 0];
  palette: (readonly number[])[] = Array.from({ length: PALETTE_SIZE }, () => [0.1, 0.1, 0.12]);

  readonly g: Gfx;
  private readonly looks = new Map<LookId, Look>();
  private readonly cover: Target;
  private readonly soft: Pair;
  private readonly melt: Pair;
  private from: Target | null = null;
  private to: Target | null = null;
  private readonly kicks: Kick[] = Array.from({ length: KICKS }, () => [99, 0, 0.5, 0.5]);
  private phase = 0;

  private now: LookId | null = null;
  private before: LookId | null = null;
  private lookFade = 1;

  private oldArt: WebGLTexture | null = null;
  private art: WebGLTexture | null = null;
  private oldPalette = this.palette;
  private newPalette = this.palette;
  private coverFade = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.g = new Gfx(canvas);
    const { gl } = this.g;
    const mirrored = { wrap: gl.MIRRORED_REPEAT };
    this.cover = this.g.target(768, 768, { ...mirrored, format: gl.RGBA8 });
    this.soft = this.g.pair(160, 160, mirrored);
    this.melt = this.g.pair(72, 72, mirrored);
  }

  get hasCover(): boolean {
    return this.art !== null;
  }

  /** Still cross-fading, so not yet safe to stop drawing. */
  get isFading(): boolean {
    return this.coverFade < 1 || this.lookFade < 1;
  }

  get lastKick(): Readonly<Kick> {
    return this.kicks[(this.kickCount + KICKS - 1) % KICKS];
  }

  setCover(square: HTMLCanvasElement, pixels: Uint8ClampedArray): void {
    const first = !this.art;
    if (this.oldArt && this.oldArt !== this.art) this.g.gl.deleteTexture(this.oldArt);
    const next = this.g.picture(square);
    this.oldArt = this.art ?? next;
    this.art = next;
    this.newPalette = describe(pixels);
    this.oldPalette = first ? this.newPalette : this.palette;
    this.coverFade = first ? 0.999 : 0;
  }

  setLook(id: LookId): void {
    if (this.now === id) return;
    if (this.before && this.before !== id) this.drop(this.before);
    this.before = this.now;
    this.now = id;
    this.lookFade = this.before ? 0 : 1;
  }

  resize(w: number, h: number): void {
    const { canvas } = this.g;
    if (this.to && canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    this.aspect = w / h;
    if (this.from) this.g.free(this.from);
    if (this.to) this.g.free(this.to);
    this.from = this.g.target(w, h);
    this.to = this.g.target(w, h);
    // Their simulations are the old shape.
    for (const id of [...this.looks.keys()]) this.drop(id);
    this.lookFade = 1;
  }

  /** Draws to the canvas, or into `out` for something else to draw on top of. */
  frame(dt: number, ear: Ear, out: Target | null = null): void {
    const { g, from, to, now } = this;
    if (!from || !to || !now || !this.art) return;
    this.time += dt;
    this.phase += dt * (0.12 + 0.95 * ear.energy * this.amount);
    for (const k of this.kicks) k[0] += dt;
    if (ear.kickHit) this.addKick(ear.kickHit);
    this.fadeCover(dt);

    const a = this.amount;
    const shared: Uniforms = {
      uAspect: this.aspect,
      uTime: this.time,
      uPhase: this.phase,
      uAmount: a,
      uKick: ear.kick * a,
      uBass: ear.bass * a,
      uMid: ear.mid * a,
      uHigh: ear.high * a,
      uEnergy: Math.min(1, ear.energy * a),
      uKicks: this.kicks.flat(),
      uPal: this.palette.flat(),
      uCover: this.cover.tex,
      uSoft: this.soft.read.tex,
      uMelt: this.melt.read.tex,
    };
    if (this.lookFade < 1 && this.before) {
      this.lookFade = Math.min(1, this.lookFade + dt / LOOK_FADE);
      this.look(this.before).draw(dt, ear, shared, from);
      if (this.lookFade === 1) {
        this.drop(this.before);
        this.before = null;
      }
    }
    this.look(now).draw(dt, ear, shared, to);
    g.draw(g.program(STAGE.grade), { ...shared, uA: from.tex, uB: to.tex, uT: this.lookFade, uPx: [to.w, to.h] }, out);
    const settle = Math.exp(-dt * 9);
    this.pointer[2] *= settle;
    this.pointer[3] *= settle;
  }

  private addKick(strength: number): void {
    const n = this.kickCount++;
    const angle = n * 2.39996;
    const r = 0.12 + 0.2 * ((n * 0.618) % 1);
    this.kicks[n % KICKS] = [0, strength * this.amount, 0.5 + (Math.cos(angle) * r) / Math.max(1, this.aspect * 0.7), 0.5 + Math.sin(angle) * r];
  }

  private fadeCover(dt: number): void {
    const { g, oldArt, art } = this;
    if (this.coverFade >= 1 || !oldArt || !art) return;
    this.coverFade = Math.min(1, this.coverFade + dt / COVER_FADE);
    const t = this.coverFade ** 2 * (3 - 2 * this.coverFade);
    this.palette = this.oldPalette.map((c, i) => c.map((v, k) => v + (this.newPalette[i][k] - v) * t));
    g.draw(g.program(STAGE.mix), { uA: oldArt, uB: art, uT: t }, this.cover);
    this.blur(this.cover, this.soft, 0.55);
    this.blur(this.soft.read, this.melt, 1.05);
  }

  private blur(source: Target, into: Pair, spread: number): void {
    const px = spread / into.read.w;
    const program = this.g.program(STAGE.blur);
    into.step(program, { uTex: source.tex, uDir: [px, 0] });
    into.step(program, { uTex: into.read.tex, uDir: [0, px] });
  }

  private look(id: LookId): Look {
    let l = this.looks.get(id);
    if (!l) this.looks.set(id, (l = MAKE[id](this.g, this)));
    return l;
  }

  private drop(id: LookId): void {
    this.looks.get(id)?.free();
    this.looks.delete(id);
  }
}
