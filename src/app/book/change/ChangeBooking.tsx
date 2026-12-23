"use client";

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatedBorderButton, AnimatedBorderLink } from '../../components/AnimatedBorder';
import { BOOKING_PATH } from '@/content/booking';
import { formatWhen } from '@/lib/booking';
import Confirmation, { CallDetails, DoneTitle, type Booked } from '../Confirmation';
import TimePicker from '../TimePicker';
import { useTimes, useTimeZone } from '../useTimes';
import styles from '../book.module.css';

interface Reply {
  booking?: Booked;
  cancelled?: boolean;
  emailed?: boolean;
  error?: string;
  retime?: boolean;
}

const GENERIC_ERROR = 'That did not go through. Please try again.';

async function ask(body: Record<string, string>): Promise<Reply> {
  try {
    const res = await fetch('/api/booking/change', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => null)) as Reply | null;
    if (res.ok && data) return data;
    return { error: typeof data?.error === 'string' ? data.error : GENERIC_ERROR, retime: data?.retime };
  } catch {
    return { error: GENERIC_ERROR };
  }
}

type View =
  | { at: 'loading' }
  | { at: 'none'; error: string }
  | { at: 'call'; call: Booked }
  | { at: 'moved'; call: Booked; emailed: boolean }
  | { at: 'cancelled'; call: Booked; emailed: boolean };

/** Where the link in a confirmation email leads: see the call, move it or cancel it. */
export default function ChangeBooking() {
  const timeZone = useTimeZone();
  const { times, reload } = useTimes();
  const [view, setView] = useState<View>({ at: 'loading' });
  const [mode, setMode] = useState<'idle' | 'move' | 'cancel'>('idle');
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const look = useCallback(async () => {
    const id = window.location.hash.slice(1);
    if (!id) {
      setView({ at: 'none', error: 'Open this page from the link in your confirmation email.' });
      return;
    }
    const reply = await ask({ action: 'look', id });
    setView(reply.booking ? { at: 'call', call: reply.booking } : { at: 'none', error: reply.error ?? GENERIC_ERROR });
  }, []);

  useEffect(() => {
    void look();
    window.addEventListener('hashchange', look);
    return () => window.removeEventListener('hashchange', look);
  }, [look]);

  if (view.at === 'loading') return <p className={styles.note} role="status">Loading your call…</p>;
  if (view.at === 'none') {
    return (
      <div className={styles.note} role="alert">
        <p>{view.error}</p>
        <p><Link href={BOOKING_PATH}>Book a new time</Link></p>
      </div>
    );
  }
  if (view.at === 'moved') return <Confirmation call={view.call} emailed={view.emailed} timeZone={timeZone} moved />;
  if (view.at === 'cancelled') {
    return (
      <section className={styles.done} aria-labelledby="cancelled-title">
        <p className={styles.doneKicker}>cancelled</p>
        <DoneTitle id="cancelled-title">Your call is cancelled</DoneTitle>
        <p className={styles.doneText}>
          {formatWhen(view.call.start, timeZone)} is off. {view.emailed ? `I sent a note to ${view.call.email} that takes it off your calendar.` : 'The email about it did not send, so take it off your calendar yourself.'}
        </p>
        <div className={styles.doneActions}>
          <AnimatedBorderLink href={BOOKING_PATH} external={false} variant="solid" className="mc-lg">Book a new time</AnimatedBorderLink>
        </div>
      </section>
    );
  }

  const { call } = view;
  const act = async (body: Record<string, string>) => {
    setBusy(true);
    setError('');
    const reply = await ask({ ...body, id: call.id });
    setBusy(false);
    if (reply.cancelled) setView({ at: 'cancelled', call, emailed: reply.emailed === true });
    else if (reply.booking) setView({ at: 'moved', call: reply.booking, emailed: reply.emailed === true });
    else {
      setError(reply.error ?? GENERIC_ERROR);
      if (reply.retime) {
        setPicked(null);
        await reload();
      }
    }
  };

  return (
    <>
      <CallDetails call={call} timeZone={timeZone} />

      {mode === 'idle' ? (
        <div className={styles.doneActions}>
          <AnimatedBorderButton variant="solid" className="mc-lg" onClick={() => setMode('move')}>Pick a new time</AnimatedBorderButton>
          <AnimatedBorderButton className="mc-lg" onClick={() => setMode('cancel')}>Cancel the call</AnimatedBorderButton>
        </div>
      ) : null}

      {mode === 'cancel' ? (
        <div className={styles.doneActions} role="group" aria-label="Cancel this call?">
          <p className={styles.ask}>Cancel this call?</p>
          <AnimatedBorderButton variant="solid" className="mc-lg" disabled={busy} onClick={() => act({ action: 'cancel' })}>{busy ? 'Cancelling…' : 'Yes, cancel it'}</AnimatedBorderButton>
          <AnimatedBorderButton className="mc-lg" disabled={busy} onClick={() => setMode('idle')}>Keep it</AnimatedBorderButton>
        </div>
      ) : null}

      {mode === 'move' ? (
        <>
          <TimePicker times={times} timeZone={timeZone} picked={picked} onPick={setPicked} onRetry={reload} />
          <div className={styles.doneActions}>
            {picked ? (
              <AnimatedBorderButton variant="solid" className="mc-lg" disabled={busy} onClick={() => act({ action: 'move', start: picked })}>
                {busy ? 'Moving…' : `Move it to ${formatWhen(picked, timeZone)}`}
              </AnimatedBorderButton>
            ) : null}
            <AnimatedBorderButton className="mc-lg" disabled={busy} onClick={() => setMode('idle')}>Keep the time I have</AnimatedBorderButton>
          </div>
        </>
      ) : null}

      <p className={styles.error} role="status">{error}</p>
    </>
  );
}
