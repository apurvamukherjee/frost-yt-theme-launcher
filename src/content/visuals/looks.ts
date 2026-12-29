import type { LookId } from '../../shared/visuals.ts';
import { BANDS, type Ear } from './ear.ts';
import type { Gfx, Pair, Target, Uniforms } from './gl.ts';
import { DRIFT, DUST, INK, POOL, REEDED, SILK } from './shaders.ts';
import type { Stage } from './stage.ts';

/** One of the visualizer's looks. Draws a frame from the shared uniforms into `to`. */
export interface Look {
  draw(dt: number, ear: Ear, shared: Uniforms, to: Target): void;
  free(): void;
}

/** The golden angle: successive kicks land well apart without looking random. */
const TURN = 2.39996;
const NOWHERE = [0, 0, 0, 0] as const;

interface Jet {
  x: number;
  y: number;
  dx: number;
  dy: number;
  age: number;
  ink: readonly number[];
}

class Ink implements Look {
  private readonly vel: Pair;
  private readonly prs: Pair;
  private readonly tmp: Target;
  private readonly dye: Pair;
  private jets: Jet[] = [];
  private fresh = true;

  constructor(
    private readonly g: Gfx,
    private readonly stage: Stage,
  ) {
    const size = (rows: number) => [Math.round(rows * stage.aspect), rows] as const;
    this.vel = g.pair(...size(256));
    this.prs = g.pair(...size(256));
    this.tmp = g.target(...size(256));
    this.dye = g.pair(...size(900));
  }

  draw(dt: number, ear: Ear, shared: Uniforms, to: Target): void {
    const { g, stage, vel, prs, tmp, dye } = this;
    const run = (extra: Uniforms = {}): Uniforms => ({
      ...shared,
      uVel: vel.read.tex,
      uPrs: prs.read.tex,
      uTmp: tmp.tex,
      uDye: dye.read.tex,
      uPx: [1 / vel.read.w, 1 / vel.read.h],
      uDt: Math.min(dt, 1 / 30),
      ...extra,
    });

    vel.step(g.program(INK.advect), run({ uPointer: stage.pointer }));
    if (ear.kickHit) this.jets = [0, 1].map((side) => this.jet(side, ear.kickHit));
    const spots: number[][] = [[...NOWHERE], [...NOWHERE]];
    const inks: (readonly number[])[] = [stage.palette[0], stage.palette[1]];
    this.jets.forEach((j, i) => {
      const push = Math.exp(-j.age / 0.07) * dt * 30;
      vel.step(g.program(INK.jet), run({ uJet: [j.x, j.y, j.dx * push, j.dy * push], uWide: 0.0052 }));
      spots[i] = [j.x, j.y, Math.min(0.55, push * 1.1), 0];
      inks[i] = j.ink;
      j.age += dt;
    });
    this.jets = this.jets.filter((j) => j.age < 0.4);

    g.draw(g.program(INK.spin), run(), tmp);
    vel.step(g.program(INK.swirl), run());
    g.draw(g.program(INK.diverge), run(), tmp);
    for (let i = 0; i < 20; i++) prs.step(g.program(INK.press), run());
    vel.step(g.program(INK.project), run());
    dye.step(g.program(INK.flow), run({ uFresh: this.fresh ? 1 : 0, uJets: spots.flat(), uInks: inks.flat() }));
    this.fresh = false;
    g.draw(g.program(INK.show), run(), to);
  }

  /** One of the two jets a kick fires, on opposite sides of the frame and aimed past each other. */
  private jet(side: number, strength: number): Jet {
    const { stage } = this;
    const a = stage.kickCount * TURN + side * Math.PI;
    const s = strength * stage.amount;
    return {
      x: stage.aspect * (0.5 + Math.cos(a) * 0.33),
      y: 0.5 + Math.sin(a) * 0.3,
      dx: -Math.cos(a + 0.7) * s,
      dy: -Math.sin(a + 0.7) * s,
      age: 0,
      ink: stage.palette[1 + ((stage.kickCount + side * 2) % 5)],
    };
  }

  free(): void {
    this.vel.free();
    this.prs.free();
    this.dye.free();
    this.g.free(this.tmp);
  }
}

/** The wave equation is only stable at a fixed, short step. */
const WAVE_STEP = 1 / 240;

interface Drop {
  x: number;
  y: number;
  depth: number;
  width: number;
}

class Pool implements Look {
  private readonly wave: Pair;
  private readonly drops: Drop[] = [];
  private left = 0;

  constructor(
    private readonly g: Gfx,
    private readonly stage: Stage,
  ) {
    const { gl } = g;
    this.wave = g.pair(Math.round(220 * stage.aspect), 220, { format: g.smoothFloats ? gl.RGBA32F : gl.RGBA16F });
  }

  draw(dt: number, ear: Ear, shared: Uniforms, to: Target): void {
    const { g, stage, wave, drops } = this;
    const anywhere = () => ({ x: Math.random(), y: Math.random() });
    if (ear.kickHit) {
      const [, , x, y] = stage.lastKick;
      // Pressed in over several steps: one big push would ring at the grid's own frequency.
      for (let i = 0; i < 7; i++) drops.push({ x, y, depth: 0.0098 * ear.kickHit * stage.amount, width: 0.068 });
    }
    if (ear.hatHit && Math.random() < 0.7) drops.push({ ...anywhere(), depth: 0.012 * ear.hatHit * stage.amount, width: 0.017 });
    if (ear.energy < 0.12 && Math.random() < dt * 0.35) drops.push({ ...anywhere(), depth: 0.014, width: 0.024 });

    const [x, y, vx, vy] = stage.pointer;
    const speed = Math.hypot(vx, vy);
    const finger: Drop = speed > 0.05 ? { x, y, depth: Math.min(0.0025, speed * 0.0008), width: 0.026 } : { x: 0, y: 0, depth: 0, width: 1 };
    const px = [1 / wave.read.w, 1 / wave.read.h];
    this.left = Math.min(this.left + dt, WAVE_STEP * 10);
    for (; this.left >= WAVE_STEP; this.left -= WAVE_STEP) {
      const d = drops.shift() ?? finger;
      wave.step(g.program(POOL.step), { ...shared, uWave: wave.read.tex, uPx: px, uDrop: [d.x, d.y, -d.depth, 0], uWide: d.width });
    }
    g.draw(g.program(POOL.show), { ...shared, uWave: wave.read.tex, uPx: px }, to);
  }

  free(): void {
    this.wave.free();
  }
}

class Dust implements Look {
  private readonly rows = 370;
  private readonly cols: number;
  private readonly grains: Pair;
  private fresh = true;

  constructor(
    private readonly g: Gfx,
    private readonly stage: Stage,
  ) {
    const { gl } = g;
    this.cols = Math.round(this.rows * Math.min(2.6, stage.aspect));
    this.grains = g.pair(this.cols, this.rows, { format: gl.RGBA32F, filter: gl.NEAREST, count: 2 });
  }

  draw(dt: number, _ear: Ear, shared: Uniforms, to: Target): void {
    const { g, stage, grains } = this;
    const { gl } = g;
    // At 30 frames a second the springs would overshoot in one step.
    const steps = dt > 1 / 45 ? 2 : 1;
    const state = () => ({ uPos: grains.read.texs[0], uVel: grains.read.texs[1] });
    for (let i = 0; i < steps; i++) {
      grains.step(g.program(DUST.move), { ...shared, ...state(), uDt: dt / steps, uFresh: this.fresh ? 1 : 0, uPointer: stage.pointer });
      this.fresh = false;
    }
    g.draw(g.program(DUST.back), shared, to);
    const sway = [Math.sin(stage.time * 0.21) * 0.1 + (stage.pointer[0] - 0.5) * 0.16, Math.cos(stage.time * 0.17) * 0.06 + (stage.pointer[1] - 0.5) * 0.12];
    g.bind(g.program(DUST.dots, DUST.dotsVertex), { ...shared, ...state(), uCols: this.cols, uRows: this.rows, uPxH: to.h, uTilt: sway });
    gl.disableVertexAttribArray(0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.POINTS, 0, this.cols * this.rows);
    gl.disable(gl.BLEND);
  }

  free(): void {
    this.grains.free();
  }
}

/** A look that is one shader with no memory between frames. */
class Flat implements Look {
  constructor(
    private readonly g: Gfx,
    private readonly source: string,
  ) {}

  draw(_dt: number, _ear: Ear, shared: Uniforms, to: Target): void {
    this.g.draw(this.g.program(this.source), shared, to);
  }

  free(): void {}
}

class Reeded implements Look {
  private readonly bands: WebGLTexture;
  private readonly bytes = new Uint8Array(BANDS);

  constructor(private readonly g: Gfx) {
    const { gl } = g;
    this.bands = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.bands);
    g.sampling(gl.LINEAR, gl.CLAMP_TO_EDGE);
  }

  draw(_dt: number, ear: Ear, shared: Uniforms, to: Target): void {
    const { g, bytes } = this;
    const { gl } = g;
    ear.bands.forEach((v, i) => (bytes[i] = Math.min(255, v * 255)));
    gl.bindTexture(gl.TEXTURE_2D, this.bands);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, BANDS, 1, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);
    g.draw(g.program(REEDED.show), { ...shared, uBands: this.bands }, to);
  }

  free(): void {
    this.g.gl.deleteTexture(this.bands);
  }
}

export const MAKE: Readonly<Record<LookId, (g: Gfx, stage: Stage) => Look>> = {
  ink: (g, stage) => new Ink(g, stage),
  pool: (g, stage) => new Pool(g, stage),
  dust: (g, stage) => new Dust(g, stage),
  silk: (g) => new Flat(g, SILK.show),
  reeded: (g) => new Reeded(g),
  drift: (g) => new Flat(g, DRIFT.show),
};
