// The picture: a flight down a street of a city that never ends, at night, in
// rain, towards a colossal concrete building that fills the far end. Every
// part is driven by the music.
//
//   speed        how loud it is. Quiet passages drift, loud ones rush.
//   towers       each one listens to its own slice of the sound. Its windows
//                come on and its neon burns brighter with that slice.
//   adverts      the street is hung with them: signs sticking out over the
//                traffic, boards along the walls, screens facing the camera.
//                They are small animated pictures (see signs.ts) and each
//                burns with its tower. Some boards show the live spectrum.
//   the citadel  the building at the end of the street is a level meter: low
//                notes light its lowest floors, high notes its highest, and
//                the slot under its cap breathes with the bass.
//   air traffic  solid craft (see mesh.ts), turned and lit like the buildings,
//                so one being passed shows its flank and one overhead its
//                belly. Three fly just ahead. The camera overtakes the slow
//                ones close by, and every few seconds, and on a hard hit, a
//                fast one comes past from behind and pulls away.
//   the beat     every kick does four things at once: the camera surges and
//                jolts, every light in the city jumps, a wave of light leaves
//                the citadel and races down the street to the camera, and the
//                wash under every craft flares.
//   rain         always, and light: enough to wet the air, not to hide the
//                city. It falls harder with the high notes and gusts on the hats.
//   lightning    behind the city, on the hardest hits. Never more than about
//                once every second and a half, and it lights the rain.
//
// Three looks share the one scene: night (teal rain and neon), haze (amber
// dust) and the machine's view (red, with brackets on what it is watching).
//
// Canvas 2D with its own perspective maths. No library, no WebGL.

import { BANDS } from './audio';
import { JETS, LAMPS, LENGTH, PODS, buildCraft, drawCraft } from './mesh';
import { FRAMES, WIDE, makeAdverts, type Adverts } from './signs';


export type Look = 'night' | 'haze' | 'machine';

export interface Sound {
  bands: Float32Array;
  wave: Float32Array;
  bass: number;
  mid: number;
  high: number;
  level: number;
  /** How hard the last kick was. Falls away after it. */
  pulse: number;
  /** 1 on a kick, back to 0 within a third of a second. */
  beat: number;
  /** The same for the hats and snares: hits in the high end. */
  hat: number;
  /** How many kicks there have been. It only ever goes up. */
  kicks: number;
}

type Rgb = [number, number, number];
interface Colours {
  skyTop: Rgb; skyLow: Rgb; fog: Rgb; body: Rgb; side: Rgb; window: Rgb; cool: Rgb;
  neonA: Rgb; neonB: Rgb; neonC: Rgb; seam: Rgb; rain: Rgb; beacon: Rgb; floor: Rgb;
  /** First number only: 1 for rain, 0 for dust hanging in the air. */
  wet: Rgb;
}

const LOOKS: Record<Look, Colours> = {
  night: {
    skyTop: [2, 5, 9], skyLow: [14, 62, 74], fog: [22, 74, 86], body: [3, 8, 11], side: [8, 20, 26],
    window: [255, 216, 156], cool: [150, 232, 255], neonA: [255, 56, 136], neonB: [60, 222, 255], neonC: [255, 168, 58],
    seam: [255, 184, 92], rain: [156, 214, 232], beacon: [255, 52, 44], floor: [255, 150, 70], wet: [1, 1, 1],
  },
  haze: {
    skyTop: [10, 6, 4], skyLow: [196, 106, 38], fog: [214, 122, 44], body: [15, 9, 5], side: [44, 23, 10],
    window: [255, 210, 146], cool: [255, 236, 204], neonA: [255, 122, 48], neonB: [255, 224, 170], neonC: [255, 84, 40],
    seam: [255, 240, 206], rain: [255, 214, 160], beacon: [255, 96, 40], floor: [255, 190, 110], wet: [1, 1, 1],
  },
  machine: {
    skyTop: [4, 0, 0], skyLow: [58, 6, 6], fog: [112, 13, 10], body: [8, 0, 0], side: [26, 3, 3],
    window: [255, 84, 62], cool: [255, 150, 120], neonA: [255, 52, 36], neonB: [255, 132, 100], neonC: [196, 18, 18],
    seam: [255, 116, 84], rain: [255, 92, 70], beacon: [255, 220, 200], floor: [255, 70, 50], wet: [1, 1, 1],
  },
};

/** World measurements, roughly in metres. The camera flies along +z down the middle of the street. */
const STREET = 105; // half its width
const EYE = 170; // how high the camera flies
const NEAR = 10;
const FAR = 2300;
const FOG = 0.0011;
const FLOOR_Y = 15;
const WINDOW_ROW = 10;
const WINDOW_COL = 9;
/** How far apart the walls of light across the street are. */
const GATE_EVERY = 1150;

interface Tower {
  side: -1 | 1;
  /** 0 lines the street. 1 is the row of giants behind it. */
  rank: 0 | 1;
  inner: number;
  w: number;
  z: number;
  d: number;
  h: number;
  /** A narrower upper part: where it starts, as a share of the height. 0 for none. */
  step: number;
  band: number;
  seed: number;
  neon: 0 | 1 | 2 | 3; // 0 is none
  neonAt: number;
  /** A board flat against the face along the street: an advert, or the live spectrum. Measured in metres. */
  board: null | { start: number; len: number; low: number; high: number; advert: number; phase: number; bars: boolean; colour: 1 | 2 | 3 };
  /** Signs sticking out over the street, facing the traffic. */
  blades: { at: number; low: number; tall: number; wide: number; advert: number; phase: number }[];
  /** A screen on the face towards the camera. */
  screen: null | { low: number; tall: number; advert: number; phase: number };
  beacon: boolean;
  mast: number;
}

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

/** A fixed roll per window, so the same windows come on each time a tower fills. */
function chance(a: number, b: number, c: number): number {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: Rgb, b: Rgb, t: number): Rgb => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const rgba = (c: Rgb, alpha = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${alpha})`;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export class Scene {
  private r = random(2049);
  private towers: Tower[] = [];
  private rain: { x: number; y: number; z: number }[] = [];
  private craftList: { kind: 'lead' | 'cross' | 'oncoming' | 'slow' | 'passing'; x: number; y: number; z: number; v: number; dir: -1 | 1; seed: number; lean: number }[] = [];
  private model = buildCraft();
  private sincePass = 0;
  private nextPass = 4;
  private waves: number[] = [];
  private lastKick = 0;
  private lens: { x: number; y: number; r: number; v: number }[] = [];
  private adverts: Partial<Record<Look, Adverts>> = {};
  private bridges: { z: number; y: number }[] = [];
  private gates: { z: number; colour: 1 | 2 | 3 }[] = [];
  private skyline: { x: number; w: number; h: number }[] = [];
  private grain: HTMLCanvasElement | null = null;
  private c: Colours = JSON.parse(JSON.stringify(LOOKS.night));
  private travelled = 0;
  private speed = 70;
  private flash = 0;
  private sinceFlash = 9;
  private lastPulse = 0;
  private exposure = 0.6;
  private aim = { x: 0, y: 0, w: 80, h: 80, on: 0 };

  constructor() {
    const r = this.r;
    for (const side of [-1, 1] as const) {
      for (const rank of [0, 1] as const) {
        let z = rank === 0 ? 40 : 120;
        while (z < FAR) {
          const tower = this.build(side, rank, z);
          this.towers.push(tower);
          z += tower.d + this.gap(rank);
        }
      }
    }
    for (let i = 0; i < 300; i++) this.rain.push({ x: r(), y: r(), z: r() });
    for (let i = 0; i < 3; i++) this.craftList.push({ kind: 'lead', x: 0, y: EYE + 2 + i * 22, z: 90 + i * 60, v: 0, dir: 1, seed: 40 + i, lean: 0 });
    for (let i = 0; i < 4; i++) this.craftList.push({ kind: 'oncoming', x: (r() - 0.5) * STREET * 1.5, y: EYE - 70 + r() * 240, z: 300 + r() * FAR * 0.6, v: 60 + r() * 80, dir: 1, seed: i, lean: 0 });
    // Slow ones in the lanes either side of the camera's own, to be overtaken close by.
    for (let i = 0; i < 4; i++) this.craftList.push({ kind: 'slow', x: (i % 2 ? 1 : -1) * (24 + r() * 44), y: EYE - 24 + r() * 52, z: 220 + i * 260 + r() * 120, v: 30 + r() * 40, dir: 1, seed: 8 + i, lean: 0 });
    for (let i = 0; i < 6; i++) this.craftList.push({ kind: 'cross', x: (r() - 0.5) * 900, y: EYE - 10 + r() * 220, z: 140 + r() * 700, v: 40 + r() * 55, dir: r() < 0.5 ? -1 : 1, seed: 20 + i, lean: 0 });
    // Waiting off screen behind the camera until a hard hit calls one past.
    for (let i = 0; i < 2; i++) this.craftList.push({ kind: 'passing', x: 0, y: EYE, z: FAR * 2, v: 0, dir: 1, seed: 60 + i, lean: 0 });
    for (let i = 0; i < 6; i++) this.lens.push({ x: r(), y: r(), r: 2 + r() * 4, v: 0.01 + r() * 0.04 });
    for (let i = 0; i < 2; i++) this.bridges.push({ z: 520 + i * 1080 + r() * 200, y: this.bridgeHeight() });
    for (let i = 0; i < 2; i++) this.gates.push({ z: 700 + i * GATE_EVERY, colour: i === 0 ? 2 : 1 });
    for (let i = 0; i < 46; i++) this.skyline.push({ x: (i + r() * 0.8) / 46, w: 0.008 + r() * 0.03, h: 0.03 + r() ** 2.4 * 0.22 });
  }

  private gap(rank: 0 | 1): number {
    return rank === 0 ? 14 + this.r() * 46 : 60 + this.r() * 180;
  }

  private bridgeHeight(): number {
    // Never level with the camera, or it would be flown through.
    return this.r() < 0.6 ? EYE + 90 + this.r() * 260 : EYE - 60 - this.r() * 70;
  }

  private build(side: -1 | 1, rank: 0 | 1, z: number): Tower {
    const r = this.r;
    const giant = rank === 1;
    const d = giant ? 150 + r() * 260 : 70 + r() * 130;
    const w = giant ? 150 + r() * 220 : 70 + r() * 90;
    const blades: Tower['blades'] = [];
    if (!giant) {
      for (let i = 0, n = 2 + Math.floor(r() * 4); i < n; i++) {
        const tall = 24 + r() * 44;
        // Most hang low over the street, where the people would be. A few are far up.
        blades.push({ at: 0.05 + r() * 0.9, low: 24 + r() ** 1.7 * 340, tall, wide: tall * 0.4, advert: Math.floor(r() * 64), phase: r() * 8 });
      }
    }
    const boardTall = giant ? 110 + r() * 150 : 44 + r() * 70;
    const boardLen = Math.min(d * 0.82, boardTall * 2);
    const boardLow = giant ? EYE + 20 + r() * 320 : EYE - 120 + r() * 300;
    const screenTall = w * (0.26 + r() * 0.12);
    return {
      side,
      rank,
      inner: giant ? STREET + 230 + r() * 170 : STREET + r() * 44,
      w,
      z,
      d,
      // Most are tall. A few are enormous.
      h: giant ? 560 + r() ** 1.8 * 900 : 250 + r() ** 2.2 * 520,
      step: r() < 0.55 ? 0.5 + r() * 0.32 : 0,
      band: Math.floor(r() * (BANDS - 1)),
      seed: Math.floor(r() * 1e6),
      neon: r() < (giant ? 0.5 : 0.7) ? ((1 + Math.floor(r() * 3)) as 1 | 2 | 3) : 0,
      neonAt: 0.08 + r() * 0.84,
      board: r() < (giant ? 0.55 : 0.7)
        ? { start: (d - boardLen) * r(), len: boardLen, low: boardLow, high: boardLow + boardTall, advert: Math.floor(r() * 64), phase: r() * 8, bars: !giant && r() < 0.28, colour: (1 + Math.floor(r() * 3)) as 1 | 2 | 3 }
        : null,
      blades,
      screen: !giant && r() < 0.55 ? { low: EYE - 90 + r() * 260, tall: screenTall, advert: Math.floor(r() * 64), phase: r() * 8 } : null,
      beacon: r() < 0.7,
      mast: r() < 0.35 ? 30 + r() * 110 : 0,
    };
  }

  /**
   * The building at the end of the street: bare concrete, far too big, with
   * blocks hung off its sides and a wide cap. Its floors are a level meter.
   * An invented building, not one from a film.
   */
  private citadel(g: CanvasRenderingContext2D, cx: number, cy: number, W: number, H: number, fogLit: Rgb, sound: Sound, t: number, beat: number): void {
    const c = this.c;
    const u = Math.min(W * 0.17, H * 0.27);
    const roof = cy - H * 0.5;
    const at = (f: number) => mix(cy, roof, f);
    const box = (x0: number, x1: number, f0: number, f1: number, haze: number) => {
      g.fillStyle = rgba(blend(c.body, fogLit, haze));
      g.fillRect(cx + x0 * u, at(f1), (x1 - x0) * u, at(f0) - at(f1) + 1);
    };
    // Buttressed wings, and the podium they stand on.
    g.fillStyle = rgba(blend(c.body, fogLit, 0.5));
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(cx + side * u * 1.02, cy + 1);
      g.lineTo(cx + side * u * 1.02, at(0.17));
      g.lineTo(cx + side * u * 0.6, at(0.34));
      g.lineTo(cx + side * u * 0.3, at(0.34));
      g.lineTo(cx + side * u * 0.3, cy + 1);
      g.fill();
    }
    box(-1.2, 1.2, 0, 0.07, 0.54);
    // The shaft, lit on one side.
    box(-0.36, 0, 0, 0.86, 0.36);
    box(0, 0.36, 0, 0.86, 0.27);
    // Blocks hung off it.
    box(-0.8, -0.36, 0.38, 0.54, 0.42);
    box(-0.62, -0.36, 0.68, 0.77, 0.42);
    box(0.36, 0.72, 0.56, 0.69, 0.31);
    box(0.36, 0.58, 0.2, 0.33, 0.31);
    // The cap, wider than the shaft, and the plant on top of it.
    box(-0.58, 0.58, 0.88, 1, 0.3);
    box(-0.4, -0.12, 1, 1.05, 0.3);
    box(0.08, 0.3, 1, 1.08, 0.3);
    g.fillRect(cx - 1, at(1.26), 2, at(1) - at(1.26));
    // A recess down the middle, in shadow.
    g.fillStyle = rgba(c.body, 0.55);
    g.fillRect(cx - u * 0.03, at(0.84), u * 0.06, at(0.09) - at(0.84));

    g.globalCompositeOperation = 'lighter';
    // Its floors: low notes light the lowest, high notes the highest.
    const floors = 30;
    const tall = Math.max(1, u * 0.011);
    for (let i = 0; i < floors; i++) {
      const energy = sound.bands[Math.min(BANDS - 1, 2 + Math.floor((i / floors) * (BANDS - 10)))];
      g.fillStyle = rgba(i % 7 === 3 ? c.cool : c.window, Math.min(1, 0.06 + energy ** 1.2 * 0.9 + beat * 0.3));
      const y = at(0.1 + (i / floors) * 0.74);
      for (let k = 0; k < 10; k++) {
        if (chance(i, k, 1) < 0.3 || k === 4 || k === 5) continue;
        g.fillRect(cx + (-0.34 + k * 0.068) * u, y, u * 0.05, tall);
      }
    }
    // A few lit rooms in the hung blocks.
    g.fillStyle = rgba(c.window, 0.35 + sound.mid * 0.4);
    for (let k = 0; k < 14; k++) {
      const left = k % 2 === 0;
      g.fillRect(cx + (left ? -0.78 + chance(k, 2, 2) * 0.36 : 0.4 + chance(k, 2, 2) * 0.26) * u, at(left ? 0.4 + chance(k, 3, 3) * 0.12 : 0.58 + chance(k, 3, 3) * 0.09), u * 0.035, tall);
    }
    // The slot under the cap breathes with the bass.
    g.fillStyle = rgba(c.seam, 0.08 + sound.bass * 0.14 + beat * 0.3);
    g.fillRect(cx - u * (0.7 + beat * 0.5), at(0.92 + beat * 0.03), u * (1.4 + beat), u * (0.1 + beat * 0.12));
    g.fillStyle = rgba(c.seam, Math.min(1, 0.4 + sound.bass * 0.6 + beat * 0.5));
    g.fillRect(cx - u * 0.54, at(0.875), u * 1.08, Math.max(1.5, u * 0.018));
    // Warning lights.
    const blink = Math.sin(t * 2.1) > 0.4 ? 1 : 0.2;
    for (const [x, f] of [[-0.58, 1], [0.58, 1], [0, 1.26]] as const) {
      g.fillStyle = rgba(c.beacon, 0.2 * blink);
      g.beginPath();
      g.arc(cx + x * u, at(f), u * 0.045, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = rgba(c.beacon, blink);
      g.fillRect(cx + x * u - 1.5, at(f) - 1.5, 3, 3);
    }
    g.globalCompositeOperation = 'source-over';
    // Its feet are lost in the murk.
    const murk = g.createLinearGradient(0, at(0.36), 0, cy);
    murk.addColorStop(0, rgba(fogLit, 0));
    murk.addColorStop(1, rgba(fogLit, 0.72));
    g.fillStyle = murk;
    g.fillRect(cx - u * 1.4, at(0.36), u * 2.8, cy - at(0.36) + 1);
  }

  /**
   * One craft: the solid model from mesh.ts, turned to its heading, rolled
   * into its turn and lit. Then what burns is added over it: the wash under
   * the lift pods, which flares on a kick, the engines or the lamps depending
   * on which end is towards the camera, and a strobe.
   */
  private craft(g: CanvasRenderingContext2D, craft: Scene['craftList'][number], lift: number, focal: number, project: (x: number, y: number, z: number) => [number, number], thick: number, sound: Sound, t: number, beat: number): void {
    const c = this.c;
    // Half as big again as it would really be. At true size a craft two hundred metres off is a speck.
    const size = 1.5;
    const fade = 1 - thick * 0.88;
    const y = craft.y + lift;
    const long = (LENGTH * size * focal) / craft.z;
    if (long < 9) {
      // Too far to have a shape: a point of light.
      const [x, sy] = project(craft.x, y, craft.z);
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = rgba(craft.kind === 'oncoming' || craft.kind === 'cross' ? c.cool : c.beacon, 0.8 * fade);
      g.fillRect(x - 1, sy - 1, 2.5, 2);
      g.globalCompositeOperation = 'source-over';
      return;
    }
    if (long < 44) {
      // Far enough that the model would be a smudge: a dark body, its lights and its wash.
      const [x, sy] = project(craft.x, y, craft.z);
      const m = (size * focal) / craft.z;
      const side = craft.kind === 'cross';
      g.fillStyle = rgba(blend([14, 18, 22], c.fog, thick * 0.9));
      g.beginPath();
      g.ellipse(x, sy, (side ? 5 : 2.9) * m, 1.5 * m, 0, 0, Math.PI * 2);
      g.fill();
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = rgba(c.cool, 0.5 * fade);
      g.fillRect(x - (side ? 4 : 3.4) * m, sy + 1.2 * m, (side ? 8 : 6.8) * m, (1.6 + beat * 2) * m);
      g.fillStyle = rgba(craft.kind === 'oncoming' || side ? blend(c.cool, [255, 255, 255], 0.6) : c.beacon, fade);
      g.fillRect(x - 1.6 * m, sy - 0.5 * m, 3.2 * m, Math.max(1.2, 0.7 * m));
      g.globalCompositeOperation = 'source-over';
      return;
    }
    const yaw = craft.kind === 'oncoming' ? Math.PI + craft.lean * 0.5 : craft.kind === 'cross' ? (craft.dir * Math.PI) / 2 : craft.lean * 0.8;
    const roll = craft.kind === 'cross' ? 0.06 : -craft.lean;
    const flicker = 0.86 + 0.14 * Math.sin(t * 31 + craft.seed * 7);
    const thrust = clamp((0.36 + sound.bass * 0.5 + beat * 0.6) * flicker, 0, 1);
    const placed = drawCraft(g, this.model, craft.x, y, craft.z, yaw, roll, size, [0, EYE, 0], project, {
      sky: blend(c.skyLow, c.cool, 0.4), street: c.floor, stripe: [c.neonA, c.neonB, c.neonC][craft.seed % 3], lamp: c.cool, tail: c.beacon, fog: c.fog, thick, thrust,
    }, long > 110);

    g.globalCompositeOperation = 'lighter';
    // The wash under each pod: a hot mouth, and under it a cone of lit rain.
    for (const [mx, my, mz] of PODS) {
      const [x, sy, z] = placed.toScreen(mx, my, mz);
      if (z < 3) continue;
      const m = (size * focal) / z;
      const reach = (2.4 + beat * 2.6 + sound.bass * 1.2) * m;
      const half = 0.6 * m;
      const wash = g.createLinearGradient(0, sy, 0, sy + reach);
      wash.addColorStop(0, rgba(blend(c.cool, [255, 255, 255], 0.5), Math.min(1, thrust * fade)));
      wash.addColorStop(0.25, rgba(c.cool, thrust * 0.4 * fade));
      wash.addColorStop(1, rgba(c.cool, 0));
      g.fillStyle = wash;
      g.beginPath();
      g.moveTo(x - half, sy);
      g.lineTo(x + half, sy);
      g.lineTo(x + half * 2.3, sy + reach);
      g.lineTo(x - half * 2.3, sy + reach);
      g.fill();
    }
    const halo = (at: [number, number, number], metres: number, core: Rgb, edge: Rgb, strength: number) => {
      const [x, sy, z] = placed.toScreen(at[0], at[1], at[2]);
      if (z < 3) return;
      const r = (metres * size * focal) / z;
      const glow = g.createRadialGradient(x, sy, 0, x, sy, r);
      glow.addColorStop(0, rgba(core, Math.min(1, strength)));
      glow.addColorStop(0.22, rgba(edge, strength * 0.45));
      glow.addColorStop(1, rgba(edge, 0));
      g.fillStyle = glow;
      g.beginPath();
      g.arc(x, sy, r, 0, Math.PI * 2);
      g.fill();
    };
    if (craft.kind === 'cross') {
      // Side on: a beam from the nose, seen as the rain it lights, and the burn behind.
      const [nx, ny, nz] = placed.toScreen(0, -0.1, 5.2);
      const [fx, fy, fz] = placed.toScreen(0, -0.6, 19);
      if (nz > 3 && fz > 3) {
        const beam = g.createLinearGradient(nx, ny, fx, fy);
        beam.addColorStop(0, rgba(blend(c.cool, [255, 255, 255], 0.6), 0.4 * fade));
        beam.addColorStop(1, rgba(c.cool, 0));
        g.fillStyle = beam;
        const spread = (2.6 * size * focal) / fz;
        g.beginPath();
        g.moveTo(nx, ny - 1); g.lineTo(fx, fy - spread); g.lineTo(fx, fy + spread); g.lineTo(nx, ny + 1);
        g.fill();
      }
      halo([0, 0.45, -5.4], 1.6 + beat, [255, 232, 196], c.beacon, 0.7 * fade);
    } else if (placed.facing) {
      // Lamps head on: a hot core and a wide soft glare, the way a wet lens sees them.
      for (const at of LAMPS) halo(at, 3, [255, 255, 255], c.cool, 0.95 * fade);
    } else {
      // From behind: the engines burn, and the red of the tail hangs in the wet air.
      for (const at of JETS) halo(at, 1.7 + beat * 1.1, [255, 232, 196], blend(c.beacon, [255, 170, 80], 0.5), (0.7 + beat * 0.3) * flicker * fade);
      halo([0, 0.95, -5.3], 3.2, c.beacon, c.beacon, 0.4 * fade);
    }
    if (long > 40 && Math.sin(t * 6.5 + craft.seed * 2.3) > 0.93) halo([0, -1.4, 0], 2, [255, 255, 255], [255, 255, 255], 0.9 * fade);
    g.globalCompositeOperation = 'source-over';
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
    // Colours ease towards the chosen look.
    const target = LOOKS[look];
    const ease = Math.min(1, dt * 2.4);
    for (const key of Object.keys(target) as (keyof Colours)[]) {
      for (let i = 0; i < 3; i++) this.c[key][i] += (target[key][i] - this.c[key][i]) * ease;
    }
    const c = this.c;
    const wet = c.wet[0];
    const neon = [c.neonA, c.neonA, c.neonB, c.neonC];

    // The flight.
    const beat = still ? 0 : sound.beat;
    const wantedSpeed = still ? 22 : 50 + sound.level * 340 + beat * 520;
    // It leaps forward on a kick and eases off after it.
    this.speed += (wantedSpeed - this.speed) * Math.min(1, dt * (wantedSpeed > this.speed ? 9 : 1.8));
    const step = this.speed * dt;
    this.travelled += step;
    const wantedExposure = 0.5 + sound.level * 0.6;
    this.exposure += (wantedExposure - this.exposure) * Math.min(1, dt * (wantedExposure > this.exposure ? 4 : 1.2));

    // Lightning: a hard hit, and not too soon after the last one.
    this.sinceFlash += dt;
    const kicked = sound.kicks !== this.lastKick;
    this.lastKick = sound.kicks;
    if (kicked && !still) {
      // A wave of light leaves the citadel. It reaches the camera in well under a second.
      if (this.waves.length < 5) this.waves.push(FAR * 0.82);
    }
    // Every few seconds, and at once on a hard hit, one of the waiting craft comes past from behind.
    this.sincePass += dt;
    const waiting = this.craftList.find((craft) => craft.kind === 'passing' && craft.z > FAR);
    if (waiting && !still && (this.sincePass > this.nextPass || (kicked && sound.pulse > 0.8 && this.sincePass > 1.5))) {
      waiting.dir = this.r() < 0.5 ? -1 : 1;
      waiting.x = waiting.dir * (26 + this.r() * 34);
      waiting.y = EYE - 22 + this.r() * 50;
      waiting.z = 2;
      waiting.v = 70 + this.r() * 90;
      this.sincePass = 0;
      this.nextPass = 3.5 + this.r() * 5;
    }
    this.waves = this.waves.map((z) => z - 3000 * dt).filter((z) => z > -200);
    const waves = this.waves;
    const surge = (z: number) => {
      let lift = 0;
      for (const at of waves) lift += Math.exp(-Math.abs(z - at) / 170);
      return Math.min(1.5, lift);
    };
    /** How much brighter than usual a light at this distance is right now. */
    const lit = (z: number) => 1 + beat * 0.65 + surge(z) * 1.3;
    if (kicked && !still && sound.pulse > 0.82 && this.sinceFlash > 1.5) {
      this.flash = 1;
      this.sinceFlash = 0;
    }
    this.lastPulse = sound.pulse;
    this.flash = Math.max(0, this.flash - dt * 2.6);

    // A kick pushes the lens in and jolts the camera.
    const focal = Math.max(W, H * 1.05) * 0.5 * (1 + beat * 0.07);
    const jolt = beat * beat * Math.min(W, H) * 0.012;
    const cx = W / 2 + (still ? 0 : Math.sin(t * 0.11) * W * 0.012 + (Math.random() - 0.5) * jolt);
    const cy = H * 0.6 + (still ? 0 : Math.sin(t * 0.17) * H * 0.008 + (Math.random() - 0.5) * jolt);
    const px = (x: number, z: number) => cx + (x * focal) / z;
    const py = (y: number, z: number) => cy - ((y - EYE) * focal) / z;
    const fogAt = (z: number) => 1 - Math.exp(-z * FOG);
    const fogLit = blend(c.fog, [255, 255, 255], this.flash * 0.1);

    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;

    // A slow bank, as if the craft is being flown and not on rails. Drawn a little large so the corners stay covered.
    g.save();
    if (!still) {
      g.translate(W / 2, H / 2);
      g.rotate(Math.sin(t * 0.13) * 0.016 + Math.sin(t * 0.7) * beat * 0.012);
      g.scale(1.035, 1.035);
      g.translate(-W / 2, -H / 2);
    }

    // Sky, and the glow that hangs over the end of the street.
    const sky = g.createLinearGradient(0, 0, 0, cy);
    sky.addColorStop(0, rgba(c.skyTop));
    sky.addColorStop(0.62, rgba(blend(c.skyTop, c.skyLow, 0.55)));
    sky.addColorStop(1, rgba(blend(c.skyLow, c.fog, 0.5)));
    g.fillStyle = sky;
    g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, cy + H * 0.1);
    g.fillStyle = rgba(blend(c.skyLow, c.fog, 0.5));
    g.fillRect(-W * 0.1, cy - 1, W * 1.2, H);

    g.globalCompositeOperation = 'lighter';
    const dome = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.62);
    dome.addColorStop(0, rgba(blend(c.fog, c.seam, 0.22), 0.2 + this.exposure * 0.2 + sound.bass * 0.1 + beat * 0.22));
    dome.addColorStop(0.3, rgba(c.fog, 0.34 * this.exposure));
    dome.addColorStop(1, rgba(c.fog, 0));
    g.fillStyle = dome;
    g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);
    if (this.flash > 0.01) {
      g.fillStyle = rgba(blend(c.cool, [255, 255, 255], 0.5), this.flash * 0.16);
      g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, cy + H * 0.12);
    }

    g.globalCompositeOperation = 'source-over';

    // The far city: too distant to come any nearer.
    g.fillStyle = rgba(blend(c.body, fogLit, 0.82));
    for (const slab of this.skyline) g.fillRect(slab.x * W * 1.1 - W * 0.05, cy - slab.h * H, slab.w * W, slab.h * H + 1);

    this.citadel(g, cx, cy, W, H, fogLit, sound, t, beat);

    // The street far below: cross streets sliding towards the camera, and traffic.
    const floorNear = Math.max(NEAR, ((EYE - FLOOR_Y) * focal) / (H * 1.1 - cy));
    g.fillStyle = rgba(blend(c.body, fogLit, 0.55));
    g.beginPath();
    g.moveTo(px(-STREET, floorNear), py(FLOOR_Y, floorNear));
    g.lineTo(px(STREET, floorNear), py(FLOOR_Y, floorNear));
    g.lineTo(px(STREET, FAR), py(FLOOR_Y, FAR));
    g.lineTo(px(-STREET, FAR), py(FLOOR_Y, FAR));
    g.fill();
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 10; k++) {
      const z = (k + 1) * 230 - (this.travelled % 230);
      if (z < floorNear) continue;
      const fade = 1 - fogAt(z) * 0.8;
      g.fillStyle = rgba(c.floor, Math.min(1, (0.16 + sound.bass * 0.3) * fade * lit(z)));
      g.fillRect(px(-STREET, z), py(FLOOR_Y, z), px(STREET, z) - px(-STREET, z), clamp((focal / z) * 5, 1, 9));
    }
    // Each wave shows on the street itself as a bar of light rushing at the camera.
    for (const at of waves) {
      if (at < floorNear) continue;
      g.fillStyle = rgba(blend(c.seam, [255, 255, 255], 0.4), 0.5 * (1 - fogAt(at) * 0.6));
      g.fillRect(px(-STREET, at), py(FLOOR_Y, at), px(STREET, at) - px(-STREET, at), clamp((focal / at) * 16, 2, 40));
    }
    for (let k = 0; k < 44; k++) {
      const lane = (k % 4) - 1.5;
      const away = lane > 0;
      const moved = away ? -this.travelled * 0.45 + t * 40 : this.travelled * 1.7 - t * 40;
      const z = (((k * 137.5 - moved) % FAR) + FAR) % FAR;
      if (z < floorNear) continue;
      const size = clamp((focal / z) * 2.2, 0.8, 4);
      g.fillStyle = rgba(away ? c.beacon : c.cool, (1 - fogAt(z) * 0.85) * 0.8);
      g.fillRect(px(lane * 26, z) - size / 2, py(FLOOR_Y, z) - size / 2, size * (1 + this.speed / 120), size);
    }
    g.globalCompositeOperation = 'source-over';

    // Towers and bridges, farthest first.
    const things: { z: number; tower?: Tower; bridge?: { z: number; y: number }; gate?: { z: number; colour: 1 | 2 | 3 }; mist?: boolean; craft?: Scene['craftList'][number] }[] = [];
    for (const tower of this.towers) {
      tower.z -= step;
      if (tower.z + tower.d < NEAR) {
        // Passed. It goes back to the far end of its row as a different building.
        let last = 0;
        for (const other of this.towers) if (other.side === tower.side && other.rank === tower.rank && other !== tower) last = Math.max(last, other.z + other.d);
        Object.assign(tower, this.build(tower.side, tower.rank, last + this.gap(tower.rank)));
      }
      things.push({ z: tower.z + (tower.rank === 1 ? 0.5 : 0), tower });
    }
    for (const bridge of this.bridges) {
      bridge.z -= step;
      if (bridge.z < NEAR) {
        bridge.z += 2100 + this.r() * 300;
        bridge.y = this.bridgeHeight();
      }
      things.push({ z: bridge.z, bridge });
    }
    for (const craft of this.craftList) {
      const slow = still ? 0.3 : 1;
      const was = craft.x;
      if (craft.kind === 'lead') {
        // Holding station just ahead: drifting nearer and farther, weaving across the lanes.
        const drift = still ? 0 : t;
        const n = craft.seed - 40;
        craft.z = 78 + n * 62 + Math.sin(drift * 0.21 + craft.seed) * 34 - beat * 10;
        craft.x = (n - 1) * 40 + Math.sin(drift * 0.33 + craft.seed * 2) * 30;
      } else if (craft.kind === 'cross') {
        // Crossing the street: it stays where it is in the city, and the camera comes to it.
        craft.z -= step;
        craft.x += craft.dir * craft.v * dt * slow;
        if (craft.z < 30 || Math.abs(craft.x) > 800) {
          craft.z = 260 + this.r() * 760;
          craft.dir = this.r() < 0.5 ? -1 : 1;
          craft.x = -craft.dir * (380 + this.r() * 360);
          craft.y = EYE - 10 + this.r() * 220;
        }
      } else if (craft.kind === 'passing') {
        // Came past from behind and is pulling away up the street, drifting back into lane.
        if (craft.z < FAR) {
          craft.z += (craft.v + beat * 120) * dt * slow;
          craft.x -= craft.dir * 5 * dt;
          if (craft.z > FAR * 0.7) craft.z = FAR * 2;
        }
      } else if (craft.kind === 'slow') {
        // Going the camera's way and slower, so it is caught, passed close by, and left behind.
        craft.z -= clamp(this.speed - craft.v, 12, 170) * dt * slow;
        if (craft.z < 2) {
          craft.z = 420 + this.r() * 700;
          craft.x = (this.r() < 0.5 ? -1 : 1) * (24 + this.r() * 44);
          craft.y = EYE - 24 + this.r() * 52;
        }
      } else {
        // Oncoming, and closing fast.
        craft.z -= (this.speed + craft.v) * dt * slow;
        if (craft.z < 2) {
          craft.z = FAR * (0.45 + this.r() * 0.4);
          craft.x = (this.r() - 0.5) * STREET * 1.5;
          craft.y = EYE - 70 + this.r() * 240;
        }
      }
      // It rolls into its turns.
      craft.lean += (clamp((craft.x - was) / Math.max(dt, 0.001) / 160, -0.35, 0.35) - craft.lean) * Math.min(1, dt * 4);
      if (craft.z < FAR) things.push({ z: craft.z, craft });
    }
    for (const gate of this.gates) {
      gate.z -= step;
      if (gate.z < NEAR) {
        gate.z += GATE_EVERY * 2;
        gate.colour = (1 + Math.floor(this.r() * 3)) as 1 | 2 | 3;
      }
      things.push({ z: gate.z, gate });
    }
    // Sheets of mist hanging across the street at fixed distances, so near and far separate.
    for (const z of [1700, 1150, 720, 430, 240]) things.push({ z, mist: true });
    things.sort((a, b) => b.z - a.z);

    let watched = null as null | { x: number; y: number; w: number; h: number };
    let watchedEnergy = 0.12;
    const seeY = (z: number) => (H * 0.62 * z) / focal;

    const look_ = LOOKS[look];
    const adverts = (this.adverts[look] ??= makeAdverts(rgba(look_.neonA), rgba(look_.neonB), rgba(look_.neonC), rgba(blend(look_.body, [0, 0, 0], 0.35))));
    // The first frame's clock can read a hair before zero, so the remainder is kept positive.
    const frameOf = (phase: number) => ((Math.floor((still ? 0 : t) * 2.5 + phase) % FRAMES) + FRAMES) % FRAMES;

    for (const thing of things) {
      if (thing.craft) {
        const craft = thing.craft;
        const thick = fogAt(craft.z);
        const bob = still ? 0 : Math.sin(t * 0.9 + craft.seed) * 1.4;
        this.craft(g, craft, bob, focal, (X, Y, Z) => [px(X, Z), py(Y, Z)], thick, sound, t, beat);
        continue;
      }
      if (thing.mist) {
        const thick = fogAt(thing.z);
        const sheet = g.createLinearGradient(0, cy - H * 0.5, 0, cy + H * 0.34);
        sheet.addColorStop(0, rgba(fogLit, 0));
        sheet.addColorStop(0.62, rgba(fogLit, 0.05 + thick * 0.1));
        sheet.addColorStop(1, rgba(fogLit, 0.02));
        g.fillStyle = sheet;
        g.fillRect(-W * 0.1, cy - H * 0.5, W * 1.2, H * 0.84);
        continue;
      }
      if (thing.gate) {
        // A wall of light across the street: the spectrum, low notes on the left, flown straight through.
        const { z, colour } = thing.gate;
        const bars = 22;
        // It thins out as it nears, so flying through it is a veil and not a wall.
        const fade = (1 - fogAt(z) * 0.85) * clamp((z - 110) / 520, 0, 1);
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < bars; i++) {
          const level = sound.bands[Math.min(BANDS - 1, 2 + Math.floor((i / bars) * (BANDS - 14)))];
          const xa = px(mix(-STREET * 0.94, STREET * 0.94, (i + 0.2) / bars), z);
          const xb = px(mix(-STREET * 0.94, STREET * 0.94, (i + 0.8) / bars), z);
          const top = py(FLOOR_Y + 24 + level * 330, z);
          const bottom = py(FLOOR_Y, z);
          const bar = g.createLinearGradient(0, bottom, 0, top);
          bar.addColorStop(0, rgba(neon[colour], Math.min(1, (0.1 + level * 0.42) * fade * lit(z))));
          bar.addColorStop(1, rgba(neon[colour], 0.02 * fade));
          g.fillStyle = bar;
          g.fillRect(xa, top, xb - xa, bottom - top);
          g.fillStyle = rgba(blend(neon[colour], [255, 255, 255], 0.5), (0.3 + level * 0.7) * fade);
          g.fillRect(xa, top, xb - xa, clamp((focal / z) * 1.6, 1, 4));
        }
        g.globalCompositeOperation = 'source-over';
        continue;
      }
      if (thing.bridge) {
        const { z, y } = thing.bridge;
        const fog = fogAt(z);
        const left = px(-STREET - 30, z);
        const right = px(STREET + 30, z);
        const top = py(y + 16, z);
        const bottom = py(y, z);
        // It has depth: from below, its underside is seen. From above, its deck.
        const back = z + 26;
        const seenY = y > EYE ? y : y + 16;
        g.fillStyle = rgba(blend(y > EYE ? c.body : c.side, fogLit, Math.min(1, fog + 0.06)));
        g.beginPath();
        g.moveTo(left, py(seenY, z));
        g.lineTo(right, py(seenY, z));
        g.lineTo(px(STREET + 30, back), py(seenY, back));
        g.lineTo(px(-STREET - 30, back), py(seenY, back));
        g.fill();
        g.fillStyle = rgba(blend(c.side, fogLit, fog));
        g.fillRect(left, top, right - left, Math.max(1, bottom - top));
        // Railings: a line of light along the top edge.
        g.fillStyle = rgba(blend(c.side, fogLit, 0.9), 0.5 * (1 - fog));
        g.fillRect(left, top, right - left, Math.max(1, (focal / z) * 0.8));
        g.globalCompositeOperation = 'lighter';
        // A string of lanterns under it.
        const dot = clamp((focal / z) * 2.6, 1, 8);
        for (let i = 0; i < 13; i++) {
          const x = mix(left, right, (i + 0.5) / 13);
          const hang = bottom + dot * (1.2 + Math.sin((i / 12) * Math.PI) * 2.2);
          g.fillStyle = rgba(c.neonC, (1 - fog) * 0.16);
          g.beginPath();
          g.arc(x, hang, dot * 2.6, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = rgba(blend(c.neonC, [255, 255, 255], 0.35), Math.min(1, (1 - fog) * (0.55 + sound.mid * 0.45) * lit(z)));
          g.fillRect(x - dot * 0.5, hang - dot * 0.7, dot, dot * 1.4);
        }
        g.globalCompositeOperation = 'source-over';
        continue;
      }
      const tower = thing.tower as Tower;
      const z0 = Math.max(NEAR, tower.z);
      const z1 = tower.z + tower.d;
      if (z1 <= z0) continue;
      const energy = sound.bands[tower.band];
      const fog0 = fogAt(z0);
      const fog1 = fogAt(z1);
      const inner = tower.side * tower.inner;
      const lightFade = 1 - fog0 * 0.86;
      const glowHere = lit(z0);
      const parts: [number, number, number][] = tower.step ? [[0, tower.h * tower.step, 0], [tower.h * tower.step, tower.h, 0.16]] : [[0, tower.h, 0]];

      for (const [low, high, inset] of parts) {
        const sideX = inner + tower.side * tower.w * inset;
        const outerX = inner + tower.side * tower.w * (1 - inset);
        const za = Math.max(NEAR, tower.z + tower.d * inset);
        const zb = z1 - tower.d * inset;
        if (zb <= za) continue;
        // The face along the street. It runs into the murk, so it pales towards the far end.
        const xa = px(sideX, za);
        const xb = px(sideX, zb);
        const face = g.createLinearGradient(xa, 0, xb, 0);
        face.addColorStop(0, rgba(blend(c.side, fogLit, fogAt(za))));
        face.addColorStop(1, rgba(blend(c.side, fogLit, fogAt(zb))));
        g.fillStyle = face;
        g.beginPath();
        g.moveTo(xa, py(high, za));
        g.lineTo(xb, py(high, zb));
        g.lineTo(xb, py(low, zb));
        g.lineTo(xa, py(low, za));
        g.fill();
        // The face towards the camera.
        const facing = tower.z + tower.d * inset > NEAR;
        if (facing) {
          const xo = px(outerX, za);
          g.fillStyle = rgba(blend(c.body, fogLit, fogAt(za)));
          g.fillRect(Math.min(xa, xo), py(high, za), Math.abs(xo - xa), py(low, za) - py(high, za));
          // The corner where its two faces meet catches the light, as a real edge does.
          if (za < 900) {
            g.strokeStyle = rgba(blend(c.side, fogLit, 0.92), 0.55 * (1 - fogAt(za)));
            g.lineWidth = clamp((focal / za) * 0.6, 0.6, 2.4);
            g.beginPath();
            g.moveTo(xa, py(high, za));
            g.lineTo(xa, py(low, za));
            g.stroke();
          }
        }

        // Ribs and panel seams, so a wall this size reads as built and not as a flat card.
        if (z0 < 760) {
          g.strokeStyle = rgba(blend(c.side, fogLit, 0.75), 0.2 * (1 - fog0));
          g.lineWidth = 1;
          g.beginPath();
          for (let y = Math.ceil(low / 70) * 70; y < high; y += 70) {
            g.moveTo(xa, py(y, za));
            g.lineTo(xb, py(y, zb));
          }
          for (let z = Math.ceil(za / 48) * 48; z < zb; z += 48) {
            g.moveTo(px(sideX, z), py(high, z));
            g.lineTo(px(sideX, z), py(low, z));
          }
          g.stroke();
        }

        // Windows, as slits. Too far away and they are lost in the murk anyway.
        if (z0 < 1250) {
          const on = 0.03 + energy ** 1.25 * 0.5 + (glowHere - 1) * 0.08;
          const reach = seeY(zb);
          const fromRow = Math.max(Math.ceil(low / WINDOW_ROW) + 1, Math.floor((EYE - reach) / WINDOW_ROW));
          const toRow = Math.min(Math.floor(high / WINDOW_ROW) - 1, Math.ceil((EYE + reach) / WINDOW_ROW));
          const skip = z0 > 620 ? 2 : 1;
          g.globalCompositeOperation = 'lighter';
          g.strokeStyle = rgba(tower.seed % 5 === 0 ? c.cool : c.window, Math.min(1, (0.4 + energy * 0.6) * lightFade * glowHere));
          g.lineWidth = clamp((focal / z0) * 0.9, 0.5, 2);
          g.beginPath();
          const columns = Math.floor((zb - za) / WINDOW_COL);
          for (let row = fromRow; row <= toRow; row += skip) {
            if (chance(tower.seed, 977, row) < 0.4) continue;
            const y = row * WINDOW_ROW;
            for (let col = 1; col < columns; col++) {
              const roll = chance(tower.seed, col, row);
              if (roll >= on) continue;
              const from = za + col * WINDOW_COL;
              const to = Math.min(zb - 2, from + WINDOW_COL * (0.5 + ((roll * 9973) % 1.4)));
              g.moveTo(px(sideX, from), py(y, from));
              g.lineTo(px(sideX, to), py(y, to));
              col += 1;
            }
          }
          g.stroke();
          if (facing) {
            const across = Math.floor((tower.w * (1 - inset * 2)) / WINDOW_COL);
            g.fillStyle = rgba(c.window, Math.min(1, (0.36 + energy * 0.6) * lightFade * glowHere));
            const tall = clamp((focal / za) * 0.9, 0.5, 2);
            for (let row = fromRow; row <= toRow; row += skip) {
              if (chance(tower.seed, 613, row) < 0.45) continue;
              const y = py(row * WINDOW_ROW, za);
              for (let col = 1; col < across; col++) {
                const roll = chance(tower.seed + 7, col, row);
                if (roll >= on) continue;
                const a = px(sideX + tower.side * col * WINDOW_COL, za);
                const b = px(sideX + tower.side * (col + 0.5 + ((roll * 9973) % 1.4)) * WINDOW_COL, za);
                g.fillRect(Math.min(a, b), y, Math.abs(b - a), tall);
                col += 1;
              }
            }
          }
          g.globalCompositeOperation = 'source-over';
        }
      }

      g.globalCompositeOperation = 'lighter';
      // A strip of neon up the face along the street.
      if (tower.neon) {
        const z = tower.z + tower.d * tower.neonAt;
        if (z > NEAR) {
          const x = px(inner, z);
          const fade = 1 - fogAt(z) * 0.8;
          const colour = neon[tower.neon];
          const burn = lit(z);
          for (const [width, alpha] of [[clamp((focal / z) * 11, 2, 26) * burn, 0.1], [clamp((focal / z) * 2.2, 0.8, 5), 0.9]] as const) {
            g.strokeStyle = rgba(colour, Math.min(1, alpha * (0.25 + energy * 0.75) * fade * burn));
            g.lineWidth = width;
            g.beginPath();
            g.moveTo(x, py(tower.h * (tower.step || 1) * 0.97, z));
            g.lineTo(x, py(FLOOR_Y, z));
            g.stroke();
          }
        }
      }
      // A board flat against that face: an advert, or the spectrum the size of a building.
      if (tower.board && tower.z + tower.board.start > NEAR + 6) {
        const b = tower.board;
        const za = tower.z + b.start;
        const zb = za + b.len;
        const fade = (1 - fogAt(za) * 0.88) * clamp((za - 24) / 110, 0, 1);
        const bright = (0.4 + energy * 0.6) * fade * lit(za);
        const x = (z: number) => px(inner - tower.side * 1.5, z);
        const quad = (a: number, e: number, lo: number, hi: number) => {
          g.moveTo(x(a), py(hi, a));
          g.lineTo(x(e), py(hi, e));
          g.lineTo(x(e), py(lo, e));
          g.lineTo(x(a), py(lo, a));
          g.closePath();
        };
        const advert = adverts.wide[b.advert % adverts.wide.length];
        const colour = neon[b.bars ? b.colour : advert.colour];
        if (b.bars) {
          g.strokeStyle = rgba(colour, Math.min(1, 0.7 * bright));
          g.lineWidth = clamp((focal / za) * 1.2, 0.6, 2.5);
          g.beginPath();
          quad(za, zb, b.low, b.high);
          g.stroke();
          g.fillStyle = rgba(colour, Math.min(1, 0.9 * bright));
          g.beginPath();
          const count = 9;
          for (let i = 0; i < count; i++) {
            const level = sound.bands[Math.min(BANDS - 1, 3 + Math.floor((i / count) * (BANDS - 20)))];
            quad(mix(za, zb, (i + 0.14) / count), mix(za, zb, (i + 0.86) / count), b.low + 4, b.low + 4 + (b.high - b.low - 8) * clamp(0.06 + level, 0, 1));
          }
          g.fill();
        } else if (fade > 0.08) {
          // The picture is laid along the wall in upright strips, each a little narrower than the last.
          const image = advert.frames[frameOf(b.phase)];
          const strips = clamp(Math.ceil(Math.abs(x(zb) - x(za)) / 9), 4, 20);
          g.globalCompositeOperation = 'source-over';
          g.globalAlpha = Math.min(1, bright + 0.2);
          for (let pass = 0; pass < (bright > 1.1 ? 2 : 1); pass++) {
          if (pass === 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(0.7, (bright - 1) * 0.8); }
          for (let i = 0; i < strips; i++) {
            const z1 = mix(za, zb, i / strips);
            const z2 = mix(za, zb, (i + 1) / strips);
            const zm = (z1 + z2) / 2;
            const top = py(b.high, zm);
            g.drawImage(image, (i / strips) * WIDE.w, 0, WIDE.w / strips, WIDE.h, Math.min(x(z1), x(z2)) - 0.4, top, Math.abs(x(z2) - x(z1)) + 0.8, py(b.low, zm) - top);
          }
          }
          g.globalAlpha = 1;
          g.globalCompositeOperation = 'lighter';
        }
        if (energy > watchedEnergy && za < 900 && za > 60) {
          watchedEnergy = energy;
          const left = Math.min(x(za), x(zb));
          const top = Math.min(py(b.high, za), py(b.high, zb));
          watched = { x: left, y: top, w: Math.abs(x(zb) - x(za)), h: Math.max(py(b.low, za), py(b.low, zb)) - top };
        }
      }
      // Signs and screens that face the camera are plain rectangles, so they are pasted on whole.
      const paste = (image: HTMLCanvasElement, xa: number, xb: number, top: number, bottom: number, bright: number) => {
        const left = Math.min(xa, xb);
        const width = Math.abs(xb - xa);
        if (width < 1.5 || bottom < 0 || top > H || left > W || left + width < 0) return;
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = Math.min(1, bright + 0.2);
        g.drawImage(image, left, top, width, bottom - top);
        g.globalCompositeOperation = 'lighter';
        // Driven past full brightness by a kick, a sign burns out over its own edges.
        if (bright > 1) {
          const swell = width * 0.04 * (bright - 1);
          g.globalAlpha = Math.min(0.75, (bright - 1) * 0.8);
          g.drawImage(image, left - swell, top - swell, width + swell * 2, bottom - top + swell * 2);
        }
        g.globalAlpha = 1;
      };
      if (tower.screen && tower.z > NEAR + 6) {
        const advert = adverts.wide[tower.screen.advert % adverts.wide.length];
        const bright = (0.4 + energy * 0.6) * (1 - fog0 * 0.9) * glowHere;
        if (bright > 0.06) paste(advert.frames[frameOf(tower.screen.phase)], px(inner + tower.side * tower.w * 0.12, tower.z), px(inner + tower.side * tower.w * 0.88, tower.z), py(tower.screen.low + tower.screen.tall, tower.z), py(tower.screen.low, tower.z), bright);
      }
      for (const blade of tower.blades) {
        const z = tower.z + tower.d * blade.at;
        if (z < NEAR + 8) continue;
        const bright = (0.45 + energy * 0.55) * (1 - fogAt(z) * 0.9) * lit(z);
        if (bright < 0.06) continue;
        const advert = adverts.tall[blade.advert % adverts.tall.length];
        // A lamp that has failed, for a moment.
        if (!still && chance(tower.seed, blade.advert, Math.floor(t * 4)) < 0.015) continue;
        const out = inner - tower.side * (3 + blade.wide);
        const back = z + 3;
        const topY = blade.low + blade.tall;
        if (z < 420 && (blade.tall * focal) / z > 14) {
          if (z < 230) {
            // It throws its colour on the wall it hangs from.
            const wx = px(inner, z);
            const wy = (py(topY, z) + py(blade.low, z)) / 2;
            const spread = (blade.tall * 1.1 * focal) / z;
            const spill = g.createRadialGradient(wx, wy, 0, wx, wy, spread);
            spill.addColorStop(0, rgba(neon[advert.colour], Math.min(0.5, 0.2 * bright)));
            spill.addColorStop(1, rgba(neon[advert.colour], 0));
            g.fillStyle = spill;
            g.fillRect(wx - spread, wy - spread, spread * 2, spread * 2);
          }
          // And it is a box, not a card: its outer edge, and its top or its underside, are seen.
          g.globalCompositeOperation = 'source-over';
          g.fillStyle = rgba(blend(blend(c.body, neon[advert.colour], 0.3), fogLit, fogAt(z)));
          g.beginPath();
          g.moveTo(px(out, z), py(topY, z));
          g.lineTo(px(out, back), py(topY, back));
          g.lineTo(px(out, back), py(blade.low, back));
          g.lineTo(px(out, z), py(blade.low, z));
          g.fill();
          const capY = blade.low > EYE ? blade.low : topY < EYE ? topY : null;
          if (capY !== null) {
            g.fillStyle = rgba(blend(blend(c.body, neon[advert.colour], capY === topY ? 0.14 : 0.42), fogLit, fogAt(z)));
            g.beginPath();
            g.moveTo(px(inner - tower.side * 3, z), py(capY, z));
            g.lineTo(px(out, z), py(capY, z));
            g.lineTo(px(out, back), py(capY, back));
            g.lineTo(px(inner - tower.side * 3, back), py(capY, back));
            g.fill();
          }
          // Two arms hold it to the wall.
          g.strokeStyle = rgba(blend(c.side, fogLit, 0.6), 0.9 * (1 - fogAt(z)));
          g.lineWidth = clamp((focal / z) * 0.5, 0.6, 2);
          g.beginPath();
          for (const armY of [topY - blade.tall * 0.12, blade.low + blade.tall * 0.12]) {
            g.moveTo(px(inner, z + 1.5), py(armY, z + 1.5));
            g.lineTo(px(inner - tower.side * 3, z + 1.5), py(armY, z + 1.5));
          }
          g.stroke();
          g.globalCompositeOperation = 'lighter';
        }
        paste(advert.frames[frameOf(blade.phase)], px(inner - tower.side * 3, z), px(out, z), py(topY, z), py(blade.low, z), bright);
      }
      // A mast, and a warning light on top.
      if (tower.z > NEAR) {
        const top = py(tower.h, z0);
        const x = px(inner + tower.side * tower.w * (tower.step ? 0.16 : 0), z0);
        if (tower.mast) {
          g.globalCompositeOperation = 'source-over';
          g.strokeStyle = rgba(blend(c.body, fogLit, fog0));
          g.lineWidth = clamp((focal / z0) * 1.5, 0.6, 3);
          g.beginPath();
          g.moveTo(x, top);
          g.lineTo(x, py(tower.h + tower.mast, z0));
          g.stroke();
          g.globalCompositeOperation = 'lighter';
        }
        if (tower.beacon) {
          const blink = Math.sin(t * 2.4 + tower.seed) > 0.55 ? 1 : 0.18;
          const size = clamp((focal / z0) * 3.5, 1.2, 7);
          const tip = tower.mast ? py(tower.h + tower.mast, z0) : top;
          g.fillStyle = rgba(c.beacon, 0.16 * blink * (1 - fog1 * 0.6));
          g.beginPath();
          g.arc(x, tip, size * 3.2, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = rgba(c.beacon, blink * (1 - fog1 * 0.6));
          g.fillRect(x - size / 2, tip - size / 2, size, size);
        }
      }
      g.globalCompositeOperation = 'source-over';
    }

    g.globalCompositeOperation = 'lighter';

    // Rain, always. Three depths of it: a fine far drizzle, the body of it, and heavy drops close to
    // the lens. It falls past a moving camera, so it also streams outwards from the middle.
    const hat = still ? 0 : sound.hat;
    const fall = still ? 0 : 0.6 + sound.high * 1.1 + hat * 0.6 + beat * 0.25;
    const slant = -0.06 - sound.high * 0.1 - hat * 0.12;
    const seen = 0.05 + wet * 0.07 + this.flash * 0.3 + beat * 0.03;
    for (let layer = 0; layer < 3; layer++) {
      g.strokeStyle = rgba(c.rain, seen * [0.6, 0.9, 1.2][layer]);
      g.lineWidth = [0.5, 0.7, 1.1][layer];
      g.beginPath();
      for (let i = layer; i < this.rain.length; i += 3) {
        const drop = this.rain[i];
        const depth = [0.3, 0.6, 1.25][layer] * (0.7 + drop.z * 0.6);
        const vx = slant * depth * fall * 1.4 + (drop.x - 0.5) * this.speed * 0.0017 * depth;
        const vy = 1.3 * depth * fall + (drop.y - 0.6) * this.speed * 0.0017 * depth;
        drop.x += vx * dt;
        drop.y += vy * dt;
        if (drop.y > 1.03 || drop.x < -0.04 || drop.x > 1.04 || drop.y < -0.04) {
          drop.x = this.r() * 1.1 - 0.02;
          drop.y = -0.03;
        }
        const x = drop.x * W;
        const y = drop.y * H;
        const streak = 0.013 + depth * 0.015;
        g.moveTo(x, y);
        g.lineTo(x + vx * W * streak, y + vy * H * streak);
      }
      g.stroke();
    }
    g.globalCompositeOperation = 'source-over';

    // What the machine is watching: brackets on the loudest sign, and a slow scan.
    this.aim.on += ((look === 'machine' ? (watched ? 1 : 0.3) : 0) - this.aim.on) * Math.min(1, dt * 3);
    if (watched) {
      const follow = Math.min(1, dt * (still ? 1.5 : 5));
      this.aim.x += (watched.x - this.aim.x) * follow;
      this.aim.y += (watched.y - this.aim.y) * follow;
      this.aim.w += (watched.w - this.aim.w) * follow;
      this.aim.h += (watched.h - this.aim.h) * follow;
    }
    if (this.aim.on > 0.02) {
      const pad = 10;
      const left = this.aim.x - pad;
      const top = this.aim.y - pad;
      const right = this.aim.x + this.aim.w + pad;
      const bottom = this.aim.y + this.aim.h + pad;
      const arm = clamp(Math.min(right - left, bottom - top) * 0.22, 6, 26);
      g.strokeStyle = rgba(c.cool, 0.9 * this.aim.on);
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(left, top + arm); g.lineTo(left, top); g.lineTo(left + arm, top);
      g.moveTo(right - arm, top); g.lineTo(right, top); g.lineTo(right, top + arm);
      g.moveTo(left, bottom - arm); g.lineTo(left, bottom); g.lineTo(left + arm, bottom);
      g.moveTo(right - arm, bottom); g.lineTo(right, bottom); g.lineTo(right, bottom - arm);
      g.stroke();
      if (!still) {
        g.fillStyle = rgba(c.cool, 0.09 * this.aim.on);
        g.fillRect(((t * 0.07) % 1) * W, 0, 2, H);
      }
    }
    g.restore();

    // Water on the lens: beads that catch the light and crawl down the glass.
    g.globalCompositeOperation = 'lighter';
    for (const bead of this.lens) {
      if (!still) {
        bead.y += bead.v * dt * (1 + sound.high * 2);
        if (bead.y > 1.05) { bead.y = -0.05; bead.x = this.r(); bead.r = 2 + this.r() * 5; }
      }
      const x = bead.x * W;
      const y = bead.y * H;
      const shine = g.createRadialGradient(x - bead.r * 0.3, y - bead.r * 0.3, 0, x, y, bead.r * 1.6);
      shine.addColorStop(0, rgba(blend(c.cool, [255, 255, 255], 0.5), 0.14 + beat * 0.16 + this.flash * 0.3));
      shine.addColorStop(0.5, rgba(c.fog, 0.06));
      shine.addColorStop(1, rgba(c.fog, 0));
      g.fillStyle = shine;
      g.beginPath();
      g.ellipse(x, y, bead.r, bead.r * 1.5, 0, 0, Math.PI * 2);
      g.fill();
    }
    // The whole frame lifts a little on a kick.
    if (beat > 0.02) {
      const lift = g.createRadialGradient(W / 2, H * 0.58, 0, W / 2, H * 0.58, Math.max(W, H) * 0.6);
      lift.addColorStop(0, rgba(blend(c.fog, c.seam, 0.4), beat * 0.16));
      lift.addColorStop(1, rgba(c.fog, 0));
      g.fillStyle = lift;
      g.fillRect(0, 0, W, H);
    }
    g.globalCompositeOperation = 'source-over';

    // Dark corners, and grain over everything.
    const corners = g.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.3, W / 2, H * 0.52, Math.hypot(W, H) * 0.62);
    corners.addColorStop(0, 'rgba(0,0,0,0)');
    corners.addColorStop(1, 'rgba(0,0,0,0.78)');
    g.fillStyle = corners;
    g.fillRect(0, 0, W, H);

    this.grain ??= this.makeGrain();
    const pattern = g.createPattern(this.grain, 'repeat');
    if (pattern) {
      const ox = still ? 0 : Math.floor(Math.random() * 128);
      const oy = still ? 0 : Math.floor(Math.random() * 128);
      g.save();
      g.globalAlpha = 0.06;
      g.globalCompositeOperation = 'overlay';
      g.translate(-ox, -oy);
      g.fillStyle = pattern;
      g.fillRect(0, 0, W + 128, H + 128);
      g.restore();
    }
  }
}
