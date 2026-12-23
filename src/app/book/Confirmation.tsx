"use client";

import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { AnimatedBorderLink } from '../components/AnimatedBorder';
import { callPlace, CHANGE_PATH, haveReady } from '@/content/booking';
import { formatDate, formatTimeWithZone, formatWhen, HOURS, sameClock } from '@/lib/booking';
import styles from './book.module.css';

export interface Booked {
  start: string;
  name: string;
  email: string;
  meetingUrl: string;
  id: string;
}

/** The day, time and place of a call. */
export function CallDetails({ call, timeZone }: { call: Booked; timeZone: string }) {
  return (
    <dl className={styles.details}>
      <div><dt>Day</dt><dd>{formatDate(call.start, timeZone)}</dd></div>
      <div><dt>Time</dt><dd>{formatTimeWithZone(call.start, timeZone)}, {HOURS.minutes} minutes</dd></div>
      {sameClock(call.start, timeZone, HOURS.timeZone) ? null : (
        <div><dt>My time</dt><dd>{formatWhen(call.start, HOURS.timeZone)}</dd></div>
      )}
      <div><dt>Where</dt><dd>{callPlace}</dd></div>
    </dl>
  );
}

/** Takes the focus when it appears, so a screen reader reads the outcome and the page scrolls to it. */
export function DoneTitle({ id, children }: { id: string; children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return <h2 id={id} ref={heading} tabIndex={-1} className={styles.doneTitle}>{children}</h2>;
}

/** What someone sees once their call is booked or moved. */
export default function Confirmation({ call, timeZone, emailed, moved = false, preview = false }: { call: Booked; timeZone: string; emailed: boolean; moved?: boolean; preview?: boolean }) {
  return (
    <section className={styles.done} aria-labelledby="booked-title">
      <p className={styles.doneKicker}>{moved ? 'moved' : 'booked'}</p>
      <DoneTitle id="booked-title">{moved ? 'Your call has a new time' : `You're booked, ${call.name}`}</DoneTitle>
      <p className={styles.doneText}>
        {preview ? 'This is a preview: nothing was booked and no email went out. '
          : emailed ? `The details, the Meet link and a calendar invite are on their way to ${call.email}. `
          : `Your time is changed, but the email to ${call.email} did not send. Keep the Meet link below, or `}
        {!preview && !emailed ? <><Link href="/#contact">send me a message</Link>.</> : null}
      </p>

      <CallDetails call={call} timeZone={timeZone} />

      <div className={styles.doneActions}>
        <AnimatedBorderLink href={call.meetingUrl} variant="solid" className="mc-lg">Join on Google Meet</AnimatedBorderLink>
        {moved || preview ? null : <Link href={`${CHANGE_PATH}#${call.id}`} className={styles.textLink}>Move or cancel the call</Link>}
      </div>

      <h3 className={styles.readyTitle}>{haveReady.title}</h3>
      <ul className={styles.ready}>
        {haveReady.items.map((item) => <li key={item}>{item}</li>)}
      </ul>
      <p className={styles.readyNote}>{haveReady.note}</p>
    </section>
  );
}
