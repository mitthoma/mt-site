// Neocortex: six levels, lit like a warehouse show.
//
// The cortex is built in six layers. Here they are six floors of a warehouse,
// stacked and seen from above and to one side, each drawn as a clean slab
// with its numeral. Every floor has a row of moving lights hung from the
// floor above, and their beams sweep down through the haze onto the floor
// below in the site's amber and green, in patterns that change with each
// section of the song: fanned out, rolling in a wave, crossing, chasing.
// Each time the song starts a phrase, a chase of light runs up the floors.
//
// At 1:25 the song turns toward its peak, and the show turns with it. The
// drop flashes every floor white. From there more lights come on, they move
// faster, lasers fan out from the top of the rig, and every kick strobes the
// floors. It is all on as the song peaks just before two minutes, and it
// settles back to a few slow beams as the low end drops out.

import { INK, RGB, clamp, mix, mono, place, rgba, smooth, turn, type Moment, type Piece, type Rgb, type V3 } from '../kit';

const LEVELS = 6;
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const GAP = 0.42; // between floors
const HANG = 0.86; // how far below the floor above the lights hang, as a share of GAP
const LIGHTS = 6; // moving lights per floor
const CHASE_STEP = 0.07; // seconds from one floor to the next in a chase
const LASERS = 14;

// The shape of the song's climb, in seconds into the song.
const BUILD_FROM = 74; // the build-up starts
const DROP = 85.5; // the turn toward the peak
const PEAK = 116; // all on
const FOLD_FROM = 118; // the low end drops out
const FOLD_TO = 126;

/** Which way a light points: pan around the vertical, tilt away from straight down. */
function aim(pan: number, tilt: number): V3 {
  return [Math.sin(pan) * Math.sin(tilt), -Math.cos(tilt), Math.cos(pan) * Math.sin(tilt)];
}

export function neocortex(): Piece {
  let clock = 0;
  let yaw = 0.7;
  let lastAt = 0;
  let flash = 0; // the drop, 1 fading to 0
  let strobe = 0; // a kick in the climb, 1 fading fast
  let wasKick = false;
  let wasRising = false;
  const chases: number[] = []; // when each chase up the floors started

  return {
    accent: INK.mint,
    draw(g, m: Moment) {
      const { W, H, dt, still } = m;
      if (!still) clock += dt;

      // Where the song is in its climb, from the song's own clock, so a seek lands right.
      const at = m.song ? m.at : 0;
      const build = smooth(BUILD_FROM, DROP, at);
      const climb = smooth(DROP, PEAK, at);
      const fold = 1 - smooth(FOLD_FROM, FOLD_TO, at);
      const surge = (build * 0.3 + climb * 0.7) * fold; // 0 calm, 1 at the peak
      const lit = at > DROP ? fold : 0;

      // The section of the song picks the pattern the lights move in.
      const section = m.song ? m.song.sections.filter((s) => s <= at).length : 0;
      const pattern = section % 4;

      if (!still && m.playing && lastAt < DROP && at >= DROP && at - lastAt < 1) flash = 1;
      lastAt = at;
      flash = Math.max(0, flash - dt / 1.2);

      const kick = m.song ? m.song.level('low', at) - m.song.level('low', at - 0.12) > 0.08 : false;
      if (!still && m.playing && lit > 0.2 && kick && !wasKick) strobe = 1;
      wasKick = kick;
      strobe = Math.max(0, strobe - dt / 0.12);

      const rising = m.rise > 0.22;
      if (!still && m.playing && rising && !wasRising) chases.push(clock);
      wasRising = rising;
      while (chases.length && clock - chases[0] > CHASE_STEP * LEVELS + 0.6) chases.shift();

      if (!still) yaw += dt * (0.03 + surge * 0.08);
      const pitch = 0.42;
      const unit = Math.min(W, H) * 0.27;
      const cx = W / 2, cy = H * 0.48;
      const see = (p: V3) => place(turn(p, yaw, pitch), cx, cy, unit, 7);
      const levelY = (k: number) => ((LEVELS - 1) / 2 - k) * GAP; // floor 0 is the top
      const speed = (0.5 + surge * 1.6) * (still ? 0 : 1);
      const phase = clock * speed;
      const active = Math.round(2 + surge * (LIGHTS - 2)); // lights on per floor

      // How lit a floor is by chases running up the stack.
      const chaseOn = (k: number) => {
        let v = 0;
        for (const c of chases) {
          const age = clock - c - (LEVELS - 1 - k) * CHASE_STEP;
          if (age >= 0 && age < 0.6) v = Math.max(v, 1 - age / 0.6);
        }
        return v;
      };

      // The floors: clean slabs, outline and a faint fill, with a numeral.
      for (let k = LEVELS - 1; k >= 0; k--) {
        const y = levelY(k);
        const c = [see([-1, y, -1]), see([1, y, -1]), see([1, y, 1]), see([-1, y, 1])];
        const chase = chaseOn(k);
        const white = clamp(flash + strobe * 0.6);
        g.beginPath();
        c.forEach((p, n) => (n ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
        g.closePath();
        g.fillStyle = rgba(mix(RGB.text, RGB.amber, chase * 0.6), 0.015 + chase * 0.04 + white * 0.12 + surge * 0.015);
        g.fill();
        g.lineWidth = 1 + white;
        g.strokeStyle = rgba(mix(RGB.text, RGB.amber, clamp(chase + climb * lit * 0.5)), 0.28 + chase * 0.4 + white * 0.5 + surge * 0.15);
        g.stroke();
        g.fillStyle = rgba(RGB.muted, 0.6);
        g.font = `11px ${mono()}`;
        g.fillText(NUMERALS[k], c[3].x - 26, c[3].y + 4);
      }

      // The beams: additive light, so where beams cross they burn brighter, as in haze.
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < LEVELS; k++) {
        const floor = levelY(k);
        const rig = floor + GAP * HANG; // the lights hang from the floor above (or a truss over the top)
        const drop = rig - floor;
        const chase = chaseOn(k);
        const colour: Rgb = (k + section) % 2 ? RGB.amber : RGB.mint;
        for (let i = 0; i < LIGHTS; i++) {
          // Which lights are on: the middle ones first, more as the song climbs; in a chase pattern they step along.
          const order = [2, 3, 1, 4, 0, 5][i];
          let on = order < active ? 1 : 0;
          if (pattern === 3) on = Math.floor(phase * 2 + i + k) % 3 === 0 ? 1 : on * 0.25;
          on = Math.max(on, chase);
          if (on <= 0.02) continue;

          const u = i / (LIGHTS - 1) * 2 - 1; // -1 to 1 along the rig
          const fixture: V3 = [u * 0.82, rig, -0.92];
          let pan = 0, tilt = 1;
          // Tilted well out from straight down, so the beams reach across the floor.
          if (pattern === 0) { pan = u * (0.35 + 0.2 * Math.sin(phase)); tilt = 1.0 + 0.18 * Math.sin(phase * 0.7); }
          else if (pattern === 1) { pan = 0.4 * Math.sin(phase + i * 0.6 + k * 0.4); tilt = 1.02 + 0.18 * Math.cos(phase + i * 0.6); }
          else if (pattern === 2) { pan = (i % 2 ? 1 : -1) * (0.1 + 0.4 * (0.5 + 0.5 * Math.sin(phase))); tilt = 1.1; }
          else { pan = 0.3 * Math.sin(phase * 0.5 + k); tilt = 0.85 + 0.3 * (0.5 + 0.5 * Math.sin(phase + i)); }
          const d = aim(pan, tilt);
          const len = drop / -d[1];
          const end: V3 = [fixture[0] + d[0] * len, floor, fixture[2] + d[2] * len];
          // Keep the spot on the floor.
          if (Math.abs(end[0]) > 1.05 || Math.abs(end[2]) > 1.05) continue;

          const a = see(fixture), b = see(end);
          const width = (10 + surge * 8) * b.k * (unit / 220);
          const nx = -(b.y - a.y), ny = b.x - a.x;
          const nl = Math.hypot(nx, ny) || 1;
          const ox = (nx / nl) * width, oy = (ny / nl) * width;
          const hot = clamp(strobe * 0.8 + flash);
          const c = mix(colour, RGB.text, hot);
          const power = (0.16 + surge * 0.22 + chase * 0.35 + m.low * 0.08) * on;
          const grad = g.createLinearGradient(a.x, a.y, b.x, b.y);
          grad.addColorStop(0, rgba(c, power * 1.4));
          grad.addColorStop(1, rgba(c, power * 0.25));
          g.fillStyle = grad;
          g.beginPath();
          g.moveTo(a.x, a.y);
          g.lineTo(b.x + ox, b.y + oy);
          g.lineTo(b.x - ox, b.y - oy);
          g.closePath();
          g.fill();
          // The spot where it lands: a small square on the floor.
          const s = 0.07 + surge * 0.03;
          g.beginPath();
          [[-s, -s], [s, -s], [s, s], [-s, s]].forEach(([dx, dz], n) => {
            const p = see([end[0] + dx, floor, end[2] + dz]);
            if (n) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y);
          });
          g.closePath();
          g.fillStyle = rgba(c, power * 0.9);
          g.fill();
          // The fixture itself.
          g.fillStyle = rgba(c, 0.5 + on * 0.5);
          g.fillRect(a.x - 2, a.y - 2, 4, 4);
        }
      }

      // Lasers: from the top of the rig, a fan of thin lines that turns, once the climb is under way.
      const laser = clamp((surge - 0.35) / 0.4) * (still ? 0.6 : 1);
      if (laser > 0) {
        const origin: V3 = [0, levelY(0) + GAP * 1.1, -1];
        const o = see(origin);
        g.lineWidth = 1;
        for (let n = 0; n < LASERS; n++) {
          const spread = (n / (LASERS - 1) - 0.5) * (1.6 + 0.4 * Math.sin(phase * 0.6));
          const sweep = 0.35 * Math.sin(phase * 0.8);
          const dir: V3 = [Math.sin(spread + sweep), -0.25 - 0.2 * Math.sin(phase * 0.5 + n * 0.3), Math.cos(spread + sweep)];
          const e = see([origin[0] + dir[0] * 3, origin[1] + dir[1] * 3, origin[2] + dir[2] * 3]);
          g.strokeStyle = rgba(n % 3 === 0 ? RGB.amber : RGB.mint, (0.35 + strobe * 0.4) * laser);
          g.beginPath();
          g.moveTo(o.x, o.y);
          g.lineTo(e.x, e.y);
          g.stroke();
        }
        g.fillStyle = rgba(RGB.text, 0.8 * laser);
        g.fillRect(o.x - 2.5, o.y - 2.5, 5, 5);
      }
      g.restore();
    },
  };
}
