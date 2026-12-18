// The adverts on the buildings: small pictures drawn once, in neon, and then
// pasted onto the towers as the camera flies past.
//
// Everything here is made up. The "writing" is marks from an invented
// alphabet, not characters of any real one, and there is no brand, logo or
// real person in any picture. Each advert has four frames, so signs blink,
// scroll and move the way a street of them does.

import { SHOTS, faceReady, loadFace, plate, type State } from './portrait';

export const FRAMES = 4;
export const TALL = { w: 84, h: 208 };
export const WIDE = { w: 224, h: 112 };

export interface Advert {
  frames: HTMLCanvasElement[];
  /** Which of the three neon colours it mostly is: used for the glow it casts. */
  colour: 1 | 2 | 3;
}
export interface Adverts {
  tall: Advert[];
  wide: Advert[];
  /** Her eyes, for the long boards on the walls (see portrait.ts). Lit and empty until she has loaded. */
  banner: (state: State) => HTMLCanvasElement;
  /**
   * What lies over every one of her screens whatever it is showing: the grid
   * of its lamps, the joins between its panels, one panel that is failing,
   * and the line of writing along the bottom. Clear everywhere else.
   */
  glass: HTMLCanvasElement;
}

type Ink = { a: string; b: string; c: string; white: string; panel: string };
type Draw = (g: CanvasRenderingContext2D, w: number, h: number, ink: Ink, frame: number) => void;

function roll(a: number, b: number): number {
  let h = (a * 374761393 + b * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** One mark of the invented alphabet, in a box of side `s`. The same seed always gives the same mark. */
function mark(g: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number): void {
  const strokes: [number, number, number, number][] = [
    [0, 0, 1, 0], [0, 0.5, 1, 0.5], [0, 1, 1, 1], [0, 0, 0, 1], [1, 0, 1, 1], [0.5, 0, 0.5, 1],
    [0, 0, 0.5, 0.5], [1, 0, 0.5, 0.5], [0, 1, 0.5, 0.5], [0.5, 0.5, 1, 1], [0.25, 0.25, 0.75, 0.25], [0.25, 0.75, 0.75, 0.75],
  ];
  g.lineWidth = Math.max(1.5, s * 0.13);
  g.lineCap = 'square';
  g.beginPath();
  let drawn = 0;
  for (let i = 0; i < strokes.length; i++) {
    if (roll(seed, i) > 0.36 && !(drawn < 2 && i > 8)) continue;
    const [x1, y1, x2, y2] = strokes[i];
    g.moveTo(x + x1 * s, y + y1 * s);
    g.lineTo(x + x2 * s, y + y2 * s);
    drawn++;
  }
  g.stroke();
  if (roll(seed, 99) < 0.3) g.fillRect(x + s * 0.82, y - s * 0.12, s * 0.16, s * 0.16);
}

const glow = (g: CanvasRenderingContext2D, colour: string, blur = 9) => {
  g.strokeStyle = g.fillStyle = colour;
  g.shadowColor = colour;
  g.shadowBlur = blur;
};

/** A column of marks under a small picture drawn by `top`. */
const column = (colour: 'a' | 'b' | 'c', seed: number, top?: (g: CanvasRenderingContext2D, w: number, ink: Ink, frame: number) => number): Draw => (g, w, h, ink, frame) => {
  const from = top ? top(g, w, ink, frame) : 14;
  const count = top ? 3 : 5;
  const s = Math.min(w * 0.56, (h - from - 12) / count - 10);
  for (let i = 0; i < count; i++) {
    glow(g, i === frame && !top ? ink.white : ink[colour]);
    g.globalAlpha = i === (frame + 2) % 5 && !top ? 0.25 : 1;
    mark(g, (w - s) / 2, from + i * (s + 10), s, seed + i);
  }
  g.globalAlpha = 1;
};

const TALL_DRAW: { draw: Draw; colour: 1 | 2 | 3 }[] = [
  { colour: 1, draw: column('a', 11) },
  { colour: 2, draw: column('b', 47) },
  { colour: 3, draw: column('c', 83) },
  // Arrows running down the sign.
  { colour: 3, draw: (g, w, h, ink, frame) => {
    for (let i = 0; i < 6; i++) {
      glow(g, i % FRAMES === frame ? ink.white : ink.c);
      g.globalAlpha = i % FRAMES === frame ? 1 : 0.55;
      g.lineWidth = 5;
      g.beginPath();
      const y = 16 + i * ((h - 40) / 6);
      g.moveTo(w * 0.2, y); g.lineTo(w * 0.5, y + 16); g.lineTo(w * 0.8, y);
      g.stroke();
    }
    g.globalAlpha = 1;
  } },
  // A cat that blinks.
  { colour: 1, draw: column('a', 131, (g, w, ink, frame) => {
    glow(g, ink.a);
    g.lineWidth = 3;
    g.beginPath();
    g.arc(w / 2, 44, 22, 0, Math.PI * 2);
    g.moveTo(w / 2 - 20, 32); g.lineTo(w / 2 - 17, 10); g.lineTo(w / 2 - 5, 24);
    g.moveTo(w / 2 + 20, 32); g.lineTo(w / 2 + 17, 10); g.lineTo(w / 2 + 5, 24);
    g.stroke();
    glow(g, ink.white, 6);
    if (frame === 3) { g.fillRect(w / 2 - 12, 42, 8, 2); g.fillRect(w / 2 + 4, 42, 8, 2); }
    else { g.fillRect(w / 2 - 11, 38, 5, 8); g.fillRect(w / 2 + 6, 38, 5, 8); }
    return 82;
  }) },
  // A bowl, steaming.
  { colour: 3, draw: column('c', 173, (g, w, ink, frame) => {
    glow(g, ink.c);
    g.lineWidth = 3.5;
    g.beginPath();
    g.arc(w / 2, 46, 24, 0, Math.PI);
    g.closePath();
    g.stroke();
    glow(g, ink.white, 5);
    g.lineWidth = 2;
    g.beginPath();
    for (let i = -1; i <= 1; i++) {
      for (let y = 0; y < 26; y += 2) {
        const x = w / 2 + i * 12 + Math.sin((y + frame * 5 + i * 3) * 0.5) * 3;
        if (y === 0) g.moveTo(x, 38 - y); else g.lineTo(x, 38 - y);
      }
    }
    g.stroke();
    return 84;
  }) },
  // Stripes that climb, like a sign outside an arcade.
  { colour: 2, draw: (g, w, h, ink, frame) => {
    g.save();
    g.beginPath(); g.rect(8, 8, w - 16, h - 16); g.clip();
    for (let i = -4; i < 14; i++) {
      glow(g, i % 2 ? ink.b : ink.a, 5);
      g.beginPath();
      const y = i * 26 - frame * 6.5;
      g.moveTo(0, y + 40); g.lineTo(w, y); g.lineTo(w, y + 12); g.lineTo(0, y + 52);
      g.fill();
    }
    g.restore();
  } },
  // Somebody, on a screen with a fault.
  { colour: 2, draw: (g, w, h, ink, frame) => {
    for (const [dx, colour] of [[frame === 2 ? 5 : 2, ink.a], [frame === 2 ? -4 : -1, ink.b], [0, ink.white]] as const) {
      glow(g, colour, 4);
      g.globalAlpha = colour === ink.white ? 0.9 : 0.6;
      g.beginPath();
      g.arc(w / 2 + dx, h * 0.32, w * 0.2, 0, Math.PI * 2);
      g.moveTo(w * 0.12 + dx, h * 0.78);
      g.quadraticCurveTo(w / 2 + dx, h * 0.36, w * 0.88 + dx, h * 0.78);
      g.fill();
    }
    g.globalAlpha = 1;
    g.shadowBlur = 0;
    g.fillStyle = ink.panel;
    for (let y = 10 + frame; y < h - 10; y += 5) g.fillRect(6, y, w - 12, 1.6);
    glow(g, ink.b);
    mark(g, w * 0.34, h * 0.83, w * 0.3, 7 + frame);
  } },
];

const WIDE_DRAW: { draw: Draw; colour: 1 | 2 | 3 }[] = [
  // A sun going down over water.
  { colour: 3, draw: (g, w, h, ink, frame) => {
    glow(g, ink.c, 12);
    g.beginPath();
    g.arc(w / 2, h * 0.58, h * 0.36, Math.PI, 0);
    g.fill();
    g.shadowBlur = 0;
    g.fillStyle = ink.panel;
    for (let i = 0; i < 4; i++) g.fillRect(w * 0.2, h * (0.32 + i * 0.075), w * 0.6, 2 + i);
    glow(g, ink.b, 6);
    g.lineWidth = 2.5;
    for (let row = 0; row < 3; row++) {
      g.beginPath();
      for (let x = 10; x <= w - 10; x += 4) {
        const y = h * (0.68 + row * 0.1) + Math.sin(x * 0.11 + frame * 1.5 + row) * 3;
        if (x === 10) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
  } },
  // An eye that blinks.
  { colour: 2, draw: (g, w, h, ink, frame) => {
    const open = frame === 3 ? 0.12 : 1;
    glow(g, ink.b);
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(w * 0.14, h / 2);
    g.quadraticCurveTo(w / 2, h / 2 - h * 0.44 * open, w * 0.86, h / 2);
    g.quadraticCurveTo(w / 2, h / 2 + h * 0.44 * open, w * 0.14, h / 2);
    g.stroke();
    if (open === 1) {
      glow(g, ink.a, 14);
      g.beginPath(); g.arc(w / 2 + (frame - 1) * 7, h / 2, h * 0.2, 0, Math.PI * 2); g.fill();
      glow(g, ink.white, 4);
      g.beginPath(); g.arc(w / 2 + (frame - 1) * 7, h / 2, h * 0.07, 0, Math.PI * 2); g.fill();
    }
  } },
  // A fish crossing the board.
  { colour: 1, draw: (g, w, h, ink, frame) => {
    const x = w * (0.26 + frame * 0.14);
    const flick = frame % 2 ? 9 : -9;
    glow(g, ink.a, 12);
    g.beginPath();
    g.ellipse(x, h / 2, w * 0.15, h * 0.17, 0, 0, Math.PI * 2);
    g.moveTo(x - w * 0.13, h / 2); g.lineTo(x - w * 0.25, h / 2 - 18 + flick * 0.4); g.lineTo(x - w * 0.25, h / 2 + 18 + flick * 0.4);
    g.fill();
    glow(g, ink.white, 4);
    g.fillRect(x + w * 0.08, h / 2 - 7, 4, 4);
    glow(g, ink.b, 5);
    g.lineWidth = 2;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(w * (0.1 + i * 0.2) + frame * 4, h * 0.86, 9, Math.PI, 0); g.stroke(); }
  } },
  // A line of writing, moving along.
  { colour: 2, draw: (g, w, h, ink, frame) => {
    const s = h * 0.42;
    for (let i = -1; i < 6; i++) {
      glow(g, i % 3 === 0 ? ink.white : ink.b);
      mark(g, 14 + i * (s + 14) - frame * ((s + 14) / FRAMES), (h - s) / 2, s, 300 + ((i + 60) % 5));
    }
  } },
  // An umbrella in the rain.
  { colour: 1, draw: (g, w, h, ink, frame) => {
    glow(g, ink.a, 10);
    g.beginPath(); g.arc(w * 0.3, h * 0.56, h * 0.34, Math.PI, 0); g.fill();
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(w * 0.3, h * 0.56); g.lineTo(w * 0.3, h * 0.84); g.arc(w * 0.3 + 7, h * 0.84, 7, Math.PI, 0, true); g.stroke();
    glow(g, ink.b, 4);
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const x = w * 0.5 + roll(i, 1) * w * 0.44;
      const y = ((roll(i, 2) * h + frame * 16) % (h - 24)) + 8;
      g.moveTo(x, y); g.lineTo(x - 4, y + 11);
    }
    g.stroke();
  } },
  // Blocks of colour. One changes.
  { colour: 3, draw: (g, w, h, ink, frame) => {
    const cells: [number, number, number, number, string][] = [
      [0.04, 0.08, 0.3, 0.5, ink.a], [0.36, 0.08, 0.2, 0.26, ink.white], [0.58, 0.08, 0.38, 0.5, ink.b],
      [0.04, 0.64, 0.52, 0.28, ink.c], [0.36, 0.4, 0.2, 0.18, ink.c], [0.58, 0.64, 0.38, 0.28, ink.a],
    ];
    cells.forEach(([x, y, cw, ch, colour], i) => {
      glow(g, colour, 6);
      g.globalAlpha = i === frame ? 1 : 0.42 + roll(i, 4) * 0.3;
      g.fillRect(x * w, y * h, cw * w, ch * h);
    });
    g.globalAlpha = 1;
  } },
  // A mountain under a moon.
  { colour: 1, draw: (g, w, h, ink, frame) => {
    glow(g, ink.white, 14);
    g.beginPath(); g.arc(w * 0.72, h * 0.3, h * 0.13, 0, Math.PI * 2); g.fill();
    glow(g, ink.a, 8);
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(w * 0.06, h * 0.86); g.lineTo(w * 0.38, h * 0.24); g.lineTo(w * 0.46, h * 0.36); g.lineTo(w * 0.52, h * 0.3); g.lineTo(w * 0.94, h * 0.86);
    g.stroke();
    glow(g, ink.b, 4);
    for (let i = 0; i < 9; i++) if ((i + frame) % 3) g.fillRect(w * 0.1 + i * w * 0.09, h * 0.9, w * 0.05, 2.5);
  } },
];

function render(list: { draw: Draw; colour: 1 | 2 | 3 }[], size: { w: number; h: number }, ink: Ink): Advert[] {
  return list.map(({ draw, colour }) => ({
    colour,
    frames: Array.from({ length: FRAMES }, (_, frame) => {
      const canvas = document.createElement('canvas');
      canvas.width = size.w;
      canvas.height = size.h;
      const g = canvas.getContext('2d') as CanvasRenderingContext2D;
      g.fillStyle = ink.panel;
      g.fillRect(0, 0, size.w, size.h);
      g.save();
      draw(g, size.w, size.h, ink, frame);
      g.restore();
      // The frame of the sign itself.
      g.shadowBlur = 0;
      g.globalAlpha = 0.9;
      g.strokeStyle = ink[colour === 1 ? 'a' : colour === 2 ? 'b' : 'c'];
      g.lineWidth = 2.5;
      g.strokeRect(2, 2, size.w - 4, size.h - 4);
      return canvas;
    }),
  }));
}

/** Draws every advert in the three colours given. About sixty small pictures, made once per look. */
export function makeAdverts(a: string, b: string, c: string, panel: string): Adverts {
  const ink: Ink = { a, b, c, white: 'rgb(255,250,240)', panel };
  loadFace();
  // The boards along the walls: her eyes, with the picture's own lines over them.
  const boards = new Map<State, HTMLCanvasElement>();
  let boardsAreHer = false;
  const banner = (state: State) => {
    const source = plate(state);
    let canvas = boards.get(state);
    // Made again once she has loaded: before that there was only the backdrop to crop.
    if (!canvas || (!boardsAreHer && faceReady())) {
      if (faceReady() && !boardsAreHer) { boards.clear(); boardsAreHer = true; }
      canvas = document.createElement('canvas');
      canvas.width = WIDE.w;
      canvas.height = WIDE.h;
      const g = canvas.getContext('2d') as CanvasRenderingContext2D;
      const shot = SHOTS.eyes;
      const tall = (shot.w * WIDE.h) / WIDE.w;
      g.drawImage(source, shot.x - shot.w / 2, shot.y - tall / 2, shot.w, tall, 0, 0, WIDE.w, WIDE.h);
      g.fillStyle = 'rgba(0,0,8,0.2)';
      for (let y = 0; y < WIDE.h; y += 3) g.fillRect(0, y, WIDE.w, 1);
      g.strokeStyle = 'rgb(56,134,255)';
      g.lineWidth = 3;
      g.strokeRect(1.5, 1.5, WIDE.w - 3, WIDE.h - 3);
      boards.set(state, canvas);
    }
    return canvas;
  };
  // What lies over her screens.
  const glass = document.createElement('canvas');
  glass.width = 420;
  glass.height = 678;
  {
    const g = glass.getContext('2d') as CanvasRenderingContext2D;
    const w = glass.width;
    const h = glass.height;
    g.fillStyle = 'rgba(0,0,8,0.2)';
    for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
    g.fillStyle = 'rgba(0,0,8,0.1)';
    for (let x = 0; x < w; x += 3) g.fillRect(x, 0, 1, h);
    g.fillStyle = 'rgba(0,0,0,0.4)';
    for (let x = 140; x < w; x += 140) g.fillRect(x, 0, 1, h);
    for (let y = 113; y < h; y += 113) g.fillRect(0, y, w, 1);
    // One panel is on its way out.
    g.fillStyle = 'rgba(0,4,30,0.3)';
    g.fillRect(280, 452, 140, 113);
    // Along the bottom: a name in the street's alphabet, a rule, and a lamp that says it is live.
    const fade = g.createLinearGradient(0, h - 74, 0, h);
    fade.addColorStop(0, 'rgba(2,3,12,0)');
    fade.addColorStop(0.45, 'rgba(2,3,12,0.92)');
    g.fillStyle = fade;
    g.fillRect(0, h - 74, w, 74);
    glow(g, b, 9);
    for (let i = 0; i < 5; i++) mark(g, 22 + i * 33, h - 38, 21, 500 + i);
    g.fillRect(212, h - 22, 184, 3);
    for (let i = 0; i < 9; i++) mark(g, 214 + i * 13, h - 38, 8, 700 + i);
    g.shadowBlur = 0;
    g.fillStyle = a;
    g.beginPath();
    g.arc(w - 22, 22, 5, 0, Math.PI * 2);
    g.fill();
  }
  return { tall: render(TALL_DRAW, TALL, ink), wide: render(WIDE_DRAW, WIDE, ink), banner, glass };
}
