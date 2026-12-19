// Neocortex: six layers, and the columns that run through them.
//
// The cortex is built in six layers, and much of its work is done in columns
// that cross all six. Here each layer is a grid of nodes seen from above and
// to one side, the six stacked like sheets. Every time the song starts a
// phrase or lands a hit, a column fires: a line of green climbs from the
// bottom sheet to the top, and on each sheet it passes, a ring spreads out
// across the grid and lights the nodes it crosses. The sheets swell gently
// with the low end. The long build in the middle of the song keeps columns
// firing one after another.

import { INK, RGB, clamp, mix, mono, place, random, rgba, turn, type Moment, type Piece, type V3 } from '../kit';

const LAYERS = 6;
const SIDE = 11; // nodes along each side of a sheet
const GAP = 0.36; // between sheets
const CLIMB = 0.11; // seconds from one sheet to the next
const RING_SPEED = 1.1; // grid units a second
const RING_LIFE = 1.8;

interface Column { x: number; z: number; born: number; }

export function neocortex(): Piece {
  const rand = random(2604);
  const columns: Column[] = [];
  let clock = 0;
  let since = 0;
  let wasRising = false;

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
        columns.push({ x: rand() * 1.6 - 0.8, z: rand() * 1.6 - 0.8, born: clock });
        since = 0;
      }
      wasRising = rising;
      if (!still && !m.playing && since > 3.5) {
        // Paused or between tracks: now and then a single quiet column.
        columns.push({ x: rand() * 1.6 - 0.8, z: rand() * 1.6 - 0.8, born: clock });
        since = 0;
      }
      if (still && columns.length === 0) {
        for (let n = 0; n < 3; n++) columns.push({ x: rand() * 1.6 - 0.8, z: rand() * 1.6 - 0.8, born: -CLIMB * n * 2 - 0.4 });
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
              const ring = age * RING_SPEED;
              const d = Math.hypot(p[0] - c.x, p[2] - c.z);
              lit += Math.exp(-((d - ring) ** 2) / 0.03) * (1 - age / RING_LIFE);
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
        // The rings themselves, drawn on the sheet as they spread.
        g.lineWidth = 1.2;
        for (const c of columns) {
          const age = clock - c.born - layer * CLIMB;
          if (age < 0 || age > RING_LIFE) continue;
          const radius = age * RING_SPEED;
          g.strokeStyle = rgba(RGB.amber, 0.75 * (1 - age / RING_LIFE));
          g.beginPath();
          let on = false;
          for (let k = 0; k <= 64; k++) {
            const a = (k / 64) * Math.PI * 2;
            const x = c.x + Math.cos(a) * radius;
            const z = c.z + Math.sin(a) * radius;
            // Only the part of the ring that is still on the sheet.
            if (Math.abs(x) > 1 || Math.abs(z) > 1) { on = false; continue; }
            const o = place(turn([x, (layer - (LAYERS - 1) / 2) * GAP, z], yaw, pitch), cx, cy, unit, 7);
            if (on) g.lineTo(o.x, o.y); else g.moveTo(o.x, o.y);
            on = true;
          }
          g.stroke();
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
