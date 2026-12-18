// The woman on the largest screens.
//
// She is a picture the owner supplied, made by an image generator: nobody's
// likeness. It was cut out of its room, cropped to head and shoulders, given
// a new cut of hair and made to belong here by
// `tools/visualizer-face/make.py`, which is run by hand. See that file for
// what was done to her.
//
// She is never shown whole. Every screen and every projection is a piece of
// her, close: an eye, both eyes, her mouth, the ring in her nose, the ink on
// her throat. `SHOTS` is the list of pieces. The scene decides which screen
// shows which, and cuts between them.
//
// Two files are fetched when the visualizer opens: the picture, and a small
// sheet of her eyes in their other states (shut, looking either way), which
// is laid over the picture to make a blink, a wink or a glance.

type G = CanvasRenderingContext2D;

export const PLATE = { w: 630, h: 1017 };
export type State = 'open' | 'shut' | 'left' | 'right' | 'wink';

/** Where each eye's patch goes on the picture, and how big a patch is. Her right eye first. */
const PATCH = { w: 190, h: 132, at: [[100, 488], [275, 416]] };
const ROW: Partial<Record<State, number>> = { shut: 0, left: 1, right: 2 };

/** A piece of her: where its middle is on the picture and how wide a strip of the picture it takes. */
export interface Shot { x: number; y: number; w: number }
export const SHOTS = {
  eyes: { x: 282, y: 518, w: 310 },
  eyeLeft: { x: 372, y: 476, w: 170 },      // her left: the one with the bar through the brow
  eyeRight: { x: 196, y: 552, w: 160 },
  nose: { x: 318, y: 648, w: 170 },
  lips: { x: 357, y: 722, w: 196 },
  chin: { x: 378, y: 778, w: 176 },
  cheek: { x: 438, y: 632, w: 164 },
  throat: { x: 452, y: 925, w: 230 },
  fringe: { x: 250, y: 396, w: 270 },
  knot: { x: 372, y: 96, w: 210 },
} satisfies Record<string, Shot>;
export type ShotName = keyof typeof SHOTS;

let picture: HTMLImageElement | null = null;
let eyes: HTMLImageElement | null = null;
let asked = false;

/** Starts fetching her. Safe to call again: it only asks once. */
export function loadFace(): void {
  if (asked || typeof Image === 'undefined') return;
  asked = true;
  const fetch = (name: string, done: (image: HTMLImageElement) => void) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => done(image);
    image.src = `/visualizer/${name}.webp`;
  };
  fetch('her', (image) => { picture = image; });
  fetch('her-eyes', (image) => { eyes = image; });
}
/** True once both files have arrived. Until then her screens are lit and empty. */
export const faceReady = (): boolean => picture !== null && eyes !== null;

const blank = (w: number, h: number): [HTMLCanvasElement, G] => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d') as G];
};
const keep = <K, V>(make: (key: K) => V) => {
  const made = new Map<K, V>();
  return (key: K): V => {
    let value = made.get(key);
    if (value === undefined) made.set(key, (value = make(key)));
    return value;
  };
};

/** Her, cut out, in one state. */
const cutOut = keep((state: State) => {
  const [canvas, g] = blank(PLATE.w, PLATE.h);
  g.drawImage(picture as HTMLImageElement, 0, 0);
  PATCH.at.forEach(([x, y], i) => {
    // A wink shuts her left eye only.
    const row = state === 'wink' ? (i === 1 ? 0 : undefined) : ROW[state];
    if (row !== undefined) g.drawImage(eyes as HTMLImageElement, i * PATCH.w, row * PATCH.h, PATCH.w, PATCH.h, x, y, PATCH.w, PATCH.h);
  });
  return canvas;
});

const backdrop = (g: G) => {
  const back = g.createLinearGradient(0, 0, PLATE.w, PLATE.h);
  back.addColorStop(0, 'rgb(4,10,40)');
  back.addColorStop(0.6, 'rgb(14,8,34)');
  back.addColorStop(1, 'rgb(30,4,30)');
  g.fillStyle = back;
  g.fillRect(0, 0, PLATE.w, PLATE.h);
};
const empty = (() => {
  let canvas: HTMLCanvasElement | null = null;
  return () => {
    if (!canvas) { const [c, g] = blank(PLATE.w, PLATE.h); backdrop(g); canvas = c; }
    return canvas;
  };
})();

const onScreen = keep((state: State) => {
  const [canvas, g] = blank(PLATE.w, PLATE.h);
  backdrop(g);
  g.drawImage(cutOut(state), 0, 0);
  // The bloom a wall of lamps has: a soft copy of the picture laid back over it.
  const [small, s] = blank(PLATE.w / 6, PLATE.h / 6);
  s.drawImage(canvas, 0, 0, small.width, small.height);
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.12;
  g.drawImage(small, 0, 0, PLATE.w, PLATE.h);
  return canvas;
});

/**
 * Her on a screen in one state, whole. Nothing shows this whole: screens cut
 * pieces out of it with `SHOTS`. Before she has loaded it is an empty backdrop.
 */
export const plate = (state: State): HTMLCanvasElement => (faceReady() ? onScreen(state) : empty());

const asLight = keep((state: State) => {
  const [canvas, g] = blank(PLATE.w, PLATE.h);
  g.drawImage(cutOut(state), 0, 0);
  // Light, not a print: a cold tint over her, and fine lines you can see through.
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(70,170,255,0.2)';
  g.fillRect(0, 0, PLATE.w, PLATE.h);
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = 'rgba(0,0,0,0.34)';
  for (let y = 0; y < PLATE.h; y += 5) g.fillRect(0, y, PLATE.w, 1.6);
  return canvas;
});

/** How much wider than tall a projected piece is. */
export const DETAIL_SHAPE: Record<'eyes' | 'lips' | 'eyeLeft', number> = { eyes: 2.3, lips: 1.7, eyeLeft: 1.5 };
const DETAIL_W = 520;
const nothing = (() => { let c: HTMLCanvasElement | null = null; return () => (c ??= blank(2, 2)[0]); })();
const lit = keep((key: string) => {
  const [name, state] = key.split('/') as ['eyes' | 'lips' | 'eyeLeft', State];
  const shot = SHOTS[name];
  const shape = DETAIL_SHAPE[name];
  const [canvas, g] = blank(DETAIL_W, Math.round(DETAIL_W / shape));
  const wide = shot.w * 1.08;
  g.drawImage(asLight(state), shot.x - wide / 2, shot.y - wide / shape / 2, wide, wide / shape, 0, 0, canvas.width, canvas.height);
  // It has no edge. It thins out to nothing all the way round.
  g.globalCompositeOperation = 'destination-in';
  g.save();
  g.translate(canvas.width / 2, canvas.height / 2);
  g.scale(1, canvas.height / canvas.width);
  const fade = g.createRadialGradient(0, 0, canvas.width * 0.27, 0, 0, canvas.width * 0.5);
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fade;
  g.fillRect(-canvas.width / 2, -canvas.width / 2, canvas.width, canvas.width);
  g.restore();
  return canvas;
});
/** A piece of her as light standing in the air, soft all round. Nothing, before she has loaded. */
export const detail = (name: 'eyes' | 'lips' | 'eyeLeft', state: State): HTMLCanvasElement => (faceReady() ? lit(`${name}/${state}`) : nothing());

/**
 * What each screen does. No two next to each other are the same.
 *   0  three strips, each a different piece of her, cutting at their own pace,
 *      and one piece of her standing in the air in front of it
 *   1  one piece at a time, very close, cutting from one to the next
 *   2  two panels, and a piece of her that leans out towards you and goes back
 *   3  the screen is failing: one piece, and the picture tears
 */
export type Act = 0 | 1 | 2 | 3;

/**
 * What her eyes are doing at time `t`. A blink lasts as long as a blink does.
 * `phase` puts each screen out of step with the others, and `toward` is which
 * side of the picture the street is on, so a glance is at the traffic.
 */
export function eyesAt(t: number, phase: number, toward: -1 | 0 | 1 = 0): State {
  const u = (t + phase * 2.7) % 13;
  if ((u > 2 && u < 2.13) || (u > 7.4 && u < 7.53) || (u > 7.75 && u < 7.86)) return 'shut';
  if (u > 11.2 && u < 11.7) return 'wink';
  if (u > 3.4 && u < 5.6) return toward < 0 ? 'left' : 'right';
  if (u > 8.8 && u < 9.9) return toward < 0 ? 'right' : 'left';
  return 'open';
}
