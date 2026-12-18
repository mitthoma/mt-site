"use client";

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useActive } from '../hooks/useActive';
import styles from './Globe.module.css';

/**
 * A wireframe globe that turns slowly, with one marker for each kind of work
 * I do. One marker is lit at a time and the line under the globe names it.
 *
 * The turning is CSS only. JS holds which marker is lit, and stops everything
 * while the globe is off screen, the tab is hidden, or the visitor has asked
 * for reduced motion.
 */
const AREAS = [
  { name: 'Agents', detail: 'Orchestration, tool use, a person who signs off', lon: 20, lat: 18 },
  { name: 'Evals', detail: 'Question sets, held-out scoring, floors in CI', lon: 80, lat: -26 },
  { name: 'Backend', detail: 'Node, TypeScript, PostgreSQL', lon: 140, lat: 32 },
  { name: 'Frontend', detail: 'React, Next, Vue, Nuxt', lon: 200, lat: -12 },
  { name: 'Infrastructure', detail: 'AWS, Docker, GitHub Actions', lon: 260, lat: 40 },
  { name: 'Regulated work', detail: 'Compliance, review gates, audit trails', lon: 320, lat: -34 },
];

const MERIDIANS = [0, 30, 60, 90, 120, 150];
const SECONDS_EACH = 3.6;

export default function Globe() {
  const root = useRef<HTMLDivElement>(null);
  const active = useActive(root);
  const [lit, setLit] = useState(0);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setLit((i) => (i + 1) % AREAS.length), SECONDS_EACH * 1000);
    return () => clearInterval(timer);
  }, [active]);

  const area = AREAS[lit];
  return (
    <div className={styles.wrap} ref={root} style={{ '--play': active ? 'running' : 'paused' } as CSSProperties}>
      <div className={styles.stage} aria-hidden="true">
        <div className={styles.tilt}>
          <div className={styles.globe}>
            {MERIDIANS.map((deg) => (
              <div key={deg} className={`${styles.ring} ${deg === 90 ? styles.strong : ''}`} style={{ transform: `rotateY(${deg}deg)` }} />
            ))}
            <div className={`${styles.ring} ${styles.strong} ${styles.equator}`} />
            <div className={`${styles.ring} ${styles.north}`} />
            <div className={`${styles.ring} ${styles.south}`} />
            <div className={`${styles.ring} ${styles.farNorth}`} />
            <div className={`${styles.ring} ${styles.farSouth}`} />
            {AREAS.map((a, i) => (
              <div
                key={a.name}
                className={`${styles.marker} ${i === lit ? styles.lit : ''}`}
                style={{ '--lon': `${a.lon}deg`, '--lat': `${a.lat}deg` } as CSSProperties}
              />
            ))}
          </div>
        </div>
      </div>
      {/* The caption changes on a timer, so it is not announced. The full list below is what a screen reader gets. */}
      <p className={styles.caption} aria-hidden="true">
        <strong>{area.name}</strong>
        <span>{area.detail}</span>
      </p>
      <ul className={styles.srOnly}>
        {AREAS.map((a) => (
          <li key={a.name}>{a.name}: {a.detail}</li>
        ))}
      </ul>
    </div>
  );
}
