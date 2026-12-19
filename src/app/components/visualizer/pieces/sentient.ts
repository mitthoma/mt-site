// Sentient: a network waking up.
//
// A cloud of nodes inside the outline of the hero's cube. At the start of
// the song only the middle of it is joined up; as the song goes on the
// connections grow outward until the whole thing is wired. Signals run along
// the connections and light each node they reach, more of them the busier
// the song is, and a signal often carries on from where it lands, so chains
// of thought run through the net. When the song's weight moves from the low
// end to the high end, the signals cool from amber to green.

import { INK, RGB, clamp, mix, place, random, rgba, smooth, turn, type Moment, type Piece, type V3 } from '../kit';

const NODES = 150;
const LINKS = 3;
const MAX_SIGNALS = 70;

interface Signal { a: number; b: number; at: number; speed: number; }

export function sentient(): Piece {
  const rand = random(1701);
  const nodes: V3[] = [];
  while (nodes.length < NODES) {
    // Anywhere inside the cube, a little thinner toward its corners.
    const p: V3 = [rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1];
    if (Math.hypot(p[0], p[1], p[2]) > 1.35 || Math.hypot(p[0], p[1], p[2]) < 0.06) continue;
    nodes.push([p[0] * 0.92, p[1] * 0.92, p[2] * 0.92]);
  }
  // Each node joins its nearest few. A link wakes when the song has come far enough out from the middle.
  const links: { a: number; b: number; wake: number }[] = [];
  const seen = new Set<string>();
  nodes.forEach((p, i) => {
    const near = nodes
      .map((q, j) => ({ j, d: Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) }))
      .filter((n) => n.j !== i)
      .sort((x, y) => x.d - y.d)
      .slice(0, LINKS);
    for (const { j } of near) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const q = nodes[j];
      const out = Math.max(Math.hypot(...p), Math.hypot(...q)) / 1.16;
      links.push({ a: i, b: j, wake: out * 0.85 + rand() * 0.15 });
    }
  });
  const neighbours: number[][] = nodes.map(() => []);
  links.forEach((l, i) => { neighbours[l.a].push(i); neighbours[l.b].push(i); });

  const flash = new Float32Array(NODES);
  const signals: Signal[] = [];
  let owed = 0;
  const corners: V3[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) corners.push([x, y, z]);
  const edges: [number, number][] = [];
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
    const d = corners[i].reduce((n, v, k) => n + (v !== corners[j][k] ? 1 : 0), 0);
    if (d === 1) edges.push([i, j]);
  }

  return {
    accent: INK.amber,
    draw(g, m: Moment) {
      const { W, H, t, dt, still } = m;
      // A third of the net is awake from the start; the rest wakes over the first four fifths of the song.
      const awake = 0.42 + smooth(0, 0.8, m.progress) * 0.6;
      const live = (l: { wake: number }) => l.wake <= awake;
      const cool = smooth(-0.05, 0.25, m.high - m.low);
      const signalColour = mix(RGB.amber, RGB.mint, cool);
      const yaw = 0.62 + t * 0.07;
      const pitch = -0.38 + Math.sin(t * 0.05) * 0.08;
      const unit = Math.min(W, H) * 0.21 * (1 + m.low * 0.04);
      const cx = W / 2, cy = H * 0.45;
      const at = nodes.map((p) => place(turn(p, yaw, pitch), cx, cy, unit, 9));

      // The outline of the cube, as on the home page.
      const box = corners.map((p) => place(turn(p, yaw, pitch), cx, cy, unit, 9));
      g.lineWidth = 1;
      g.strokeStyle = rgba(RGB.text, 0.22);
      g.beginPath();
      for (const [i, j] of edges) { g.moveTo(box[i].x, box[i].y); g.lineTo(box[j].x, box[j].y); }
      g.stroke();
      g.fillStyle = INK.bg;
      g.strokeStyle = rgba(RGB.text, 0.5);
      for (const c of box) { g.fillRect(c.x - 3, c.y - 3, 6, 6); g.strokeRect(c.x - 3, c.y - 3, 6, 6); }

      // Links, in three depths so the far ones sit back.
      for (let band = 0; band < 3; band++) {
        g.strokeStyle = rgba(RGB.text, 0.06 + band * 0.07);
        g.beginPath();
        for (const l of links) {
          if (!live(l)) continue;
          const z = (at[l.a].z + at[l.b].z) / 2;
          if (Math.min(2, Math.floor((z + 1) * 1.5)) !== band) continue;
          g.moveTo(at[l.a].x, at[l.a].y);
          g.lineTo(at[l.b].x, at[l.b].y);
        }
        g.stroke();
      }

      // Signals. More of them when the song is busy. With reduced motion, a still scatter of lit nodes instead.
      if (!still) {
        owed += dt * (1.5 + m.mid * 16 + m.rise * 30);
        while (owed >= 1 && signals.length < MAX_SIGNALS) {
          owed -= 1;
          const choices = links.filter(live);
          if (!choices.length) break;
          const l = choices[Math.floor(rand() * choices.length)];
          const forward = rand() < 0.5;
          signals.push({ a: forward ? l.a : l.b, b: forward ? l.b : l.a, at: 0, speed: 1.2 + rand() * 1.6 });
        }
        owed = Math.min(owed, 3);
      }
      g.lineWidth = 1.5;
      for (let i = signals.length - 1; i >= 0; i--) {
        const s = signals[i];
        s.at += dt * s.speed;
        const p = at[s.a], q = at[s.b];
        if (s.at >= 1) {
          flash[s.b] = 1;
          signals.splice(i, 1);
          // Often the thought carries on.
          if (rand() < 0.55 + m.mid * 0.3 && signals.length < MAX_SIGNALS) {
            const next = neighbours[s.b].map((k) => links[k]).filter((l) => live(l) && l.a !== s.a && l.b !== s.a);
            if (next.length) {
              const l = next[Math.floor(rand() * next.length)];
              signals.push({ a: s.b, b: l.a === s.b ? l.b : l.a, at: 0, speed: s.speed });
            }
          }
          continue;
        }
        const tail = Math.max(0, s.at - 0.35);
        g.strokeStyle = rgba(signalColour, 0.9);
        g.beginPath();
        g.moveTo(p.x + (q.x - p.x) * tail, p.y + (q.y - p.y) * tail);
        g.lineTo(p.x + (q.x - p.x) * s.at, p.y + (q.y - p.y) * s.at);
        g.stroke();
      }
      if (still) {
        const r = random(Math.floor(m.progress * 40));
        for (let i = 0; i < NODES; i++) flash[i] = r() < 0.08 + m.mid * 0.1 ? 0.8 : 0;
      }

      // Nodes, far ones first. Square, like every node on the site.
      const order = at.map((p, i) => i).sort((a, b) => at[a].z - at[b].z);
      for (const i of order) {
        const p = at[i];
        const lit = flash[i];
        const s = 1.6 + p.k * 1.4;
        if (lit > 0.02) {
          g.strokeStyle = rgba(signalColour, 0.5 * lit);
          g.lineWidth = 1;
          g.strokeRect(p.x - s * 2.2, p.y - s * 2.2, s * 4.4, s * 4.4);
          g.fillStyle = rgba(mix(RGB.text, signalColour, lit), 0.6 + 0.4 * lit);
        } else {
          g.fillStyle = rgba(RGB.text, clamp(0.25 + (p.z + 1) * 0.25));
        }
        g.fillRect(p.x - s / 2, p.y - s / 2, s, s);
        if (!still) flash[i] = Math.max(0, lit - dt * 1.6);
      }
    },
  };
}
