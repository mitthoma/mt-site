"use client";

import { useEffect, useMemo, useRef } from 'react';
import { prefersReducedMotion } from '@/lib/motion';
import styles from './LatticeCube.module.css';

/**
 * The hero figure: the cube, drawn as a lattice. A 5 x 5 x 5 grid of points
 * joined to their neighbours, with the twelve outer edges drawn heavier. Every
 * few seconds a path is lit through it one step at a time, in amber. ML-KEM,
 * the key exchange the Post-Quantum Tracker looks for, is lattice
 * cryptography, so the shape is not arbitrary.
 *
 * Drawn as SVG so the first frame comes from the server and nothing pops in.
 * Lines and points are grouped by depth into a few paths, so a frame is a
 * handful of attribute writes, not hundreds. The loop runs only while the cube
 * is on screen, the tab is visible and motion is allowed. With reduced motion
 * it is one still frame with the path fully drawn.
 */

const N = 5; // points per edge
const SIZE = 400; // drawing space
const C = SIZE / 2;
const UNIT = 104; // pixels per half-edge before perspective
const CAMERA = 7.5;
const TILT = -0.38; // radians, how far the top leans toward the viewer
const START = 0.62; // yaw of the first frame
const SPIN = 0.16; // radians per second
const BINS = 3; // depth groups for lines and points

const STEP_MS = 260; // one step of the lit path
const HOLD_MS = 2600;
const FADE_MS = 700;
const PATH_STEPS = 9;

type V3 = [number, number, number];

const idx = (x: number, y: number, z: number) => (x * N + y) * N + z;
const coord = (i: number) => (i / (N - 1)) * 2 - 1;

function buildLattice() {
  const points: V3[] = [];
  for (let x = 0; x < N; x++)
    for (let y = 0; y < N; y++)
      for (let z = 0; z < N; z++) points.push([coord(x), coord(y), coord(z)]);

  const inner: Array<[number, number]> = [];
  const hull: Array<[number, number]> = [];
  const onEdge = (a: number[], b: number[]) => {
    // An edge of the cube: the two ends share two coordinates that are both at a face.
    let atFace = 0;
    for (let k = 0; k < 3; k++) if (a[k] === b[k] && (a[k] === 0 || a[k] === N - 1)) atFace++;
    return atFace === 2;
  };
  for (let x = 0; x < N; x++)
    for (let y = 0; y < N; y++)
      for (let z = 0; z < N; z++) {
        const here = [x, y, z];
        const steps: number[][] = [[x + 1, y, z], [x, y + 1, z], [x, y, z + 1]];
        for (const s of steps) {
          if (s.some((v) => v >= N)) continue;
          const pair: [number, number] = [idx(x, y, z), idx(s[0], s[1], s[2])];
          (onEdge(here, s) ? hull : inner).push(pair);
        }
      }

  const corners: number[] = [];
  for (const x of [0, N - 1]) for (const y of [0, N - 1]) for (const z of [0, N - 1]) corners.push(idx(x, y, z));
  return { points, inner, hull, corners };
}

/** A walk of unit steps that never revisits a point. Seeded so the server and the first client frame agree. */
function walk(seed: number): number[] {
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const at = [0, 0, 0].map(() => Math.floor(rand() * N));
  const path = [idx(at[0], at[1], at[2])];
  const seen = new Set(path);
  for (let n = 0; n < PATH_STEPS; n++) {
    const options: number[][] = [];
    for (let k = 0; k < 3; k++)
      for (const d of [-1, 1]) {
        const next = [...at];
        next[k] += d;
        if (next[k] < 0 || next[k] >= N) continue;
        if (seen.has(idx(next[0], next[1], next[2]))) continue;
        options.push(next);
      }
    if (!options.length) break;
    const pick = options[Math.floor(rand() * options.length)];
    at[0] = pick[0];
    at[1] = pick[1];
    at[2] = pick[2];
    const i = idx(at[0], at[1], at[2]);
    path.push(i);
    seen.add(i);
  }
  return path;
}

interface Projected {
  sx: number;
  sy: number;
  z: number;
}

function project([x, y, z]: V3, yaw: number, pitch: number): Projected {
  const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
  const z1 = -x * Math.sin(yaw) + z * Math.cos(yaw);
  const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
  const z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
  const k = CAMERA / (CAMERA - z2);
  return { sx: C + x1 * UNIT * k, sy: C - y2 * UNIT * k, z: z2 };
}

const f = (v: number) => v.toFixed(1);
const bin = (z: number) => Math.min(BINS - 1, Math.max(0, Math.floor(((z + 1.75) / 3.5) * BINS)));

interface Frame {
  inner: string[];
  hull: string;
  nodes: string[];
  corners: string;
  lit: string;
  litNodes: string;
  head: { x: number; y: number } | null;
}

function frame(
  lattice: ReturnType<typeof buildLattice>,
  yaw: number,
  pitch: number,
  path: number[],
  progress: number, // 0..path.length-1, how far the lit path has been drawn
): Frame {
  const p = lattice.points.map((v) => project(v, yaw, pitch));

  const inner = Array.from({ length: BINS }, () => '');
  for (const [a, b] of lattice.inner) {
    const g = bin((p[a].z + p[b].z) / 2);
    inner[g] += `M${f(p[a].sx)} ${f(p[a].sy)}L${f(p[b].sx)} ${f(p[b].sy)}`;
  }
  let hull = '';
  for (const [a, b] of lattice.hull) hull += `M${f(p[a].sx)} ${f(p[a].sy)}L${f(p[b].sx)} ${f(p[b].sy)}`;

  const nodes = Array.from({ length: BINS }, () => '');
  const cornerSet = new Set(lattice.corners);
  p.forEach((q, i) => {
    if (cornerSet.has(i)) return;
    const r = 0.9 + bin(q.z) * 0.45;
    nodes[bin(q.z)] += `M${f(q.sx - r)} ${f(q.sy - r)}h${f(r * 2)}v${f(r * 2)}h${f(-r * 2)}z`;
  });
  let corners = '';
  for (const i of lattice.corners) {
    const q = p[i];
    corners += `M${f(q.sx - 3)} ${f(q.sy - 3)}h6v6h-6z`;
  }

  let lit = '';
  let litNodes = '';
  let head: Frame['head'] = null;
  if (path.length > 1 && progress > 0) {
    const whole = Math.floor(progress);
    const part = progress - whole;
    lit = `M${f(p[path[0]].sx)} ${f(p[path[0]].sy)}`;
    for (let n = 1; n <= Math.min(whole, path.length - 1); n++) lit += `L${f(p[path[n]].sx)} ${f(p[path[n]].sy)}`;
    let hx = p[path[Math.min(whole, path.length - 1)]].sx;
    let hy = p[path[Math.min(whole, path.length - 1)]].sy;
    if (whole < path.length - 1 && part > 0) {
      const a = p[path[whole]];
      const b = p[path[whole + 1]];
      hx = a.sx + (b.sx - a.sx) * part;
      hy = a.sy + (b.sy - a.sy) * part;
      lit += `L${f(hx)} ${f(hy)}`;
    }
    for (let n = 0; n <= Math.min(whole, path.length - 1); n++) {
      const q = p[path[n]];
      litNodes += `M${f(q.sx - 2.4)} ${f(q.sy - 2.4)}h4.8v4.8h-4.8z`;
    }
    head = { x: hx, y: hy };
  }

  return { inner, hull, nodes, corners, lit, litNodes, head };
}

export default function LatticeCube() {
  const lattice = useMemo(buildLattice, []);
  const firstPath = useMemo(() => walk(7), []);
  const first = useMemo(
    () => frame(lattice, START, TILT, firstPath, firstPath.length - 1),
    [lattice, firstPath],
  );

  const root = useRef<HTMLDivElement>(null);
  const innerRefs = useRef<Array<SVGPathElement | null>>([]);
  const nodeRefs = useRef<Array<SVGPathElement | null>>([]);
  const hullRef = useRef<SVGPathElement>(null);
  const cornerRef = useRef<SVGPathElement>(null);
  const litRef = useRef<SVGPathElement>(null);
  const litGlowRef = useRef<SVGPathElement>(null);
  const litNodeRef = useRef<SVGPathElement>(null);
  const headRef = useRef<SVGCircleElement>(null);
  const litGroupRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const still = prefersReducedMotion();
    if (still) return;

    let raf = 0;
    let onScreen = true;
    let tabVisible = document.visibilityState === 'visible';
    let last = performance.now();
    let yaw = START;
    let pitch = TILT;
    let targetYawOffset = 0;
    let targetPitch = TILT;
    let yawOffset = 0;

    let seed = 7;
    let path = firstPath;
    let cycleStart = performance.now() - (PATH_STEPS * STEP_MS); // the first path is already drawn
    const drawMs = () => (path.length - 1) * STEP_MS;

    const draw = (now: number) => {
      const t = now - cycleStart;
      let progress: number;
      let opacity = 1;
      if (t < drawMs()) progress = t / STEP_MS;
      else if (t < drawMs() + HOLD_MS) progress = path.length - 1;
      else if (t < drawMs() + HOLD_MS + FADE_MS) {
        progress = path.length - 1;
        opacity = 1 - (t - drawMs() - HOLD_MS) / FADE_MS;
      } else {
        seed += 1;
        path = walk(seed * 2654435761);
        cycleStart = now;
        progress = 0;
      }

      const fr = frame(lattice, yaw + yawOffset, pitch, path, progress);
      fr.inner.forEach((d, i) => innerRefs.current[i]?.setAttribute('d', d));
      fr.nodes.forEach((d, i) => nodeRefs.current[i]?.setAttribute('d', d));
      hullRef.current?.setAttribute('d', fr.hull);
      cornerRef.current?.setAttribute('d', fr.corners);
      litRef.current?.setAttribute('d', fr.lit || 'M0 0');
      litGlowRef.current?.setAttribute('d', fr.lit || 'M0 0');
      litNodeRef.current?.setAttribute('d', fr.litNodes || 'M0 0');
      litGroupRef.current?.setAttribute('opacity', opacity.toFixed(2));
      const head = headRef.current;
      if (head) {
        if (fr.head) {
          head.setAttribute('cx', f(fr.head.x));
          head.setAttribute('cy', f(fr.head.y));
          head.setAttribute('opacity', progress < path.length - 1 ? '1' : '0');
        } else head.setAttribute('opacity', '0');
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      yaw += SPIN * dt;
      // Ease toward wherever the pointer asks.
      yawOffset += (targetYawOffset - yawOffset) * Math.min(1, dt * 4);
      pitch += (targetPitch - pitch) * Math.min(1, dt * 4);
      draw(now);
      raf = requestAnimationFrame(tick);
    };

    const run = () => {
      cancelAnimationFrame(raf);
      if (onScreen && tabVisible) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      run();
    });
    io.observe(el);

    const onVis = () => {
      tabVisible = document.visibilityState === 'visible';
      run();
    };
    document.addEventListener('visibilitychange', onVis);

    // The whole hero steers the cube, not just the cube itself.
    const host = (el.closest('[data-hero]') as HTMLElement | null) ?? el;
    const fine = window.matchMedia('(pointer: fine)').matches;
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      targetYawOffset = ((e.clientX - r.left) / r.width - 0.5) * 0.7;
      targetPitch = TILT - ((e.clientY - r.top) / r.height - 0.5) * 0.45;
    };
    const onLeave = () => {
      targetYawOffset = 0;
      targetPitch = TILT;
    };
    if (fine) {
      host.addEventListener('pointermove', onMove, { passive: true });
      host.addEventListener('pointerleave', onLeave, { passive: true });
    }

    run();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
    };
  }, [lattice, firstPath]);

  return (
    <div className={styles.wrap} ref={root} aria-hidden="true">
      <div className={styles.glow} />
      <div className={styles.floor} />
      <svg className={styles.svg} viewBox={`0 0 ${SIZE} ${SIZE}`} focusable="false">
        <defs>
          <filter id="lattice-bloom" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.2" />
          </filter>
        </defs>
        {first.inner.map((d, i) => (
          <path key={`e${i}`} ref={(n) => { innerRefs.current[i] = n; }} d={d} className={styles[`edge${i}`]} />
        ))}
        {first.nodes.map((d, i) => (
          <path key={`n${i}`} ref={(n) => { nodeRefs.current[i] = n; }} d={d} className={styles[`node${i}`]} />
        ))}
        <path ref={hullRef} d={first.hull} className={styles.hull} />
        <path ref={cornerRef} d={first.corners} className={styles.corner} />
        <g ref={litGroupRef}>
          <path ref={litGlowRef} d={first.lit || 'M0 0'} className={styles.litGlow} filter="url(#lattice-bloom)" />
          <path ref={litRef} d={first.lit || 'M0 0'} className={styles.lit} />
          <path ref={litNodeRef} d={first.litNodes || 'M0 0'} className={styles.litNode} />
          <circle ref={headRef} r="3.4" cx="0" cy="0" opacity="0" className={styles.head} />
        </g>
      </svg>
    </div>
  );
}
