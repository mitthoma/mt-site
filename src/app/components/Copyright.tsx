import { memo } from 'react';
import Link from 'next/link';
import styles from '../home.module.css';

function Copyright() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <p>© {new Date().getFullYear()} Mitchell Thomas · Nashville, TN</p>
        <nav className={styles.footerLinks} aria-label="Footer">
          <Link href="/work">Work</Link>
          <Link href="/now">Now</Link>
          <a href="https://github.com/mitthoma" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href="https://linkedin.com/in/mitchellthecoder" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href="https://github.com/mitthoma/mt-site" target="_blank" rel="noopener noreferrer">Source</a>
        </nav>
      </div>
    </footer>
  );
}

export default memo(Copyright);
