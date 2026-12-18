// The woman on the largest screens.
//
// She is a picture the owner supplied, made by an image generator: nobody's
// likeness. It was cut out of its room, cropped to head and shoulders, and
// made to belong here by `tools/visualizer-face/make.py`, which is run by
// hand: hair turned blue with lit ends and two bright fibres through it, skin
// lit cold from one side and pink from the other, ink on the throat, neck,
// chin and a cheekbone, metal through the septum, a nostril, a brow, the
// bridge of the nose and the lip, light traces under one cheek, a ring in
// each iris. The same script made her other states from the one picture:
// eyes shut, a wink, a glance to either side.
//
// What is here is the part that happens in the browser: the five pictures
// are fetched when the visualizer opens, set in front of a made-up city or
// left standing on their own as a projection, and then `finishScreen` does
// what a wall of lamps would do to them: bloom, grain, the grid of the lamps,
// the joins between panels, one panel that is failing.

export const POSTER = { w: 420, h: 678 };
export interface FaceInk { a: string; b: string; c: string }
type G = CanvasRenderingContext2D;
type Caption = ((g: G, w: number, h: number) => void) | null;

const W = POSTER.w;
const H = POSTER.h;
const cx = W / 2;

type State = 'open' | 'shut' | 'wink' | 'left' | 'right';
const STATES: State[] = ['open', 'shut', 'wink', 'left', 'right'];
const photos: Partial<Record<State, HTMLImageElement>> = {};
let asked = false;
let loaded = 0;

/** Starts fetching her pictures. Safe to call again: it only asks once. */
export function loadFace(): void {
  if (asked || typeof Image === 'undefined') return;
  asked = true;
  for (const state of STATES) {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => { photos[state] = image; loaded++; };
    image.src = `/visualizer/her-${state}.webp`;
  }
}
/** True once every picture of her has arrived. Until then the screens show the city and no one. */
export const faceReady = (): boolean => loaded === STATES.length;

/** How she holds herself in one frame. */
interface Pose {
  state: State;
  /** Head on one side, in radians. */
  tilt: number;
  /** The picture tears. */
  torn?: boolean;
  /** She is not in the picture: she has stepped out of it. */
  away?: boolean;
}

/**
 * The frames. 0 looking at you, 1 and 4 a glance to either side of the
 * picture, 2 the screen tears, 3 a blink, 5 head on one side, 6 a wink, 7 the
 * empty screen she leaves behind when she is standing in front of it.
 */
const POSES: Pose[] = [
  { state: 'open', tilt: 0 },
  { state: 'left', tilt: 0 },
  { state: 'open', tilt: 0, torn: true },
  { state: 'shut', tilt: 0 },
  { state: 'right', tilt: 0 },
  { state: 'open', tilt: 0.075 },
  { state: 'wink', tilt: -0.05 },
  { state: 'open', tilt: 0, away: true },
];
export type FaceFrame = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const AWAY: FaceFrame = 7;
/** Where her eyes are in the picture, for anything that crops to them. */
export const EYES = { x: 188, y: 346 };

function drawPortrait(g: G, ink: FaceInk, pose: Pose, caption: Caption, bare: boolean): void {
  const CYAN = 'rgb(110,230,255)';
  // The city behind her, out of focus. Not when she is a projection: then there is only her.
  if (!bare) {
    const back = g.createLinearGradient(0, 0, 0, H);
    back.addColorStop(0, 'rgb(6,10,34)');
    back.addColorStop(0.6, 'rgb(12,8,30)');
    back.addColorStop(1, 'rgb(2,3,10)');
    g.fillStyle = back;
    g.fillRect(0, 0, W, H);
    const lights: [number, number, number, string][] = [[40, 90, 30, ink.a], [372, 150, 38, CYAN], [70, 300, 22, ink.b], [392, 360, 26, ink.a], [22, 470, 34, CYAN], [350, 40, 20, ink.c], [120, 40, 16, CYAN], [400, 520, 30, ink.b]];
    for (const [x, y, r, colour] of lights) {
      g.globalAlpha = 0.26; g.fillStyle = colour; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 0.3; g.strokeStyle = colour; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r - 1, 0, Math.PI * 2); g.stroke();
    }
    g.globalAlpha = 0.12;
    for (const [x, colour] of [[96, CYAN], [318, ink.a], [26, ink.a], [388, CYAN]] as [number, string][]) { g.fillStyle = colour; g.fillRect(x, 0, 7, H); }
    g.globalAlpha = 1;
    const halo = g.createRadialGradient(cx, 300, 0, cx, 300, 320);
    halo.addColorStop(0, 'rgba(40,110,255,0.36)');
    halo.addColorStop(1, 'rgba(40,110,255,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, W, H);
  }
  const photo = photos[pose.state];
  if (photo && !pose.away) {
    // She tilts from the base of the neck. Drawn a touch large, so a tilt never shows her edges.
    g.save();
    g.translate(cx, H * 0.9);
    g.rotate(pose.tilt);
    const grow = 1 + Math.abs(pose.tilt) * 1.1;
    g.drawImage(photo, (-W / 2) * grow, -H * 0.9 * grow, W * grow, H * grow);
    g.restore();
  }
  if (caption) caption(g, W, H);
}

// What the screen does to the picture: bloom, grain, the grid of its lamps, the joins between
// its panels, one panel that is failing, and on one frame a tear.
function finishScreen(g: G, canvas: HTMLCanvasElement, torn: boolean, seed: number): void {
  const small = document.createElement('canvas');
  small.width = W / 6; small.height = H / 6;
  (small.getContext('2d') as G).drawImage(canvas, 0, 0, small.width, small.height);
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.1;
  g.drawImage(small, 0, 0, W, H);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  if (torn) {
    const copy = document.createElement('canvas');
    copy.width = canvas.width; copy.height = canvas.height;
    (copy.getContext('2d') as G).drawImage(canvas, 0, 0);
    for (const [y, tall, shift] of [[196, 20, 22], [318, 11, -30], [402, 30, 12], [520, 8, 40]]) g.drawImage(copy, 0, y, W, tall, shift, y, W, tall);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.28;
    g.drawImage(copy, 7, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(120,236,255,0.5)';
    g.fillRect(0, 329, W, 2);
  }
  const data = g.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  let n = 12345 + seed * 977;
  for (let i = 0; i < px.length; i += 4) {
    n = (n * 1664525 + 1013904223) >>> 0;
    const d = ((n >>> 24) - 128) * 0.085;
    px[i] += d; px[i + 1] += d; px[i + 2] += d;
  }
  g.putImageData(data, 0, 0);
  g.fillStyle = 'rgba(0,0,8,0.16)';
  for (let y = 0; y < H; y += 3) g.fillRect(0, y, W, 1);
  g.fillStyle = 'rgba(0,0,8,0.09)';
  for (let x = 0; x < W; x += 3) g.fillRect(x, 0, 1, H);
  g.fillStyle = 'rgba(0,0,0,0.34)';
  for (let x = 140; x < W; x += 140) g.fillRect(x, 0, 1, H);
  for (let y = 113; y < H; y += 113) g.fillRect(0, y, W, 1);
  // One panel is on its way out: dimmer than its neighbours, and on the torn frame, off.
  g.fillStyle = torn ? 'rgba(0,0,6,0.9)' : 'rgba(0,4,30,0.26)';
  g.fillRect(280, 452, 140, 113);
}


// What makes a picture of her into light standing in the air: a cold tint, fine dark lines you
// can see through, and nothing at all below the chest.
function finishProjection(g: G, w: number, h: number, fadeFrom: number): void {
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(70,170,255,0.2)';
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = 'rgba(0,0,0,0.34)';
  for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.3);
  const fade = g.createLinearGradient(0, fadeFrom, 0, h);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = fade;
  g.fillRect(0, fadeFrom, w, h - fadeFrom);
  g.globalCompositeOperation = 'source-over';
}


const blank = (w: number, h: number, read = false): [HTMLCanvasElement, G] => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d', read ? { willReadFrequently: true } : undefined) as G];
};

/** One frame of her as a screen shows it. `caption` writes the line along the bottom. */
export function portrait(ink: FaceInk, frame: FaceFrame, caption: Caption): HTMLCanvasElement {
  const [canvas, g] = blank(W, H, true);
  drawPortrait(g, ink, POSES[frame], caption, false);
  finishScreen(g, canvas, !!POSES[frame].torn, frame);
  return canvas;
}

/** The same frame as light standing in the air: no city behind her, see-through, soft at every edge but the top. */
export function projection(ink: FaceInk, frame: FaceFrame): HTMLCanvasElement {
  const [canvas, g] = blank(W, H);
  drawPortrait(g, ink, POSES[frame], null, true);
  finishProjection(g, W, H, 470);
  // Her hair runs off both sides of the picture. Fade them, or she has straight edges.
  g.globalCompositeOperation = 'destination-out';
  for (const side of [0, 1]) {
    const fade = g.createLinearGradient(side ? W : 0, 0, side ? W - 54 : 54, 0);
    fade.addColorStop(0, 'rgba(0,0,0,1)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = fade;
    g.fillRect(side ? W - 54 : 0, 0, 54, H);
  }
  g.globalCompositeOperation = 'source-over';
  return canvas;
}

/**
 * What each screen has her doing. No two next to each other are the same.
 *   0  she has stepped out of it and stands in front, looking up and down the street
 *   1  the screen is close on her eyes, and they follow the traffic
 *   2  she leans out of it towards you and goes back in, with a wink on the way
 *   3  the screen is failing: she tilts her head, and the picture tears
 */
export type Act = 0 | 1 | 2 | 3;

/**
 * Which frame a screen shows at time `t`. A blink lasts as long as a blink
 * does, and so does a wink. `phase` puts each screen out of step with the
 * others, and `toward` is which side of the picture the street is on, so
 * that when she looks away it is at the traffic.
 */
export function faceFrame(t: number, phase: number, act: Act = 3, toward: -1 | 0 | 1 = 0): FaceFrame {
  const u = (t + phase * 2.7) % 12;
  const blink = (u > 2 && u < 2.13) || (u > 7.4 && u < 7.53) || (u > 7.75 && u < 7.86);
  if (act === 3) {
    if ((u > 1.2 && u < 1.3) || (u > 5 && u < 5.16) || (u > 9.6 && u < 9.7)) return 2;
    if (blink) return 3;
    return u % 6 < 3.2 ? 0 : 5;
  }
  if (blink) return 3;
  if (act === 2) return (u > 4.2 && u < 4.75) || (u > 10 && u < 10.5) ? 6 : u > 3.4 && u < 6 ? 5 : 0;
  if (u > 3.4 && u < 6.2) return toward < 0 ? 1 : 4;
  if (u > 8.8 && u < 9.9) return toward < 0 ? 4 : 1;
  return 0;
}
