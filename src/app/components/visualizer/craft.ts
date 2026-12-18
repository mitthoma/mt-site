// The aircraft in the traffic lanes, drawn once in detail and then pasted
// into the scene at whatever size the distance calls for.
//
// One invented design: a low wedge of a hull with a cabin, a jet at the
// tail, and four lift pods hung outboard on pylons. It is drawn from the
// side, from behind and from in front. Nothing about it is taken from a
// vehicle in a film.
//
// What is fixed is painted here: metal, glass, seams, lamps. What moves is
// added by the scene as it flies: the wash under the pods, the glare of the
// lamps, the strobe.

type Rgb = [number, number, number];
const rgba = (c: Rgb, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Pixels per metre in each picture, and where the middle of the craft is. */
export const SIDE = { w: 640, h: 240, ppm: 54, cx: 320, cy: 128 };
export const END = { w: 440, h: 240, ppm: 54, cx: 220, cy: 132 };
/** Where the lift pods' nozzles are, in metres from the middle, for the wash the scene adds. */
export const PODS_SIDE: [number, number][] = [[2.7, 1.42], [-2.9, 1.42]];
export const PODS_END: [number, number][] = [[-3.2, 0.86], [3.2, 0.86]];
export const LAMPS_END: [number, number][] = [[-1.95, -0.02], [1.95, -0.02]];
export const JETS_END: [number, number][] = [[-1.45, 0.06], [1.45, 0.06]];

export interface CraftArt {
  side: HTMLCanvasElement;
  rear: HTMLCanvasElement;
  front: HTMLCanvasElement;
}

interface Paint {
  /** What the sky throws on the top of the hull, and what the street throws on its belly. */
  sky: Rgb;
  street: Rgb;
  stripe: Rgb;
  lamp: Rgb;
  tail: Rgb;
}

const HULL_TOP: Rgb = [70, 82, 92];
const HULL_MID: Rgb = [26, 32, 38];
const HULL_LOW: Rgb = [7, 9, 12];

function canvas(size: { w: number; h: number; ppm: number; cx: number; cy: number }): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const el = document.createElement('canvas');
  el.width = size.w;
  el.height = size.h;
  const g = el.getContext('2d') as CanvasRenderingContext2D;
  // From here on, everything is drawn in metres from the middle of the craft.
  g.translate(size.cx, size.cy);
  g.scale(size.ppm, size.ppm);
  g.lineJoin = 'round';
  return [el, g];
}

function path(g: CanvasRenderingContext2D, points: number[], close = true): void {
  g.beginPath();
  g.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  if (close) g.closePath();
}

function metal(g: CanvasRenderingContext2D, top: number, bottom: number, paint: Paint, lift = 0): CanvasGradient {
  const fill = g.createLinearGradient(0, top, 0, bottom);
  fill.addColorStop(0, rgba(mix(HULL_TOP, paint.sky, 0.35 + lift)));
  fill.addColorStop(0.28, rgba(mix(HULL_MID, paint.sky, 0.12)));
  fill.addColorStop(0.7, rgba(HULL_LOW));
  fill.addColorStop(1, rgba(mix(HULL_LOW, paint.street, 0.3)));
  return fill;
}

function glass(g: CanvasRenderingContext2D, points: number[], paint: Paint, streak: [number, number, number, number]): void {
  path(g, points);
  const pane = g.createLinearGradient(0, -1.25, 0, -0.4);
  pane.addColorStop(0, rgba(mix([18, 26, 34], paint.sky, 0.5)));
  pane.addColorStop(1, rgba([3, 5, 8]));
  g.fillStyle = pane;
  g.fill();
  // The reflection of the lit sky, as one band across the pane.
  g.save();
  g.clip();
  const band = g.createLinearGradient(streak[0], streak[1], streak[2], streak[3]);
  band.addColorStop(0, rgba(paint.sky, 0));
  band.addColorStop(0.45, rgba(mix(paint.sky, [255, 255, 255], 0.45), 0.5));
  band.addColorStop(0.55, rgba(mix(paint.sky, [255, 255, 255], 0.45), 0.5));
  band.addColorStop(1, rgba(paint.sky, 0));
  g.fillStyle = band;
  g.fillRect(-6, -2, 12, 4);
  g.restore();
  g.strokeStyle = rgba([0, 0, 0], 0.9);
  g.lineWidth = 0.05;
  path(g, points);
  g.stroke();
}

function lamp(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colour: Rgb): void {
  g.fillStyle = rgba(colour, 0.35);
  g.fillRect(x - w * 0.9, y - h * 1.4, w * 1.8, h * 2.8);
  g.fillStyle = rgba(mix(colour, [255, 255, 255], 0.55));
  g.fillRect(x - w / 2, y - h / 2, w, h);
}

/** A lift pod: a short barrel with a bright ring at its mouth, hung from a pylon. */
function pod(g: CanvasRenderingContext2D, x: number, top: number, half: number, deep: number, paint: Paint): void {
  const shell = g.createLinearGradient(x - half, 0, x + half, 0);
  shell.addColorStop(0, rgba(HULL_LOW));
  shell.addColorStop(0.3, rgba(mix(HULL_TOP, paint.sky, 0.3)));
  shell.addColorStop(0.55, rgba(HULL_MID));
  shell.addColorStop(1, rgba(HULL_LOW));
  g.fillStyle = shell;
  g.beginPath();
  g.roundRect(x - half, top, half * 2, deep, 0.12);
  g.fill();
  // Lip, bands, and the lit ring of the nozzle.
  g.fillStyle = rgba(mix(HULL_TOP, paint.sky, 0.6), 0.9);
  g.fillRect(x - half, top, half * 2, 0.05);
  g.fillStyle = rgba([0, 0, 0], 0.55);
  g.fillRect(x - half, top + deep * 0.34, half * 2, 0.03);
  g.fillRect(x - half, top + deep * 0.68, half * 2, 0.03);
  g.fillStyle = rgba(paint.lamp, 0.5);
  g.fillRect(x - half * 0.9, top + deep - 0.1, half * 1.8, 0.13);
  g.fillStyle = rgba(mix(paint.lamp, [255, 255, 255], 0.7));
  g.fillRect(x - half * 0.78, top + deep - 0.06, half * 1.56, 0.06);
}

function side(paint: Paint): HTMLCanvasElement {
  const [el, g] = canvas(SIDE);
  // Pylons first, so the hull sits over their roots.
  g.fillStyle = rgba(HULL_LOW);
  for (const [x] of PODS_SIDE) path(g, [x - 0.3, 0.55, x + 0.3, 0.55, x + 0.2, 0.86, x - 0.2, 0.86]), g.fill();
  // Tail fin.
  path(g, [-3.5, -0.6, -4.85, -1.95, -5.25, -1.95, -4.75, -0.35]);
  g.fillStyle = metal(g, -1.95, -0.35, paint, 0.1);
  g.fill();
  g.fillStyle = rgba(paint.stripe, 0.85);
  path(g, [-4.72, -1.8, -4.85, -1.95, -5.25, -1.95, -5.2, -1.8]);
  g.fill();
  // Hull.
  const hull = [5.05, 0.36, 4.3, 0.74, -3.5, 0.8, -4.55, 0.34, -5.0, -0.2, -4.2, -0.56, -2.7, -0.96, -0.9, -1.26, 0.9, -1.22, 2.6, -0.46, 4.2, -0.04];
  path(g, hull);
  g.fillStyle = metal(g, -1.26, 0.8, paint);
  g.fill();
  // The belly is lit from the street.
  g.save();
  path(g, hull);
  g.clip();
  const belly = g.createLinearGradient(0, 0.45, 0, 0.82);
  belly.addColorStop(0, rgba(paint.street, 0));
  belly.addColorStop(1, rgba(paint.street, 0.38));
  g.fillStyle = belly;
  g.fillRect(-5.2, 0.45, 10.4, 0.4);
  // Stripe along the flank, with made-up marks at the tail end of it.
  g.fillStyle = rgba(paint.stripe, 0.9);
  g.fillRect(-3.3, 0.36, 6.9, 0.075);
  g.fillStyle = rgba(mix(paint.stripe, [255, 255, 255], 0.5), 0.9);
  for (let i = 0; i < 5; i++) g.fillRect(-3.1 + i * 0.2, 0.14, i % 2 ? 0.07 : 0.13, 0.14);
  // Intake behind the cabin, with its louvres.
  g.fillStyle = rgba([0, 0, 0], 0.9);
  path(g, [-1.55, -0.72, -2.55, -0.6, -2.6, -0.34, -1.5, -0.4]);
  g.fill();
  g.strokeStyle = rgba(mix(HULL_TOP, paint.sky, 0.3), 0.55);
  g.lineWidth = 0.025;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-1.75 - i * 0.22, -0.68); g.lineTo(-1.72 - i * 0.22, -0.38); g.stroke(); }
  g.restore();
  // Seams: the door, the waist, the nose cone, an access panel.
  g.strokeStyle = rgba([0, 0, 0], 0.75);
  g.lineWidth = 0.03;
  path(g, [1.75, -0.52, 1.6, 0.34, -1.05, 0.34, -1.25, -0.6], false);
  g.stroke();
  path(g, [-4.5, 0.12, 4.75, 0.2], false);
  g.stroke();
  path(g, [3.6, -0.22, 3.5, 0.62], false);
  g.stroke();
  g.strokeRect(-3.1, -0.3, 0.7, 0.3);
  // The line of light along the shoulder, where the hull turns from top to flank.
  g.strokeStyle = rgba(mix(paint.sky, [255, 255, 255], 0.5), 0.7);
  g.lineWidth = 0.035;
  path(g, [-4.2, -0.52, -2.7, -0.92, -0.9, -1.22, 0.9, -1.18, 2.6, -0.42, 4.2, -0.02, 5.0, 0.33], false);
  g.stroke();
  g.strokeStyle = rgba(paint.street, 0.5);
  path(g, [4.3, 0.76, -3.5, 0.82, -4.55, 0.36], false);
  g.stroke();
  // Cabin glass, with a pillar.
  glass(g, [2.5, -0.48, 1.0, -1.15, -0.75, -1.19, -1.25, -0.56], paint, [-1.2, -1.3, 1.4, 0.2]);
  g.fillStyle = rgba(HULL_LOW);
  path(g, [0.42, -1.17, 0.3, -1.17, 0.12, -0.52, 0.28, -0.52]);
  g.fill();
  // Jet at the tail, hot inside.
  g.fillStyle = rgba([0, 0, 0]);
  g.beginPath(); g.ellipse(-4.98, -0.06, 0.16, 0.4, 0, 0, Math.PI * 2); g.fill();
  const hot = g.createRadialGradient(-4.95, -0.06, 0, -4.95, -0.06, 0.36);
  hot.addColorStop(0, rgba([255, 236, 200]));
  hot.addColorStop(0.4, rgba(paint.tail, 0.9));
  hot.addColorStop(1, rgba(paint.tail, 0));
  g.fillStyle = hot;
  g.beginPath(); g.ellipse(-4.96, -0.06, 0.1, 0.3, 0, 0, Math.PI * 2); g.fill();
  for (const [x, y] of PODS_SIDE) pod(g, x, 0.84, 0.95, y - 0.84, paint);
  // Lamps: pale at the nose, red at the tail, small markers along the waist.
  lamp(g, 4.72, 0.22, 0.34, 0.12, paint.lamp);
  lamp(g, -4.86, -0.5, 0.12, 0.2, paint.tail);
  lamp(g, -5.05, -1.92, 0.1, 0.07, paint.tail);
  for (const x of [-2.2, 0.2, 2.9]) lamp(g, x, 0.6, 0.09, 0.04, paint.stripe);
  return el;
}

function end(paint: Paint, front: boolean): HTMLCanvasElement {
  const [el, g] = canvas(END);
  // Pylons out to the pods, then the fins, then the hull over both.
  g.fillStyle = rgba(HULL_LOW);
  for (const s of [-1, 1]) path(g, [s * 2.3, -0.1, s * 3.0, 0.05, s * 3.0, 0.32, s * 2.3, 0.4]), g.fill();
  for (const s of [-1, 1]) {
    path(g, [s * 1.75, -0.5, s * 2.45, -1.85, s * 2.62, -1.85, s * 2.15, -0.42]);
    g.fillStyle = metal(g, -1.85, -0.42, paint, 0.1);
    g.fill();
    g.fillStyle = rgba(paint.stripe, 0.85);
    path(g, [s * 2.38, -1.72, s * 2.45, -1.85, s * 2.62, -1.85, s * 2.57, -1.72]);
    g.fill();
  }
  const hull = [-2.8, 0.2, -2.3, -0.46, -1.15, -0.63, -0.8, -1.24, 0.8, -1.24, 1.15, -0.63, 2.3, -0.46, 2.8, 0.2, 2.2, 0.82, -2.2, 0.82];
  path(g, hull);
  g.fillStyle = metal(g, -1.24, 0.82, paint);
  g.fill();
  g.save();
  path(g, hull);
  g.clip();
  const belly = g.createLinearGradient(0, 0.4, 0, 0.84);
  belly.addColorStop(0, rgba(paint.street, 0));
  belly.addColorStop(1, rgba(paint.street, 0.42));
  g.fillStyle = belly;
  g.fillRect(-3, 0.4, 6, 0.45);
  // The hull falls away to each side, so it darkens there.
  const round = g.createLinearGradient(-2.8, 0, 2.8, 0);
  round.addColorStop(0, 'rgba(0,0,0,0.6)');
  round.addColorStop(0.25, 'rgba(0,0,0,0)');
  round.addColorStop(0.75, 'rgba(0,0,0,0)');
  round.addColorStop(1, 'rgba(0,0,0,0.6)');
  g.fillStyle = round;
  g.fillRect(-3, -1.3, 6, 2.2);
  g.restore();
  // Shoulder lights and the lit edge of the belly.
  g.strokeStyle = rgba(mix(paint.sky, [255, 255, 255], 0.5), 0.7);
  g.lineWidth = 0.035;
  path(g, [-2.78, 0.18, -2.3, -0.44, -1.15, -0.61, -0.8, -1.22, 0.8, -1.22, 1.15, -0.61, 2.3, -0.44, 2.78, 0.18], false);
  g.stroke();
  g.strokeStyle = rgba(paint.street, 0.5);
  path(g, [2.2, 0.84, -2.2, 0.84], false);
  g.stroke();
  glass(g, front ? [-0.74, -1.17, 0.74, -1.17, 1.12, -0.5, -1.12, -0.5] : [-0.68, -1.15, 0.68, -1.15, 0.98, -0.7, -0.98, -0.7], paint, [-1.4, -1.4, 0.9, -0.2]);
  if (front) {
    g.fillStyle = rgba(HULL_LOW);
    g.fillRect(-0.04, -1.17, 0.08, 0.67);
  }
  // Two engines: seen from behind they burn, from in front they are dark mouths with a fan in them.
  for (const [x, y] of JETS_END) {
    g.fillStyle = rgba([0, 0, 0]);
    g.beginPath(); g.arc(x, y, 0.47, 0, Math.PI * 2); g.fill();
    g.strokeStyle = rgba(mix(HULL_TOP, paint.sky, 0.5), 0.9);
    g.lineWidth = 0.05;
    g.beginPath(); g.arc(x, y, 0.47, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    if (front) {
      g.strokeStyle = rgba(mix(HULL_TOP, paint.sky, 0.3), 0.5);
      g.lineWidth = 0.025;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.beginPath(); g.moveTo(x + Math.cos(a) * 0.08, y + Math.sin(a) * 0.08); g.lineTo(x + Math.cos(a + 0.5) * 0.4, y + Math.sin(a + 0.5) * 0.4); g.stroke();
      }
      g.fillStyle = rgba(HULL_MID);
      g.beginPath(); g.arc(x, y, 0.09, 0, Math.PI * 2); g.fill();
    } else {
      const hot = g.createRadialGradient(x, y, 0, x, y, 0.42);
      hot.addColorStop(0, rgba([255, 240, 210]));
      hot.addColorStop(0.35, rgba(mix(paint.tail, [255, 180, 90], 0.5)));
      hot.addColorStop(0.8, rgba(paint.tail, 0.5));
      hot.addColorStop(1, rgba(paint.tail, 0));
      g.fillStyle = hot;
      g.beginPath(); g.arc(x, y, 0.42, 0, Math.PI * 2); g.fill();
      g.strokeStyle = rgba([0, 0, 0], 0.5);
      g.lineWidth = 0.02;
      for (const r of [0.16, 0.28]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); }
    }
  }
  // Seams, and the fins of the diffuser under the tail.
  g.strokeStyle = rgba([0, 0, 0], 0.7);
  g.lineWidth = 0.03;
  path(g, [-2.55, 0.42, 2.55, 0.42], false);
  g.stroke();
  for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) { g.beginPath(); g.moveTo(x, 0.5); g.lineTo(x, 0.8); g.stroke(); }
  g.fillStyle = rgba(paint.stripe, 0.9);
  g.fillRect(-0.9, 0.3, 1.8, 0.06);
  for (const [x, y] of PODS_END) pod(g, x, -0.12, 0.46, y + 0.12, paint);
  if (front) {
    for (const [x, y] of LAMPS_END) {
      lamp(g, x, y, 0.5, 0.14, paint.lamp);
      lamp(g, x + Math.sign(x) * 0.42, y + 0.02, 0.14, 0.1, paint.stripe);
    }
  } else {
    // A bar of red across the back, and a lamp at each corner.
    lamp(g, 0, -0.42, 1.9, 0.07, paint.tail);
    for (const s of [-1, 1]) lamp(g, s * 2.42, -0.06, 0.12, 0.34, paint.tail);
  }
  return el;
}

/** Three liveries of the one craft, each drawn from the side, from behind and from in front. */
export function makeCraft(sky: Rgb, street: Rgb, lampColour: Rgb, tail: Rgb, stripes: Rgb[]): CraftArt[] {
  return stripes.map((stripe) => {
    const paint: Paint = { sky, street, stripe, lamp: lampColour, tail };
    return { side: side(paint), rear: end(paint, false), front: end(paint, true) };
  });
}
