import type { Metadata } from 'next';
import Link from 'next/link';
import { BOOKING_PATH } from '@/content/booking';
import { CONSULTING_PATH, freeAudit } from '@/content/consulting';
import { sectionMetadata } from '@/lib/og';
import BookingForm from './BookingForm';
import styles from './book.module.css';

const TITLE = 'Book your free AI audit';

export const metadata: Metadata = sectionMetadata({
  path: BOOKING_PATH,
  title: TITLE,
  shareTitle: `${TITLE} · Mitchell Thomas`,
  description: 'Pick a time for a free 30-minute AI audit with Mitchell Thomas: the one job in your business most worth handing to AI, and a rough cost.',
});

export default function BookPage() {
  return (
    <div className={styles.shell}>
      <main id="content" className={styles.container}>
        <nav className={styles.nav} aria-label="Book">
          <Link href={CONSULTING_PATH}>← Consulting</Link>
        </nav>
        <h1 className={styles.title}>{TITLE}</h1>
        <p className={styles.terms}>{freeAudit.terms}</p>
        <p className={styles.lede}>{freeAudit.gets}</p>
        <BookingForm />
      </main>
    </div>
  );
}
