// Death's End: the globe, folding down into a flat world, out in deep space.
//
// The wireframe globe from the About section, drawn in points, with three
// rings orbiting it. For the first part of the song it simply turns, its
// points brighter where the song is busy. Then, from where the song's first
// section ends, a flat front comes down through it from above. Everything the
// front passes loses its depth and falls onto a floor grid, spread out flat,
// a three-dimensional thing becoming a drawing of itself. The front glows
// amber where it cuts through. By the time the song thins out at the end,
// only the flat picture is left on the floor.
//
// All of it hangs in space. Far stars turn slowly behind it, a band of them
// like the edge of a galaxy, the brightest drawn as the site's cross marks.
// A distant sun sits in one corner of the sky. The floor is a plane of marks
// running out to the horizon. Before the fall, a small flat card drifts in
// from the dark and comes to rest above the globe; when it touches, the
// front starts to come down, a sheet of grid with the card's amber edge.

import { INK, RGB, clamp, mix, place, random, rgba, smooth, turn, type Moment, type Piece, type V3 } from '../kit';

const FLOOR = -1.3;
const MERIDIANS = 12;
const PARALLELS = 7;
const RINGS = [
  { r: 1.45, tilt: 0.35, spin: 0.21 },
  { r: 1.72, tilt: -0.5, spin: -0.14 },
  { r: 1.9, tilt: 0.7, spin: 0.09 },
];

const CAMERA = 7;
const STARS = 5200;
const SUN: V3 = (() => {
  const d: V3 = [0.38, -0.1, -1];
  const l = Math.hypot(...d);
  return [d[0] / l, d[1] / l, d[2] / l];
})();
// When the card arrives, and when the fall begins.
const CARD_FROM = 0.24;
const FALL_FROM = 0.42;

interface Star { d: V3; size: number; phase: number; rate: number; tint: 0 | 1 | 2; }

function sky(): Star[] {
  const rand = random(3141);
  const stars: Star[] = [];
  // The galaxy's band: a tilted great circle that stars crowd toward.
  const tilt = 0.5;
  for (let n = 0; n < STARS; n++) {
    let d: V3;
    if (n % 5 < 2) {
      const a = rand() * Math.PI * 2;
      const off = (rand() + rand() + rand() - 1.5) * 0.16;
      const x = Math.cos(a), z = Math.sin(a);
      d = [x, z * Math.sin(tilt) + off, z * Math.cos(tilt) - off * Math.sin(tilt)];
    } else {
      const u = rand() * 2 - 1, a = rand() * Math.PI * 2, r = Math.sqrt(1 - u * u);
      d = [Math.cos(a) * r, u, Math.sin(a) * r];
    }
    const l = Math.hypot(...d);
    const b = rand();
    stars.push({
      d: [d[0] / l, d[1] / l, d[2] / l],
      size: b > 0.985 ? 3 : b > 0.9 ? 1.6 : 1,
      phase: rand() * Math.PI * 2,
      rate: 0.6 + rand() * 2.4,
      tint: b > 0.993 ? 1 : b > 0.986 ? 2 : 0,
    });
  }
  return stars;
}

export function deathsEnd(): Piece {
  const stars = sky();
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
      const collapse = smooth(FALL_FROM, 0.9, m.progress);
      // The front: a level that comes down from above the globe to below the floor.
      const front = 2.3 - collapse * (2.3 - FLOOR + 0.2);
      const ending = smooth(0.9, 1, m.progress);
      const pitch = 0.3 + collapse * 0.25; // looking down, more steeply as the world flattens
      const unit = Math.min(W, H) * 0.21;
      const cx = W / 2, cy = H * 0.42;
      const yaw = spin * 0.15;
      const see = (p: V3) => place(turn(p, yaw, pitch), cx, cy, unit, CAMERA);
      // A direction in the sky, seen through the same camera, or null if it is behind.
      const focal = unit * CAMERA;
      // The sky turns more slowly than the globe, so the sun crosses it once over the song.
      const sky = (d: V3) => {
        const q = turn(d, yaw * 0.3, pitch);
        if (q[2] > -0.05) return null;
        return { x: cx + (q[0] / -q[2]) * focal, y: cy - (q[1] / -q[2]) * focal };
      };

      // The far stars, slowly turning with the view.
      const twinkle = 0.55 + m.high * 0.45;
      for (const st of stars) {
        const o = sky(st.d);
        if (!o || o.x < -4 || o.y < -4 || o.x > W + 4 || o.y > H + 4) continue;
        const a = (0.26 + 0.42 * (0.5 + 0.5 * Math.sin(t * st.rate + st.phase))) * twinkle * (st.size > 1 ? 1.3 : 1);
        const c = st.tint === 1 ? RGB.amber : st.tint === 2 ? RGB.mint : RGB.text;
        if (st.size >= 3) {
          g.strokeStyle = rgba(c, a + 0.2);
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(o.x - 3, o.y); g.lineTo(o.x + 3, o.y);
          g.moveTo(o.x, o.y - 3); g.lineTo(o.x, o.y + 3);
          g.stroke();
        } else {
          g.fillStyle = rgba(c, a);
          g.fillRect(o.x, o.y, st.size, st.size);
        }
      }

      // The distant sun: a hot point in rings of dots, breathing with the low end.
      const sun = sky(SUN);
      if (sun) {
        const pulse = 1 + m.low * 0.25;
        for (let ring = 1; ring <= 4; ring++) {
          const r = ring * 9 * pulse;
          const count = 10 + ring * 8;
          g.fillStyle = rgba(RGB.amber, 0.5 / ring);
          for (let k = 0; k < count; k++) {
            const a = (k / count) * Math.PI * 2 + t * 0.05 * (ring % 2 ? 1 : -1);
            g.fillRect(sun.x + Math.cos(a) * r - 0.75, sun.y + Math.sin(a) * r - 0.75, 1.5, 1.5);
          }
        }
        g.fillStyle = INK.amber;
        g.fillRect(sun.x - 2.5, sun.y - 2.5, 5, 5);
      }

      // The floor: a plane of the site's cross marks running out to the horizon,
      // brighter as more lands on it.
      g.lineWidth = 1;
      for (let i = -18; i <= 18; i++) for (let j = -18; j <= 18; j++) {
        const x = i * 0.3, z = j * 0.3;
        const far = Math.hypot(x, z);
        if (far > 5.4) continue;
        const q = turn([x, FLOOR, z], yaw, pitch);
        if (q[2] > CAMERA - 2.5) continue;
        const o = see([x, FLOOR, z]);
        const a = (0.11 + collapse * 0.22) * Math.exp(-(far * far) / 16);
        if (a < 0.01) continue;
        const s = Math.min(4, 2 * o.k);
        g.strokeStyle = rgba(RGB.text, a);
        g.beginPath();
        g.moveTo(o.x - s, o.y); g.lineTo(o.x + s, o.y);
        g.moveTo(o.x, o.y - s * 0.6); g.lineTo(o.x, o.y + s * 0.6);
        g.stroke();
      }

      // The card: a small flat square that drifts in from the dark and stops above the globe.
      const arriving = smooth(CARD_FROM, FALL_FROM, m.progress);
      if (arriving > 0 && collapse <= 0) {
        const from: V3 = [3.2, 2.6, -4], to: V3 = [0, 1.25, 0];
        const e = 1 - (1 - arriving) ** 3;
        const at: V3 = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e, from[2] + (to[2] - from[2]) * e];
        // Its wake: a dotted line back the way it came.
        g.fillStyle = rgba(RGB.amber, 0.25);
        for (let k = 1; k < 24; k++) {
          const f = Math.max(0, e - k * 0.02);
          const o = see([from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f, from[2] + (to[2] - from[2]) * f]);
          g.fillRect(o.x - 0.75, o.y - 0.75, 1.5, 1.5);
        }
        const size = 0.09, turnA = t * 0.8;
        g.strokeStyle = rgba(RGB.amber, 0.95);
        g.fillStyle = rgba(RGB.amber, 0.15);
        g.lineWidth = 1.2;
        g.beginPath();
        for (let k = 0; k <= 4; k++) {
          const a = turnA + (k * Math.PI) / 2 + Math.PI / 4;
          const o = see([at[0] + Math.cos(a) * size, at[1], at[2] + Math.sin(a) * size]);
          if (k) g.lineTo(o.x, o.y); else g.moveTo(o.x, o.y);
        }
        g.fill();
        g.stroke();
      }

      // The front, coming down: a sheet of grid, faint, with an amber edge.
      if (collapse > 0 && collapse < 1) {
        const R = 2.1;
        const fade = Math.min(1, collapse * 8) * Math.min(1, (1 - collapse) * 6);
        g.strokeStyle = rgba(RGB.amber, 0.08 * fade);
        g.lineWidth = 1;
        g.beginPath();
        for (let k = -6; k <= 6; k++) {
          const v = (k / 6) * R;
          const a0 = see([v, front, -R]), a1 = see([v, front, R]);
          const b0 = see([-R, front, v]), b1 = see([R, front, v]);
          g.moveTo(a0.x, a0.y); g.lineTo(a1.x, a1.y);
          g.moveTo(b0.x, b0.y); g.lineTo(b1.x, b1.y);
        }
        g.stroke();
        g.strokeStyle = rgba(RGB.amber, 0.4 * fade);
        g.beginPath();
        [[-R, -R], [R, -R], [R, R], [-R, R], [-R, -R]].forEach(([x, z], k) => {
          const o = see([x, front, z]);
          if (k) g.lineTo(o.x, o.y); else g.moveTo(o.x, o.y);
        });
        g.stroke();
      }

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
