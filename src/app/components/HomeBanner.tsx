"use client";

import LatticeCube from './LatticeCube';
import { AnimatedBorderLink } from './AnimatedBorder';
import styles from '../home.module.css';

export default function HomeBanner() {
  return (
    <header className={styles.hero} data-hero>
      <div className={styles.heroInner}>
        <div className={styles.heroText}>
          <p className={styles.heroKicker}>
            <span className={styles.heroDot} aria-hidden="true" />
            Nashville, TN
          </p>
          <h1 className={styles.heroName}>Mitchell Thomas</h1>
          <p className={styles.heroRole}>
            Senior Full-Stack &amp; AI Engineer <span>— agentic systems, LLM integration, regulated industries.</span>
          </p>
          <p className={styles.heroNote}>
            8 years shipping full-stack products. Now building agent systems that replace real business processes.
          </p>
          <div className={styles.heroActions}>
            <AnimatedBorderLink href="#work" external={false} variant="solid" className="mc-lg">See the work</AnimatedBorderLink>
            <AnimatedBorderLink href="https://github.com/mitthoma" variant="quiet" className="mc-lg">GitHub</AnimatedBorderLink>
            <AnimatedBorderLink href="https://linkedin.com/in/mitchellthecoder" variant="quiet" className="mc-lg">LinkedIn</AnimatedBorderLink>
          </div>
        </div>
        <div className={styles.heroFigure}>
          <LatticeCube />
        </div>
      </div>
    </header>
  );
}
