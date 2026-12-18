// The picture: a flight down a canyon of megastructures, in rain, towards a
// monolith that fills the end of the street. Every part is driven by the music.
//
//   speed         how loud it is. Quiet passages drift, loud ones rush.
//   towers        each one listens to its own slice of the sound. Its windows
//                 come on and its neon burns brighter with that slice.
//   signs         some are equalizers the size of buildings, showing the live
//                 spectrum. The rest flicker with their tower.
//   the monolith  the slab at the end of the canyon. The seam of light down
//                 its middle is the waveform, and it throws rays on the bass.
//   searchlights  swing with the middle of the sound.
//   rain          falls harder with the high notes.
//   lightning     behind the city, on a hard hit. Soft, and never more than
//                 about once a second.
//
// Three looks share the one scene: night (teal rain and neon), haze (amber
// dust) and the machine's view (red, with brackets on what it is watching).
// Changing look cross-fades the colours.
//
// Canvas 2D with its own perspective maths. No library, no WebGL.

import { BANDS, WAVE } from './audio';

export type Look = 'night' | 'haze' | 'machine';

export interface Sound {
  bands: Float32Array;
  wave: Float32Array;
  bass: number;
  mid: number;
  high: number;
  level: number;
  /** Jumps on a hit in the low end, then falls away. */
  pulse: number;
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
    seam: [255, 240, 206], rain: [255, 214, 160], beacon: [255, 96, 40], floor: [255, 190, 110], wet: [0, 0, 0],
  },
  machine: {
    skyTop: [4, 0, 0], skyLow: [58, 6, 6], fog: [112, 13, 10], body: [8, 0, 0], side: [26, 3, 3],
    window: [255, 84, 62], cool: [255, 150, 120], neonA: [255, 52, 36], neonB: [255, 132, 100], neonC: [196, 18, 18],
    seam: [255, 116, 84], rain: [255, 92, 70], beacon: [255, 220, 200], floor: [255, 70, 50], wet: [0.6, 0.6, 0.6],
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
  sign: null | { from: number; to: number; low: number; high: number; colour: 1 | 2 | 3; bars: boolean };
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
  private flyers: { x: number; y: number; z: number; v: number }[] = [];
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
    for (let i = 0; i < 520; i++) this.rain.push({ x: r(), y: r(), z: r() });
    for (let i = 0; i < 12; i++) this.flyers.push({ x: (r() - 0.5) * STREET * 1.5, y: EYE - 70 + r() * 240, z: 100 + r() * FAR, v: r() < 0.5 ? 60 + r() * 90 : -(20 + r() * 50) });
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
    const signed = !giant && r() < 0.62;
    const low = EYE - 110 + r() * 260;
    return {
      side,
      rank,
      inner: giant ? STREET + 230 + r() * 170 : STREET + r() * 44,
      w: giant ? 150 + r() * 220 : 70 + r() * 90,
      z,
      d,
      // Most are tall. A few are enormous.
      h: giant ? 560 + r() ** 1.8 * 900 : 250 + r() ** 2.2 * 520,
      step: r() < 0.55 ? 0.5 + r() * 0.32 : 0,
      band: Math.floor(r() * (BANDS - 1)),
      seed: Math.floor(r() * 1e6),
      neon: r() < (giant ? 0.5 : 0.7) ? ((1 + Math.floor(r() * 3)) as 1 | 2 | 3) : 0,
      neonAt: 0.08 + r() * 0.84,
      sign: signed
        ? { from: 0.1 + r() * 0.3, to: 0.55 + r() * 0.35, low, high: low + 40 + r() * 110, colour: (1 + Math.floor(r() * 3)) as 1 | 2 | 3, bars: r() < 0.42 }
        : null,
      beacon: r() < 0.7,
      mast: r() < 0.35 ? 30 + r() * 110 : 0,
    };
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
    const wantedSpeed = still ? 22 : 46 + sound.level * 330 + sound.pulse * 60;
    this.speed += (wantedSpeed - this.speed) * Math.min(1, dt * 1.6);
    const step = this.speed * dt;
    this.travelled += step;
    const wantedExposure = 0.5 + sound.level * 0.6;
    this.exposure += (wantedExposure - this.exposure) * Math.min(1, dt * (wantedExposure > this.exposure ? 4 : 1.2));

    // Lightning: a hard hit, and not too soon after the last one.
    this.sinceFlash += dt;
    if (!still && sound.pulse > 0.62 && this.lastPulse <= 0.62 && this.sinceFlash > 1.1) {
      this.flash = 1;
      this.sinceFlash = 0;
    }
    this.lastPulse = sound.pulse;
    this.flash = Math.max(0, this.flash - dt * 2.6);

    const focal = Math.max(W, H * 1.05) * 0.5 * (1 + (still ? 0 : sound.pulse * 0.025));
    const cx = W / 2 + (still ? 0 : Math.sin(t * 0.11) * W * 0.012);
    const cy = H * 0.6 + (still ? 0 : Math.sin(t * 0.17) * H * 0.008);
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
      g.rotate(Math.sin(t * 0.13) * 0.014);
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
    dome.addColorStop(0, rgba(blend(c.fog, c.seam, 0.22), 0.2 + this.exposure * 0.2 + sound.bass * 0.1));
    dome.addColorStop(0.3, rgba(c.fog, 0.34 * this.exposure));
    dome.addColorStop(1, rgba(c.fog, 0));
    g.fillStyle = dome;
    g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);
    if (this.flash > 0.01) {
      g.fillStyle = rgba(blend(c.cool, [255, 255, 255], 0.5), this.flash * 0.16);
      g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, cy + H * 0.12);
    }

    // Searchlights, from the far city.
    for (let i = 0; i < 4; i++) {
      const fromX = cx + (i - 1.5) * W * 0.2;
      const angle = -Math.PI / 2 + Math.sin((still ? 0 : t) * (0.16 + i * 0.045) + i * 2.1) * 0.62;
      const reach = H * 1.25;
      const spread = 0.022 + sound.mid * 0.02;
      const beam = g.createLinearGradient(fromX, cy, fromX + Math.cos(angle) * reach, cy + Math.sin(angle) * reach);
      beam.addColorStop(0, rgba(c.cool, 0.05 + sound.mid * 0.22));
      beam.addColorStop(1, rgba(c.cool, 0));
      g.fillStyle = beam;
      g.beginPath();
      g.moveTo(fromX, cy);
      g.lineTo(fromX + Math.cos(angle - spread) * reach, cy + Math.sin(angle - spread) * reach);
      g.lineTo(fromX + Math.cos(angle + spread) * reach, cy + Math.sin(angle + spread) * reach);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';

    // The far city: too distant to come any nearer.
    g.fillStyle = rgba(blend(c.body, fogLit, 0.82));
    for (const slab of this.skyline) g.fillRect(slab.x * W * 1.1 - W * 0.05, cy - slab.h * H, slab.w * W, slab.h * H + 1);

    // The monolith.
    const mw = Math.min(W * 0.13, H * 0.21);
    const mh = H * 0.6;
    const mTop = cy - mh;
    g.fillStyle = rgba(blend(c.body, fogLit, 0.3));
    g.beginPath();
    g.moveTo(cx - mw / 2, cy + 1);
    g.lineTo(cx - mw * 0.4, mTop);
    g.lineTo(cx + mw * 0.4, mTop);
    g.lineTo(cx + mw / 2, cy + 1);
    g.fill();
    // Its panels.
    g.strokeStyle = rgba(c.body, 0.28);
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 1; i < 16; i++) {
      const y = mTop + (mh * i) / 16;
      const half = mix(mw * 0.4, mw / 2, i / 16);
      g.moveTo(cx - half, y);
      g.lineTo(cx + half, y);
    }
    g.stroke();
    // Rays thrown sideways from the seam, on the bass.
    g.globalCompositeOperation = 'lighter';
    const throwOut = W * (0.2 + sound.bass * 0.42);
    for (const dir of [-1, 1]) {
      const ray = g.createLinearGradient(cx, 0, cx + dir * throwOut, 0);
      ray.addColorStop(0, rgba(c.seam, 0));
      ray.addColorStop(Math.min(0.9, (mw * 0.5) / throwOut), rgba(c.seam, 0.05 + sound.bass * 0.24));
      ray.addColorStop(1, rgba(c.seam, 0));
      g.fillStyle = ray;
      g.beginPath();
      g.moveTo(cx + dir * mw * 0.42, mTop + mh * 0.16);
      g.lineTo(cx + dir * throwOut, mTop - mh * 0.1);
      g.lineTo(cx + dir * throwOut, cy + mh * 0.08);
      g.lineTo(cx + dir * mw * 0.48, cy - mh * 0.06);
      g.fill();
    }
    // The seam: the waveform, stood on end.
    const sway = mw * 0.1 * (0.3 + sound.level * 1.4);
    for (const [width, alpha] of [[mw * 0.3, 0.05], [mw * 0.1, 0.12], [5, 0.34], [1.6, 1]] as const) {
      g.strokeStyle = rgba(c.seam, alpha);
      g.lineWidth = width;
      g.beginPath();
      for (let i = 0; i < WAVE; i += 2) {
        const y = mTop + mh * 0.04 + (i / (WAVE - 1)) * mh * 0.96;
        const x = cx + sound.wave[i] * sway;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
    // Above it, a projection the size of a district: rings of light, turning, that swell on the bass
    // and drop out for an instant the way a failing projector does.
    const holoY = mTop + mh * 0.2;
    g.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      if (!still && chance(i, Math.floor(t * 9), 3) < 0.06) continue;
      const energy = sound.bands[8 + i * 20];
      const rx = mw * (0.75 + i * 0.36) * (1 + sound.bass * 0.18);
      const ry = rx * (0.2 + 0.11 * Math.sin((still ? 0 : t) * 0.31 + i * 1.7));
      g.strokeStyle = rgba(i % 2 ? c.neonA : c.neonB, (0.22 + energy * 0.7) * (0.6 + this.exposure * 0.4));
      g.setLineDash([3 + i * 5, 5 + i * 3]);
      g.lineDashOffset = (still ? 0 : t) * (26 + i * 12) * (i % 2 ? 1 : -1);
      g.beginPath();
      g.ellipse(cx, holoY, rx, Math.abs(ry) + 2, Math.sin((still ? 0 : t) * 0.17 + i) * 0.28, 0, Math.PI * 2);
      g.stroke();
    }
    g.setLineDash([]);
    g.globalCompositeOperation = 'source-over';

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
      g.fillStyle = rgba(c.floor, (0.16 + sound.bass * 0.3) * fade);
      g.fillRect(px(-STREET, z), py(FLOOR_Y, z), px(STREET, z) - px(-STREET, z), clamp((focal / z) * 5, 1, 9));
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
    const things: { z: number; tower?: Tower; bridge?: { z: number; y: number }; gate?: { z: number; colour: 1 | 2 | 3 }; mist?: boolean }[] = [];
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

    for (const thing of things) {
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
          bar.addColorStop(0, rgba(neon[colour], (0.1 + level * 0.42) * fade));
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
        g.fillStyle = rgba(blend(c.body, fogLit, fog));
        g.fillRect(left, top, right - left, Math.max(1, bottom - top));
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = rgba(c.window, (1 - fog) * (0.5 + sound.mid * 0.5));
        const dot = clamp((focal / z) * 2, 0.8, 5);
        for (let i = 0; i < 11; i++) g.fillRect(mix(left, right, (i + 0.5) / 11) - dot / 2, bottom - dot * 0.2, dot * 1.6, dot);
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
          const on = 0.05 + energy * 0.3;
          const reach = seeY(zb);
          const fromRow = Math.max(Math.ceil(low / WINDOW_ROW) + 1, Math.floor((EYE - reach) / WINDOW_ROW));
          const toRow = Math.min(Math.floor(high / WINDOW_ROW) - 1, Math.ceil((EYE + reach) / WINDOW_ROW));
          const skip = z0 > 620 ? 2 : 1;
          g.globalCompositeOperation = 'lighter';
          g.strokeStyle = rgba(tower.seed % 5 === 0 ? c.cool : c.window, (0.5 + energy * 0.5) * lightFade);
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
            g.fillStyle = rgba(c.window, (0.45 + energy * 0.5) * lightFade);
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
          for (const [width, alpha] of [[clamp((focal / z) * 11, 2, 26), 0.1], [clamp((focal / z) * 2.2, 0.8, 5), 0.9]] as const) {
            g.strokeStyle = rgba(colour, alpha * (0.3 + energy * 0.7) * fade);
            g.lineWidth = width;
            g.beginPath();
            g.moveTo(x, py(tower.h * (tower.step || 1) * 0.97, z));
            g.lineTo(x, py(FLOOR_Y, z));
            g.stroke();
          }
        }
      }
      // A sign on that face. Some show the spectrum itself, the size of a building.
      if (tower.sign && tower.z + tower.d * tower.sign.from > NEAR + 6) {
        const s = tower.sign;
        const za = tower.z + tower.d * s.from;
        const zb = tower.z + tower.d * s.to;
        const fade = 1 - fogAt(za) * 0.82;
        const colour = neon[s.colour];
        const glow = (0.25 + energy * 0.75) * fade;
        const x = (z: number) => px(inner - tower.side * 1.5, z);
        const quad = (a: number, b: number, lo: number, hi: number) => {
          g.moveTo(x(a), py(hi, a));
          g.lineTo(x(b), py(hi, b));
          g.lineTo(x(b), py(lo, b));
          g.lineTo(x(a), py(lo, a));
          g.closePath();
        };
        g.fillStyle = rgba(colour, 0.1 * glow);
        g.beginPath();
        quad(za - 4, zb + 4, s.low - 5, s.high + 5);
        g.fill();
        g.strokeStyle = rgba(colour, 0.7 * glow);
        g.lineWidth = clamp((focal / za) * 1.2, 0.6, 2.5);
        g.beginPath();
        quad(za, zb, s.low, s.high);
        g.stroke();
        g.fillStyle = rgba(colour, 0.85 * glow);
        g.beginPath();
        if (s.bars) {
          const count = 9;
          for (let i = 0; i < count; i++) {
            const a = mix(za, zb, (i + 0.14) / count);
            const b = mix(za, zb, (i + 0.86) / count);
            const level = sound.bands[Math.min(BANDS - 1, 3 + Math.floor((i / count) * (BANDS - 20)))];
            quad(a, b, s.low + 4, s.low + 4 + (s.high - s.low - 8) * clamp(0.06 + level, 0, 1));
          }
        } else {
          // Made-up marks, not letters: blocks of differing weight, fixed per sign.
          const count = 3 + (tower.seed % 3);
          for (let i = 0; i < count; i++) {
            // A tube that has failed, for a moment.
            if (chance(tower.seed, i, Math.floor(t * 3)) < 0.04 + (1 - energy) * 0.05) continue;
            const a = mix(za, zb, (i + 0.16) / count);
            const b = mix(za, zb, (i + 0.84) / count);
            const cut = chance(tower.seed, i, 5);
            quad(a, b, mix(s.low, s.high, 0.16 + (cut < 0.3 ? 0.3 : 0)), mix(s.low, s.high, 0.84 - (cut > 0.7 ? 0.3 : 0)));
          }
        }
        g.fill();
        if (energy > watchedEnergy && za < 900 && za > 60) {
          watchedEnergy = energy;
          const left = Math.min(x(za), x(zb));
          const top = Math.min(py(s.high, za), py(s.high, zb));
          watched = { x: left, y: top, w: Math.abs(x(zb) - x(za)), h: Math.max(py(s.low, za), py(s.low, zb)) - top };
        }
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

    // Craft in the air lanes: pale coming towards, red going away, each dragging its light.
    g.globalCompositeOperation = 'lighter';
    for (const f of this.flyers) {
      f.z -= (f.v > 0 ? this.speed + f.v : (this.speed + f.v) * 0.35) * dt * (still ? 0.3 : 1);
      if (f.z < NEAR || f.z > FAR) {
        f.z = f.v > 0 ? FAR * (0.6 + this.r() * 0.4) : 60 + this.r() * 300;
        f.x = (this.r() - 0.5) * STREET * 1.5;
        f.y = EYE - 70 + this.r() * 240;
      }
      const fade = 1 - fogAt(f.z) * 0.8;
      const colour = f.v > 0 ? c.cool : c.beacon;
      const x = px(f.x, f.z);
      const y = py(f.y, f.z);
      const tail = Math.max(NEAR, f.z + (f.v > 0 ? 70 : -30) * (0.5 + this.speed / 160));
      const size = clamp((focal / f.z) * 2.4, 1, 9);
      g.strokeStyle = rgba(colour, 0.5 * fade);
      g.lineWidth = size * 0.7;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(px(f.x, tail), py(f.y, tail));
      g.stroke();
      g.fillStyle = rgba(colour, fade);
      g.fillRect(x - size / 2, y - size / 2, size, size);
      // The wide, flat flare a lens makes of a point of light.
      g.fillStyle = rgba(colour, 0.2 * fade);
      g.fillRect(x - size * 7, y - 0.6, size * 14, 1.2);
    }

    // Rain, or in the haze, dust. It falls past the camera, so it also streams outwards from the middle.
    const fall = still ? 0 : 0.55 + sound.high * 1.5;
    g.strokeStyle = rgba(c.rain, 0.12 + wet * 0.26);
    g.fillStyle = rgba(c.rain, 0.3);
    g.lineWidth = 1;
    g.beginPath();
    for (const drop of this.rain) {
      const depth = 0.3 + drop.z * 0.7;
      const vx = mix(-0.02, -0.07, wet) * depth * fall + (drop.x - 0.5) * this.speed * 0.0016 * depth;
      const vy = mix(0.012, 1.25, wet) * depth * fall + (drop.y - 0.57) * this.speed * 0.0016 * depth;
      drop.x += vx * dt;
      drop.y += vy * dt;
      if (drop.y > 1.02 || drop.x < -0.03 || drop.x > 1.03 || drop.y < -0.03) {
        drop.x = this.r();
        drop.y = wet > 0.5 ? -0.02 : this.r();
      }
      const x = drop.x * W;
      const y = drop.y * H;
      if (wet > 0.3) {
        g.moveTo(x, y);
        g.lineTo(x + vx * W * 0.04, y + vy * H * (0.022 + drop.z * 0.03));
      } else {
        g.rect(x, y, 0.8 + drop.z * 1.6, 0.8 + drop.z * 1.6);
      }
    }
    if (wet > 0.3) g.stroke();
    else g.fill();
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
