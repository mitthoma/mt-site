import { memo } from 'react';
import Link from 'next/link';
import { CONSULTING_PATH } from '@/content/consulting';
import { GITHUB_URL, LINKEDIN_URL, SOURCE_URL } from '@/lib/site';
import styles from '../home.module.css';

function Copyright() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <p>© {new Date().getFullYear()} Mitchell Thomas</p>
        <nav className={styles.footerLinks} aria-label="Footer">
          <Link href="/work">Work</Link>
          <Link href={CONSULTING_PATH}>Consulting</Link>
          <Link href="/now">Now</Link>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
          <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer">Source</a>
        </nav>
      </div>
    </footer>
  );
}

export default memo(Copyright);
