import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProject, projects, projectUrl } from '@/content/work';
import { GITHUB_URL, SITE_URL } from '@/lib/site';
import styles from '../work.module.css';

interface Params {
  slug: string;
}

export function generateStaticParams(): Params[] {
  return projects.map((p) => ({ slug: p.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) return {};
  return {
    title: p.name,
    description: p.summary,
    alternates: { canonical: `/work/${p.slug}` },
    openGraph: { type: 'article', url: projectUrl(p.slug), title: `${p.name} · Mitchell Thomas`, description: p.summary },
    twitter: { card: 'summary_large_image', title: `${p.name} · Mitchell Thomas`, description: p.summary },
  };
}

const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const fmtDay = (iso: string) => day.format(new Date(`${iso}T00:00:00Z`));

export default async function ProjectPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) notFound();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: p.name,
    description: p.summary,
    url: projectUrl(p.slug),
    codeRepository: p.repo,
    programmingLanguage: 'TypeScript',
    dateModified: p.updated,
    author: { '@type': 'Person', name: 'Mitchell Thomas', url: SITE_URL },
  };

  return (
    <div className={styles.shell} style={{ ['--accent' as string]: p.accent }}>
      <main id="content" className={styles.container}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

        <header className={styles.head}>
          <div className={styles.headGlow} aria-hidden="true" />
          <Link href="/work" className={styles.back}>
            ← Work
          </Link>
          <h1 className={styles.name}>{p.name}</h1>
          <p className={styles.summary}>{p.summary}</p>
          <div className={styles.actions}>
            {p.live ? (
              <a className={`${styles.button} ${styles.buttonSolid}`} href={p.live} target="_blank" rel="noopener noreferrer">
                Open the live site
              </a>
            ) : null}
            <a className={styles.button} href={p.repo} target="_blank" rel="noopener noreferrer">
              Source on GitHub
            </a>
            <span className={styles.updated}>Updated {fmtDay(p.updated)}</span>
          </div>
        </header>

        <section className={styles.figuresBlock} aria-label="Numbers">
          <dl className={styles.figures}>
            {p.figures.map((f) => (
              <div key={f.label} className={styles.figure}>
                <dt>{f.label}</dt>
                <dd className={styles.figureValue}>{f.value}</dd>
                <dd className={styles.figureNote}>{f.note}</dd>
              </div>
            ))}
          </dl>
          <p className={styles.small}>{p.figuresFrom}</p>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Why</h2>
          <div className={styles.prose}>
            {p.why.map((text, i) => (
              <p key={i}>{text}</p>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>How it works</h2>
          <ol className={styles.steps}>
            {p.how.map((text, i) => (
              <li key={i}>{text}</li>
            ))}
          </ol>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>What went wrong</h2>
          <div className={styles.lessons}>
            <div className={styles.lessonsHead} aria-hidden="true">
              <span>What happened</span>
              <span>What changed</span>
            </div>
            {p.lessons.map((l, i) => (
              <div key={i} className={styles.lesson}>
                <p>
                  <span className={styles.lessonLabel}>What happened: </span>
                  {l.happened}
                </p>
                <p>
                  <span className={styles.lessonLabel}>What changed: </span>
                  {l.changed}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Shipped so far</h2>
          <ol className={styles.log}>
            {p.log.map((e, i) => (
              <li key={i} className={styles.logItem}>
                <i className={styles.logNode} aria-hidden="true" />
                <time dateTime={e.date}>{fmtDay(e.date)}</time>
                <span>
                  {e.href ? (
                    <a href={e.href} target="_blank" rel="noopener noreferrer">
                      {e.title}
                    </a>
                  ) : (
                    e.title
                  )}
                </span>
              </li>
            ))}
          </ol>
          {p.next ? (
            <p className={styles.next}>
              <b>Next:</b> {p.next}
            </p>
          ) : null}
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Run it yourself</h2>
          <p className={styles.runNote}>{p.run.note}</p>
          <div className={styles.codeFrame}>
            <div className={styles.codeBar} aria-hidden="true">
              <i />
              <span>shell</span>
            </div>
            <pre className={styles.code} tabIndex={0} aria-label="Commands to run it">
              {p.run.code}
            </pre>
          </div>
        </section>

        <footer className={styles.foot}>
          <Link href="/work">All work</Link>
          <Link href="/now">Now</Link>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        </footer>
      </main>
    </div>
  );
}
