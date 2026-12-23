"use client";

import { useEffect, useRef, useState } from 'react';
import { AnimatedBorderButton } from '../components/AnimatedBorder';
import { BOOKING_MAX, formatWhen } from '@/lib/booking';
import { HONEYPOT_FIELD } from '@/lib/contact';
import Confirmation, { type Booked } from './Confirmation';
import TimePicker from './TimePicker';
import { useTimes, useTimeZone } from './useTimes';
import styles from './book.module.css';

const GENERIC_ERROR = "I could not confirm that booking, so please don't count on it. Try again in a minute.";

/** Pick a time, say who you are, get a confirmation. */
export default function BookingForm() {
  const { times, reload } = useTimes();
  const timeZone = useTimeZone();
  const [picked, setPicked] = useState<string | null>(null);
  const [fields, setFields] = useState({ name: '', email: '', notes: '' });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ call: Booked; preview: boolean } | null>(null);
  // When the page appeared, and a field people never see. Both are bot checks.
  const openedAt = useRef(0);
  const trapRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    openedAt.current = Date.now();
  }, []);

  const pick = (start: string) => {
    setError('');
    setPicked(start);
  };

  // On a phone the form opens below the times, so bring it into view.
  useEffect(() => {
    if (picked) formRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [picked]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!picked || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...fields,
          start: picked,
          timeZone,
          elapsed: Date.now() - openedAt.current,
          [HONEYPOT_FIELD]: trapRef.current?.value ?? '',
        }),
      });
      const data = (await res.json().catch(() => null)) as { booked?: Booked; missing?: string[]; error?: string; retime?: boolean } | null;
      if (res.ok && data?.booked) {
        setDone({ call: data.booked, preview: data.missing !== undefined });
        return;
      }
      setError(typeof data?.error === 'string' ? data.error : GENERIC_ERROR);
      if (data?.retime) {
        setPicked(null);
        await reload();
      }
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setSending(false);
    }
  };

  const change = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setFields({ ...fields, [e.target.name]: e.target.value });

  if (done) return <Confirmation call={done.call} emailed preview={done.preview} timeZone={timeZone} />;

  return (
    <>
      {times.state === 'ready' && times.missing.length > 0 ? (
        <p className={styles.preview}>Preview: nothing here is booked for real until these settings are in place: {times.missing.join(', ')}.</p>
      ) : null}

      <TimePicker times={times} timeZone={timeZone} picked={picked} onPick={pick} onRetry={reload} />

      {picked ? (
        <form ref={formRef} onSubmit={submit} className={styles.form} aria-label="Your details">
          <p className={styles.formWhen}>{formatWhen(picked, timeZone)}</p>
          <div>
            <label htmlFor="book-name" className={styles.label}>Name</label>
            <input id="book-name" name="name" type="text" autoComplete="name" required maxLength={BOOKING_MAX.name} value={fields.name} onChange={change} className="mc-field" />
          </div>
          <div>
            <label htmlFor="book-email" className={styles.label}>Email</label>
            <input id="book-email" name="email" type="email" autoComplete="email" required maxLength={BOOKING_MAX.email} value={fields.email} onChange={change} className="mc-field" />
          </div>
          <div className={styles.wide}>
            <label htmlFor="book-notes" className={styles.label}>What eats your time? (optional)</label>
            <textarea id="book-notes" name="notes" rows={3} maxLength={BOOKING_MAX.notes} value={fields.notes} onChange={change} className="mc-field" style={{ resize: 'vertical' }} />
          </div>
          {/* Honeypot: off-screen and out of the tab order. People leave it empty; form-filling bots don't. */}
          <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
            <label htmlFor="book-ref">Leave this empty</label>
            <input id="book-ref" ref={trapRef} type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>
          <AnimatedBorderButton type="submit" disabled={sending} variant="solid" className="mc-lg">
            {sending ? 'Booking…' : 'Book this time'}
          </AnimatedBorderButton>
        </form>
      ) : null}

      <p className={styles.error} role="status">{error}</p>
    </>
  );
}
