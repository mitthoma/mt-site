"use client";

import Link from 'next/link';
import MiniTerminal from './MiniTerminal';
import { missions } from '@/content/missions';
import styles from '../home.module.css';

export default function BrutalistProjects() {
  return (
    <section id="work" className={styles.section}>
      <div className={styles.inner}>
        <h2 className={styles.title}>Selected work</h2>
        <p className={styles.lede}>Three projects I build in public. All are running.</p>

        <div className={styles.cards}>
          {missions.map((m) => (
            <article key={m.codename} className={styles.card}>
              <div className="mission-term" style={{ height: '210px', ['--term-h' as string]: '210px', background: '#000', position: 'relative' }}>
                <MiniTerminal codeLines={m.terminal} title={m.codename.toLowerCase()} />
              </div>
              <div className={styles.cardBody}>
                <h3 className={styles.cardName}>
                  {m.href ? <Link href={m.href}>{m.codename}</Link> : m.codename}
                </h3>
                <p className={styles.cardRole}>{m.role}</p>
                <p className={styles.cardTech}>{m.tech}</p>
              </div>
            </article>
          ))}
        </div>

        <p className={styles.more}>
          <Link href="/work">All work</Link>
        </p>
      </div>
    </section>
  );
}
