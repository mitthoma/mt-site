// Neocortex: six layers, and the columns that run through them.
//
// The cortex is built in six layers, and much of its work is done in columns
// that cross all six. Here each layer is a grid of nodes seen from above and
// to one side, the six stacked like sheets. Every time the song starts a
// phrase or lands a hit, a column fires: a line of green climbs from the
// bottom sheet to the top, and on each sheet it passes, a ring spreads out
// across the grid and lights the nodes it crosses. The rings are square, like
// the grid they run on, and they come through broken: they jump from row to
// row instead of gliding, drop pieces, slip sideways and split into a green
// ghost, the way a signal looks when it is only just getting through. The
// sheets swell gently with the low end. The long build in the middle of the
// song keeps columns firing one after another.

import { INK, RGB, clamp, mix, mono, place, random, rgba, turn, type Moment, type Piece, type V3 } from '../kit';

const LAYERS = 6;
const SIDE = 11; // nodes along each side of a sheet
const GAP = 0.36; // between sheets
const CLIMB = 0.11; // seconds from one sheet to the next
const RING_SPEED = 1.1; // grid units a second
const RING_LIFE = 1.8;
const STEP = 2 / (SIDE - 1); // one row of the grid
const PIECES = 7; // pieces along each side of a square ring
const GLITCH_RATE = 14; // how many times a second the breakage changes

/** A number from 0 to 1 that is the same for the same three inputs. */
function hash(a: number, b: number, c: number): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** How far a ring has spread: it steps from one row of the grid to the next, and now and then sticks. */
function reach(age: number, id: number, layer: number): number {
  const steps = Math.floor((age * RING_SPEED) / (STEP / 2));
  const stuck = hash(id, layer, steps) < 0.2 ? 1 : 0;
  return Math.max(0, steps - stuck) * (STEP / 2);
}

interface Column { x: number; z: number; born: number; id: number; }

export function neocortex(): Piece {
  const rand = random(2604);
  const columns: Column[] = [];
  let clock = 0;
  let since = 0;
  let wasRising = false;
  let made = 0;
  const column = (born: number): Column => ({ x: rand() * 1.6 - 0.8, z: rand() * 1.6 - 0.8, born, id: made++ });

  const point = (layer: number, i: number, j: number, swell: number, now: number): V3 => {
    const x = (i / (SIDE - 1)) * 2 - 1;
    const z = (j / (SIDE - 1)) * 2 - 1;
    const r = Math.hypot(x, z);
    const y = (layer - (LAYERS - 1) / 2) * GAP + Math.sin(r * 5 - now * 1.4 + layer * 0.7) * 0.025 * swell;
    return [x, y, z];
  };

  return {
    accent: INK.mint,
    draw(g, m: Moment) {
      const { W, H, t, dt, still } = m;
      if (!still) clock += dt;
      since += dt;

      // A column fires at the start of each rise, and keeps firing while the song is full.
      const rising = m.rise > 0.22;
      if (!still && m.playing && ((rising && !wasRising) || (m.mid > 0.45 && since > 1.5 - m.mid))) {
        columns.push(column(clock));
        since = 0;
      }
      wasRising = rising;
      if (!still && !m.playing && since > 3.5) {
        // Paused or between tracks: now and then a single quiet column.
        columns.push(column(clock));
        since = 0;
      }
      if (still && columns.length === 0) {
        for (let n = 0; n < 3; n++) columns.push(column(-CLIMB * n * 2 - 0.4));
      }
      while (columns.length && clock - columns[0].born > CLIMB * LAYERS + RING_LIFE) columns.shift();

      const yaw = 0.7 + t * 0.035;
      const pitch = 0.5; // looking down onto the sheets
      const unit = Math.min(W, H) * 0.27;
      const cx = W / 2, cy = H * 0.47;
      const swell = 0.3 + m.low * 1.4;

      for (let layer = 0; layer < LAYERS; layer++) {
        // How lit each node on this sheet is: the rings crossing it now.
        const pts: { x: number; y: number; k: number; lit: number }[] = [];
        for (let i = 0; i < SIDE; i++) {
          for (let j = 0; j < SIDE; j++) {
            const p = point(layer, i, j, swell, clock);
            let lit = 0;
            for (const c of columns) {
              const age = clock - c.born - layer * CLIMB;
              if (age < 0 || age > RING_LIFE) continue;
              const ring = reach(age, c.id, layer);
              const d = Math.max(Math.abs(p[0] - c.x), Math.abs(p[2] - c.z));
              lit += Math.exp(-((d - ring) ** 2) / 0.012) * (1 - age / RING_LIFE);
            }
            const s = place(turn(p, yaw, pitch), cx, cy, unit, 7);
            pts.push({ x: s.x, y: s.y, k: s.k, lit: clamp(lit) });
          }
        }
        // The sheet's grid lines, faint.
        g.lineWidth = 1;
        g.strokeStyle = rgba(RGB.text, 0.03 + layer * 0.008);
        g.beginPath();
        for (let i = 0; i < SIDE; i++) {
          for (let j = 0; j < SIDE; j++) {
            const a = pts[i * SIDE + j];
            if (i + 1 < SIDE) { const b = pts[(i + 1) * SIDE + j]; g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
            if (j + 1 < SIDE) { const b = pts[i * SIDE + j + 1]; g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
          }
        }
        g.stroke();
        // The sheet's outline, heavier.
        const corner = (i: number, j: number) => pts[i * SIDE + j];
        const ring = [corner(0, 0), corner(SIDE - 1, 0), corner(SIDE - 1, SIDE - 1), corner(0, SIDE - 1)];
        g.strokeStyle = rgba(RGB.text, 0.22 + layer * 0.04);
        g.beginPath();
        ring.forEach((p, n) => (n ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
        g.closePath();
        g.stroke();
        // Nodes.
        for (const p of pts) {
          const s = 1.2 + p.k * 0.9 + p.lit * 2.2;
          g.fillStyle = p.lit > 0.05 ? rgba(mix(RGB.text, RGB.amber, p.lit), 0.35 + p.lit * 0.65) : rgba(RGB.text, 0.16);
          g.fillRect(p.x - s / 2, p.y - s / 2, s, s);
        }
        // The rings themselves: squares on the grid, coming through broken.
        const glitch = Math.floor(clock * GLITCH_RATE);
        const y = (layer - (LAYERS - 1) / 2) * GAP;
        const at = (x: number, z: number) => place(turn([x, y, z], yaw, pitch), cx, cy, unit, 7);
        for (const c of columns) {
          const age = clock - c.born - layer * CLIMB;
          if (age < 0 || age > RING_LIFE) continue;
          const radius = reach(age, c.id, layer);
          if (radius <= 0) continue;
          const life = 1 - age / RING_LIFE;
          // Now and then the whole ring tears: it splits into a green ghost a few pixels off.
          const tear = hash(c.id, layer + 50, glitch);
          const ghost = tear > 0.7 ? (tear - 0.7) * 30 : 0;
          const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
          for (let side = 0; side < 4; side++) {
            const [ax, az] = corners[side], [bx, bz] = corners[(side + 1) % 4];
            for (let k = 0; k < PIECES; k++) {
              const roll = hash(c.id * 31 + layer, side * PIECES + k, glitch);
              if (roll < 0.22) continue; // a dropped piece
              // Some pieces slip outward off the line, or slide along it.
              const out = roll > 0.86 ? 1 + (roll - 0.86) * 1.6 : 1;
              const slide = roll > 0.62 && roll < 0.7 ? (roll - 0.66) * 2 : 0;
              const f0 = k / PIECES + slide, f1 = (k + 1) / PIECES + slide;
              const x0 = c.x + (ax + (bx - ax) * f0) * radius * out, z0 = c.z + (az + (bz - az) * f0) * radius * out;
              const x1 = c.x + (ax + (bx - ax) * f1) * radius * out, z1 = c.z + (az + (bz - az) * f1) * radius * out;
              // Only what is still on the sheet.
              if (Math.max(Math.abs(x0), Math.abs(z0), Math.abs(x1), Math.abs(z1)) > 1) continue;
              const o0 = at(x0, z0), o1 = at(x1, z1);
              const hot = roll > 0.93;
              g.lineWidth = hot ? 2.4 : 1.3;
              g.strokeStyle = rgba(hot ? RGB.text : RGB.amber, (hot ? 0.95 : 0.8) * life);
              g.beginPath();
              g.moveTo(o0.x, o0.y);
              g.lineTo(o1.x, o1.y);
              g.stroke();
              if (ghost) {
                g.lineWidth = 1;
                g.strokeStyle = rgba(RGB.mint, 0.5 * life);
                g.beginPath();
                g.moveTo(o0.x + ghost, o0.y - ghost * 0.3);
                g.lineTo(o1.x + ghost, o1.y - ghost * 0.3);
                g.stroke();
              }
              // Stray blocks of noise thrown off the line.
              if (roll > 0.45 && roll < 0.5) {
                const w = 3 + (roll - 0.45) * 160;
                g.fillStyle = rgba(roll < 0.475 ? RGB.amber : RGB.mint, 0.55 * life);
                g.fillRect((o0.x + o1.x) / 2 + (roll - 0.475) * 300, (o0.y + o1.y) / 2 - 1, w, 2);
              }
            }
          }
        }
        // Small label of the layer, as roman numerals down the left edge of each sheet.
        const label = corner(0, SIDE - 1);
        g.fillStyle = rgba(RGB.muted, 0.6);
        g.font = `11px ${mono()}`;
        g.fillText(['VI', 'V', 'IV', 'III', 'II', 'I'][layer], label.x - 26, label.y + 4);
      }

      // The columns: a green line climbing through the sheets.
      for (const c of columns) {
        const age = clock - c.born;
        const reached = clamp(age / (CLIMB * (LAYERS - 1)));
        const fade = 1 - clamp((age - CLIMB * LAYERS) / RING_LIFE);
        if (fade <= 0) continue;
        const bottom = place(turn([c.x, -((LAYERS - 1) / 2) * GAP, c.z], yaw, pitch), cx, cy, unit, 7);
        const topY = -((LAYERS - 1) / 2) * GAP + reached * (LAYERS - 1) * GAP;
        const top = place(turn([c.x, topY, c.z], yaw, pitch), cx, cy, unit, 7);
        g.strokeStyle = rgba(RGB.mint, 0.9 * fade);
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(bottom.x, bottom.y);
        g.lineTo(top.x, top.y);
        g.stroke();
        g.fillStyle = rgba(RGB.mint, fade);
        g.fillRect(top.x - 3, top.y - 3, 6, 6);
      }
    },
  };
}
