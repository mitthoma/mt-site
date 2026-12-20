import type { Metadata } from 'next';
import { GITHUB_URL, LINKEDIN_URL } from '@/lib/site';
import styles from '../blog/blog.module.css';

export const metadata: Metadata = {
  title: 'Coming soon',
  alternates: { canonical: '/' },
};

export default function ComingSoon() {
  return (
    <div className={styles.shell}>
      <main id="content" className={styles.container}>
        <p className={styles.prompt}>mitchell@localhost:~$ git status</p>
        <p className={styles.prompt} role="status">
          On branch rebuild. Nothing to show yet.
        </p>
        <h1 className={styles.title}>Coming soon.</h1>
        <p className={styles.lede}>
          This site is down while I rebuild it around new work. It comes back when there is
          something worth reading, and not before.
        </p>
        <nav className={styles.footer} aria-label="Elsewhere">
          <a
            href={GITHUB_URL}
            className={styles.navLink}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          <a
            href={LINKEDIN_URL}
            className={styles.navLink}
            target="_blank"
            rel="noopener noreferrer"
          >
            LinkedIn
          </a>
        </nav>
      </main>
    </div>
  );
}
