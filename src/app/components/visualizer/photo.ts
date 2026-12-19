// The picture: a slow flight into a photograph.
//
// Each scene is one photo and a depth map made from it ahead of time
// (scripts/visualizer-photos.py). Here the depth map lifts the photo off the
// screen into a real surface: every pixel is pushed back along its own line of
// sight as far as the depth map says, so near things stand in front of far
// things. A camera then drifts and pushes in among them, which is what makes
// it read as a place and not a picture.
//
//   the surface   one grid per photo, about 320 points across, bent by the
//                 depth map on the graphics card.
//   the edges     where something near meets something far, the surface has
//                 to stretch across the gap. Those stretched parts are dimmed
//                 into the fog, so they read as shadow and not as smear.
//   the air       motes of dust or rain hang at real depths in the same space,
//                 so the photo hides the ones behind it.
//   the looks     night (the photo with cool shadows), haze (amber, lifted)
//                 and the machine's view (red, with lines of equal depth
//                 traced over everything, the way a depth sensor sees it).
//   the scenes    change every 40 seconds and on every new track: the camera
//                 pushes through the fog into the next photo.
//
// With prefers-reduced-motion the camera holds still, the air hangs still,
// and scenes change by a plain fade.
//
// WebGL2, no library.

export type Look = 'night' | 'haze' | 'machine';

export interface PhotoScene {
  id: string;
  /** The photo, served from /public. */
  image: string;
  /** Nearness, white near and black far, the same framing as the photo. */
  depth: string;
  width: number;
  height: number;
  credit?: string;
}

/** Where the scenes are listed. Written by scripts/visualizer-photos.py. */
export const MANIFEST = '/visualizer/scenes.json';

export async function loadScenes(): Promise<PhotoScene[]> {
  const response = await fetch(MANIFEST);
  if (!response.ok) throw new Error(`Could not load ${MANIFEST}`);
  const body = (await response.json()) as { scenes?: PhotoScene[] };
  return body.scenes ?? [];
}

/** How long a scene stays before the camera moves on to the next. */
const SCENE_SECONDS = 40;
/** How long the push from one photo into the next takes, each half. */
const LEAVE = 1.4;
const ARRIVE = 2.2;
/** The surface: points across the long side of the photo. */
const GRID = 320;
/** Distances, in units of the nearest thing in the photo. */
const NEAR = 1;
const FAR = 9;
/** The field of view the photos are assumed to have been taken with, top to bottom. */
const TAKEN_FOV = (44 * Math.PI) / 180;
/** The screen shows a little less than the photo, so its borders stay out of sight as the camera moves. */
const ZOOM = 1.14;
const MOTES = 900;

const LOOK_ID: Record<Look, number> = { night: 0, haze: 1, machine: 2 };
const FOG: Record<Look, [number, number, number]> = {
  night: [0.02, 0.05, 0.07],
  haze: [0.42, 0.24, 0.1],
  machine: [0.09, 0.0, 0.0],
};
const MOTE: Record<Look, [number, number, number]> = {
  night: [0.62, 0.88, 1.0],
  haze: [1.0, 0.82, 0.58],
  machine: [1.0, 0.3, 0.22],
};

const SURFACE_VS = `#version 300 es
precision highp float;
in vec2 aUv;
uniform sampler2D uDepth;
uniform mat4 uProj;
uniform mat4 uView;
uniform vec2 uSpan;   // half the photo's width and height at distance 1
uniform vec2 uStep;   // one grid step, in uv
out vec2 vUv;
out float vDist;
out float vStretch;
float far(vec2 uv) {
  float d = texture(uDepth, uv).r;
  return 1.0 / mix(1.0 / ${FAR.toFixed(1)}, 1.0 / ${NEAR.toFixed(1)}, d);
}
void main() {
  float z = far(aUv);
  // How much the surface has to stretch here: the spread of the distances around this point.
  float a = far(aUv + vec2(uStep.x, 0.0));
  float b = far(aUv - vec2(uStep.x, 0.0));
  float c = far(aUv + vec2(0.0, uStep.y));
  float e = far(aUv - vec2(0.0, uStep.y));
  float spread = max(max(a, b), max(c, e)) - min(min(a, b), min(c, e));
  vStretch = spread / z;
  vUv = aUv;
  vDist = z;
  vec3 p = vec3((aUv.x * 2.0 - 1.0) * uSpan.x * z, (1.0 - aUv.y * 2.0) * uSpan.y * z, -z);
  gl_Position = uProj * uView * vec4(p, 1.0);
}`;

const SURFACE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
in float vDist;
in float vStretch;
uniform sampler2D uPhoto;
uniform vec3 uFog;
uniform float uFogDensity;
uniform int uLook;
uniform float uTime;
uniform float uBright;
uniform vec2 uScreen;
out vec4 outColor;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec3 c = texture(uPhoto, vUv).rgb;
  float l = luma(c);
  if (uLook == 0) {
    // Night: the photo as it is, with cooler shadows and a little more contrast.
    c = mix(c, c * vec3(0.78, 0.98, 1.12), smoothstep(0.55, 0.0, l) * 0.6);
    c = (c - 0.5) * 1.08 + 0.5;
  } else if (uLook == 1) {
    // Haze: everything warmed toward amber and the blacks lifted into the air.
    c = mix(vec3(l), c, 0.7) * vec3(1.12, 0.92, 0.66) + vec3(0.05, 0.03, 0.0);
  } else {
    // The machine's view: red, and lines of equal distance across everything.
    float band = abs(fract(log(vDist) * 9.0 - uTime * 0.12) - 0.5);
    float line = smoothstep(0.08, 0.0, band - fwidth(log(vDist) * 9.0));
    c = vec3(l * 0.95, l * 0.16, l * 0.1) + vec3(1.0, 0.28, 0.2) * line * 0.55;
  }
  float fog = 1.0 - exp(-uFogDensity * max(vDist - ${NEAR.toFixed(1)}, 0.0));
  c = mix(c, uFog, fog);
  // A stretched seam between near and far is shown as shade, not smear.
  c = mix(c, uFog * 0.6, smoothstep(0.18, 0.7, vStretch) * 0.85);
  // Grain and a soft dark edge, so it looks shot rather than rendered.
  vec2 s = gl_FragCoord.xy / uScreen;
  float edge = smoothstep(1.15, 0.35, length((s - 0.5) * vec2(1.25, 1.0)));
  c *= mix(0.55, 1.0, edge) * uBright;
  c += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.035;
  outColor = vec4(c, 1.0);
}`;

const MOTE_VS = `#version 300 es
precision highp float;
in vec3 aSeed;
uniform mat4 uProj;
uniform mat4 uView;
uniform float uTime;
uniform float uFall;
uniform float uPixels;
out float vAlpha;
void main() {
  // Each mote lives in a box in front of the camera and wraps around inside it.
  vec3 box = vec3(2.4, 1.6, ${(FAR * 0.55).toFixed(2)});
  vec3 p = aSeed * box;
  p.y -= uTime * uFall * (0.6 + aSeed.x * 0.4);
  p.x += sin(uTime * 0.3 + aSeed.z * 17.0) * 0.05;
  p = mod(p, box) - vec3(box.x * 0.5, box.y * 0.5, 0.0);
  p.z = -(p.z + ${(NEAR * 0.7).toFixed(2)});
  p.xy *= -p.z;
  vec4 eye = uView * vec4(p, 1.0);
  gl_Position = uProj * eye;
  float d = -eye.z;
  gl_PointSize = clamp(uPixels * (0.012 + aSeed.y * 0.02) / d, 1.0, 9.0);
  vAlpha = (0.25 + aSeed.x * 0.75) * smoothstep(${(FAR * 0.55).toFixed(2)}, 1.5, d) * smoothstep(0.4, 1.0, d);
}`;

const MOTE_FS = `#version 300 es
precision highp float;
in float vAlpha;
uniform vec3 uColor;
uniform float uBright;
out vec4 outColor;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.0, r) * vAlpha * uBright;
  outColor = vec4(uColor * a, a);
}`;

type Mat4 = Float32Array;

function perspective(fovY: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fovY / 2);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}

function lookAt(eye: number[], at: number[]): Mat4 {
  let zx = eye[0] - at[0], zy = eye[1] - at[1], zz = eye[2] - at[2];
  let n = Math.hypot(zx, zy, zz);
  zx /= n; zy /= n; zz /= n;
  // x = up × z, with up = (0, 1, 0)
  let xx = zz, xy = 0, xz = -zx;
  n = Math.hypot(xx, xy, xz);
  xx /= n; xy /= n; xz /= n;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  const m = new Float32Array(16);
  m[0] = xx; m[4] = xy; m[8] = xz;
  m[1] = yx; m[5] = yy; m[9] = yz;
  m[2] = zx; m[6] = zy; m[10] = zz;
  m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  m[15] = 1;
  return m;
}

function compile(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const program = gl.createProgram();
  if (!program) throw new Error('No program');
  for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('No shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader failed');
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'Link failed');
  return program;
}

function uniforms(gl: WebGL2RenderingContext, program: WebGLProgram, names: string[]): Record<string, WebGLUniformLocation | null> {
  return Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)]));
}

function picture(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

/** One photo on the graphics card: its two textures and its bent grid. */
interface Loaded {
  scene: PhotoScene;
  photo: WebGLTexture;
  depth: WebGLTexture;
  vao: WebGLVertexArrayObject;
  buffers: WebGLBuffer[];
  count: number;
  cols: number;
  rows: number;
}

export class PhotoRenderer {
  private gl: WebGL2RenderingContext;
  private surface: WebGLProgram;
  private motes: WebGLProgram;
  private su: Record<string, WebGLUniformLocation | null>;
  private mu: Record<string, WebGLUniformLocation | null>;
  private moteVao: WebGLVertexArrayObject;
  private moteBuffer: WebGLBuffer;
  private scenes: PhotoScene[] = [];
  private index = 0;
  private current: Loaded | null = null;
  private waiting: Loaded | null = null;
  private loading = false;
  private since = 0;
  /** 0 steady, 1 leaving the current photo, 2 arriving in the next. */
  private phase: 0 | 1 | 2 = 0;
  private phaseTime = 0;
  private wanted = false;
  private disposed = false;
  private width = 1;
  private height = 1;

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl;
    this.surface = compile(gl, SURFACE_VS, SURFACE_FS);
    this.motes = compile(gl, MOTE_VS, MOTE_FS);
    this.su = uniforms(gl, this.surface, ['uDepth', 'uPhoto', 'uProj', 'uView', 'uSpan', 'uStep', 'uFog', 'uFogDensity', 'uLook', 'uTime', 'uBright', 'uScreen']);
    this.mu = uniforms(gl, this.motes, ['uProj', 'uView', 'uTime', 'uFall', 'uPixels', 'uColor', 'uBright']);

    const seeds = new Float32Array(MOTES * 3);
    let s = 7;
    for (let i = 0; i < seeds.length; i++) {
      s = (s * 16807) % 2147483647;
      seeds[i] = s / 2147483647;
    }
    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    if (!vao || !buffer) throw new Error('No buffers');
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    const at = gl.getAttribLocation(this.motes, 'aSeed');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.moteVao = vao;
    this.moteBuffer = buffer;
  }

  get ready(): boolean {
    return this.current !== null;
  }

  get scene(): PhotoScene | null {
    return this.current?.scene ?? null;
  }

  /** Starts with the first scene, and fetches the one after it once that is showing. */
  async start(scenes: PhotoScene[]): Promise<void> {
    this.scenes = scenes;
    if (scenes.length === 0) return;
    this.current = await this.load(scenes[0]);
    void this.prefetch();
  }

  /** Moves on to the next photo. */
  next(): void {
    if (this.scenes.length > 1) this.wanted = true;
  }

  resize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.gl.viewport(0, 0, this.width, this.height);
  }

  /** `level` is how loud it is, 0 to 1. Only used if the visualizer is set to follow the music. */
  draw(t: number, dt: number, look: Look, still: boolean, level = 0): void {
    const gl = this.gl;
    const fog = FOG[look];
    gl.clearColor(fog[0], fog[1], fog[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const shown = this.current;
    if (!shown) return;

    this.since += dt;
    if (this.phase === 0 && (this.wanted || this.since > SCENE_SECONDS) && this.waiting) {
      this.phase = 1;
      this.phaseTime = 0;
    }
    if (this.phase !== 0) this.phaseTime += dt;
    if (this.phase === 1 && this.phaseTime >= LEAVE) {
      this.swap();
      this.phase = 2;
      this.phaseTime = 0;
    } else if (this.phase === 2 && this.phaseTime >= ARRIVE) {
      this.phase = 0;
    }
    const scene = this.current!;

    // How far through the change of scene the camera is: 0 steady, rising to 1 at the swap, back to 0 after.
    const leaving = this.phase === 1 ? this.phaseTime / LEAVE : 0;
    const arriving = this.phase === 2 ? 1 - this.phaseTime / ARRIVE : 0;
    const ease = (x: number) => x * x * (3 - 2 * x);
    const through = this.phase === 1 ? ease(leaving) : this.phase === 2 ? ease(arriving) : 0;

    // The camera. It only ever moves forward of where the photo was taken, so the photo's borders stay hidden.
    const m = still ? 0 : t;
    const push = still ? 0 : this.phase === 1 ? 0.55 * leaving * leaving : this.phase === 2 ? -0.25 * arriving * arriving : 0;
    const eye = [
      0.09 * Math.sin(m * 0.071) + 0.03 * Math.sin(m * 0.23),
      0.035 * Math.sin(m * 0.053 + 1.3),
      -(0.22 + 0.2 * Math.sin(m * 0.041 - 1.2) + push),
    ];
    const at = [eye[0] * 0.35, eye[1] * 0.35 - 0.05, -FAR * 0.6];
    const aspect = this.width / this.height;
    const photoAspect = scene.scene.width / scene.scene.height;
    // Fill the screen with the photo whichever is wider, the screen or the photo.
    const tanHalf = Math.tan(TAKEN_FOV / 2);
    const fovY = aspect > photoAspect ? 2 * Math.atan((tanHalf * photoAspect) / aspect / ZOOM) : 2 * Math.atan(tanHalf / ZOOM);
    const proj = perspective(fovY, aspect, 0.05, FAR * 2);
    const view = lookAt(eye, at);
    const bright = still ? 1 - through * 0.9 : 1 - through * 0.75;
    const lift = 1 + level * 0.12;
    const density = (look === 'haze' ? 0.16 : look === 'machine' ? 0.1 : 0.07) + through * 1.4;

    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(this.surface);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, scene.photo);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, scene.depth);
    gl.uniform1i(this.su.uPhoto, 0);
    gl.uniform1i(this.su.uDepth, 1);
    gl.uniformMatrix4fv(this.su.uProj, false, proj);
    gl.uniformMatrix4fv(this.su.uView, false, view);
    gl.uniform2f(this.su.uSpan, tanHalf * photoAspect, tanHalf);
    gl.uniform2f(this.su.uStep, 1 / scene.cols, 1 / scene.rows);
    gl.uniform3f(this.su.uFog, fog[0], fog[1], fog[2]);
    gl.uniform1f(this.su.uFogDensity, density);
    gl.uniform1i(this.su.uLook, LOOK_ID[look]);
    gl.uniform1f(this.su.uTime, t);
    gl.uniform1f(this.su.uBright, bright * lift);
    gl.uniform2f(this.su.uScreen, this.width, this.height);
    gl.bindVertexArray(scene.vao);
    gl.drawElements(gl.TRIANGLES, scene.count, gl.UNSIGNED_INT, 0);

    // The air, hidden behind whatever in the photo is in front of it.
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.useProgram(this.motes);
    const mote = MOTE[look];
    gl.uniformMatrix4fv(this.mu.uProj, false, proj);
    gl.uniformMatrix4fv(this.mu.uView, false, view);
    gl.uniform1f(this.mu.uTime, still ? 0 : t);
    gl.uniform1f(this.mu.uFall, look === 'night' ? 0.5 : 0.05);
    gl.uniform1f(this.mu.uPixels, this.height);
    gl.uniform3f(this.mu.uColor, mote[0], mote[1], mote[2]);
    gl.uniform1f(this.mu.uBright, (look === 'machine' ? 0.5 : 0.8) * bright);
    gl.bindVertexArray(this.moteVao);
    gl.drawArrays(gl.POINTS, 0, MOTES);
    gl.depthMask(true);
    gl.bindVertexArray(null);
  }

  dispose(): void {
    this.disposed = true;
    const gl = this.gl;
    if (this.current) this.free(this.current);
    if (this.waiting) this.free(this.waiting);
    this.current = this.waiting = null;
    gl.deleteBuffer(this.moteBuffer);
    gl.deleteVertexArray(this.moteVao);
    gl.deleteProgram(this.surface);
    gl.deleteProgram(this.motes);
  }

  private swap(): void {
    if (!this.waiting) return;
    if (this.current) this.free(this.current);
    this.current = this.waiting;
    this.waiting = null;
    this.index = (this.index + 1) % this.scenes.length;
    this.since = 0;
    this.wanted = false;
    void this.prefetch();
  }

  private async prefetch(): Promise<void> {
    if (this.loading || this.waiting || this.scenes.length < 2) return;
    this.loading = true;
    try {
      const next = this.scenes[(this.index + 1) % this.scenes.length];
      const loaded = await this.load(next);
      if (this.disposed) this.free(loaded);
      else this.waiting = loaded;
    } catch {
      // A photo that will not load is skipped; the current one stays.
    } finally {
      this.loading = false;
    }
  }

  private async load(scene: PhotoScene): Promise<Loaded> {
    const [image, depthImage] = await Promise.all([picture(scene.image), picture(scene.depth)]);
    const gl = this.gl;
    const texture = (img: HTMLImageElement, mipmaps: boolean): WebGLTexture => {
      const tex = gl.createTexture();
      if (!tex) throw new Error('No texture');
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    };
    // Mipmaps on the photo keep its fine detail from shimmering as the camera moves.
    const photo = texture(image, true);
    const depth = texture(depthImage, false);

    const wide = scene.width >= scene.height;
    const cols = wide ? GRID : Math.round((GRID * scene.width) / scene.height);
    const rows = wide ? Math.round((GRID * scene.height) / scene.width) : GRID;
    const uv = new Float32Array((cols + 1) * (rows + 1) * 2);
    let k = 0;
    for (let y = 0; y <= rows; y++) {
      for (let x = 0; x <= cols; x++) {
        uv[k++] = x / cols;
        uv[k++] = y / rows;
      }
    }
    const idx = new Uint32Array(cols * rows * 6);
    k = 0;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const a = y * (cols + 1) + x;
        const b = a + cols + 1;
        idx[k++] = a; idx[k++] = b; idx[k++] = a + 1;
        idx[k++] = a + 1; idx[k++] = b; idx[k++] = b + 1;
      }
    }
    const vao = gl.createVertexArray();
    const vb = gl.createBuffer();
    const ib = gl.createBuffer();
    if (!vao || !vb || !ib) throw new Error('No buffers');
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    const at = gl.getAttribLocation(this.surface, 'aUv');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { scene, photo, depth, vao, buffers: [vb, ib], count: idx.length, cols, rows };
  }

  private free(loaded: Loaded): void {
    const gl = this.gl;
    gl.deleteTexture(loaded.photo);
    gl.deleteTexture(loaded.depth);
    gl.deleteVertexArray(loaded.vao);
    loaded.buffers.forEach((b) => gl.deleteBuffer(b));
  }
}
