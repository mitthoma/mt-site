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
// ghost, the way a signal looks when it is only just getting through.
//
// At 1:25 the song turns toward its peak, and the piece follows it. The drop
// fires every sheet at once. From there the cortex grows: new layers form
// beneath the six, the stack spreads and turns faster, columns fire faster,
// links flicker between the sheets, and a spine of light runs up the middle
// with a pulse on every kick. It is at its largest as the song peaks, just
// before two minutes, and then folds back to six as the low end drops out.

import { INK, RGB, clamp, mix, mono, place, random, rgba, smooth, turn, type Moment, type Piece, type V3 } from '../kit';

const BASE_LAYERS = 6;
const EXTRA_LAYERS = 3; // grown beneath the six at the peak
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
const SIDE = 11; // nodes along each side of a sheet
const GAP = 0.36; // between sheets
const CLIMB = 0.11; // seconds from one sheet to the next
const RING_SPEED = 1.1; // grid units a second
const RING_LIFE = 1.8;
const STEP = 2 / (SIDE - 1); // one row of the grid
const PIECES = 7; // pieces along each side of a square ring
const GLITCH_RATE = 14; // how many times a second the breakage changes
const PULSE_TIME = 0.45; // seconds for a pulse to run up the spine

// The shape of the song's climb, in seconds into the song.
const BUILD_FROM = 74; // the build-up starts
const DROP = 85.5; // the turn toward the peak
const PEAK = 116; // as big as it gets
const FOLD_FROM = 118; // the low end drops out
const FOLD_TO = 126;

/** A number from 0 to 1 that is the same for the same three inputs. */
function hash(a: number, b: number, c: number): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** How far a ring has spread: it steps from one row of the grid to the next, and now and then sticks. */
function reach(age: number, id: number, layer: number, speed: number): number {
  const steps = Math.floor((age * speed) / (STEP / 2));
  const stuck = hash(id, layer, steps) < 0.2 ? 1 : 0;
  return Math.max(0, steps - stuck) * (STEP / 2);
}

interface Column { x: number; z: number; born: number; id: number; }

export function neocortex(): Piece {
  const rand = random(2604);
  const columns: Column[] = [];
  const pulses: number[] = []; // when each pulse on the spine started
  let clock = 0;
  let since = 0;
  let wasRising = false;
  let wasKick = false;
  let lastAt = 0;
  let flash = 0; // the drop's flash, 1 fading to 0
  let yaw = 0.7;
  let made = 0;
  const column = (born: number, x = rand() * 1.6 - 0.8, z = rand() * 1.6 - 0.8): Column => ({ x, z, born, id: made++ });

  return {
    accent: INK.mint,
    draw(g, m: Moment) {
      const { W, H, dt, still } = m;
      if (!still) clock += dt;
      since += dt;

      // Where the song is in its climb. All of it follows the song's own clock, so it is right after a seek too.
      const at = m.song ? m.at : 0;
      const build = smooth(BUILD_FROM, DROP, at);
      const climb = smooth(DROP, PEAK, at);
      const fold = 1 - smooth(FOLD_FROM, FOLD_TO, at);
      const surge = (build * 0.3 + climb * 0.7) * fold; // 0 calm, 1 at the peak
      const lit = at > DROP ? fold : 0; // past the drop and not yet folded

      // The drop: every sheet fires at once.
      if (!still && m.playing && lastAt < DROP && at >= DROP && at - lastAt < 1) {
        flash = 1;
        for (let n = 0; n < 5; n++) columns.push(column(clock, (n - 2) * 0.35, n % 2 ? 0.3 : -0.3));
        columns.push(column(clock, 0, 0));
      }
      lastAt = at;
      flash = Math.max(0, flash - dt / 1.4);

      // A column fires at the start of each rise, keeps firing while the song is full, and fires faster in the climb.
      const rising = m.rise > 0.22;
      const every = Math.max(0.1, 1.5 - m.mid - surge * 1.3);
      if (!still && m.playing && ((rising && !wasRising) || (m.mid > 0.45 - surge * 0.3 && since > every))) {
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

      // In the climb, each kick sends a pulse up the spine.
      const kick = m.song ? m.song.level('low', at) - m.song.level('low', at - 0.12) > 0.08 : false;
      if (!still && m.playing && lit > 0.2 && kick && !wasKick) pulses.push(clock);
      wasKick = kick;
      while (pulses.length && clock - pulses[0] > PULSE_TIME + 0.3) pulses.shift();

      // The stack: six sheets, growing to nine. Sheet 0 is the top, layer I.
      const grown = EXTRA_LAYERS * climb * fold;
      const count = BASE_LAYERS + Math.ceil(grown - 1e-3);
      const gap = GAP + surge * 0.05;
      const middle = (BASE_LAYERS + grown - 1) / 2;
      const levelOf = (k: number) => (middle - k) * gap;
      const presence = (k: number) => (k < BASE_LAYERS ? 1 : clamp(grown - (k - BASE_LAYERS)));
      const climbTime = CLIMB * (count - 1);
      while (columns.length && clock - columns[0].born > CLIMB * count + RING_LIFE) columns.shift();

      if (!still) yaw += dt * (0.035 + surge * 0.2);
      const pitch = 0.5 - surge * 0.06;
      const height = (BASE_LAYERS + grown - 1) * gap;
      const unit = Math.min(W, H) * 0.27 * Math.min(1, 2.6 / (height + 0.8)) * (1 + flash * 0.04);
      const cx = W / 2, cy = H * 0.47;
      const ringSpeed = RING_SPEED * (1 + surge * 0.6);
      const swell = 0.3 + m.low * (1.4 + surge * 1.6);
      const see = (p: V3) => place(turn(p, yaw, pitch), cx, cy, unit, 7);
      const glitch = Math.floor(clock * GLITCH_RATE);

      const grids: { x: number; y: number; k: number; lit: number }[][] = [];
      for (let k = 0; k < count; k++) {
        const here = presence(k);
        if (here <= 0) { grids.push([]); continue; }
        const y0 = levelOf(k);
        // From the bottom sheet up: how long after a column is born it reaches this sheet.
        const delay = (count - 1 - k) * CLIMB;

        // How lit each node on this sheet is: the rings crossing it now.
        const pts: { x: number; y: number; k: number; lit: number }[] = [];
        for (let i = 0; i < SIDE; i++) {
          for (let j = 0; j < SIDE; j++) {
            const x = (i / (SIDE - 1)) * 2 - 1;
            const z = (j / (SIDE - 1)) * 2 - 1;
            const y = y0 + Math.sin(Math.hypot(x, z) * 5 - clock * (1.4 + surge * 2) + k * 0.7) * 0.025 * swell;
            let glow = flash * 0.6;
            for (const c of columns) {
              const age = clock - c.born - delay;
              if (age < 0 || age > RING_LIFE) continue;
              const ring = reach(age, c.id, k, ringSpeed);
              const d = Math.max(Math.abs(x - c.x), Math.abs(z - c.z));
              glow += Math.exp(-((d - ring) ** 2) / 0.012) * (1 - age / RING_LIFE);
            }
            const s = see([x, y, z]);
            pts.push({ x: s.x, y: s.y, k: s.k, lit: clamp(glow) });
          }
        }
        grids.push(pts);

        // The sheet's grid lines, faint.
        g.lineWidth = 1;
        g.strokeStyle = rgba(RGB.text, (0.03 + (count - 1 - k) * 0.006 + surge * 0.03) * here);
        g.beginPath();
        for (let i = 0; i < SIDE; i++) {
          for (let j = 0; j < SIDE; j++) {
            const a = pts[i * SIDE + j];
            if (i + 1 < SIDE) { const b = pts[(i + 1) * SIDE + j]; g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
            if (j + 1 < SIDE) { const b = pts[i * SIDE + j + 1]; g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); }
          }
        }
        g.stroke();
        // The sheet's outline, heavier, warming toward amber at the peak and white in the drop's flash.
        const corner = (i: number, j: number) => pts[i * SIDE + j];
        const edge = [corner(0, 0), corner(SIDE - 1, 0), corner(SIDE - 1, SIDE - 1), corner(0, SIDE - 1)];
        const warm = mix(RGB.text, RGB.amber, clamp(climb * lit * 0.8 + flash * 0.5));
        g.lineWidth = 1 + flash * 1.5;
        g.strokeStyle = rgba(warm, (0.22 + (count - 1 - k) * 0.03 + surge * 0.25 + flash * 0.5) * here);
        g.beginPath();
        edge.forEach((p, n) => (n ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
        g.closePath();
        g.stroke();
        // Nodes.
        for (const p of pts) {
          const s = 1.2 + p.k * 0.9 + p.lit * (2.2 + surge * 1.5);
          g.fillStyle = p.lit > 0.05 ? rgba(mix(RGB.text, RGB.amber, p.lit), (0.35 + p.lit * 0.65) * here) : rgba(RGB.text, (0.16 + surge * 0.14) * here);
          g.fillRect(p.x - s / 2, p.y - s / 2, s, s);
        }

        // The rings themselves: squares on the grid, coming through broken, more so in the climb.
        const at3 = (x: number, z: number) => see([x, y0, z]);
        const dropRate = 0.22 + surge * 0.12;
        for (const c of columns) {
          const age = clock - c.born - delay;
          if (age < 0 || age > RING_LIFE) continue;
          const radius = reach(age, c.id, k, ringSpeed);
          if (radius <= 0) continue;
          const life = (1 - age / RING_LIFE) * here;
          // Now and then the whole ring tears: it splits into a green ghost a few pixels off.
          const tear = hash(c.id, k + 50, glitch);
          const tearFrom = 0.7 - surge * 0.3;
          const ghost = tear > tearFrom ? (tear - tearFrom) * (30 + surge * 30) : 0;
          const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
          for (let side = 0; side < 4; side++) {
            const [ax, az] = corners[side], [bx, bz] = corners[(side + 1) % 4];
            for (let p = 0; p < PIECES; p++) {
              const roll = hash(c.id * 31 + k, side * PIECES + p, glitch);
              if (roll < dropRate) continue; // a dropped piece
              // Some pieces slip outward off the line, or slide along it.
              const out = roll > 0.86 ? 1 + (roll - 0.86) * (1.6 + surge * 1.4) : 1;
              const slide = roll > 0.62 && roll < 0.7 ? (roll - 0.66) * 2 : 0;
              const f0 = p / PIECES + slide, f1 = (p + 1) / PIECES + slide;
              const x0 = c.x + (ax + (bx - ax) * f0) * radius * out, z0 = c.z + (az + (bz - az) * f0) * radius * out;
              const x1 = c.x + (ax + (bx - ax) * f1) * radius * out, z1 = c.z + (az + (bz - az) * f1) * radius * out;
              // Only what is still on the sheet.
              if (Math.max(Math.abs(x0), Math.abs(z0), Math.abs(x1), Math.abs(z1)) > 1) continue;
              const o0 = at3(x0, z0), o1 = at3(x1, z1);
              const hot = roll > 0.93 - surge * 0.05;
              g.lineWidth = (hot ? 2.4 : 1.3) + surge * 0.8;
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
              if (roll > 0.45 && roll < 0.5 + surge * 0.04) {
                const w = 3 + (roll - 0.45) * 160;
                g.fillStyle = rgba(roll < 0.475 ? RGB.amber : RGB.mint, 0.55 * life);
                g.fillRect((o0.x + o1.x) / 2 + (roll - 0.475) * 300, (o0.y + o1.y) / 2 - 1, w, 2);
              }
            }
          }
        }
        // Small label of the layer, as roman numerals down the left edge of each sheet.
        const label = corner(0, SIDE - 1);
        g.fillStyle = rgba(k >= BASE_LAYERS ? RGB.amber : RGB.muted, 0.6 * here);
        g.font = `11px ${mono()}`;
        g.fillText(NUMERALS[k], label.x - 26, label.y + 4);
      }

      // In the climb, links flicker between the sheets, node to node, more of them the higher it gets.
      const links = Math.floor(surge * 26);
      if (links > 0) {
        const tick = Math.floor(clock * 10);
        g.lineWidth = 1;
        for (let k = 0; k + 1 < count; k++) {
          const a = grids[k], b = grids[k + 1];
          if (!a.length || !b.length) continue;
          const here = Math.min(presence(k), presence(k + 1));
          for (let n = 0; n < links; n++) {
            const idx = Math.floor(hash(k, n, tick) * SIDE * SIDE);
            const bright = hash(k + 9, n, tick);
            g.strokeStyle = rgba(bright > 0.85 ? RGB.amber : RGB.mint, (0.18 + bright * 0.4) * here * surge);
            g.beginPath();
            g.moveTo(a[idx].x, a[idx].y);
            g.lineTo(b[idx].x, b[idx].y);
            g.stroke();
          }
        }
      }

      // The spine: a beam up the middle of the stack, with a pulse on every kick.
      if (lit > 0.01) {
        const low = levelOf(count - 1), high = levelOf(0) + gap * 0.6;
        const bottom = see([0, low, 0]);
        const top = see([0, high, 0]);
        g.strokeStyle = rgba(RGB.mint, (0.15 + surge * 0.45) * lit);
        g.lineWidth = 1 + surge * 3;
        g.beginPath();
        g.moveTo(bottom.x, bottom.y);
        g.lineTo(top.x, top.y);
        g.stroke();
        for (const born of pulses) {
          const f = (clock - born) / PULSE_TIME;
          if (f < 0 || f > 1.3) continue;
          const o = see([0, low + (high - low) * Math.min(1, f), 0]);
          const fade = f > 1 ? 1 - (f - 1) / 0.3 : 1;
          const s = 5 + surge * 6;
          g.fillStyle = rgba(RGB.amber, fade);
          g.fillRect(o.x - s / 2, o.y - s / 2, s, s);
          g.strokeStyle = rgba(RGB.amber, 0.4 * fade);
          g.lineWidth = 1;
          g.strokeRect(o.x - s * 1.6, o.y - s * 1.6, s * 3.2, s * 3.2);
        }
      }

      // The columns: a green line climbing through the sheets.
      for (const c of columns) {
        const age = clock - c.born;
        const reached = clamp(age / Math.max(climbTime, 1e-3));
        const fade = 1 - clamp((age - CLIMB * count) / RING_LIFE);
        if (fade <= 0) continue;
        const bottom = see([c.x, levelOf(count - 1), c.z]);
        const topY = levelOf(count - 1) + reached * (levelOf(0) - levelOf(count - 1));
        const top = see([c.x, topY, c.z]);
        g.strokeStyle = rgba(RGB.mint, 0.9 * fade);
        g.lineWidth = 2.5 + surge * 1.5;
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
