import { Gfx, type Program } from '../../content/visuals/gl.ts';
import type { RGB } from '../../shared/color.ts';

/** Numbers to a spark: x, y, how wide it is with its glow, then red, green, blue and strength, each 0-1. */
export const PER_SPARK = 7;

const VERTEX = `#version 300 es
in vec3 p; in vec4 tint; uniform vec2 uSize; uniform float uSharp; out vec4 vTint;
void main(){ gl_Position = vec4(p.xy / uSize * vec2(2, -2) + vec2(-1, 1), 0, 1); gl_PointSize = p.z * uSharp; vTint = tint; }`;
const FRAGMENT = `#version 300 es
precision highp float; in vec4 vTint; uniform vec3 uHalo; out vec4 o;
void main(){
  float d = length(gl_PointCoord - .5) * 2., core = smoothstep(.36, .20, d), halo = pow(max(0., 1. - d), 2.) * .36 * (1. - core);
  o = vec4(vTint.rgb * core + uHalo * halo, core + halo) * vTint.a;
}`;

/** Write one spark. Field by field, because a list for each would be thousands of lists a frame. */
export function put(sheet: Float32Array, n: number, x: number, y: number, size: number, tint: readonly number[], a: number): void {
  const i = n * PER_SPARK;
  sheet[i] = x;
  sheet[i + 1] = y;
  sheet[i + 2] = size;
  sheet[i + 3] = tint[0];
  sheet[i + 4] = tint[1];
  sheet[i + 5] = tint[2];
  sheet[i + 6] = a;
}

/** Thousands of glowing points in one call. A 2D canvas needs a call for each, which kept a new tab busy all day. */
class Sparks {
  readonly canvas = document.createElement('canvas');
  private readonly g = new Gfx(this.canvas, true);
  private readonly program: Program = this.g.program(FRAGMENT, VERTEX);
  private readonly buffer = this.g.gl.createBuffer();
  private readonly tint = this.g.gl.getAttribLocation(this.program.handle, 'tint');

  get lost(): boolean {
    return this.g.gl.isContextLost();
  }

  /** Draw the first `many` sparks on a sheet of `w` by `high` CSS pixels, to be copied from `canvas` before the frame is out. */
  draw(sparks: Float32Array, many: number, w: number, high: number, halo: RGB, light: boolean): HTMLCanvasElement {
    const { canvas, g, program } = this;
    const { gl } = g;
    const sharp = Math.min(devicePixelRatio, 2);
    const [pw, ph] = [Math.round(w * sharp), Math.round(high * sharp)];
    if (canvas.width !== pw || canvas.height !== ph) [canvas.width, canvas.height] = [pw, ph];
    g.aim(null);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    g.bind(program, { uSize: [w, high], uSharp: sharp, uHalo: halo.map((v) => v / 255) });
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, sparks, gl.STREAM_DRAW, 0, many * PER_SPARK);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, PER_SPARK * 4, 0);
    gl.enableVertexAttribArray(this.tint);
    gl.vertexAttribPointer(this.tint, 4, gl.FLOAT, false, PER_SPARK * 4, 12);
    gl.enable(gl.BLEND);
    // Light adds to light. On a light page the sparks are ink, which covers.
    gl.blendFunc(gl.ONE, light ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
    gl.drawArrays(gl.POINTS, 0, many);
    return canvas;
  }
}

let one: Sparks | null = null;
/** The page's one set of sparks. A browser takes away the oldest WebGL canvas once there are too many, and that would be the window. */
export function sparks(): Sparks {
  if (!one || one.lost) one = new Sparks();
  return one;
}
