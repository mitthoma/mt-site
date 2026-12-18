// The picture: a city of slabs standing in haze in front of a low sun, on wet
// ground. Every part of it is driven by the music.
//
//   towers      three rows of them. The nearest row is the bass, the farthest
//               the high notes. A tower grows with its slice of the sound, and
//               its windows come on from inside.
//   horizon     the line where the ground meets the sky is the waveform itself.
//   sun         swells with the low end.
//   ground      mirrors the towers' light in broken streaks.
//
// Two looks share the one scene: amber haze, and the red view of a machine
// that is watching it. Changing look cross-fades the colours.
//
// Canvas 2D only. No library.

import { BANDS, WAVE } from './audio';

export type Look = 'haze' | 'machine';

export interface Sound {
  bands: Float32Array;
  wave: Float32Array;
  bass: number;
  high: number;
  level: number;
  /** Jumps on a hit in the low end, then falls away. */
  pulse: number;
}

type Rgb = [number, number, number];
interface Colours {
  skyTop: Rgb; skyMid: Rgb; horizon: Rgb; sun: Rgb; sunEdge: Rgb;
  far: Rgb; mid: Rgb; near: Rgb; light: Rgb; line: Rgb; ground: Rgb;
}

const LOOKS: Record<Look, Colours> = {
  haze: {
    skyTop: [9, 6, 5], skyMid: [64, 27, 9], horizon: [233, 138, 48], sun: [255, 228, 176], sunEdge: [255, 152, 58],
    far: [158, 88, 34], mid: [74, 38, 16], near: [13, 8, 5], light: [255, 200, 124], line: [255, 232, 188], ground: [7, 5, 4],
  },
  machine: {
    skyTop: [4, 0, 0], skyMid: [40, 3, 4], horizon: [176, 22, 14], sun: [255, 128, 96], sunEdge: [226, 30, 20],
    far: [100, 11, 9], mid: [46, 4, 5], near: [8, 0, 0], light: [255, 74, 52], line: [255, 92, 66], ground: [5, 0, 0],
  },
};

interface Tower {
  row: 0 | 1 | 2;
  /** Centre, as a share of the width. Runs a little past both edges so drifting never shows a gap. */
  x: number;
  w: number;
  base: number;
  band: number;
  /** A narrower upper part, as a share of the width. 0 for none. */
  setback: number;
  mast: number;
  /** How much narrower the top is than the foot. 0 is a plain slab. */
  taper: number;
  seed: number;
}

/** How each row is built and how it moves. Row 0 is the farthest. */
const ROWS = [
  { count: 78, w: [0.006, 0.018], base: [0.03, 0.17], grow: 0.1, drift: 0.25, cell: [6, 8] },
  { count: 30, w: [0.016, 0.046], base: [0.04, 0.26], grow: 0.2, drift: 0.6, cell: [9, 12] },
  { count: 11, w: [0.05, 0.13], base: [0.04, 0.4], grow: 0.26, drift: 1, cell: [13, 17] },
] as const;

const HORIZON = 0.64;

function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fixed yes-or-no per window, so the same windows come on each time the tower fills. */
function chance(a: number, b: number, c: number): number {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: Rgb, b: Rgb, t: number): Rgb => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const rgba = (c: Rgb, alpha = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${alpha})`;

export class Scene {
  private towers: Tower[] = [];
  private dust: { x: number; y: number; z: number }[] = [];
  private sweeps: number[] = [];
  private grain: HTMLCanvasElement | null = null;
  private heights = new Float32Array(0);
  /** 0 is all haze, 1 is all machine. Moves towards the chosen look. */
  private machine = 0;
  private exposure = 0.8;
  private lastPulse = 0;
  private sinceSweep = 9;
  private aim = { x: 0.5, y: 0.4, w: 60 };

  constructor(seed = 2049) {
    const r = random(seed);
    ROWS.forEach((row, index) => {
      for (let i = 0; i < row.count; i++) {
        const x = -0.08 + ((i + 0.15 + r() * 0.7) / row.count) * 1.16;
        // Low notes to the nearest row, high notes to the farthest, with some overlap between rows.
        const share = i / (row.count - 1);
        const band = index === 2 ? Math.round(share * 15) : index === 1 ? Math.round(12 + share * 46) : Math.round(34 + share * (BANDS - 35));
        this.towers.push({
          row: index as 0 | 1 | 2,
          x,
          w: mix(row.w[0], row.w[1], r()),
          // Most are low. A few are enormous.
          base: mix(row.base[0], row.base[1], r() ** 2.6),
          band,
          setback: r() < 0.45 ? mix(0.45, 0.7, r()) : 0,
          mast: index < 2 && r() < 0.22 ? mix(0.02, 0.06, r()) : 0,
          taper: index > 0 && r() < 0.4 ? mix(0.08, 0.3, r()) : 0,
          seed: Math.floor(r() * 1e6),
        });
      }
    });
    this.heights = new Float32Array(this.towers.length);
    for (let i = 0; i < 150; i++) this.dust.push({ x: r(), y: r(), z: r() });
  }

  private makeGrain(): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const g = canvas.getContext('2d') as CanvasRenderingContext2D;
    const image = g.createImageData(128, 128);
    for (let i = 0; i < image.data.length; i += 4) {
      const v = Math.random() * 255;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = v;
      image.data[i + 3] = 255;
    }
    g.putImageData(image, 0, 0);
    return canvas;
  }

  /** Draws one frame. `t` and `dt` are in seconds. `still` is for visitors who asked for reduced motion. */
  draw(g: CanvasRenderingContext2D, W: number, H: number, t: number, dt: number, sound: Sound, look: Look, still: boolean): void {
    this.machine += ((look === 'machine' ? 1 : 0) - this.machine) * Math.min(1, dt * 2.2);
    const m = this.machine;
    const c = Object.fromEntries(Object.keys(LOOKS.haze).map((k) => [k, blend(LOOKS.haze[k as keyof Colours], LOOKS.machine[k as keyof Colours], m)])) as unknown as Colours;

    const horizon = H * HORIZON;
    const unit = Math.min(W, H);
    // The whole scene brightens with the music. It follows slowly, so it swells and never strobes.
    const wanted = 0.74 + sound.level * 0.34 + (still ? 0 : sound.pulse * 0.1);
    this.exposure += (wanted - this.exposure) * Math.min(1, dt * (wanted > this.exposure ? 5 : 1.4));
    const lit = blend(c.skyMid, c.horizon, Math.min(1, this.exposure));
    const sway = still ? 0 : Math.sin(t * 0.07) * unit * 0.03;

    // Sky.
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, rgba(c.skyTop));
    sky.addColorStop(0.55, rgba(blend(c.skyTop, c.skyMid, 0.9)));
    sky.addColorStop(1, rgba(lit));
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.fillStyle = sky;
    g.fillRect(0, 0, W, horizon + 1);

    // Sun.
    const radius = unit * 0.29 * (1 + sound.bass * 0.06);
    const sunX = W * 0.5 + sway * 0.15;
    const sunY = horizon - radius * 0.34;
    g.globalCompositeOperation = 'lighter';
    if (m < 0.98) {
      // Through haze: no edge, only a glow with a paler heart.
      const glow = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, radius * 2.3);
      glow.addColorStop(0, rgba(c.sun, 0.8 * (1 - m)));
      glow.addColorStop(0.3, rgba(c.sunEdge, 0.42 * (1 - m)));
      glow.addColorStop(1, rgba(c.sunEdge, 0));
      g.fillStyle = glow;
      g.fillRect(0, 0, W, horizon);
      const heart = g.createRadialGradient(sunX, sunY, radius * 0.55, sunX, sunY, radius * 1.08);
      heart.addColorStop(0, rgba(c.sun, 0.2 * (1 - m)));
      heart.addColorStop(1, rgba(c.sun, 0));
      g.fillStyle = heart;
      g.beginPath();
      g.arc(sunX, sunY, radius * 1.08, 0, Math.PI * 2);
      g.fill();
    }
    if (m > 0.02) {
      // As the machine sees it: rings, each one a slice of the sound, around a hot centre.
      const rings = 7;
      for (let i = 0; i < rings; i++) {
        const energy = sound.bands[Math.min(BANDS - 1, 4 + i * 11)];
        g.strokeStyle = rgba(c.sunEdge, (0.1 + energy * 0.75) * m);
        g.lineWidth = 1 + energy * 2.5;
        g.beginPath();
        g.arc(sunX, sunY, radius * (0.26 + (i / (rings - 1)) * 0.74) * (1 + energy * 0.03), 0, Math.PI * 2);
        g.stroke();
      }
      const core = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, radius * 0.42);
      core.addColorStop(0, rgba(c.sun, 0.95 * m));
      core.addColorStop(0.3, rgba(c.sunEdge, 0.5 * m));
      core.addColorStop(1, rgba(c.sunEdge, 0));
      g.fillStyle = core;
      g.beginPath();
      g.arc(sunX, sunY, radius * 0.42 * (1 + sound.pulse * 0.25), 0, Math.PI * 2);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';

    // A bar of light that lifts off the ground on a hit and climbs into the sky.
    this.sinceSweep += dt;
    if (!still && sound.pulse > 0.55 && this.lastPulse <= 0.55 && this.sinceSweep > 0.7 && this.sweeps.length < 3) {
      this.sweeps.push(0);
      this.sinceSweep = 0;
    }
    this.lastPulse = sound.pulse;
    g.globalCompositeOperation = 'lighter';
    this.sweeps = this.sweeps.map((age) => age + dt).filter((age) => age < 1.8);
    for (const age of this.sweeps) {
      const y = horizon * (1 - (age / 1.8) ** 0.8);
      const band = g.createLinearGradient(0, y - unit * 0.06, 0, y + unit * 0.02);
      band.addColorStop(0, rgba(c.light, 0));
      band.addColorStop(0.75, rgba(c.light, 0.11 * (1 - age / 1.8)));
      band.addColorStop(1, rgba(c.light, 0));
      g.fillStyle = band;
      g.fillRect(0, y - unit * 0.06, W, unit * 0.08);
    }
    g.globalCompositeOperation = 'source-over';

    // Towers, farthest row first, with haze laid over each row before the next.
    let loudest = -1;
    let loudestEnergy = 0;
    for (let rowIndex = 0; rowIndex < ROWS.length; rowIndex++) {
      const row = ROWS[rowIndex];
      const body = rowIndex === 0 ? c.far : rowIndex === 1 ? c.mid : c.near;
      const foot = blend(body, lit, rowIndex === 0 ? 0.78 : rowIndex === 1 ? 0.58 : 0.3);
      for (let i = 0; i < this.towers.length; i++) {
        const tower = this.towers[i];
        if (tower.row !== rowIndex) continue;
        const energy = sound.bands[tower.band];
        // The nearest row parts in the middle, so the sun is seen down the gap.
        const gap = rowIndex === 2 ? 0.3 + 0.7 * Math.min(1, Math.abs(tower.x - 0.5) / 0.2) : 1;
        const wanted = (tower.base + energy * row.grow) * gap;
        this.heights[i] += (wanted - this.heights[i]) * Math.min(1, dt * (wanted > this.heights[i] ? 16 : 5));
        const h = this.heights[i] * H;
        const w = Math.max(3, tower.w * W);
        const x = tower.x * W + sway * row.drift - w / 2;
        const top = horizon - h;

        const fill = g.createLinearGradient(0, top, 0, horizon);
        fill.addColorStop(0, rgba(body));
        fill.addColorStop(1, rgba(foot));
        g.fillStyle = fill;
        if (tower.taper) {
          const lean = (w * tower.taper) / 2;
          g.beginPath();
          g.moveTo(x, horizon + 1);
          g.lineTo(x + lean, top);
          g.lineTo(x + w - lean, top);
          g.lineTo(x + w, horizon + 1);
          g.fill();
        } else {
          g.fillRect(x, top, w, h + 1);
        }
        let roof = top;
        if (tower.setback && !tower.taper) {
          const upper = w * tower.setback;
          const extra = h * 0.22;
          g.fillStyle = rgba(body);
          g.fillRect(x + (w - upper) / 2, top - extra, upper, extra + 1);
          roof = top - extra;
        }
        if (tower.mast) {
          g.fillRect(x + w / 2 - 0.5, roof - tower.mast * H, 1, tower.mast * H);
        }

        // Windows. The louder this tower's slice of the sound, the more of them are on.
        // Few of them, and as slits, not a grid of squares: these are slabs, not office blocks.
        if (rowIndex > 0 && w > 10) {
          const [cw, ch] = row.cell;
          const inset = tower.taper ? w * tower.taper * 0.5 + 3 : 3;
          const columns = Math.floor((w - inset * 2) / cw);
          const rows = Math.floor((h - 8) / ch);
          const on = 0.012 + energy * 0.2;
          g.fillStyle = rgba(c.light, rowIndex === 1 ? 0.4 + energy * 0.45 : 0.55 + energy * 0.45);
          for (let line = 0; line < rows; line++) {
            // Some floors are dark all the way across.
            if (chance(tower.seed, 977, line) < 0.45) continue;
            for (let col = 0; col < columns; col++) {
              const roll = chance(tower.seed, col, line);
              if (roll < on) {
                const run = 1 + Math.floor(roll * 9973) % 3;
                g.fillRect(x + inset + col * cw, horizon - 8 - line * ch, Math.min(run * cw - 2, w - inset * 2 - col * cw), 1.6);
                col += run;
              }
            }
          }
        }
        if (rowIndex > 0 && energy * gap > loudestEnergy) {
          loudestEnergy = energy * gap;
          loudest = i;
        }
      }
      // Haze between rows: thickest at the ground.
      const veil = g.createLinearGradient(0, horizon - H * 0.34, 0, horizon);
      veil.addColorStop(0, rgba(lit, 0));
      veil.addColorStop(1, rgba(lit, rowIndex === 2 ? 0.14 : 0.46));
      g.fillStyle = veil;
      g.fillRect(0, horizon - H * 0.34, W, H * 0.34);
    }

    // Ground.
    const ground = g.createLinearGradient(0, horizon, 0, H);
    ground.addColorStop(0, rgba(blend(c.ground, lit, 0.14)));
    ground.addColorStop(0.35, rgba(c.ground));
    ground.addColorStop(1, rgba([0, 0, 0]));
    g.fillStyle = ground;
    g.fillRect(0, horizon, W, H - horizon);

    // Wet ground: each tower's light runs down from its foot, and the sun's does too.
    g.globalCompositeOperation = 'lighter';
    const depth = H - horizon;
    const column = g.createLinearGradient(0, horizon, 0, H);
    column.addColorStop(0, rgba(c.sunEdge, 0.3 * this.exposure));
    column.addColorStop(1, rgba(c.sunEdge, 0));
    g.fillStyle = column;
    g.fillRect(sunX - radius * 0.5, horizon, radius, depth);
    for (let i = 0; i < this.towers.length; i++) {
      const tower = this.towers[i];
      if (tower.row === 0) continue;
      const energy = sound.bands[tower.band];
      const w = Math.max(3, tower.w * W);
      const x = tower.x * W + sway * ROWS[tower.row].drift - w / 2;
      const reach = Math.min(depth, this.heights[i] * H * 0.9);
      const streak = g.createLinearGradient(0, horizon, 0, horizon + reach);
      streak.addColorStop(0, rgba(c.light, 0.02 + energy * 0.17));
      streak.addColorStop(1, rgba(c.light, 0));
      g.fillStyle = streak;
      g.fillRect(x + w * 0.3, horizon, w * 0.4, reach);
    }
    g.globalCompositeOperation = 'source-over';
    // Dark bands sliding towards the viewer break the reflections up, the way ripples do.
    for (let i = 0; i < 13; i++) {
      const along = (i / 13 + chance(i, 3, 7) * 0.05 + (still ? 0 : t * 0.018)) % 1;
      g.fillStyle = rgba(c.ground, 0.22 + chance(i, 5, 11) * 0.3);
      g.fillRect(0, horizon + along ** 2.1 * depth, W, 1 + along * (2 + chance(i, 1, 2) * 5));
    }

    // The horizon is the waveform.
    const reachY = H * 0.03 * (0.45 + sound.level * 1.6);
    g.lineJoin = 'round';
    for (const [width, alpha] of [[7, 0.13], [1.6, 0.95]] as const) {
      g.strokeStyle = rgba(c.line, alpha);
      g.lineWidth = width;
      g.beginPath();
      for (let i = 0; i < WAVE; i++) {
        const y = horizon + sound.wave[i] * reachY;
        if (i === 0) g.moveTo(0, y);
        else g.lineTo((i / (WAVE - 1)) * W, y);
      }
      g.stroke();
    }

    // What the machine is looking at: brackets that follow the loudest tower, and a slow scan.
    if (m > 0.02 && loudest >= 0) {
      const tower = this.towers[loudest];
      const w = Math.max(3, tower.w * W);
      const follow = Math.min(1, dt * (still ? 1.2 : 3.5));
      this.aim.x += (tower.x * W + sway * ROWS[tower.row].drift - this.aim.x) * follow;
      this.aim.y += (horizon - this.heights[loudest] * H - this.aim.y) * follow;
      this.aim.w += (w + 26 - this.aim.w) * follow;
      const half = this.aim.w / 2;
      const tall = Math.min(H * 0.2, this.aim.w * 1.1);
      const arm = Math.max(8, this.aim.w * 0.16);
      const left = this.aim.x - half;
      const right = this.aim.x + half;
      const top = this.aim.y - 14;
      g.strokeStyle = rgba(c.line, 0.85 * m);
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(left, top + arm); g.lineTo(left, top); g.lineTo(left + arm, top);
      g.moveTo(right - arm, top); g.lineTo(right, top); g.lineTo(right, top + arm);
      g.moveTo(left, top + tall - arm); g.lineTo(left, top + tall); g.lineTo(left + arm, top + tall);
      g.moveTo(right - arm, top + tall); g.lineTo(right, top + tall); g.lineTo(right, top + tall - arm);
      g.stroke();
      if (!still) {
        g.fillStyle = rgba(c.line, 0.1 * m);
        g.fillRect(((t * 0.06) % 1) * W, 0, 2, H);
      }
    }

    // Dust in the air. In the machine's view it reads as dashes of noise.
    g.globalCompositeOperation = 'lighter';
    const wind = 1 + sound.high * 2.4;
    for (const p of this.dust) {
      if (!still) {
        p.x -= (0.012 + p.z * 0.03) * wind * dt;
        p.y += (0.004 + p.z * 0.01) * dt;
        if (p.x < -0.02) p.x = 1.02;
        if (p.y > 1) p.y = 0;
      }
      g.fillStyle = rgba(c.sun, 0.07 + p.z * 0.33);
      const size = 0.6 + p.z * 1.7;
      g.fillRect(p.x * W, p.y * H, mix(size, 5 + p.z * 13, m), mix(size, 1, m));
    }
    g.globalCompositeOperation = 'source-over';

    // Dark corners, and grain over everything.
    const corners = g.createRadialGradient(W / 2, H * 0.52, unit * 0.32, W / 2, H * 0.52, Math.hypot(W, H) * 0.62);
    corners.addColorStop(0, 'rgba(0,0,0,0)');
    corners.addColorStop(1, 'rgba(0,0,0,0.72)');
    g.fillStyle = corners;
    g.fillRect(0, 0, W, H);

    this.grain ??= this.makeGrain();
    const pattern = g.createPattern(this.grain, 'repeat');
    if (pattern) {
      const ox = still ? 0 : Math.floor(Math.random() * 128);
      const oy = still ? 0 : Math.floor(Math.random() * 128);
      g.globalAlpha = 0.05 + m * 0.03;
      g.globalCompositeOperation = 'overlay';
      g.translate(-ox, -oy);
      g.fillStyle = pattern;
      g.fillRect(0, 0, W + 128, H + 128);
      g.translate(ox, oy);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
  }
}
