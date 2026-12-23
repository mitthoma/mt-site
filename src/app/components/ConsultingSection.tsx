import Link from 'next/link';
import { AnimatedBorderLink } from './AnimatedBorder';
import { consultingPackages, consultingReasons } from '@/content/consulting';
import styles from '../home.module.css';

/** AI consulting: what I offer, what it costs, and why me. The words are in src/content/consulting.ts. */
export default function ConsultingSection() {
  return (
    <section id="consulting" className={styles.section} aria-labelledby="consulting-title">
      <div className={styles.inner}>
        <div className={styles.reveal}>
          <p className={styles.kicker}><span aria-hidden="true">#</span>consulting</p>
          <h2 id="consulting-title" className={styles.title}>AI that has to pay for itself</h2>
          <p className={styles.lede}>
            AI consulting for businesses. Some of your work should go to AI and some shouldn&apos;t. I find out which, then build the parts worth paying for. If a spreadsheet would do the job, I&apos;ll say so.
          </p>
        </div>

        <ul className={`${styles.packages} ${styles.reveal}`} aria-label="Packages">
          {consultingPackages.map((p) => (
            <li key={p.name} className={styles.package}>
              <h3 className={styles.packageName}>{p.name}</h3>
              <p className={styles.packagePrice}>{p.price}</p>
              <p className={styles.packageTerms}>{p.terms}</p>
              <p className={styles.packageGets}>{p.gets}</p>
            </li>
          ))}
        </ul>

        <div className={styles.packagesAction}>
          <AnimatedBorderLink href="#contact" external={false} variant="solid" className="mc-lg">Ask for the free call</AnimatedBorderLink>
        </div>

        <div className={`${styles.reasons} ${styles.reveal}`}>
          <h3 className={styles.subhead}>Why me</h3>
          <dl className={styles.stack}>
            {consultingReasons.map((r) => (
              <div key={r.title}>
                <dt>{r.title}</dt>
                <dd>
                  {r.text}
                  {r.link ? <> <Link href={r.link.href} className={styles.reasonLink}>{r.link.label}</Link></> : null}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
