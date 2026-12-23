import type { Metadata } from 'next';
import Link from 'next/link';
import ChangeBooking from './ChangeBooking';
import styles from '../book.module.css';

export const metadata: Metadata = {
  title: 'Move or cancel your call',
  robots: { index: false, follow: false },
};

export default function ChangeBookingPage() {
  return (
    <div className={styles.shell}>
      <main id="content" className={styles.container}>
        <nav className={styles.nav} aria-label="Your call">
          <Link href="/">← Home</Link>
        </nav>
        <h1 className={styles.title}>Your call</h1>
        <ChangeBooking />
      </main>
    </div>
  );
}
