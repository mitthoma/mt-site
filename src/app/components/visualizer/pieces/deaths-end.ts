// Death's End: the globe, folding down into a flat world.
//
// The wireframe globe from the About section, drawn in points, with three
// rings orbiting it. For the first part of the song it simply turns, its
// points brighter where the song is busy. Then, from where the song's first
// section ends, a flat front comes down through it from above. Everything the
// front passes loses its depth and falls onto a floor grid, spread out flat,
// a three-dimensional thing becoming a drawing of itself. The front glows
// amber where it cuts through. By the time the song thins out at the end,
// only the flat picture is left on the floor.

import { INK, RGB, clamp, mix, place, rgba, smooth, turn, type Moment, type Piece, type V3 } from '../kit';

const FLOOR = -1.3;
const MERIDIANS = 12;
const PARALLELS = 7;
const RINGS = [
  { r: 1.45, tilt: 0.35, spin: 0.21 },
  { r: 1.72, tilt: -0.5, spin: -0.14 },
  { r: 1.9, tilt: 0.7, spin: 0.09 },
];

export function deathsEnd(): Piece {
  const globe: V3[] = [];
  for (let m = 0; m < MERIDIANS; m++) {
    const lon = (m / MERIDIANS) * Math.PI;
    for (let s = 0; s < 72; s++) {
      const a = (s / 72) * Math.PI * 2;
      globe.push([Math.cos(a) * Math.cos(lon), Math.sin(a), Math.cos(a) * Math.sin(lon)]);
    }
  }
  for (let p = 1; p < PARALLELS; p++) {
    const lat = (p / PARALLELS) * Math.PI - Math.PI / 2;
    for (let s = 0; s < 90; s++) {
      const a = (s / 90) * Math.PI * 2;
      globe.push([Math.cos(a) * Math.cos(lat), Math.sin(lat), Math.sin(a) * Math.cos(lat)]);
    }
  }
  const rings: V3[][] = RINGS.map(({ r, tilt }) =>
    Array.from({ length: 140 }, (_, s) => {
      const a = (s / 140) * Math.PI * 2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      return [x, z * Math.sin(tilt), z * Math.cos(tilt)] as V3;
    }),
  );
  let spin = 0.6;

  return {
    accent: INK.amber,
    draw(g, m: Moment) {
      const { W, H, t, dt, still } = m;
      if (!still) spin += dt * (0.08 + m.low * 0.12);
      const collapse = smooth(0.42, 0.9, m.progress);
      // The front: a level that comes down from above the globe to below the floor.
      const front = 2.3 - collapse * (2.3 - FLOOR + 0.2);
      const ending = smooth(0.9, 1, m.progress);
      const pitch = 0.3 + collapse * 0.25; // looking down, more steeply as the world flattens
      const unit = Math.min(W, H) * 0.21;
      const cx = W / 2, cy = H * 0.42;
      const see = (p: V3) => place(turn(p, spin * 0.15, pitch), cx, cy, unit, 7);

      // The floor: the site's cross marks, laid flat, brighter as more lands on it.
      g.lineWidth = 1;
      g.strokeStyle = rgba(RGB.text, 0.08 + collapse * 0.22);
      g.beginPath();
      for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) {
        const p = see([i * 0.3, FLOOR, j * 0.3]);
        const s = 2 * p.k;
        g.moveTo(p.x - s, p.y); g.lineTo(p.x + s, p.y);
        g.moveTo(p.x, p.y - s * 0.6); g.lineTo(p.x, p.y + s * 0.6);
      }
      g.stroke();

      // Where a point is now: whole, falling, or flat on the floor.
      const where = (p: V3, roll: number): { s: V3; flat: number; edge: number } => {
        const q = turn(p, roll, 0);
        const flat = smooth(front - 0.05, front + 0.3, q[1]);
        const edge = Math.exp(-((q[1] - front) ** 2) / 0.004) * (collapse > 0 && collapse < 1 ? 1 : 0);
        const spread = 1 + (q[1] - FLOOR) * 0.45;
        const down: V3 = [q[0] * spread, FLOOR, q[2] * spread];
        const e = flat * flat;
        return { s: [q[0] + (down[0] - q[0]) * e, q[1] + (down[1] - q[1]) * e, q[2] + (down[2] - q[2]) * e], flat, edge };
      };

      const dots = (list: V3[], roll: number, base: number) => {
        for (const p of list) {
          const { s, flat, edge } = where(p, roll);
          const o = see(s);
          const near = clamp((o.z + 1.2) / 2.4);
          const whole = (base + near * 0.45 + m.mid * 0.3) * (1 - flat * 0.35);
          const a = whole * (1 - ending * flat * 0.6);
          const size = 1.2 + o.k * 0.8 + edge * 2;
          g.fillStyle = edge > 0.05 ? rgba(mix(RGB.text, RGB.amber, edge), 0.6 + edge * 0.4) : rgba(flat > 0.5 ? RGB.muted : RGB.text, a);
          g.fillRect(o.x - size / 2, o.y - size / 2, size, size);
        }
      };
      dots(globe, spin, 0.18);
      rings.forEach((ring, n) => dots(ring, spin * (1 + RINGS[n].spin * 3), 0.1));

      // The node riding each ring.
      RINGS.forEach(({ r, tilt, spin: speed }, n) => {
        const a = (still ? n * 2.1 : t * speed * 2.2) + n * 2.1;
        const p: V3 = [Math.cos(a) * r, Math.sin(a) * r * Math.sin(tilt), Math.sin(a) * r * Math.cos(tilt)];
        const { s, flat } = where(p, spin * (1 + speed * 3));
        const o = see(s);
        g.fillStyle = INK.bg;
        g.strokeStyle = rgba(flat > 0.5 ? RGB.muted : RGB.amber, 0.9);
        g.fillRect(o.x - 4, o.y - 4, 8, 8);
        g.strokeRect(o.x - 4, o.y - 4, 8, 8);
      });

      // The front itself, where it cuts the globe.
      if (collapse > 0 && collapse < 1 && Math.abs(front) < 1) {
        const r = Math.sqrt(1 - front * front);
        g.strokeStyle = rgba(RGB.amber, 0.7);
        g.lineWidth = 1.5;
        g.beginPath();
        for (let s = 0; s <= 96; s++) {
          const a = (s / 96) * Math.PI * 2;
          const o = see([Math.cos(a) * r, front, Math.sin(a) * r]);
          if (s) g.lineTo(o.x, o.y); else g.moveTo(o.x, o.y);
        }
        g.stroke();
      }
    },
  };
}
