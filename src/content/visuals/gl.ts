import { HEAD, QUAD } from './shaders.ts';

/** A drawable texture (or several, for shaders with more than one output). */
export interface Target {
  readonly fb: WebGLFramebuffer;
  readonly tex: WebGLTexture;
  readonly texs: readonly WebGLTexture[];
  readonly w: number;
  readonly h: number;
}

export interface TargetOptions {
  format?: number;
  filter?: number;
  wrap?: number;
  count?: number;
}

export interface Program {
  readonly handle: WebGLProgram;
  readonly uniforms: ReadonlyMap<string, { loc: WebGLUniformLocation; type: number }>;
}

export type UniformValue = number | readonly number[] | WebGLTexture;
export type Uniforms = Readonly<Record<string, UniformValue>>;

export class VisualError extends Error {
  override name = 'VisualError';
}

/** The few WebGL2 operations the looks are built from. */
export class Gfx {
  readonly gl: WebGL2RenderingContext;
  /** Whether 32-bit float textures can be sampled smoothly here. */
  readonly smoothFloats: boolean;
  private readonly triangle: WebGLBuffer;
  /** Kept for the page's life, so a resize or a change of look doesn't compile again. */
  private readonly programs = new Map<string, Program>();

  constructor(readonly canvas: HTMLCanvasElement, alpha = false) {
    const gl = canvas.getContext('webgl2', { alpha, antialias: false, depth: false, stencil: false });
    if (!gl) throw new VisualError('WebGL2 is not available');
    if (!gl.getExtension('EXT_color_buffer_float')) throw new VisualError('This graphics card cannot draw to float textures');
    this.gl = gl;
    this.smoothFloats = !!gl.getExtension('OES_texture_float_linear');
    this.triangle = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.triangle);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  }

  private shader(type: number, source: string): WebGLShader {
    const { gl } = this;
    const s = gl.createShader(type);
    if (!s) throw new VisualError('The graphics context was lost');
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new VisualError(gl.getShaderInfoLog(s) ?? 'A shader did not compile');
    return s;
  }

  program(fragment: string, vertex: string = QUAD): Program {
    const key = vertex + fragment;
    const known = this.programs.get(key);
    if (known) return known;
    const { gl } = this;
    const handle = gl.createProgram();
    const shaders = [this.shader(gl.VERTEX_SHADER, vertex), this.shader(gl.FRAGMENT_SHADER, fragment.startsWith('#version') ? fragment : HEAD + fragment)];
    for (const s of shaders) gl.attachShader(handle, s);
    gl.bindAttribLocation(handle, 0, 'p');
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) throw new VisualError(gl.getProgramInfoLog(handle) ?? 'A shader did not link');
    for (const s of shaders) gl.deleteShader(s);
    const uniforms = new Map<string, { loc: WebGLUniformLocation; type: number }>();
    for (let i = 0; i < gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS); i++) {
      const info = gl.getActiveUniform(handle, i);
      const loc = info && gl.getUniformLocation(handle, info.name);
      if (info && loc) uniforms.set(info.name.replace('[0]', ''), { loc, type: info.type });
    }
    const made = { handle, uniforms };
    this.programs.set(key, made);
    return made;
  }

  bind(program: Program, values: Uniforms): void {
    const { gl } = this;
    gl.useProgram(program.handle);
    let unit = 0;
    for (const [name, { loc, type }] of program.uniforms) {
      const v = values[name];
      if (v === undefined) throw new VisualError(`Uniform ${name} was not given`);
      if (typeof v === 'number') gl.uniform1f(loc, v);
      else if (isList(v)) {
        if (type === gl.FLOAT_VEC2) gl.uniform2fv(loc, v);
        else if (type === gl.FLOAT_VEC3) gl.uniform3fv(loc, v);
        else gl.uniform4fv(loc, v);
      } else {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, v);
        gl.uniform1i(loc, unit++);
      }
    }
  }

  /** Point drawing at a target, or at the canvas. */
  aim(to: Target | null): void {
    const { gl, canvas } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null);
    gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
  }

  /** Run a fragment shader over the whole of a target. */
  draw(program: Program, values: Uniforms, to: Target | null): void {
    const { gl } = this;
    this.aim(to);
    this.bind(program, values);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.triangle);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  target(w: number, h: number, o: TargetOptions = {}): Target {
    const { gl } = this;
    const { format = gl.RGBA16F, filter = gl.LINEAR, wrap = gl.CLAMP_TO_EDGE, count = 1 } = o;
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    const texs: WebGLTexture[] = [];
    for (let i = 0; i < count; i++) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
      this.sampling(filter, wrap);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, tex, 0);
      texs.push(tex);
    }
    gl.drawBuffers(texs.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { fb, tex: texs[0], texs, w, h };
  }

  pair(w: number, h: number, o?: TargetOptions): Pair {
    return new Pair(this, this.target(w, h, o), this.target(w, h, o));
  }

  free(...targets: Target[]): void {
    for (const t of targets) {
      this.gl.deleteFramebuffer(t.fb);
      for (const tex of t.texs) this.gl.deleteTexture(tex);
    }
  }

  /** How the bound texture is read between pixels and past its edges. */
  sampling(filter: number, wrap: number, shrink = filter): void {
    const { gl } = this;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, shrink);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  }

  /** Upload a picture the right way up. */
  picture(source: HTMLCanvasElement): WebGLTexture {
    const { gl } = this;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    this.sampling(gl.LINEAR, gl.MIRRORED_REPEAT);
    return tex;
  }
}

/** Two targets that swap, for a shader that reads what it wrote last time. */
export class Pair {
  constructor(
    private readonly g: Gfx,
    public read: Target,
    public write: Target,
  ) {}

  /** Draw into the back target, then bring it to the front. */
  step(program: Program, values: Uniforms): void {
    this.g.draw(program, values, this.write);
    [this.read, this.write] = [this.write, this.read];
  }

  free(): void {
    this.g.free(this.read, this.write);
  }
}

function isList(v: readonly number[] | WebGLTexture): v is readonly number[] {
  return Array.isArray(v);
}
