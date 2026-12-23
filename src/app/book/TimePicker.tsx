"use client";

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { dayIn, formatDate, formatTime, formatTimeWithZone, HOURS, sameClock } from '@/lib/booking';
import type { Times } from './useTimes';
import styles from './book.module.css';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const monthOf = (day: string) => day.slice(0, 7);
const monthName = (month: string) =>
  new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));

/** The days of a month, with blanks before the 1st so it starts under its weekday. */
function monthGrid(month: string): (string | null)[] {
  const first = new Date(`${month}-01T00:00:00Z`);
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return [
    ...Array<null>(first.getUTCDay()).fill(null),
    ...Array.from({ length }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`),
  ];
}

interface Props {
  times: Times;
  timeZone: string;
  picked: string | null;
  onPick: (start: string) => void;
  onRetry: () => void;
}

/** A month to pick a day from, and that day's open times beside it. All in the visitor's own time zone. */
export default function TimePicker({ times, timeZone, picked, onPick, onRetry }: Props) {
  const [chosenDay, setChosenDay] = useState<string | null>(null);
  const [chosenMonth, setChosenMonth] = useState<string | null>(null);

  const byDay = useMemo(() => {
    const days = new Map<string, string[]>();
    for (const t of times.state === 'ready' ? times.times : []) {
      const day = dayIn(t, timeZone);
      days.set(day, [...(days.get(day) ?? []), t]);
    }
    return days;
  }, [times, timeZone]);

  if (times.state === 'loading') return <p className={styles.note} role="status">Loading open times…</p>;
  if (times.state === 'failed') {
    return (
      <div className={styles.note} role="alert">
        <p>{times.error} You can also <Link href="/#contact">send me a message</Link> and I&apos;ll set the time up by email.</p>
        <button type="button" className={styles.textButton} onClick={onRetry}>Try again</button>
      </div>
    );
  }

  const days = Array.from(byDay.keys());
  if (days.length === 0) {
    return <p className={styles.note} role="status">Every time in the next few weeks is taken. <Link href="/#contact">Send me a message</Link> and I&apos;ll find one.</p>;
  }

  // The first open day is shown until someone picks another one.
  const day = chosenDay !== null && byDay.has(chosenDay) ? chosenDay : days[0];
  const months = Array.from(new Set(days.map(monthOf)));
  const month = chosenMonth !== null && months.includes(chosenMonth) ? chosenMonth : monthOf(day);
  const at = months.indexOf(month);
  const open = byDay.get(day) ?? [];
  const local = sameClock(open[0], timeZone, HOURS.timeZone);

  return (
    <div className={styles.picker}>
      <div className={styles.month} role="group" aria-label={monthName(month)}>
        <div className={styles.monthHead}>
          <button type="button" className={styles.monthStep} aria-label="Earlier month" disabled={at === 0} onClick={() => setChosenMonth(months[at - 1])}>←</button>
          <p className={styles.monthName} aria-live="polite">{monthName(month)}</p>
          <button type="button" className={styles.monthStep} aria-label="Later month" disabled={at === months.length - 1} onClick={() => setChosenMonth(months[at + 1])}>→</button>
        </div>
        <div className={styles.grid}>
          {WEEKDAYS.map((w) => <span key={w} className={styles.weekday} aria-hidden="true">{w}</span>)}
          {monthGrid(month).map((d, i) => {
            if (d === null) return <span key={`blank-${i}`} aria-hidden="true" />;
            const count = byDay.get(d)?.length ?? 0;
            const number = Number(d.slice(8));
            if (count === 0) return <span key={d} className={styles.dayOff} aria-hidden="true">{number}</span>;
            return (
              <button
                key={d}
                type="button"
                className={styles.day}
                aria-pressed={d === day}
                aria-label={`${formatDate(byDay.get(d)![0], timeZone)}, ${count} open`}
                onClick={() => setChosenDay(d)}
              >
                {number}
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.times} role="group" aria-label={`Times on ${formatDate(open[0], timeZone)}`}>
        <p className={styles.timesDay}>{formatDate(open[0], timeZone)}</p>
        <ul className={styles.timeList}>
          {open.map((t) => (
            <li key={t}>
              <button type="button" className={styles.time} aria-pressed={t === picked} onClick={() => onPick(t)}>
                {formatTime(t, timeZone)}
                {local ? null : <small>{formatTimeWithZone(t, HOURS.timeZone)}</small>}
              </button>
            </li>
          ))}
        </ul>
        <p className={styles.zone}>
          {local ? 'Eastern time, same as yours.' : `Your time (${timeZone.replace(/_/g, ' ')}), with mine under it.`}
        </p>
      </div>
    </div>
  );
}
