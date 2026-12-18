// What is down on the pavement: lamp posts, people under umbrellas, and
// stalls selling food. All of it is drawn small and simply, because from a
// craft it is seen from a few storeys up and a hundred metres off, and all of
// it is invented.
//
// Everything here stands on the pavement or at the kerb, between the middle
// of the road and the buildings, so nothing in it is ever hidden by a tower.

type Rgb = [number, number, number];
const rgba = (c: Rgb, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const blend = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export interface Person {
  x: number;
  z: number;
  /** Metres a second along the street. Negative walks towards the camera. */
  pace: number;
  seed: number;
  umbrella: 0 | 1 | 2 | 3;
  /** Standing, at a stall. */
  waiting?: boolean;
}
export interface Stall {
  side: -1 | 1;
  z: number;
  seed: number;
  colour: 1 | 2 | 3;
}

export interface Pen {
  g: CanvasRenderingContext2D;
  px: (x: number, z: number) => number;
  py: (y: number, z: number) => number;
  focal: number;
  t: number;
  fog: (z: number) => number;
  body: Rgb;
  haze: Rgb;
  warm: Rgb;
  cool: Rgb;
  neon: Rgb[];
}

/** A lamp post at the kerb: a pole, an arm over the road, and the light it drops through the rain. */
export function lamp(p: Pen, side: -1 | 1, kerb: number, z: number): void {
  const { g } = p;
  const m = p.focal / z;
  if (m * 9 < 6) return;
  const clear = 1 - p.fog(z) * 0.9;
  const x = p.px(side * kerb, z);
  const head = p.px(side * (kerb - 3), z);
  const top = p.py(9.2, z);
  g.strokeStyle = rgba(blend(p.body, p.haze, p.fog(z)));
  g.lineWidth = Math.max(0.8, m * 0.22);
  g.beginPath();
  g.moveTo(x, p.py(0, z));
  g.lineTo(x, top);
  g.lineTo(head, top);
  g.stroke();
  g.globalCompositeOperation = 'lighter';
  // The cone of light, seen as the rain in it, and the pool it makes on the wet ground.
  const ground = p.py(0, z);
  const cone = g.createLinearGradient(0, top, 0, ground);
  cone.addColorStop(0, rgba(p.warm, 0.26 * clear));
  cone.addColorStop(1, rgba(p.warm, 0.03 * clear));
  g.fillStyle = cone;
  g.beginPath();
  g.moveTo(head - m * 0.3, top);
  g.lineTo(head + m * 0.3, top);
  g.lineTo(head + m * 4.2, ground);
  g.lineTo(head - m * 4.2, ground);
  g.fill();
  g.fillStyle = rgba(p.warm, 0.16 * clear);
  g.beginPath();
  g.ellipse(head, ground, m * 5, Math.max(1, m * 0.9), 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = rgba(blend(p.warm, [255, 255, 255], 0.6), clear);
  g.fillRect(head - m * 0.45, top - m * 0.1, m * 0.9, Math.max(1.2, m * 0.24));
  g.globalCompositeOperation = 'source-over';
}

/** Someone walking: a coat, a head, legs in step, and usually an umbrella. */
export function person(p: Pen, who: Person): void {
  const { g } = p;
  const z = who.z;
  // Drawn a third larger than life, as the craft are, or from this height they would be specks.
  const m = (p.focal / z) * 1.35;
  const x = p.px(who.x, z);
  const ground = p.py(0, z);
  const dark = rgba(blend(blend(p.body, p.neon[who.seed % 3], 0.1), p.haze, p.fog(z) * 0.9));
  if (m * 1.8 < 5) {
    // Too far for a figure: a mark where one stands.
    g.fillStyle = dark;
    g.fillRect(x - 0.6, ground - m * 1.8, 1.4, m * 1.8);
    return;
  }
  const clear = 1 - p.fog(z) * 0.9;
  const step = who.waiting ? 0.04 : Math.sin(p.t * (5 + (who.seed % 3)) + who.seed) * 0.26;
  const bob = Math.abs(step) * 0.05 * m;
  const y = (metres: number) => ground - metres * m - bob;
  g.strokeStyle = dark;
  g.fillStyle = dark;
  g.lineCap = 'round';
  // Legs, in step.
  g.lineWidth = Math.max(1, m * 0.15);
  g.beginPath();
  g.moveTo(x - m * 0.08, y(0.82)); g.lineTo(x - m * (0.08 + step), ground);
  g.moveTo(x + m * 0.08, y(0.82)); g.lineTo(x + m * (0.08 + step), ground);
  g.stroke();
  // Coat and head.
  g.beginPath();
  g.moveTo(x - m * 0.23, y(1.46));
  g.lineTo(x + m * 0.23, y(1.46));
  g.lineTo(x + m * 0.29, y(0.74));
  g.lineTo(x - m * 0.29, y(0.74));
  g.fill();
  g.beginPath();
  g.arc(x, y(1.6), m * 0.115, 0, Math.PI * 2);
  g.fill();
  // The street's light catches one side.
  g.strokeStyle = rgba(p.neon[(who.seed + 1) % 3], 0.55 * clear);
  g.lineWidth = Math.max(0.6, m * 0.035);
  g.beginPath();
  g.moveTo(x + m * 0.23, y(1.46));
  g.lineTo(x + m * 0.29, y(0.74));
  g.stroke();
  if (who.umbrella) {
    const lit = who.umbrella === 3 ? p.cool : p.neon[who.umbrella - 1];
    g.strokeStyle = dark;
    g.lineWidth = Math.max(0.7, m * 0.03);
    g.beginPath();
    g.moveTo(x + m * 0.12, y(1.25));
    g.lineTo(x + m * 0.12, y(2.08));
    g.stroke();
    // A clear one glows with whatever is behind it. A coloured one is its own colour.
    g.fillStyle = rgba(blend(lit, p.body, who.umbrella === 3 ? 0.25 : 0.5), who.umbrella === 3 ? 0.4 : 0.95);
    g.beginPath();
    g.ellipse(x + m * 0.12, y(2.0), m * 0.62, m * 0.27, 0, Math.PI, 0);
    g.fill();
    g.strokeStyle = rgba(blend(lit, [255, 255, 255], 0.4), 0.8 * clear);
    g.lineWidth = Math.max(0.7, m * 0.03);
    g.beginPath();
    g.ellipse(x + m * 0.12, y(2.0), m * 0.62, m * 0.27, 0, Math.PI, 0);
    g.stroke();
  }
  // Their shape in the wet pavement.
  g.fillStyle = rgba(p.body, 0.3 * clear);
  g.fillRect(x - m * 0.2, ground, m * 0.4, m * 0.8);
}

/**
 * A food stall: a lit counter under a striped awning, lanterns, a pot
 * steaming, a couple of stools. `sign` is one of the street's adverts, used
 * as its banner.
 */
export function stall(p: Pen, s: Stall, x: number, sign: HTMLCanvasElement | undefined): void {
  const { g } = p;
  const z = s.z;
  const m = (p.focal / z) * 1.45;
  if (m * 3 < 7) return;
  const clear = 1 - p.fog(z) * 0.9;
  const cx = p.px(x, z);
  const ground = p.py(0, z);
  const y = (metres: number) => ground - metres * m;
  const half = 1.9 * m;
  const colour = p.neon[s.colour - 1];
  const frame = rgba(blend(p.body, p.haze, p.fog(z) * 0.9));
  // Its side, so it is a box and not a card.
  const back = z + 2.4;
  const edge = cx - s.side * half;
  g.fillStyle = rgba(blend(blend(p.body, p.warm, 0.12), p.haze, p.fog(z) * 0.9));
  g.beginPath();
  g.moveTo(edge, y(2.4));
  g.lineTo(p.px(x - s.side * 1.9, back), p.py(2.4, back));
  g.lineTo(p.px(x - s.side * 1.9, back), p.py(0, back));
  g.lineTo(edge, ground);
  g.fill();
  // Counter, posts and the back wall, lit warm from inside.
  g.fillStyle = frame;
  g.fillRect(cx - half, y(1.05), half * 2, m * 1.05);
  g.fillRect(cx - half, y(2.4), m * 0.1, m * 1.4);
  g.fillRect(cx + half - m * 0.1, y(2.4), m * 0.1, m * 1.4);
  const inside = g.createLinearGradient(0, y(2.3), 0, y(1.05));
  inside.addColorStop(0, rgba(blend(p.warm, [255, 255, 255], 0.3), 0.95 * clear));
  inside.addColorStop(1, rgba(p.warm, 0.55 * clear));
  g.fillStyle = inside;
  g.fillRect(cx - half + m * 0.1, y(2.3), half * 2 - m * 0.2, m * 1.25);
  // Whoever is cooking, and what is on the shelf, against the light.
  g.fillStyle = frame;
  g.beginPath();
  g.arc(cx - half * 0.3, y(1.78), m * 0.13, 0, Math.PI * 2);
  g.fill();
  g.fillRect(cx - half * 0.3 - m * 0.2, y(1.62), m * 0.4, m * 0.6);
  for (let i = 0; i < 5; i++) g.fillRect(cx + half * (0.15 + i * 0.15), y(1.3 + ((s.seed + i) % 3) * 0.05), m * 0.16, m * (0.22 + ((s.seed + i) % 3) * 0.05));
  // Awning: stripes, sloping out over the customers.
  for (let i = 0; i < 8; i++) {
    g.fillStyle = rgba(blend(i % 2 ? colour : blend(colour, [255, 255, 255], 0.75), p.haze, p.fog(z) * 0.8), 0.95);
    const a = cx - half * 1.12 + (i / 8) * half * 2.24;
    g.beginPath();
    g.moveTo(a, y(2.75));
    g.lineTo(a + (half * 2.24) / 8 + 0.5, y(2.75));
    g.lineTo(a + (half * 2.24) / 8 + 0.5, y(2.25));
    g.lineTo(a, y(2.25));
    g.fill();
  }
  if (sign) g.drawImage(sign, cx + s.side * half * 1.2 - m * 0.35, y(3.3), m * 0.7, m * 1.75);
  // Stools.
  g.fillStyle = frame;
  for (const at of [-0.55, 0.1, 0.7]) g.fillRect(cx + half * at, y(0.5), m * 0.32, m * 0.5);
  g.globalCompositeOperation = 'lighter';
  // Lanterns under the awning, the light spilling on the wet ground, and steam off the pot.
  for (let i = 0; i < 4; i++) {
    const lx = cx - half * 0.75 + i * half * 0.5;
    g.fillStyle = rgba(colour, 0.25 * clear);
    g.beginPath();
    g.arc(lx, y(2.1), m * 0.34, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = rgba(blend(colour, [255, 255, 255], 0.5), clear);
    g.fillRect(lx - m * 0.09, y(2.2), m * 0.18, m * 0.24);
  }
  g.fillStyle = rgba(p.warm, 0.2 * clear);
  g.beginPath();
  g.ellipse(cx, ground + m * 0.5, half * 1.7, Math.max(1.5, m * 0.8), 0, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 4; i++) {
    const rise = (p.t * 0.35 + i / 4 + s.seed * 0.13) % 1;
    g.fillStyle = rgba(blend(p.warm, [255, 255, 255], 0.6), 0.2 * (1 - rise) * clear);
    g.beginPath();
    g.arc(cx + half * 0.35 + Math.sin(rise * 5 + i) * m * 0.2, y(1.5 + rise * 2.6), m * (0.18 + rise * 0.45), 0, Math.PI * 2);
    g.fill();
  }
  g.globalCompositeOperation = 'source-over';
}

/**
 * A ground car left at the kerb, seen from behind and above: body, roof, rear
 * glass, and its lamps. Nothing drives on the road any more, so nothing has
 * to stop for the people crossing it.
 */
export function parked(p: Pen, x: number, z: number, seed: number): void {
  const { g } = p;
  if ((p.focal / z) * 1.9 < 5) return;
  const clear = 1 - p.fog(z) * 0.9;
  const side = x < 0 ? -1 : 1;
  const van = seed % 3 === 0;
  const tall = van ? 2.1 : 1.35;
  const back = z + (van ? 5.2 : 4.3);
  const inner = x - side * 0.95;
  const outer = x + side * 0.95;
  const paint = blend(blend(p.body, p.neon[seed % 3], 0.14), p.haze, p.fog(z) * 0.9);
  const quad = (pts: [number, number, number][]) => {
    g.beginPath();
    pts.forEach(([X, Y, Z], i) => (i ? g.lineTo(p.px(X, Z), p.py(Y, Z)) : g.moveTo(p.px(X, Z), p.py(Y, Z))));
    g.fill();
  };
  // Wheels, the side that faces the road, the roof, then the back.
  g.fillStyle = rgba(blend([4, 5, 7], p.haze, p.fog(z) * 0.9));
  quad([[inner, 0.5, z + 0.5], [inner, 0.5, z + 1.3], [inner, 0, z + 1.3], [inner, 0, z + 0.5]]);
  quad([[inner, 0.5, back - 1.3], [inner, 0.5, back - 0.5], [inner, 0, back - 0.5], [inner, 0, back - 1.3]]);
  g.fillStyle = rgba(blend(paint, p.haze, 0.12));
  quad([[inner, tall, z], [inner, tall, back], [inner, 0.3, back], [inner, 0.3, z]]);
  g.fillStyle = rgba(blend(paint, p.cool, 0.2));
  quad([[inner, tall, z], [outer, tall, z], [outer, tall, back], [inner, tall, back]]);
  g.fillStyle = rgba(paint);
  quad([[inner, tall, z], [outer, tall, z], [outer, 0.3, z], [inner, 0.3, z]]);
  g.fillStyle = rgba(blend(blend([6, 10, 16], p.cool, 0.18), p.haze, p.fog(z) * 0.9));
  quad([[inner + side * 0.15, tall - 0.12, z], [outer - side * 0.15, tall - 0.12, z], [outer - side * 0.15, tall * 0.62, z], [inner + side * 0.15, tall * 0.62, z]]);
  g.globalCompositeOperation = 'lighter';
  // Lamps: dim, unless it has been left with its hazards going.
  const hazard = seed % 4 === 0 && Math.sin(p.t * 5 + seed) > 0;
  g.fillStyle = hazard ? rgba([255, 170, 60], clear) : rgba([255, 40, 40], 0.75 * clear);
  for (const at of [inner + side * 0.12, outer - side * 0.42]) quad([[at, tall * 0.55, z], [at + side * 0.3, tall * 0.55, z], [at + side * 0.3, tall * 0.42, z], [at, tall * 0.42, z]]);
  g.fillStyle = hazard ? rgba([255, 170, 60], 0.16 * clear) : rgba([255, 40, 40], 0.1 * clear);
  quad([[inner, 0, z], [outer, 0, z], [outer, 0, z - 2.2], [inner, 0, z - 2.2]]);
  g.globalCompositeOperation = 'source-over';
}

/** Steam off a grating in the road, lit by whatever colour is nearest. */
export function vent(p: Pen, x: number, z: number, seed: number): void {
  const { g } = p;
  const m = p.focal / z;
  if (m < 2.2) return;
  const clear = 1 - p.fog(z) * 0.9;
  const cx = p.px(x, z);
  const ground = p.py(0, z);
  g.fillStyle = rgba(blend([3, 4, 6], p.haze, p.fog(z) * 0.9));
  g.beginPath();
  g.ellipse(cx, ground, m * 1.1, Math.max(1, m * 0.22), 0, 0, Math.PI * 2);
  g.fill();
  g.globalCompositeOperation = 'lighter';
  const tint = blend(p.neon[seed % 3], [235, 240, 245], 0.72);
  for (let i = 0; i < 7; i++) {
    const rise = (p.t * 0.2 + i / 7 + seed * 0.37) % 1;
    const x = cx + Math.sin(rise * 4 + i + seed) * m * (0.3 + rise * 1.2) + rise * m * 1.6;
    const y = ground - rise * m * 8;
    const size = m * (0.8 + rise * 2.6);
    // Three faint discs, one inside the next, so the edge is soft. One disc reads as a bubble.
    for (const part of [1, 0.66, 0.36]) {
      g.fillStyle = rgba(tint, 0.055 * (1 - rise) * clear);
      g.beginPath();
      g.arc(x, y, size * part, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.globalCompositeOperation = 'source-over';
}
