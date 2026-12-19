// Terminal: the hero's lattice cube, drawn in characters.
//
// The whole screen is a terminal grid. The cube from the home page turns in
// the middle of it, rasterised into monospace characters the way a terminal
// would have to draw it: dense characters where its edges are near, sparse
// ones where they are far. A path is walked through the lattice one step at a
// time in amber, as on the home page. Inside the cube, a head turns the
// other way at the same speed: only a sketch of one, contour lines in faint
// pale characters, like a scan that has not finished resolving. Across the
// lower part of the screen the
// song itself scrolls past in block characters, what has played on the left
// in green and what is still to come on the right in grey, with the cursor
// where you are. When the song lands a hit, a band of the screen scrambles
// and settles again.

import { INK, RGB, clamp, crossField, mono, place, random, rgba, turn, type Moment, type Piece, type V3 } from '../kit';

const N = 4; // lattice points along each edge
const RAMP = ' .:-=+*#%@';
const NOISE = '01<>/\\|_-+=*#';
const BLOCKS = ' ▁▂▃▄▅▆▇█';
const SECONDS_PER_COLUMN = 0.25;
const STEP_S = 0.24; // one step of the lit path
const PATH_STEPS = 9;

const idx = (x: number, y: number, z: number) => (x * N + y) * N + z;

// The head: its outline from the crown down to the neck, as (height, radius) pairs.
const PROFILE: [number, number][] = [
  [1, 0], [0.95, 0.3], [0.85, 0.46], [0.7, 0.56], [0.5, 0.62], [0.3, 0.62], [0.1, 0.58],
  [-0.1, 0.54], [-0.3, 0.48], [-0.5, 0.38], [-0.62, 0.27], [-0.7, 0.2], [-0.8, 0.19], [-1, 0.22],
];
const HEAD_SCALE = 0.84; // of the cube's half-width
const bell = (v: number, at: number, width: number) => Math.exp(-(((v - at) / width) ** 2));

function radiusAt(y: number): number {
  for (let n = 1; n < PROFILE.length; n++) {
    const [y0, r0] = PROFILE[n - 1], [y1, r1] = PROFILE[n];
    if (y <= y0 && y >= y1) return r0 + ((r1 - r0) * (y0 - y)) / (y0 - y1);
  }
  return 0;
}

/** A point on the head at height y and angle a, where a = 0 faces forward. */
function headPoint(y: number, a: number): V3 {
  const r = radiusAt(y);
  const front = Math.cos(a);
  // Deeper front to back than side to side, then the face: brow, eyes, nose, chin, and the ears.
  let out = 0;
  if (front > 0) {
    out += 0.05 * bell(y, 0.14, 0.08) * bell(a, 0, 0.8);
    out -= 0.06 * bell(y, 0.02, 0.07) * (bell(a, 0.38, 0.18) + bell(a, -0.38, 0.18));
    out += 0.2 * bell(y, -0.14, 0.13) * bell(a, 0, 0.16);
    out += 0.06 * bell(y, -0.56, 0.08) * bell(a, 0, 0.45);
  }
  out += 0.07 * bell(y, 0, 0.1) * (bell(a, Math.PI / 2, 0.15) + bell(a, -Math.PI / 2, 0.15));
  const k = r + out;
  return [Math.sin(a) * k * 0.84 * HEAD_SCALE, y * HEAD_SCALE, Math.cos(a) * k * 1.06 * HEAD_SCALE];
}

/** The head's surface as a cloud of points, each with the way it faces, for shading. */
function headSurface(): { p: V3; n: V3 }[] {
  const out: { p: V3; n: V3 }[] = [];
  const DOWN = 64, AROUND = 96, e = 0.004;
  for (let i = 0; i <= DOWN; i++) {
    const y = 0.995 - (i / DOWN) * 1.99;
    for (let j = 0; j < AROUND; j++) {
      const a = (j / AROUND) * Math.PI * 2 - Math.PI;
      const p = headPoint(y, a);
      const pa = headPoint(y, a + e), py = headPoint(y + e, a);
      const u = [pa[0] - p[0], pa[1] - p[1], pa[2] - p[2]];
      const v = [py[0] - p[0], py[1] - p[1], py[2] - p[2]];
      let n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = Math.hypot(...n) || 1;
      n = [n[0] / l, n[1] / l, n[2] / l];
      // Point it outward.
      if (n[0] * p[0] + n[2] * p[2] < 0) n = [-n[0], -n[1], -n[2]];
      out.push({ p, n });
    }
  }
  return out;
}

// Light on the head from above, to the left, toward the viewer.
const LIGHT: V3 = (() => {
  const d: V3 = [-0.45, 0.55, 0.7];
  const l = Math.hypot(...d);
  return [d[0] / l, d[1] / l, d[2] / l];
})();

function walk(rand: () => number): number[] {
  const at = [0, 0, 0].map(() => Math.floor(rand() * N));
  const path = [idx(at[0], at[1], at[2])];
  const seen = new Set(path);
  for (let n = 0; n < PATH_STEPS; n++) {
    const options: number[][] = [];
    for (let k = 0; k < 3; k++) for (const d of [-1, 1]) {
      const next = [...at];
      next[k] += d;
      if (next[k] < 0 || next[k] >= N || seen.has(idx(next[0], next[1], next[2]))) continue;
      options.push(next);
    }
    if (!options.length) break;
    const pick = options[Math.floor(rand() * options.length)];
    at[0] = pick[0]; at[1] = pick[1]; at[2] = pick[2];
    const i = idx(at[0], at[1], at[2]);
    path.push(i);
    seen.add(i);
  }
  return path;
}

export function terminal(): Piece {
  const rand = random(4242);
  const points: V3[] = [];
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) {
    points.push([(x / (N - 1)) * 2 - 1, (y / (N - 1)) * 2 - 1, (z / (N - 1)) * 2 - 1]);
  }
  const edges: { a: number; b: number; hull: boolean }[] = [];
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) {
    for (const [dx, dy, dz] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
      const X = x + dx, Y = y + dy, Z = z + dz;
      if (X >= N || Y >= N || Z >= N) continue;
      const faces = [[x, X], [y, Y], [z, Z]].filter(([u, v]) => u === v && (u === 0 || u === N - 1)).length;
      edges.push({ a: idx(x, y, z), b: idx(X, Y, Z), hull: faces === 2 });
    }
  }

  const head = headSurface();
  let depth = new Float32Array(0);
  let shade = new Float32Array(0);
  let path = walk(rand);
  let pathClock = 0;
  let scramble = -1; // where the scrambled band is, 0 to 1 down the screen; below 0 for none
  let wasRising = false;
  let level = new Float32Array(0);
  let tone = new Uint8Array(0); // 0 the cube, 1 the lit path, 2 the head
  let cols = 0, rows = 0;

  return {
    accent: INK.mint,
    draw(g, m: Moment) {
      const { W, H, t, dt, still } = m;
      const cs = Math.round(clamp(Math.min(W, H) / 50, 11, 16));
      const c = Math.floor(W / cs), r = Math.floor(H / cs);
      if (c !== cols || r !== rows) {
        cols = c; rows = r;
        level = new Float32Array(cols * rows);
        tone = new Uint8Array(cols * rows);
        depth = new Float32Array(cols * rows);
        shade = new Float32Array(cols * rows);
      }
      level.fill(0);
      tone.fill(0);
      const ox = (W - cols * cs) / 2, oy = (H - rows * cs) / 2;

      // The cube, rasterised into cells.
      const yaw = 0.62 + t * 0.16;
      const pitch = -0.38 + Math.sin(t * 0.11) * 0.06;
      const unit = Math.min(W, H) * 0.18 * (1 + m.low * 0.06);
      const cx = W / 2, cy = H * 0.38;
      const at = points.map((p) => place(turn(p, yaw, pitch), cx, cy, unit, 6));
      if (!still) pathClock += dt * (0.8 + m.mid * 0.8);
      const steps = still ? path.length - 1 : Math.floor(pathClock / STEP_S);
      if (steps > path.length + 10) { path = walk(rand); pathClock = 0; }
      const lit = new Set<string>();
      for (let n = 0; n < Math.min(steps, path.length - 1); n++) lit.add(`${path[n]}-${path[n + 1]}`).add(`${path[n + 1]}-${path[n]}`);
      const mark = (x: number, y: number, v: number, kind: 0 | 1 | 2) => {
        const i = Math.floor((x - ox) / cs), j = Math.floor((y - oy) / cs);
        if (i < 0 || j < 0 || i >= cols || j >= rows) return;
        const k = j * cols + i;
        if (v > level[k] || kind === 1) { level[k] = Math.max(v, level[k]); tone[k] = kind; }
      };

      // The head first, so the cube's edges draw over it: the same speed, the other way.
      // Shaded the way an ASCII renderer would: the nearest point of the head in each
      // cell, lit by how much it faces the light.
      const headYaw = 2.4 - t * 0.16;
      depth.fill(-9);
      shade.fill(0);
      for (const { p, n } of head) {
        const q = turn(p, headYaw, pitch);
        const o = place(q, cx, cy, unit, 6);
        const i = Math.floor((o.x - ox) / cs), j = Math.floor((o.y - oy) / cs);
        if (i < 0 || j < 0 || i >= cols || j >= rows) continue;
        const k = j * cols + i;
        if (q[2] <= depth[k]) continue;
        depth[k] = q[2];
        const f = turn(n, headYaw, pitch);
        const light = Math.max(0, f[0] * LIGHT[0] + f[1] * LIGHT[1] + f[2] * LIGHT[2]);
        // A rim where the surface turns away, so the outline reads even on the dark side.
        const rim = (1 - Math.abs(f[2])) ** 3;
        shade[k] = 0.06 + light * 0.6 + rim * 0.3;
      }
      for (let k = 0; k < shade.length; k++) {
        if (shade[k] > level[k]) { level[k] = shade[k]; tone[k] = 2; }
      }

      for (const e of edges) {
        const p = at[e.a], q = at[e.b];
        const warm = lit.has(`${e.a}-${e.b}`);
        const near = clamp(((p.z + q.z) / 2 + 1.2) / 2.4);
        const v = warm ? 1 : e.hull ? 0.5 + near * 0.5 : 0.05 + near * 0.12;
        const len = Math.hypot(q.x - p.x, q.y - p.y);
        const n = Math.max(1, Math.ceil(len / (cs * (e.hull || warm ? 0.45 : 0.9))));
        for (let s = 0; s <= n; s++) mark(p.x + ((q.x - p.x) * s) / n, p.y + ((q.y - p.y) * s) / n, v, warm ? 1 : 0);
      }

      // A hit sends a scrambled band down the screen.
      const rising = m.rise > 0.25;
      if (!still && rising && !wasRising && scramble < 0) scramble = 0;
      wasRising = rising;
      if (scramble >= 0) { scramble += dt * 1.3; if (scramble > 1.1) scramble = -1; }
      const bandTop = Math.floor((scramble - 0.08) * rows), bandBottom = Math.floor(scramble * rows);

      // The song, scrolling past in block characters.
      const stripRows = 4;
      const stripTop = Math.floor(rows * 0.66);
      const cursor = Math.floor(cols * 0.5);
      const heights = new Float32Array(cols);
      for (let i = 0; i < cols; i++) {
        const when = m.at + (i - cursor) * SECONDS_PER_COLUMN;
        heights[i] = m.song && when >= 0 && when <= m.song.duration ? 0.05 + (m.song.level('mid', when) * 0.6 + m.song.level('low', when) * 0.4) * 0.9 : 0;
      }

      // The empty grid: the site's own field of cross marks, one every other cell.
      crossField(g, W, H, cs * 2, 0.12);
      g.font = `${Math.round(cs * 0.92)}px ${mono()}`;
      g.textBaseline = 'top';
      g.textAlign = 'left';
      // Draw in a few brightness steps so the colour changes a handful of times a frame, not once a cell.
      const STEPS = 5;
      const buckets: { x: number; y: number; ch: string }[][] = Array.from({ length: STEPS * 4 }, () => []);
      const put = (tone: 0 | 1 | 2 | 3, a: number, x: number, y: number, ch: string) => {
        buckets[tone * STEPS + Math.min(STEPS - 1, Math.floor(clamp(a) * STEPS))].push({ x, y, ch });
      };
      for (let j = 0; j < rows; j++) {
        const scrambling = j >= bandTop && j <= bandBottom;
        for (let i = 0; i < cols; i++) {
          const x = ox + i * cs, y = oy + j * cs;
          const v = level[j * cols + i];
          if (j >= stripTop && j < stripTop + stripRows) {
            const fill = heights[i] * stripRows * 8 - (stripTop + stripRows - 1 - j) * 8;
            const ch = BLOCKS[Math.round(clamp(fill, 0, 8))];
            if (i === cursor) {
              if (Math.floor(t * 2) % 2 === 0 || still) put(2, 1, x, y, '█');
            } else if (ch !== ' ') put(i < cursor ? 1 : 0, i < cursor ? 0.9 : 0.5, x, y, ch);
            continue;
          }
          if (scrambling && (v > 0 || rand() < 0.12)) {
            put(1, 0.5 + rand() * 0.5, x, y, NOISE[Math.floor(rand() * NOISE.length)]);
          } else if (v > 0) {
            const ch = RAMP[Math.max(1, Math.round(v * (RAMP.length - 1)))];
            const kind = tone[j * cols + i];
            put(kind === 1 ? 2 : kind === 2 ? 3 : 1, kind === 2 ? v * 2.2 : v, x, y, ch);
          }
        }
      }
      const tones = [RGB.line3, RGB.mint, RGB.amber, RGB.text];
      buckets.forEach((list, b) => {
        if (!list.length) return;
        const tone = Math.floor(b / STEPS);
        const a = ((b % STEPS) + 1) / STEPS;
        g.fillStyle = rgba(tones[tone], tone === 0 ? a * 0.9 : tone === 3 ? 0.12 + a * 0.5 : 0.25 + a * 0.75);
        for (const { x, y, ch } of list) g.fillText(ch, x, y);
      });
    },
  };
}
