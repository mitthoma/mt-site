// What every song's piece is drawn with: the site's colours, a little 3D,
// and a reader for the song's own loudness (songs.ts).

import { RATE, SONGS, type SongData } from './songs';

/** The site's tokens, from globals.css. */
export const INK = {
  bg: '#050506',
  line: '#1b1b20',
  line2: '#2a2a31',
  line3: '#4a4a53',
  text: '#ececee',
  muted: '#8f939b',
  amber: '#ffd166',
  mint: '#7cf5b8',
} as const;

export type Rgb = [number, number, number];
export const RGB = {
  text: [236, 236, 238] as Rgb,
  muted: [143, 147, 155] as Rgb,
  line3: [74, 74, 83] as Rgb,
  amber: [255, 209, 102] as Rgb,
  mint: [124, 245, 184] as Rgb,
};

export const rgba = (c: Rgb, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
export const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const smooth = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** The same numbers every time for the same seed, so a piece looks the same on every visit. */
export function random(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export type V3 = [number, number, number];

/** Turns a point about the vertical axis, then tips it toward the viewer. */
export function turn([x, y, z]: V3, yaw: number, pitch: number): V3 {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const x1 = x * c + z * s;
  const z1 = -x * s + z * c;
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
}

export interface OnScreen {
  x: number;
  y: number;
  /** How much nearer than the middle it is drawn: above 1 is near, below 1 is far. */
  k: number;
  /** Depth, -1 far to 1 near, roughly. */
  z: number;
}

/** Perspective, the same way the hero cube does it. `unit` is pixels per unit at the middle depth. */
export function place(p: V3, cx: number, cy: number, unit: number, camera = 6): OnScreen {
  const k = camera / (camera - p[2]);
  return { x: cx + p[0] * unit * k, y: cy - p[1] * unit * k, k, z: p[2] };
}

/** One song's loudness, read at any time. */
export class Song {
  readonly duration: number;
  readonly sections: number[];
  private bands: Record<'low' | 'mid' | 'high', Uint8Array>;

  constructor(data: SongData) {
    this.duration = data.duration;
    this.sections = data.sections;
    const decode = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    this.bands = { low: decode(data.low), mid: decode(data.mid), high: decode(data.high) };
  }

  static for(title: string): Song | null {
    const data = SONGS[title];
    return data ? new Song(data) : null;
  }

  level(band: 'low' | 'mid' | 'high', at: number): number {
    const a = this.bands[band];
    const f = clamp(at * RATE, 0, a.length - 1);
    const i = Math.floor(f);
    const j = Math.min(a.length - 1, i + 1);
    return (a[i] + (a[j] - a[i]) * (f - i)) / 255;
  }
}

/** Everything a piece is told each frame. */
export interface Moment {
  W: number;
  H: number;
  /** Seconds since the visualizer opened. Stands still with reduced motion. */
  t: number;
  dt: number;
  still: boolean;
  /** Seconds into the song. */
  at: number;
  /** How far through the song, 0 to 1. */
  progress: number;
  /** The song's own loudness here, 0 to 1, smoothed over half a second. */
  low: number;
  mid: number;
  high: number;
  /** How sharply the middle rose over the last half second: the start of a phrase or a hit. 0 to 1. */
  rise: number;
  playing: boolean;
  /** The whole song's loudness, for a piece that looks ahead or behind. Null for a song with no data. */
  song: Song | null;
}

export interface Piece {
  /** The frame's accent colour for this song. */
  accent: string;
  draw(g: CanvasRenderingContext2D, m: Moment): void;
}

/** Reads a moment for a song at a time. Without data for the song, it breathes on its own. */
export function moment(song: Song | null, at: number, playing: boolean, W: number, H: number, t: number, dt: number, still: boolean): Moment {
  if (!song) {
    const v = 0.4 + 0.15 * Math.sin(t * 0.4);
    return { W, H, t, dt, still, at, progress: 0, low: v, mid: v, high: v * 0.6, rise: 0, playing, song };
  }
  const mid = song.level('mid', at);
  return {
    W, H, t, dt, still, at, playing, song,
    progress: clamp(at / song.duration),
    low: song.level('low', at),
    mid,
    high: song.level('high', at),
    rise: playing ? clamp((mid - song.level('mid', at - 0.5)) * 2.5) : 0,
  };
}

/** The site's field of fine cross marks, drawn once per size and reused. */
const fields = new Map<string, HTMLCanvasElement>();
export function crossField(g: CanvasRenderingContext2D, W: number, H: number, step: number, alpha: number): void {
  const key = `${Math.round(W)}x${Math.round(H)}x${step}`;
  let c = fields.get(key);
  if (!c) {
    if (fields.size > 6) fields.clear();
    c = document.createElement('canvas');
    c.width = Math.ceil(W);
    c.height = Math.ceil(H);
    const f = c.getContext('2d');
    if (!f) return;
    f.strokeStyle = rgba(RGB.text, 1);
    f.lineWidth = 1;
    f.beginPath();
    const ox = ((W / 2) % step) - step / 2;
    const oy = ((H / 2) % step) - step / 2;
    for (let x = ox; x < W + step; x += step) {
      for (let y = oy; y < H + step; y += step) {
        const px = Math.round(x) + 0.5, py = Math.round(y) + 0.5;
        f.moveTo(px - 2.5, py); f.lineTo(px + 2.5, py);
        f.moveTo(px, py - 2.5); f.lineTo(px, py + 2.5);
      }
    }
    f.stroke();
    fields.set(key, c);
  }
  g.save();
  g.globalAlpha = alpha;
  g.drawImage(c, 0, 0, W, H);
  g.restore();
}

let monoFamily = '';
/** The site's monospace font, as a canvas font family. */
export function mono(): string {
  if (!monoFamily) {
    monoFamily = getComputedStyle(document.documentElement).getPropertyValue('--mono').trim() || 'ui-monospace, monospace';
  }
  return monoFamily;
}
