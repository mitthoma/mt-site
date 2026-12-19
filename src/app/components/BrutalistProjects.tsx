"use client";

import Link from 'next/link';
import MiniTerminal from './MiniTerminal';
import { missions } from '@/content/missions';
import styles from '../home.module.css';

/**
 * Selected work. Each card is a typed terminal, the name and one line. The
 * border lights where the pointer is: one listener on the grid writes the
 * pointer position into the hovered card's --mx / --my, and CSS does the rest.
 */
export default function BrutalistProjects() {
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const card = (e.target as HTMLElement).closest<HTMLElement>('article');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  return (
    <section id="work" className={styles.section} aria-labelledby="work-title">
      <div className={styles.inner}>
        <div className={styles.reveal}>
          <p className={styles.kicker}><span aria-hidden="true">#</span>work</p>
          <h2 id="work-title" className={styles.title}>Selected work</h2>
          <p className={styles.lede}>Four projects I build in public. All are running.</p>
        </div>

        <div className={styles.cards} onPointerMove={onMove}>
          {missions.map((m) => (
            <article key={m.codename} className={`${styles.card} ${styles.reveal}`}>
              <div className={styles.cardTerm}>
                <MiniTerminal codeLines={m.terminal} title={m.codename.toLowerCase()} />
              </div>
              <div className={styles.cardBody}>
                <h3 className={styles.cardName}>
                  {m.href ? (
                    <Link href={m.href}>
                      {m.codename}
                      <span className={styles.cardArrow} aria-hidden="true">→</span>
                    </Link>
                  ) : (
                    m.codename
                  )}
                </h3>
                <p className={styles.cardRole}>{m.role}</p>
                <p className={styles.cardTech}>{m.tech}</p>
              </div>
            </article>
          ))}
        </div>

        <p className={styles.more}>
          <Link href="/work">All work <span aria-hidden="true">→</span></Link>
        </p>
      </div>
    </section>
  );
}
