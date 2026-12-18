// The picture: a flight down a street of a city that never ends, at night, in
// rain, towards a colossal concrete building that fills the far end.
//
// It does not follow the music. It did, on every kick, and the owner found
// that too much, so `REACTS_TO_MUSIC` in audio.ts is off and the scene is
// handed one steady, slowly drifting level in place of the sound. The flight
// holds one pace and the city stays lit. Everything below that says what a
// part does "with the sound" describes what it does if that is switched on.
//
//   speed        how loud it is.
//   towers       each one listens to its own slice of the sound. Its windows
//                come on and its neon burns brighter with that slice.
//   adverts      the street is hung with them: signs sticking out over the
//                traffic, boards along the walls, screens facing the camera.
//                They are small animated pictures (see signs.ts).
//   the citadel  the building at the end of the street is a level meter.
//   air traffic  solid craft (see mesh.ts), turned and lit like the buildings,
//                so one being passed shows its flank and one overhead its
//                belly. Three fly just ahead. The camera overtakes the slow
//                ones close by, and every few seconds a fast one comes past
//                from behind and pulls away.
//   the beat     on a kick: the camera surges, every light jumps, a wave of
//                light races down the street. Off with the rest.
//   the street   the flight is low, a few storeys up, so the street is seen:
//                a wet road, pavements, lamp posts, people under umbrellas,
//                food stalls (see street.ts), shop fronts at the foot of
//                every tower, and crossings where side streets cut through.
//                No building stands across a side street, and that is the
//                only place craft cross, so none ever flies through a wall.
//                Craft in the street itself are drawn after every tower:
//                whatever wall lies behind one on screen is farther off than
//                it is, so sorting them in with the towers only ever hid them
//                behind a wall they were in front of.
//                Nothing drives on the road. The cars there are parked.
//   the face     the largest screens show a woman with blue hair, ink and
//                metal (see portrait.ts): a made picture, nobody's likeness.
//                She is never shown whole. Every screen is cut up into
//                pieces of her, close: an eye, her mouth, the ring in her
//                nose, the ink on her throat. `REELS` says which screen
//                shows which pieces and how often it cuts. Her screens are
//                on the front of a building wherever the one before it is
//                set back behind a square, which is the only way a front can
//                be seen from the street; standing on some of the bridges;
//                and her eyes are on some wall boards. On some screens one
//                piece of her also stands in the air in front, as light:
//                see `comeOut`.
//   rain         always, and light: enough to wet the air, not to hide the city.
//
// Three looks share the one scene: night (teal rain and neon), haze (amber)
// and the machine's view (red, with brackets on what it is watching).
//
// Canvas 2D with its own perspective maths. No library, no WebGL.

import { BANDS } from './audio';
import { JETS, LAMPS, LENGTH, PODS, buildCraft, drawCraft } from './mesh';
import { DETAIL_SHAPE, PLATE, SHOTS, detail, eyesAt, plate, type Act, type Shot, type ShotName, type State } from './portrait';
import { FRAMES, WIDE, makeAdverts, type Adverts } from './signs';
import { lamp, parked, person, stall, vent, type Pen, type Person, type Stall } from './street';


export type Look = 'night' | 'haze' | 'machine';

/**
 * What each of her screens is cut into. `from` and `to` are how far down the
 * screen a panel starts and stops, `shots` the pieces of her it works
 * through, `every` how many seconds it holds each one.
 */
const REELS: Record<Act, { from: number; to: number; shots: ShotName[]; every: number }[]> = {
  0: [
    { from: 0, to: 0.325, shots: ['eyes', 'fringe', 'eyeLeft', 'knot'], every: 5.3 },
    { from: 0.335, to: 0.66, shots: ['lips', 'nose', 'cheek'], every: 4.1 },
    { from: 0.67, to: 1, shots: ['throat', 'chin', 'eyeRight'], every: 6.7 },
  ],
  1: [{ from: 0, to: 1, shots: ['eyeLeft', 'lips', 'eyeRight', 'nose', 'chin', 'cheek', 'throat', 'fringe'], every: 4.2 }],
  2: [
    { from: 0, to: 0.6, shots: ['eyeLeft', 'lips', 'eyeRight', 'nose'], every: 5.1 },
    { from: 0.61, to: 1, shots: ['eyes', 'throat', 'chin'], every: 3.7 },
  ],
  3: [{ from: 0, to: 1, shots: ['eyeRight', 'lips', 'eyeLeft', 'throat'], every: 3.4 }],
};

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
const EYE = 15; // how high the camera flies: a few storeys up, low enough to see the street
/** Half the road. The pavement runs from here to the buildings. */
const KERB = 70;
/** A side street cuts across every this many metres, and is this wide each side of its middle. */
const CROSSING = 230;
const CROSSING_HALF = 24;
const NEAR = 10;
const FAR = 2300;
const FOG = 0.0011;
const FLOOR_Y = 0;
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
  /** The portrait, on the face towards the camera. On the giants it is the size of a tower. */
  poster: null | { low: number; tall: number; wide: number; at: number; phase: number; act: Act };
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
  private people: Person[] = [];
  private stalls: Stall[] = [];
  private sincePass = 0;
  private nextPass = 4;
  private waves: number[] = [];
  private lastKick = 0;
  private lens: { x: number; y: number; r: number; v: number }[] = [];
  private adverts: Partial<Record<Look, Adverts>> = {};
  private bridges: { z: number; y: number; face: boolean }[] = [];
  /** How many screens of her there have been, so that no two in a row have her doing the same thing. */
  private screens = 0;
  /** How far back from the street the last building on each side stands. */
  private lastInner: Record<number, number> = { [-1]: STREET, 1: STREET };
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
          z = tower.z + tower.d + this.gap(rank);
        }
      }
    }
    for (let i = 0; i < 300; i++) this.rain.push({ x: r(), y: r(), z: r() });
    for (let i = 0; i < 3; i++) this.craftList.push({ kind: 'lead', x: 0, y: EYE + 3 + i * 9, z: 90 + i * 60, v: 0, dir: 1, seed: 40 + i, lean: 0 });
    for (let i = 0; i < 4; i++) this.craftList.push({ kind: 'oncoming', x: (r() - 0.5) * 110, y: EYE - 3 + r() * 56, z: 300 + r() * FAR * 0.6, v: 60 + r() * 80, dir: 1, seed: i, lean: 0 });
    // Slow ones in the lanes either side of the camera's own, to be overtaken close by.
    for (let i = 0; i < 4; i++) this.craftList.push({ kind: 'slow', x: (i % 2 ? 1 : -1) * (22 + r() * 34), y: EYE - 3 + r() * 40, z: 220 + i * 260 + r() * 120, v: 30 + r() * 40, dir: 1, seed: 8 + i, lean: 0 });
    for (let i = 0; i < 6; i++) this.craftList.push({ kind: 'cross', x: (r() - 0.5) * 900, y: EYE + 6 + r() * 60, z: (1 + (i % 4)) * CROSSING, v: 40 + r() * 55, dir: r() < 0.5 ? -1 : 1, seed: 20 + i, lean: 0 });
    // Waiting off screen behind the camera until a hard hit calls one past.
    for (let i = 0; i < 2; i++) this.craftList.push({ kind: 'passing', x: 0, y: EYE, z: FAR * 2, v: 0, dir: 1, seed: 60 + i, lean: 0 });
    for (let i = 0; i < 64; i++) this.people.push({ x: (r() < 0.5 ? -1 : 1) * (KERB + 3 + r() * 17), z: 40 + r() * 470, pace: (r() < 0.5 ? -1 : 1) * (0.9 + r() * 0.8), seed: Math.floor(r() * 1000), umbrella: (r() < 0.78 ? 1 + Math.floor(r() * 3) : 0) as 0 | 1 | 2 | 3 });
    for (let i = 0; i < 11; i++) this.stalls.push({ side: i % 2 ? 1 : -1, z: 60 + i * 58 + r() * 30, seed: Math.floor(r() * 1000), colour: (1 + Math.floor(r() * 3)) as 1 | 2 | 3 });
    for (let i = 0; i < 6; i++) this.lens.push({ x: r(), y: r(), r: 2 + r() * 4, v: 0.01 + r() * 0.04 });
    for (let i = 0; i < 3; i++) this.bridges.push({ z: CROSSING * (2.5 + i * 3), y: this.bridgeHeight(), face: i !== 1 });
    for (let i = 0; i < 2; i++) this.gates.push({ z: 700 + i * GATE_EVERY, colour: i === 0 ? 2 : 1 });
    for (let i = 0; i < 46; i++) this.skyline.push({ x: (i + r() * 0.8) / 46, w: 0.008 + r() * 0.03, h: 0.03 + r() ** 2.4 * 0.22 });
  }

  private gap(rank: 0 | 1): number {
    return rank === 0 ? 14 + this.r() * 46 : 60 + this.r() * 180;
  }

  private bridgeHeight(): number {
    // Above anything that flies. Nothing in the air goes higher than about eighty metres.
    return 96 + this.r() * 190;
  }

  private build(side: -1 | 1, rank: 0 | 1, z: number): Tower {
    const r = this.r;
    const giant = rank === 1;
    let d = giant ? 150 + r() * 260 : 70 + r() * 130;
    // No building stands across a side street: it starts after one and stops before the next.
    let world = z + this.travelled;
    const nearest = Math.round(world / CROSSING) * CROSSING;
    if (Math.abs(world - nearest) < CROSSING_HALF) world = nearest + CROSSING_HALF;
    const next = (Math.floor((world + CROSSING_HALF) / CROSSING) + 1) * CROSSING - CROSSING_HALF;
    if (next - world < 45) {
      world = next + CROSSING_HALF * 2;
      d = Math.min(d, CROSSING - CROSSING_HALF * 2 - 2);
    } else d = Math.min(d, next - world);
    z = world - this.travelled;
    const w = giant ? 150 + r() * 220 : 70 + r() * 90;
    // Now and then one stands well back behind a square, and the next one's front shows.
    const before = this.lastInner[side];
    const square = !giant && before < STREET + 50 && r() < 0.16;
    const inner = giant ? STREET + 230 + r() * 170 : square ? STREET + 80 + r() * 60 : STREET + r() * 30;
    const shown = giant ? 0 : before - inner;
    if (!giant) this.lastInner[side] = inner;
    const posterWide = giant ? 110 + r() * 130 : Math.min(shown - 8, w * 0.92);
    const blades: Tower['blades'] = [];
    if (!giant) {
      for (let i = 0, n = 2 + Math.floor(r() * 4); i < n; i++) {
        const tall = 24 + r() * 44;
        // Most hang low over the street, where the people would be. A few are far up.
        blades.push({ at: 0.05 + r() * 0.9, low: EYE + 2 + r() ** 1.6 * 230, tall, wide: tall * 0.4, advert: Math.floor(r() * 64), phase: r() * 8 });
      }
    }
    const boardTall = giant ? 110 + r() * 150 : 44 + r() * 70;
    const boardLen = Math.min(d * 0.82, boardTall * 2);
    const boardLow = giant ? 70 + r() * 320 : 14 + r() * 210;
    const screenTall = w * (0.26 + r() * 0.12);
    return {
      side,
      rank,
      inner,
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
      screen: !giant && r() < 0.5 ? { low: 110 + r() * 150, tall: screenTall, advert: Math.floor(r() * 64), phase: r() * 8 } : null,
      poster: giant
        ? r() < 0.65 ? { low: 90 + r() * 200, tall: posterWide / 0.62, wide: posterWide, at: w * 0.5, phase: r() * 8, act: (r() < 0.5 ? 1 : 3) as Act } : null
        : shown > 50 ? { low: 13 + r() * 14, tall: posterWide / 0.62, wide: posterWide, at: 4 + posterWide / 2, phase: r() * 8, act: (this.screens++ % 4) as Act } : null,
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
    // Low over a street with people in it, the pace is a craft's cruise, not a dive.
    const wantedSpeed = still ? 8 : 14 + sound.level * 40 + beat * 520;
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
      waiting.x = waiting.dir * (24 + this.r() * 30);
      waiting.y = EYE - 3 + this.r() * 28;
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
    const cy = H * 0.57 + (still ? 0 : Math.sin(t * 0.17) * H * 0.008 + (Math.random() - 0.5) * jolt);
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

    // The street: a wet road between two pavements, with side streets cutting across it.
    const floorNear = Math.max(NEAR, (EYE * focal) / (H * 1.12 - cy));
    const ground = (x0: number, x1: number, z0: number, z1: number) => {
      g.beginPath();
      g.moveTo(px(x0, z0), py(0, z0));
      g.lineTo(px(x1, z0), py(0, z0));
      g.lineTo(px(x1, z1), py(0, z1));
      g.lineTo(px(x0, z1), py(0, z1));
      g.fill();
    };
    g.fillStyle = rgba(blend(c.body, fogLit, 0.4));
    ground(-STREET - 170, STREET + 170, floorNear, FAR);
    const road = g.createLinearGradient(0, cy, 0, H);
    road.addColorStop(0, rgba(blend(c.body, fogLit, 0.6)));
    road.addColorStop(0.45, rgba(blend(c.body, fogLit, 0.14)));
    road.addColorStop(1, rgba(c.body));
    g.fillStyle = road;
    ground(-KERB, KERB, floorNear, FAR);
    // The signs' colours lie on the wet road: one side's from the left, the other's from the right.
    g.globalCompositeOperation = 'lighter';
    const sheen = g.createLinearGradient(cx - W * 0.5, 0, cx + W * 0.5, 0);
    sheen.addColorStop(0, rgba(c.neonA, 0.2));
    sheen.addColorStop(0.5, rgba(c.neonC, 0.03));
    sheen.addColorStop(1, rgba(c.neonB, 0.2));
    g.fillStyle = sheen;
    ground(-KERB, KERB, floorNear, FAR);
    for (const at of waves) {
      if (at < floorNear) continue;
      g.fillStyle = rgba(blend(c.seam, [255, 255, 255], 0.4), 0.5 * (1 - fogAt(at) * 0.6));
      ground(-KERB, KERB, at, at + 12);
    }
    g.globalCompositeOperation = 'source-over';
    // Kerbs, the broken line down the middle, and a crossing either side of each side street.
    g.strokeStyle = rgba(blend(c.side, fogLit, 0.95), 0.55);
    g.lineWidth = 1.4;
    g.beginPath();
    for (const x of [-KERB, KERB]) { g.moveTo(px(x, floorNear), py(0, floorNear)); g.lineTo(px(x, FAR), py(0, FAR)); }
    g.stroke();
    g.fillStyle = rgba(c.window);
    for (let z = Math.ceil((this.travelled + floorNear) / 24) * 24 - this.travelled; z < 800; z += 24) {
      g.globalAlpha = (1 - fogAt(z)) * 0.6;
      ground(-0.7, 0.7, z, z + 9);
    }
    for (let n = Math.ceil((this.travelled + floorNear) / CROSSING); n * CROSSING - this.travelled < 1300; n++) {
      const z = n * CROSSING - this.travelled;
      // The side street's own light spills into the junction.
      g.globalAlpha = (1 - fogAt(z)) * 0.22;
      g.fillStyle = rgba(c.floor);
      if (z - CROSSING_HALF > floorNear) ground(-STREET - 60, STREET + 60, z - CROSSING_HALF, z + CROSSING_HALF);
      g.fillStyle = 'rgb(222,230,236)';
      for (const at of [z - CROSSING_HALF - 13, z + CROSSING_HALF + 4]) {
        if (at < floorNear) continue;
        g.globalAlpha = (1 - fogAt(at)) * 0.7;
        for (let i = -11; i < 11; i++) ground(i * 6 + 1.2, i * 6 + 4.6, at, at + 9);
      }
    }
    g.globalAlpha = 1;
    // Towers and bridges, farthest first.
    const things: { z: number; tower?: Tower; bridge?: { z: number; y: number; face: boolean }; gate?: { z: number; colour: 1 | 2 | 3 }; mist?: boolean; craft?: Scene['craftList'][number] }[] = [];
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
        // Between two side streets, never over one.
        bridge.z = (Math.floor((this.travelled + 2100 + this.r() * 300) / CROSSING) + 0.5) * CROSSING - this.travelled;
        bridge.y = this.bridgeHeight();
        bridge.face = this.r() < 0.45;
      }
      things.push({ z: bridge.z, bridge });
    }
    const inStreet: Scene['craftList'] = [];
    for (const craft of this.craftList) {
      const slow = still ? 0.3 : 1;
      const was = craft.x;
      if (craft.kind === 'lead') {
        // Holding station just ahead: drifting nearer and farther, weaving across the lanes.
        const drift = still ? 0 : t;
        const n = craft.seed - 40;
        craft.z = 78 + n * 62 + Math.sin(drift * 0.21 + craft.seed) * 34 - beat * 10;
        craft.x = (n - 1) * 32 + Math.sin(drift * 0.33 + craft.seed * 2) * 22;
      } else if (craft.kind === 'cross') {
        // Crossing the street: it stays where it is in the city, and the camera comes to it.
        craft.z -= step;
        craft.x += craft.dir * craft.v * dt * slow;
        if (craft.z < 30 || Math.abs(craft.x) > 800) {
          // It comes back along another side street. Those are the only gaps in the buildings.
          craft.z = Math.ceil((this.travelled + 250 + this.r() * 700) / CROSSING) * CROSSING - this.travelled;
          craft.dir = this.r() < 0.5 ? -1 : 1;
          craft.x = -craft.dir * (380 + this.r() * 360);
          craft.y = EYE + 6 + this.r() * 60;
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
        craft.z -= (8 + craft.v * 0.15) * dt * slow;
        if (craft.z < 2) {
          craft.z = 240 + this.r() * 420;
          craft.x = (this.r() < 0.5 ? -1 : 1) * (22 + this.r() * 34);
          craft.y = EYE - 3 + this.r() * 40;
        }
      } else {
        // Oncoming, and closing fast.
        craft.z -= (this.speed + craft.v) * dt * slow;
        if (craft.z < 2) {
          craft.z = FAR * (0.45 + this.r() * 0.4);
          craft.x = (this.r() - 0.5) * 110;
          craft.y = EYE - 3 + this.r() * 56;
        }
      }
      // It rolls into its turns.
      craft.lean += (clamp((craft.x - was) / Math.max(dt, 0.001) / 160, -0.35, 0.35) - craft.lean) * Math.min(1, dt * 4);
      if (craft.z >= FAR) continue;
      // Out beyond the buildings it has to take its turn with them. In the street it does not.
      if (craft.kind === 'cross' && Math.abs(craft.x) > STREET - 8) things.push({ z: craft.z, craft });
      else inStreet.push(craft);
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

    // One of her screens, as a thing bolted to the city and not a picture stuck on it: the light
    // it throws on what is around it, a casing with an edge that catches the light, the picture,
    // lamps that are never quite steady, the band that crawls down a wall of panels as it
    // refreshes, and the murk between it and the camera.
    // How far out of a screen she is: not at all while it is small and far off, fully once it is
    // close enough for it to be worth seeing, and back in as it passes.
    const outness = (wide: number, z: number) => clamp(((wide * focal) / z - 38) / 34, 0, 1) * clamp((z - 46) / 60, 0, 1);
    // One piece of her, cut out of the picture to fill a panel. It pushes in a little over the
    // time it is held and drifts, as a camera held by hand would. However tall the panel, it is
    // never given enough of the picture to show her whole face.
    const cutFrom = (shot: Shot, state: State, dl: number, dt: number, dw: number, dh: number, into: number, seed: number) => {
      const now = still ? 0 : t;
      let sw = shot.w * (1 - into * 0.1);
      let sh = (sw * dh) / dw;
      if (sh > 250) { sh = 250; sw = (sh * dw) / dh; }
      const sx = clamp(shot.x - sw / 2 + Math.sin(now * 0.21 + seed) * sw * 0.035, 0, PLATE.w - sw);
      const sy = clamp(shot.y - sh / 2 + Math.sin(now * 0.16 + seed * 2) * sh * 0.03, 0, PLATE.h - sh);
      g.drawImage(plate(state), sx, sy, sw, sh, dl, dt, dw, dh);
    };
    const bigScreen = (act: Act, x0: number, x1: number, top: number, bottom: number, z: number, phase: number, toward: -1 | 0 | 1) => {
      const left = Math.min(x0, x1);
      const width = Math.abs(x1 - x0);
      const tall = bottom - top;
      if (width < 3 || bottom < 0 || top > H || left > W || left + width < 0) return;
      const fog = fogAt(z);
      const rim = Math.max(1, (focal / z) * 2.2);
      const now = still ? 0 : t;
      if (width > 26) {
        g.globalCompositeOperation = 'lighter';
        const mx = left + width / 2;
        const my = top + tall * 0.45;
        const reach = Math.max(width, tall) * 0.9;
        const halo = g.createRadialGradient(mx, my, Math.min(width, tall) * 0.3, mx, my, reach);
        halo.addColorStop(0, rgba([56, 134, 255], 0.3 * (1 - fog)));
        halo.addColorStop(1, rgba([56, 134, 255], 0));
        g.fillStyle = halo;
        g.fillRect(mx - reach, my - reach, reach * 2, reach * 2);
        g.globalCompositeOperation = 'source-over';
      }
      g.fillStyle = rgba(blend([9, 11, 17], fogLit, fog * 0.9));
      g.fillRect(left - rim, top - rim, width + rim * 2, tall + rim * 2.7);
      g.fillStyle = rgba(blend([84, 96, 122], fogLit, fog * 0.9));
      g.fillRect(left - rim, top - rim, width + rim * 2, Math.max(1, rim * 0.16));
      g.fillRect(left - rim, top - rim, Math.max(1, rim * 0.16), tall + rim * 2.7);
      // What it is showing: its panels, each holding one piece of her and then cutting to the next.
      const state = eyesAt(now, phase, toward);
      REELS[act].forEach((panel, k) => {
        const at = (now + phase * (3 + k * 1.7)) / panel.every;
        const held = (at - Math.floor(at)) * panel.every;
        const shot = SHOTS[panel.shots[(Math.floor(at) + k) % panel.shots.length]];
        const pt = top + tall * panel.from;
        const ph = tall * (panel.to - panel.from);
        cutFrom(shot, state, left, pt, width, ph, held / panel.every, phase + k * 2.3);
        // A cut lands as a flash.
        if (!still && held < 0.12) {
          g.fillStyle = rgba([170, 220, 255], 0.5 * (1 - held / 0.12));
          g.fillRect(left, pt, width, ph);
        }
        if (act === 3 && !still) {
          // The failing one: for an instant, strips of the picture jump sideways.
          const u = (now + phase * 1.3) % 4.3;
          if (u < 0.16 || (u > 2.2 && u < 2.3)) {
            for (let i = 0; i < 3; i++) {
              const y = pt + ph * chance(Math.floor(now * 14), i, 17) * 0.9;
              g.save();
              g.beginPath();
              g.rect(left, y, width, ph * 0.05);
              g.clip();
              cutFrom(shot, state, left + width * (chance(Math.floor(now * 14), i, 23) - 0.5) * 0.3, pt, width, ph, held / panel.every, phase + k * 2.3);
              g.restore();
            }
          }
        }
      });
      g.drawImage(adverts.glass, left, top, width, tall);
      // Mostly steady. Now and then the whole wall dips for a frame or two.
      const dip = chance(Math.floor(phase * 97), 3, Math.floor(now * 12)) < 0.02 ? 0.3 : 0.03 + 0.03 * Math.sin(now * 37 + phase * 9);
      g.fillStyle = rgba([0, 0, 8], dip);
      g.fillRect(left, top, width, tall);
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = rgba([150, 205, 255], 0.08 * (1 - fog));
      g.fillRect(left, top + (((now * 0.11 + phase) % 1) * 0.95) * tall, width, tall * 0.05);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = rgba(fogLit, fog * 0.8);
      g.fillRect(left, top, width, tall);
      if (rim > 3.5) {
        // The service lamps on its lower lip.
        for (let i = 0; i < 3; i++) {
          g.fillStyle = i === 0 ? 'rgb(255,70,70)' : 'rgb(110,255,170)';
          g.fillRect(left + rim * (0.4 + i * 0.9), top + tall + rim * 0.9, rim * 0.36, rim * 0.36);
        }
        g.fillStyle = rgba([84, 96, 122], 0.8);
        for (let i = 1; i < 6; i++) g.fillRect(left + (width * i) / 6 - 0.5, top + tall + rim * 0.2, 1, rim * 0.5);
      }
    };

    // On some screens a piece of her also stands in the air in front: her eyes, wider than the
    // screen is, or her mouth. On one kind it is always there; on another it leans out towards
    // the camera and goes back. It is light, and it is drawn nearer the camera than the screen,
    // so it slides against the screen as the camera moves, which is what makes it stand out
    // from it. `side` is which side of the street the screen is on, 0 for one over the middle.
    const outAmount = (act: Act, wide: number, z: number, phase: number): number => {
      if (act !== 0 && act !== 2) return 0;
      const near = outness(wide, z);
      if (act === 0) return near;
      // Out and back, slowly.
      const cycle = ((still ? 0 : t) * 0.085 + phase * 0.37) % 1;
      const e = clamp((cycle - 0.1) / 0.22, 0, 1) * clamp((0.92 - cycle) / 0.22, 0, 1);
      return near * e * e * (3 - 2 * e);
    };
    const comeOut = (act: Act, mid: number, low: number, tall: number, wide: number, z: number, side: -1 | 0 | 1, phase: number): void => {
      const now = still ? 0 : t;
      const outNow = outAmount(act, wide, z, phase);
      if (outNow <= 0.01) return;
      // Which piece, and how far through its turn it is. Each fades up and fades away.
      const pieces: ('eyes' | 'lips' | 'eyeLeft')[] = act === 0 ? ['eyes', 'lips', 'eyeLeft'] : ['lips', 'eyes'];
      const turn = (now + phase * 5) / 6.5;
      const piece = pieces[Math.floor(turn) % pieces.length];
      const held = (turn - Math.floor(turn)) * 6.5;
      const dim = (1 - fogAt(z) * 0.92) * (0.84 + 0.1 * Math.sin(now * 23 + phase * 5)) * Math.min(1, outNow * 1.6) * clamp(held / 0.5, 0, 1) * clamp((6.5 - held) / 0.5, 0, 1);
      // Now and then the projection drops out for an instant.
      if (dim < 0.05 || chance(Math.floor(phase * 131), 7, Math.floor(now * 9)) < 0.03) return;
      const out = side === 0 ? (phase % 2 < 1 ? -1 : 1) : -side;
      const zh = z - ((side === 0 ? 46 : 30) + 12 * Math.sin(now * 0.45 + phase)) * outNow;
      if (zh < NEAR + 6) return;
      const hw = wide * (piece === 'eyes' ? 1.75 : 1.25) * (0.7 + 0.3 * outNow);
      const hh = hw / DETAIL_SHAPE[piece];
      // Anything nearer the camera is thrown outwards on the screen, away from the middle of the
      // view. Left alone that carries the piece off the side or the top. So it is pulled most of
      // the way back to where it would sit over its screen, and what is left of the difference
      // is the slide that gives it depth.
      const pull = 1 - 0.72 * (1 - zh / z);
      const hx = (mid + (out * wide * (side === 0 ? 0.08 : 0.34) + Math.sin(now * 0.3 + phase) * wide * 0.03) * outNow) * pull;
      const hy = EYE + (low + tall * (piece === 'lips' ? 0.42 : 0.62) - EYE) * pull;
      const l = px(hx - hw / 2, zh);
      const w = px(hx + hw / 2, zh) - l;
      const top = py(hy + hh / 2, zh);
      const h = py(hy - hh / 2, zh) - top;
      g.globalCompositeOperation = 'lighter';
      // The light that carries it out of the screen, from the screen's edges to its own.
      g.fillStyle = rgba([80, 170, 255], 0.06 * dim);
      for (const edge of [-1, 1]) {
        g.beginPath();
        g.moveTo(px(mid + (edge * wide) / 2, z), py(low + tall, z));
        g.lineTo(edge < 0 ? l + w * 0.12 : l + w * 0.88, top + h * 0.2);
        g.lineTo(edge < 0 ? l + w * 0.12 : l + w * 0.88, top + h * 0.8);
        g.lineTo(px(mid + (edge * wide) / 2, z), py(low, z));
        g.fill();
      }
      const image = detail(piece, eyesAt(now, phase, out as -1 | 1));
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 0.45 * dim;
      g.drawImage(image, l, top, w, h);
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.6 * dim;
      g.drawImage(image, l, top, w, h);
      g.globalAlpha = 0.14 * dim;
      g.drawImage(image, l + w * 0.012, top, w, h);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    };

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
        if (thing.bridge.face && z > NEAR + 4) {
          // A screen the width of the street stands on this one, in a frame, facing the traffic.
          const wide = 124;
          const foot = y + 24;
          const l = px(-wide / 2, z);
          const w = px(wide / 2, z) - l;
          const t0 = py(foot + wide / 0.62, z);
          const tall = py(foot, z) - t0;
          const m = focal / z;
          // The frame it stands in: three legs down to the deck, braced.
          g.fillStyle = rgba(blend(c.body, fogLit, fog));
          for (const at of [-0.4, 0, 0.4]) g.fillRect(l + w * (0.5 + at) - m * 2, t0 + tall, m * 4, m * 9);
          if (m > 0.5) {
            g.strokeStyle = rgba(blend(c.side, fogLit, fog));
            g.lineWidth = Math.max(1, m * 0.7);
            g.beginPath();
            for (const [a, e] of [[0.1, 0.5], [0.5, 0.1], [0.5, 0.9], [0.9, 0.5]]) {
              g.moveTo(l + w * a, t0 + tall + m * 0.5);
              g.lineTo(l + w * e, t0 + tall + m * 9);
            }
            g.stroke();
          }
          if (t0 < H && w > 6) {
            // The bridges take turns at the three kinds of screen that work.
            const act = ([0, 2, 1] as Act[])[Math.floor(y) % 3];
            bigScreen(act, l, l + w, t0, t0 + tall, z, y % 4, 0);
            // And her light on the road under her.
            if (z < 900) {
              g.globalCompositeOperation = 'lighter';
              g.fillStyle = rgba([56, 134, 255], 0.1 * (1 - fog));
              g.beginPath();
              g.moveTo(px(-KERB, z + 30), py(0, z + 30));
              g.lineTo(px(KERB, z + 30), py(0, z + 30));
              g.lineTo(px(KERB, Math.max(floorNear, z - 90)), py(0, Math.max(floorNear, z - 90)));
              g.lineTo(px(-KERB, Math.max(floorNear, z - 90)), py(0, Math.max(floorNear, z - 90)));
              g.fill();
              g.globalCompositeOperation = 'source-over';
            }
            comeOut(act, 0, foot, wide / 0.62, wide, z, 0, y % 4);
          }
        }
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

        // What makes a wall a building: ledges every few floors, service ducts, and shops at its foot.
        if (z0 < 800) {
          const clear = 1 - fog0;
          g.strokeStyle = rgba(blend(c.side, fogLit, 0.95), 0.42 * clear);
          g.lineWidth = clamp((focal / za) * 0.45, 0.6, 2.2);
          g.beginPath();
          for (let y = Math.ceil((low + 1) / 42) * 42; y < high - 4; y += 42) {
            g.moveTo(xa, py(y, za));
            g.lineTo(xb, py(y, zb));
            if (facing) { g.moveTo(xa, py(y, za)); g.lineTo(px(outerX, za), py(y, za)); }
          }
          g.stroke();
          g.fillStyle = rgba(blend(c.body, fogLit, fog0 * 0.9), 0.75);
          for (let i = 0; i < 2; i++) {
            const at = za + (zb - za) * (0.18 + chance(tower.seed, i, 41) * 0.6);
            if (at + 3 > zb) continue;
            g.beginPath();
            g.moveTo(px(sideX, at), py(high * 0.94, at));
            g.lineTo(px(sideX, at + 3), py(high * 0.94, at + 3));
            g.lineTo(px(sideX, at + 3), py(low, at + 3));
            g.lineTo(px(sideX, at), py(low, at));
            g.fill();
          }
          if (low === 0 && z0 < 560) {
            // Shop fronts along the pavement, each a different trade's light, under one line of awning.
            g.globalCompositeOperation = 'lighter';
            const first = Math.ceil((za + this.travelled) / 11) * 11 - this.travelled;
            for (let at = first; at + 9 < zb; at += 11) {
              const roll = chance(tower.seed, Math.round((at + this.travelled) / 11), 77);
              if (roll < 0.2) continue;
              g.fillStyle = rgba(roll > 0.82 ? c.cool : roll > 0.62 ? neon[1 + (Math.floor(roll * 100) % 3)] : c.window, (0.45 + roll * 0.45) * (1 - fogAt(at) * 0.9));
              g.beginPath();
              g.moveTo(px(sideX, at), py(6.2, at));
              g.lineTo(px(sideX, at + 8.6), py(6.2, at + 8.6));
              g.lineTo(px(sideX, at + 8.6), py(1, at + 8.6));
              g.lineTo(px(sideX, at), py(1, at));
              g.fill();
            }
            if (facing) {
              const span = Math.abs(outerX - sideX);
              for (let i = 0; i + 9 < span; i += 11) {
                const roll = chance(tower.seed, i, 78);
                if (roll < 0.2) continue;
                g.fillStyle = rgba(roll > 0.8 ? c.cool : c.window, (0.45 + roll * 0.45) * (1 - fog0 * 0.9));
                const a = px(sideX + tower.side * (i + 1), za);
                const b = px(sideX + tower.side * (i + 9.6), za);
                g.fillRect(Math.min(a, b), py(6.2, za), Math.abs(b - a), py(1, za) - py(6.2, za));
              }
            }
            // A lightbox over some of them.
            for (let at = first; at + 9 < zb; at += 11) {
              const roll = chance(tower.seed, Math.round((at + this.travelled) / 11), 79);
              if (roll > 0.45) continue;
              g.fillStyle = rgba(neon[1 + (Math.floor(roll * 1000) % 3)], 0.7 * (1 - fogAt(at) * 0.9));
              g.beginPath();
              g.moveTo(px(sideX, at + 1.2), py(10.4, at + 1.2));
              g.lineTo(px(sideX, at + 7.4), py(10.4, at + 7.4));
              g.lineTo(px(sideX, at + 7.4), py(8.8, at + 7.4));
              g.lineTo(px(sideX, at + 1.2), py(8.8, at + 1.2));
              g.fill();
            }
            g.globalCompositeOperation = 'source-over';
            // And one canopy over the pavement for the length of the building, seen from above.
            const lip = sideX - tower.side * 3.4;
            g.fillStyle = rgba(blend(blend(c.body, neon[1 + (tower.seed % 3)], 0.22), fogLit, fog0 * 0.85));
            g.beginPath();
            g.moveTo(xa, py(7.8, za));
            g.lineTo(xb, py(7.8, zb));
            g.lineTo(px(lip, zb), py(7, zb));
            g.lineTo(px(lip, za), py(7, za));
            g.fill();
            g.globalCompositeOperation = 'lighter';
            g.strokeStyle = rgba(neon[1 + (tower.seed % 3)], 0.75 * clear);
            g.lineWidth = clamp((focal / za) * 0.4, 0.8, 2.6);
            g.beginPath();
            g.moveTo(px(lip, za), py(7, za));
            g.lineTo(px(lip, zb), py(7, zb));
            g.stroke();
            g.globalCompositeOperation = 'source-over';
          }
        }

        // Close to, a wall is floors: a line at each slab, the frames between the panes, and the
        // rooms where someone is still up. Lines, not filled bands of glass: at this size, filling
        // every floor of every near wall cost more than the rest of the street put together.
        const close = clamp((310 - z0) / 70, 0, 1);
        if (close > 0) {
          const base = tower.z + tower.d * inset;
          const reach = seeY(zb);
          const from = Math.max(Math.ceil((low + (low === 0 ? 11 : 2)) / 5), Math.floor((EYE - reach) / 5));
          const to = Math.min(Math.floor((high - 4) / 5), Math.ceil((EYE + reach) / 5));
          // Nearer than this the wall is off the side of the screen.
          const seen = Math.max(za, (Math.abs(sideX) * focal) / (W * 0.56));
          const firstCol = Math.max(0, Math.ceil((seen - base) / 4.5));
          const cols = Math.floor((zb - base) / 4.5);
          if (seen < zb && to >= from) {
            g.strokeStyle = rgba(blend(blend(c.side, c.cool, 0.3), fogLit, 0.5), 0.5 * close * (1 - fog0 * 0.6));
            g.lineWidth = clamp((focal / seen) * 0.35, 0.6, 1.8);
            g.beginPath();
            for (let f = from; f <= to; f++) {
              g.moveTo(px(sideX, seen), py(f * 5 + 4.4, seen));
              g.lineTo(px(sideX, zb), py(f * 5 + 4.4, zb));
            }
            g.stroke();
            g.strokeStyle = rgba(blend(c.body, fogLit, fog0 * 0.8), 0.85 * close);
            g.lineWidth = clamp((focal / seen) * 0.3, 0.5, 1.6);
            g.beginPath();
            for (let k = firstCol; k <= cols; k++) {
              const at = base + k * 4.5;
              g.moveTo(px(sideX, at), py(to * 5 + 3.9, at));
              g.lineTo(px(sideX, at), py(from * 5 + 1.2, at));
            }
            g.stroke();
            g.globalCompositeOperation = 'lighter';
            const warmPanes = new Path2D();
            const coolPanes = new Path2D();
            for (let f = from; f <= to; f++) {
              // Whole floors are dark: offices, shut for the night.
              if (chance(tower.seed, 331, f) < 0.3) continue;
              for (let k = firstCol; k < cols; k++) {
                const roll = chance(tower.seed + 3, k, f);
                if (roll > 0.18) continue;
                const a = base + k * 4.5 + 0.5;
                const e = a + 3.5;
                const y0 = f * 5 + 1.4;
                // A blind half down in some of them.
                const y1 = f * 5 + ((roll * 1000) % 1 < 0.3 ? 2.7 : 3.7);
                const panes = roll < 0.05 ? coolPanes : warmPanes;
                panes.moveTo(px(sideX, a), py(y1, a));
                panes.lineTo(px(sideX, e), py(y1, e));
                panes.lineTo(px(sideX, e), py(y0, e));
                panes.lineTo(px(sideX, a), py(y0, a));
                panes.closePath();
              }
            }
            g.fillStyle = rgba(c.window, 0.62 * close * lightFade);
            g.fill(warmPanes);
            g.fillStyle = rgba(c.cool, 0.5 * close * lightFade);
            g.fill(coolPanes);
            g.globalCompositeOperation = 'source-over';
          }
          if (facing && za < 310) {
            const left = Math.min(xa, px(outerX, za));
            const width = Math.abs(px(outerX, za) - xa);
            const per = (4.5 * focal) / za;
            g.fillStyle = rgba(blend(blend(c.side, c.cool, 0.3), fogLit, 0.5), 0.5 * close * (1 - fog0 * 0.6));
            for (let f = from; f <= to; f++) g.fillRect(left, py(f * 5 + 4.4, za), width, clamp((focal / za) * 0.35, 0.6, 1.8));
            g.strokeStyle = rgba(blend(c.body, fogLit, fog0 * 0.8), 0.85 * close);
            g.lineWidth = clamp((focal / za) * 0.3, 0.5, 1.6);
            g.beginPath();
            const across = Math.floor(Math.abs(outerX - sideX) / 4.5);
            for (let k = 1; k < across; k++) {
              const x = xa + tower.side * k * per;
              if (x < -4 || x > W + 4) continue;
              g.moveTo(x, py(to * 5 + 3.9, za));
              g.lineTo(x, py(from * 5 + 1.2, za));
            }
            g.stroke();
            g.globalCompositeOperation = 'lighter';
            g.fillStyle = rgba(c.window, 0.6 * close * lightFade);
            for (let f = from; f <= to; f++) {
              if (chance(tower.seed, 337, f) < 0.3) continue;
              const top = py(f * 5 + 3.7, za);
              if (top > H || top < -20) continue;
              for (let k = 0; k < across; k++) {
                if (chance(tower.seed + 5, k, f) > 0.17) continue;
                const x = xa + tower.side * (k + 0.12) * per;
                const x2 = x + tower.side * per * 0.78;
                if (Math.max(x, x2) < 0 || Math.min(x, x2) > W) continue;
                g.fillRect(Math.min(x, x2), top, Math.abs(x2 - x), (2.3 * focal) / za);
              }
            }
            g.globalCompositeOperation = 'source-over';
          }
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
          // One board in four is her, cropped to the eyes.
          const image = b.advert % 4 === 0 ? adverts.banner(eyesAt(still ? 0 : t, b.phase)) : advert.frames[frameOf(b.phase)];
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
      if (tower.poster && tower.z > NEAR + 6) {
        const bright = (0.6 + energy * 0.4) * (1 - fog0 * 0.86) * glowHere;
        const wide = tower.poster.wide;
        const mid = inner + tower.side * tower.poster.at;
        if (tower.rank === 0 && tower.z < 700) {
          // Her light on the wet square in front of her.
          g.fillStyle = rgba([56, 134, 255], 0.16 * (1 - fog0));
          g.beginPath();
          g.moveTo(px(mid - wide / 2, tower.z), py(0, tower.z));
          g.lineTo(px(mid + wide / 2, tower.z), py(0, tower.z));
          g.lineTo(px(mid + wide * 0.7, Math.max(NEAR, tower.z - 70)), py(0, Math.max(NEAR, tower.z - 70)));
          g.lineTo(px(mid - wide * 0.7, Math.max(NEAR, tower.z - 70)), py(0, Math.max(NEAR, tower.z - 70)));
          g.fill();
        }
        // See portrait.ts for when she glances, blinks, and when the picture tears.
        if (bright > 0.06) {
          g.globalCompositeOperation = 'source-over';
          const act = tower.poster.act;
          bigScreen(act, px(mid - wide / 2, tower.z), px(mid + wide / 2, tower.z), py(tower.poster.low + tower.poster.tall, tower.z), py(tower.poster.low, tower.z), tower.z, tower.poster.phase, -tower.side as -1 | 1);
          if (tower.rank === 0) comeOut(act, mid, tower.poster.low, tower.poster.tall, wide, tower.z, tower.side, tower.poster.phase);
          g.globalCompositeOperation = 'lighter';
        }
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

    // Down on the pavement: lamp posts, people, stalls. Nothing there is ever behind a tower, so it
    // is drawn after them, farthest first.
    const pen: Pen = { g, px, py, focal, t: still ? 0 : t, fog: fogAt, body: c.body, haze: fogLit, warm: c.window, cool: c.cool, neon: [c.neonA, c.neonB, c.neonC] };
    const life: { z: number; draw: () => void }[] = [];
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    for (const craft of inStreet) {
      life.push({ z: craft.z, draw: () => {
        this.craft(g, craft, still ? 0 : Math.sin(t * 0.9 + craft.seed) * 1.4, focal, (X, Y, Z) => [px(X, Z), py(Y, Z)], fogAt(craft.z), sound, t, beat);
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
      } });
    }
    // Half the stalls are carts pulled up at the kerb. The rest stand against the buildings.
    const stallX = (s: Stall) => s.side * (s.seed % 2 ? STREET - 7 : KERB - 6);
    // Ground cars, parked at the kerb. Not opposite a side street, where people cross, and not
    // where a cart has taken the space.
    for (let n = Math.ceil((this.travelled + floorNear) / 13); n * 13 - this.travelled < 340; n++) {
      if (Math.abs(n * 13 - Math.round((n * 13) / CROSSING) * CROSSING) < 42) continue;
      const z = n * 13 - this.travelled;
      for (const side of [-1, 1] as const) {
        if (chance(n, side + 2, 31) > 0.3) continue;
        if (this.stalls.some((s) => s.side === side && s.seed % 2 === 0 && Math.abs(s.z - z) < 11)) continue;
        life.push({ z, draw: () => parked(pen, side * (KERB - 2.4), z, n * 7 + side + 1) });
      }
    }
    // Steam off gratings in the road.
    for (let n = Math.ceil((this.travelled + floorNear) / 37); n * 37 - this.travelled < 420; n++) {
      if (chance(n, 5, 53) > 0.55) continue;
      const z = n * 37 - this.travelled;
      life.push({ z: z + 0.5, draw: () => vent(pen, chance(n, 7, 59) * 96 - 48, z, n) });
    }
    for (let k = 0; k < 7; k++) {
      const z = (k + 1) * 58 - (this.travelled % 58);
      if (z < floorNear) continue;
      for (const side of [-1, 1] as const) life.push({ z, draw: () => lamp(pen, side, KERB, z) });
    }
    for (const who of this.people) {
      who.z -= step - (still ? 0 : who.pace * dt);
      if (who.z < floorNear - 3) who.z += 440 + this.r() * 40;
      else if (who.z > 540) who.z -= 480;
      if (who.z > floorNear && who.z < 330) life.push({ z: who.z, draw: () => person(pen, who) });
    }
    // And people crossing the road at each crossing, in both directions, in the camera's path.
    for (let n = Math.ceil((this.travelled + floorNear) / CROSSING); n * CROSSING - this.travelled < 420; n++) {
      for (let i = 0; i < 12; i++) {
        const z = n * CROSSING - this.travelled + (i % 2 ? CROSSING_HALF + 6 + (i % 5) : -CROSSING_HALF - 11 + (i % 5));
        if (z < floorNear) continue;
        const pace = (i % 3 === 0 ? -1 : 1) * (1 + chance(n, i, 3) * 0.7);
        const x = ((((chance(n, i, 9) * 150 + (still ? 0 : t) * pace) % 150) + 150) % 150) - 75;
        const walker: Person = { x, z, pace, seed: n * 13 + i * 7, umbrella: (chance(n, i, 5) < 0.8 ? 1 + ((n + i) % 3) : 0) as 0 | 1 | 2 | 3 };
        life.push({ z, draw: () => person(pen, walker) });
      }
    }
    for (const s of this.stalls) {
      s.z -= step;
      if (s.z < floorNear - 5) {
        s.z += 640 + this.r() * 80;
        s.seed = Math.floor(this.r() * 1000);
        s.colour = (1 + Math.floor(this.r() * 3)) as 1 | 2 | 3;
      }
      if (s.z > floorNear && s.z < 520) {
        const x = stallX(s);
        life.push({ z: s.z, draw: () => stall(pen, s, x, adverts.tall[s.seed % adverts.tall.length]?.frames[0]) });
        // Whoever is waiting for their order.
        for (let i = 0, n = 1 + (s.seed % 3); i < n; i++) {
          const waiting: Person = { x: x + (i - 0.8) * 1.5 + (s.seed % 5) * 0.1, z: s.z - 1.3 - (i % 2) * 0.7, pace: 0, seed: s.seed + i * 11, umbrella: ((s.seed + i) % 4) as 0 | 1 | 2 | 3, waiting: true };
          if (waiting.z > floorNear && waiting.z < 330) life.push({ z: waiting.z, draw: () => person(pen, waiting) });
        }
      }
    }
    life.sort((a, b) => b.z - a.z);
    for (const item of life) item.draw();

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
