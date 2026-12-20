import type { Metadata } from 'next';
import Link from 'next/link';
import { formatDate } from '@/lib/blog';
import { getNow } from '@/lib/now';
import { SITE_IMAGE } from '@/lib/og';
import { renderMdx } from '@/lib/mdx';
import { GITHUB_URL, SITE_URL, sourceFile } from '@/lib/site';
import styles from '../blog/blog.module.css';

const TITLE = 'Now';
const DESCRIPTION =
  "What Mitchell Thomas is building, learning, and looking for right now. Updated weekly.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/now' },
  openGraph: {
    type: 'website',
    url: `${SITE_URL}/now`,
    title: `${TITLE} · Mitchell Thomas`,
    description: DESCRIPTION,
    images: [SITE_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${TITLE} · Mitchell Thomas`,
    description: DESCRIPTION,
    images: [SITE_IMAGE],
  },
};

export default async function NowPage() {
  const now = getNow();
  const Content = await renderMdx(now.content);

  return (
    <div className={styles.shell}>
      <main id="content" className={styles.container}>
        <p className={styles.prompt}>mitchell@localhost:~$ cat ./now.mdx</p>
        <nav className={styles.nav} aria-label="Now">
          <Link href="/">← Home</Link>
          <Link href="/work">Work</Link>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        </nav>
        <h1 className={styles.title}>Now</h1>
        <p className={styles.lede}>
          What I&apos;m building, learning, and looking for — one paragraph each, updated weekly.{' '}
          <a
            href="https://nownownow.com/about"
            className={styles.navLink}
            style={{ color: '#fff', borderBottomColor: '#4b5563' }}
            target="_blank"
            rel="noopener noreferrer"
          >
            It&apos;s a /now page.
          </a>
        </p>
        <p className={styles.meta}>
          Updated <time dateTime={now.updated}>{formatDate(now.updated)}</time>
        </p>
        <div className={styles.body}>
          <Content />
        </div>
        <footer className={styles.footer}>
          <Link href="/" className={styles.navLink}>
            ← Home
          </Link>
          <a
            href={sourceFile('src/content/now.mdx')}
            className={styles.navLink}
            target="_blank"
            rel="noopener noreferrer"
          >
            Source on GitHub
          </a>
        </footer>
      </main>
    </div>
  );
}
