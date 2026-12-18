// The aircraft, as a solid object.
//
// Until now a craft was a flat picture pasted in at size, so it showed the
// same face however it was passed. This is a model: about a hundred flat
// panels in three dimensions. It is turned, placed in the street and drawn
// with the same perspective as the buildings, so a craft overtaken on the
// left shows its flank and then its nose, one overhead shows its belly and
// the glow of its lift pods, and one below shows its roof.
//
// One invented design: a deep, heavy hull, a glazed cabin, twin fins, two
// engines at the tail and four lift pods outboard. Nothing about it is taken
// from a vehicle in a film.
//
// Measurements are metres. x is to the craft's right, y is up, z is towards
// its nose.

type Rgb = [number, number, number];
type Kind = 'hull' | 'belly' | 'glass' | 'dark' | 'stripe' | 'lamp' | 'tail' | 'jet' | 'pod';

interface Panel {
  /** Corners, as indexes into the list of points. */
  at: number[];
  kind: Kind;
  /** A fin is seen from both sides. Everything else only from outside. */
  both?: boolean;
}

export interface Mesh {
  points: number[];
  panels: Panel[];
}

/** Where the light comes out, for the glows the scene adds: lift pods, engines, lamps. */
export const PODS: [number, number, number][] = [[-3.35, -1.05, 2.5], [3.35, -1.05, 2.5], [-3.35, -1.05, -2.7], [3.35, -1.05, -2.7]];
export const JETS: [number, number, number][] = [[-0.75, 0.45, -5.1], [0.75, 0.45, -5.1]];
export const LAMPS: [number, number, number][] = [[-1.15, -0.1, 4.75], [1.15, -0.1, 4.75]];
/** Nose to tail. */
export const LENGTH = 10.4;

export function buildCraft(): Mesh {
  const points: number[] = [];
  const panels: Panel[] = [];
  const point = (x: number, y: number, z: number) => points.push(x, y, z) / 3 - 1;
  const centre = (at: number[]): Rgb => {
    const c: Rgb = [0, 0, 0];
    for (const i of at) for (let k = 0; k < 3; k++) c[k] += points[i * 3 + k] / at.length;
    return c;
  };
  /** Adds a panel, turned so that it faces away from `inside`. */
  const panel = (at: number[], kind: Kind, inside: Rgb, both = false) => {
    const [a, b, c] = [0, 1, 2].map((i) => [points[at[i] * 3], points[at[i] * 3 + 1], points[at[i] * 3 + 2]]);
    const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
    const mid = centre(at);
    const out = n[0] * (mid[0] - inside[0]) + n[1] * (mid[1] - inside[1]) + n[2] * (mid[2] - inside[2]);
    panels.push({ at: out < 0 ? [...at].reverse() : at, kind, both });
  };
  /** Rings of points joined into a tube. `kindOf` says what each strip of it is made of. */
  const loft = (rings: number[][], kindOf: (side: number, segment: number) => Kind, inside: (segment: number) => Rgb) => {
    for (let s = 0; s < rings.length - 1; s++) {
      const n = rings[s].length;
      for (let k = 0; k < n; k++) panel([rings[s][k], rings[s][(k + 1) % n], rings[s + 1][(k + 1) % n], rings[s + 1][k]], kindOf(k, s), inside(s));
    }
  };

  // The hull: eight-sided, deep in the body, drawn out to a blunt nose and a raised tail.
  const sections: [number, number, number, number][] = [
    [-5.2, 1.25, -0.2, 1.0], [-4.2, 2.2, -1.0, 1.15], [-2.0, 2.6, -1.3, 1.25], [0.6, 2.6, -1.3, 1.2], [2.7, 2.3, -1.15, 0.7], [4.3, 1.6, -0.8, 0.15], [5.2, 0.75, -0.4, -0.1],
  ];
  const hull = sections.map(([z, w, low, high]) => {
    const tall = high - low;
    return [
      point(-w * 0.6, low, z), point(w * 0.6, low, z), point(w, low + tall * 0.28, z), point(w, low + tall * 0.7, z),
      point(w * 0.68, high, z), point(-w * 0.68, high, z), point(-w, low + tall * 0.7, z), point(-w, low + tall * 0.28, z),
    ];
  });
  loft(hull, (side, segment) => (side === 0 ? 'belly' : (side === 1 || side === 7) && segment > 0 && segment < 5 ? 'stripe' : 'hull'), (s) => [0, 0, (sections[s][0] + sections[s + 1][0]) / 2]);
  panel([...hull[0]], 'dark', [0, 0, 0]);
  panel([...hull[hull.length - 1]], 'hull', [0, 0, 0]);

  // The cabin: a cowl behind, then glass round to the windscreen.
  const cabin: [number, number, number, number, number][] = [[-2.3, 1.2, 0.8, 1.2, 1.7], [-0.6, 1.55, 1.1, 1.2, 2.15], [1.6, 1.5, 1.0, 1.0, 2.05], [3.1, 1.25, 0.6, 0.62, 0.8]];
  const rings = cabin.map(([z, w, wTop, base, top]) => [point(-w, base, z), point(w, base, z), point(wTop, top, z), point(-wTop, top, z)]);
  loft(rings, (side, segment) => (side === 0 ? 'dark' : segment === 0 ? 'hull' : side === 2 && segment === 1 ? 'hull' : 'glass'), (s) => [0, 1.2, (cabin[s][0] + cabin[s + 1][0]) / 2]);
  panel([...rings[0]], 'hull', [0, 1.4, 0]);

  // A box, for the lift pods and their pylons.
  const box = (cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, under: Kind, rest: Kind) => {
    const c = [-1, 1].flatMap((sx) => [-1, 1].flatMap((sy) => [-1, 1].map((sz) => point(cx + sx * hx, cy + sy * hy, cz + sz * hz))));
    const inside: Rgb = [cx, cy, cz];
    panel([c[0], c[1], c[5], c[4]], under, inside); // underneath
    panel([c[2], c[3], c[7], c[6]], rest, inside); // on top
    panel([c[0], c[1], c[3], c[2]], rest, inside);
    panel([c[4], c[5], c[7], c[6]], rest, inside);
    panel([c[0], c[2], c[6], c[4]], rest, inside);
    panel([c[1], c[3], c[7], c[5]], rest, inside);
  };
  for (const [x, y, z] of PODS) {
    box(x, y + 0.55, z, 0.62, 0.55, 1.05, 'pod', 'hull');
    box(x * 0.84, y + 0.75, z, 0.5, 0.12, 0.5, 'dark', 'dark');
  }

  // Twin fins, canted out.
  for (const s of [-1, 1]) {
    panel([point(s * 1.5, 1.05, -3.0), point(s * 1.75, 1.05, -4.7), point(s * 2.55, 2.9, -5.5), point(s * 2.45, 2.9, -4.7)], 'hull', [0, 0, 0], true);
  }
  // Engines, lamps and a bar of red across the tail. Each sits a hand's width proud of the hull.
  for (const [x, y, z] of JETS) {
    const ring = Array.from({ length: 8 }, (_, i) => point(x + Math.cos((i / 8) * Math.PI * 2) * 0.5, y + Math.sin((i / 8) * Math.PI * 2) * 0.5, z - 0.12));
    panel(ring, 'jet', [x, y, z + 2]);
  }
  panel([point(-1.0, 1.02, -5.25), point(1.0, 1.02, -5.25), point(1.0, 0.9, -5.25), point(-1.0, 0.9, -5.25)], 'tail', [0, 0, 0]);
  for (const [x, y, z] of LAMPS) panel([point(x - 0.42, y + 0.13, z), point(x + 0.42, y + 0.13, z), point(x + 0.42, y - 0.13, z), point(x - 0.42, y - 0.13, z)], 'lamp', [0, 0, 0]);
  return { points, panels };
}

export interface Light {
  /** What the sky puts on anything facing up, and what the street puts on anything facing down. */
  sky: Rgb;
  street: Rgb;
  stripe: Rgb;
  lamp: Rgb;
  tail: Rgb;
  fog: Rgb;
  /** 0 is clear air, 1 is lost in it. */
  thick: number;
  /** How hard the lift pods and engines are burning, 0 to 1. */
  thrust: number;
}

export interface Placed {
  /** Where each point of the model landed on screen, and how far away. */
  toScreen: (x: number, y: number, z: number) => [number, number, number];
  /** Is the nose towards the camera? */
  facing: boolean;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const scratch: { depth: number; panel: Panel; shade: number; up: number }[] = [];

/**
 * Draws the model. `project` is the scene's own perspective. The craft is
 * turned by `yaw` (0 is nose away from the camera) and rolled by `roll`,
 * scaled by `size` and put at (x, y, z) in the street.
 */
export function drawCraft(
  g: CanvasRenderingContext2D, mesh: Mesh, x: number, y: number, z: number, yaw: number, roll: number, size: number,
  eye: [number, number, number], project: (x: number, y: number, z: number) => [number, number], light: Light, seams: boolean,
): Placed {
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sr = Math.sin(roll), cr = Math.cos(roll);
  const place = (px: number, py: number, pz: number): [number, number, number] => {
    // Roll about the craft's own length, then turn it, then put it in the street.
    const rx = px * cr - py * sr;
    const ry = px * sr + py * cr;
    return [x + (rx * cy + pz * sy) * size, y + ry * size, z + (-rx * sy + pz * cy) * size];
  };
  const count = mesh.points.length / 3;
  const world = new Float32Array(count * 3);
  const screen = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const w = place(mesh.points[i * 3], mesh.points[i * 3 + 1], mesh.points[i * 3 + 2]);
    world.set(w, i * 3);
    if (w[2] > 1.5) screen.set(project(w[0], w[1], w[2]), i * 2);
  }

  scratch.length = 0;
  for (const panel of mesh.panels) {
    let behind = false;
    let mx = 0, my = 0, mz = 0;
    for (const i of panel.at) {
      if (world[i * 3 + 2] <= 1.5) behind = true;
      mx += world[i * 3]; my += world[i * 3 + 1]; mz += world[i * 3 + 2];
    }
    if (behind) continue;
    const n = panel.at.length;
    mx /= n; my /= n; mz /= n;
    const [a, b, c] = [panel.at[0] * 3, panel.at[1] * 3, panel.at[2] * 3];
    const ux = world[b] - world[a], uy = world[b + 1] - world[a + 1], uz = world[b + 2] - world[a + 2];
    const vx = world[c] - world[a], vy = world[c + 1] - world[a + 1], vz = world[c + 2] - world[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const length = Math.hypot(nx, ny, nz) || 1;
    nx /= length; ny /= length; nz /= length;
    const tx = eye[0] - mx, ty = eye[1] - my, tz = eye[2] - mz;
    const distance = Math.hypot(tx, ty, tz) || 1;
    let towards = (nx * tx + ny * ty + nz * tz) / distance;
    if (towards <= 0) {
      if (!panel.both) continue;
      towards = -towards;
      ny = -ny;
    }
    // Lit from above by the sky, and a little more where it faces the camera, as wet metal is.
    scratch.push({ depth: distance, panel, shade: 0.16 + Math.max(0, ny) * 0.6 + towards * 0.24, up: ny });
  }
  scratch.sort((p, q) => q.depth - p.depth);

  const haze = light.thick * 0.9;
  g.lineJoin = 'round';
  for (const { panel, shade, up } of scratch) {
    let r: number, gr: number, b: number;
    const street = Math.max(0, -up) * 0.22;
    if (panel.kind === 'glass') {
      // Glass is black until it faces the sky, and then it is the sky.
      const sky = Math.max(0, up) * 0.75 + 0.1;
      r = 6 + light.sky[0] * sky; gr = 9 + light.sky[1] * sky; b = 13 + light.sky[2] * sky;
    } else if (panel.kind === 'lamp') {
      [r, gr, b] = [mix(light.lamp[0], 255, 0.6), mix(light.lamp[1], 255, 0.6), mix(light.lamp[2], 255, 0.6)];
    } else if (panel.kind === 'tail') {
      [r, gr, b] = light.tail;
    } else if (panel.kind === 'jet') {
      const hot = 0.55 + light.thrust * 0.45;
      [r, gr, b] = [255 * hot, 200 * hot, 130 * hot];
    } else if (panel.kind === 'pod') {
      const hot = 0.5 + light.thrust * 0.5;
      [r, gr, b] = [mix(light.lamp[0], 255, 0.5) * hot, mix(light.lamp[1], 255, 0.5) * hot, mix(light.lamp[2], 255, 0.5) * hot];
    } else {
      // The livery is paint over the same metal, not a light: mostly hull, tinted.
      const base: Rgb = panel.kind === 'stripe' ? [mix(58, light.stripe[0], 0.42), mix(68, light.stripe[1], 0.42), mix(78, light.stripe[2], 0.42)] : panel.kind === 'dark' ? [10, 12, 15] : panel.kind === 'belly' ? [26, 30, 36] : [58, 68, 78];
      r = base[0] * shade + light.sky[0] * Math.max(0, up) * 0.42 + light.street[0] * street;
      gr = base[1] * shade + light.sky[1] * Math.max(0, up) * 0.42 + light.street[1] * street;
      b = base[2] * shade + light.sky[2] * Math.max(0, up) * 0.42 + light.street[2] * street;
    }
    const glowing = panel.kind === 'lamp' || panel.kind === 'tail' || panel.kind === 'jet' || panel.kind === 'pod';
    const lost = glowing ? haze * 0.4 : haze;
    const fr = mix(Math.min(255, r), light.fog[0], lost);
    const fg = mix(Math.min(255, gr), light.fog[1], lost);
    const fb = mix(Math.min(255, b), light.fog[2], lost);
    g.fillStyle = `rgb(${fr | 0},${fg | 0},${fb | 0})`;
    g.beginPath();
    for (let k = 0; k < panel.at.length; k++) {
      const i = panel.at[k] * 2;
      if (k === 0) g.moveTo(screen[i], screen[i + 1]);
      else g.lineTo(screen[i], screen[i + 1]);
    }
    g.closePath();
    if (seams && !glowing) {
      // Close up, a panel is not one flat colour: it is lighter towards the sky, and the joins show.
      let top = Infinity, bottom = -Infinity;
      for (const i of panel.at) { top = Math.min(top, screen[i * 2 + 1]); bottom = Math.max(bottom, screen[i * 2 + 1]); }
      const wash = g.createLinearGradient(0, top, 0, bottom);
      wash.addColorStop(0, `rgb(${Math.min(255, fr * 1.28 + 6) | 0},${Math.min(255, fg * 1.28 + 7) | 0},${Math.min(255, fb * 1.28 + 8) | 0})`);
      wash.addColorStop(1, `rgb(${(fr * 0.7) | 0},${(fg * 0.7) | 0},${(fb * 0.7) | 0})`);
      g.fillStyle = wash;
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.4)';
      g.lineWidth = 0.9;
      g.stroke();
    } else {
      g.fill();
      // A hairline in the panel's own colour closes the gaps between neighbours.
      g.strokeStyle = g.fillStyle;
      g.lineWidth = 0.6;
      g.stroke();
    }
  }
  return {
    toScreen: (px, py, pz) => {
      const w = place(px, py, pz);
      const s = w[2] > 1.5 ? project(w[0], w[1], w[2]) : [0, 0];
      return [s[0], s[1], w[2]];
    },
    // The nose is at +z of the model. It faces the camera when the craft's forward points back at it.
    facing: sy * (eye[0] - x) + cy * (eye[2] - z) > 0,
  };
}
