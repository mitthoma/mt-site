import Link from 'next/link';
import { AnimatedBorderLink } from './AnimatedBorder';
import { BOOKING_PATH } from '@/content/booking';
import { consultingPackages, consultingReasons, consultingTerms, freeAudit } from '@/content/consulting';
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

        <div className={`${styles.audit} ${styles.reveal}`}>
          <div>
            <h3 className={styles.auditName}>{freeAudit.name}</h3>
            <p className={styles.packageTerms}>{freeAudit.terms}</p>
            <p className={styles.auditGets}>{freeAudit.gets}</p>
          </div>
          <AnimatedBorderLink href={BOOKING_PATH} external={false} variant="solid" className="mc-lg">Book your free AI audit</AnimatedBorderLink>
        </div>

        <ul className={`${styles.packages} ${styles.reveal}`} aria-label="Packages">
          {consultingPackages.map((p) => (
            <li key={p.name} className={styles.package}>
              <h3 className={styles.packageName}>{p.name}</h3>
              <p className={styles.packagePrice}>{p.price}</p>
              <p className={styles.packageTerms}>{p.terms}</p>
              <ul className={styles.packageItems}>
                {p.includes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <p className={styles.packagesNote}>{consultingTerms}</p>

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
