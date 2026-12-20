import type { Metadata } from 'next';
import Link from 'next/link';
import { projects } from '@/content/work';
import { SITE_IMAGE } from '@/lib/og';
import { GITHUB_URL, SITE_URL } from '@/lib/site';
import styles from './work.module.css';

const TITLE = 'Work';
const DESCRIPTION =
  'Three projects I build in public: a daily scan of which well-known websites accept a post-quantum key exchange, a runner that gives one coding agent one issue and logs what it cost, and a map of U.S. data centers with federal figures for the counties around them.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/work' },
  openGraph: { type: 'website', url: `${SITE_URL}/work`, title: `${TITLE} · Mitchell Thomas`, description: DESCRIPTION, images: [SITE_IMAGE] },
  twitter: { card: 'summary_large_image', title: `${TITLE} · Mitchell Thomas`, description: DESCRIPTION, images: [SITE_IMAGE] },
};

export default function WorkIndex() {
  return (
    <div className={styles.shell}>
      <main id="content" className={styles.container}>
        <header className={styles.head}>
          <h1 className={styles.name}>Work</h1>
          <p className={styles.summary}>Four projects, all public and all running. Each page has the numbers, what went wrong, and how to run it.</p>
        </header>
        <ul className={styles.projectList}>
          {projects.map((p) => (
            <li key={p.slug} className={styles.projectRow} style={{ ['--accent' as string]: p.accent }}>
              <Link href={`/work/${p.slug}`} className={styles.projectLink}>
                <span className={styles.projectName}>
                  <i className={styles.projectMark} aria-hidden="true" />
                  {p.name}
                  <span className={styles.projectArrow} aria-hidden="true">→</span>
                </span>
                <span className={styles.projectSummary}>{p.summary}</span>
              </Link>
            </li>
          ))}
        </ul>
        <footer className={styles.foot}>
          <Link href="/">Home</Link>
          <Link href="/now">Now</Link>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        </footer>
      </main>
    </div>
  );
}
