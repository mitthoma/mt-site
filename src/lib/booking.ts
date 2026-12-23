/**
 * The rules for booking a call: which times are offered, how a time is
 * written for a person in any time zone, and what a submitted booking has to
 * look like. Shared by the picker (src/app/book) and the endpoints
 * (src/app/api/booking), so the two cannot drift apart. No I/O here.
 */
import { EMAIL_RE, HONEYPOT_FIELD, MIN_ELAPSED_MS } from './contact';

/** When I take calls. Hours are wall-clock hours in `timeZone`, so they hold through daylight saving. */
export const HOURS = {
  timeZone: 'America/New_York',
  /** first day offered, YYYY-MM-DD */
  firstDay: '2027-01-05',
  /** 0 is Sunday. Monday to Thursday. */
  weekdays: [1, 2, 3, 4],
  fromHour: 13,
  /** the last call ends by this hour */
  toHour: 17,
  /** length of a call; calls start this far apart */
  minutes: 30,
  /** nothing sooner than this, so a booking is never a surprise */
  noticeHours: 12,
  /** how far ahead the calendar goes */
  daysAhead: 42,
} as const;

export const BOOKING_MAX = { name: 80, email: 254, notes: 1000 } as const;

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** How far `timeZone` is ahead of UTC at an instant, in ms. */
function offsetAt(at: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23',
    year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(at);
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'), n('second')) - Math.floor(at / 1000) * 1000;
}

/** The calendar day an instant falls on in a time zone, YYYY-MM-DD. */
export function dayIn(at: number | string, timeZone: string): string {
  const t = new Date(at).getTime();
  return new Date(t + offsetAt(t, timeZone)).toISOString().slice(0, 10);
}

/** Every time offered as of `now`, soonest first, as UTC ISO strings. Takes no account of what is booked. */
export function offeredTimes(now: number = Date.now()): string[] {
  const { timeZone, firstDay, weekdays, fromHour, toHour, minutes, noticeHours, daysAhead } = HOURS;
  const today = dayIn(now, timeZone);
  const start = Date.parse(`${today > firstDay ? today : firstDay}T00:00:00Z`);
  const earliest = now + noticeHours * 60 * MINUTE;
  const out: string[] = [];
  for (let d = 0; d < daysAhead; d++) {
    const midnight = start + d * DAY; // the day, written as UTC
    if (!(weekdays as readonly number[]).includes(new Date(midnight).getUTCDay())) continue;
    for (let m = fromHour * 60; m + minutes <= toHour * 60; m += minutes) {
      const wall = midnight + m * MINUTE;
      const at = wall - offsetAt(wall, timeZone);
      if (at >= earliest) out.push(new Date(at).toISOString());
    }
  }
  return out;
}

export const endOf = (start: string) => new Date(Date.parse(start) + HOURS.minutes * MINUTE).toISOString();

const format = (at: string, timeZone: string, options: Intl.DateTimeFormatOptions) =>
  // Newer engines put a narrow no-break space before AM and PM. A plain space reads the same everywhere.
  new Intl.DateTimeFormat('en-US', { timeZone, ...options }).format(new Date(at)).replace(/\u202f/g, ' ');

/** "Tuesday, January 5" */
export const formatDate = (at: string, timeZone: string) => format(at, timeZone, { weekday: 'long', month: 'long', day: 'numeric' });
/** "1:00 PM" */
export const formatTime = (at: string, timeZone: string) => format(at, timeZone, { hour: 'numeric', minute: '2-digit' });
/** "1:00 PM EST" */
export const formatTimeWithZone = (at: string, timeZone: string) =>
  format(at, timeZone, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
/** "Tuesday, January 5, 1:00 PM EST" */
export const formatWhen = (at: string, timeZone: string) => `${formatDate(at, timeZone)}, ${formatTimeWithZone(at, timeZone)}`;

/** True when a clock in the two zones reads the same at that instant. */
export const sameClock = (at: string, a: string, b: string) =>
  offsetAt(Date.parse(at), a) === offsetAt(Date.parse(at), b);

export function isTimeZone(value: unknown): value is string {
  if (typeof value !== 'string' || value === '' || value.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export interface BookingRequest {
  start: string;
  name: string;
  email: string;
  notes: string;
  timeZone: string;
}

/**
 * What to do with a submitted booking. Same kinds as the contact form's
 * check: `drop` is a bot, answered as if it worked; `reload` is a stale or
 * forged page; `invalid` is a bad field.
 */
export type BookingCheck =
  | { kind: 'send'; request: BookingRequest }
  | { kind: 'drop' }
  | { kind: 'reload' }
  | { kind: 'invalid' };

// The name goes into an email to an address the visitor typed, so it must not
// be able to carry a link or a message to someone else.
const NAME_RE = /^[^<>/\\@:\r\n]+$/;

export function checkBooking(body: unknown): BookingCheck {
  const fields = (body ?? {}) as Record<string, unknown>;
  const { start, name, email, notes, timeZone, elapsed } = fields;

  const trap = fields[HONEYPOT_FIELD];
  if (typeof trap === 'string' && trap.trim() !== '') return { kind: 'drop' };
  if (typeof elapsed !== 'number' || !Number.isFinite(elapsed)) return { kind: 'reload' };
  if (elapsed < MIN_ELAPSED_MS) return { kind: 'drop' };

  if (
    typeof start !== 'string' || typeof name !== 'string' || typeof email !== 'string' || typeof notes !== 'string' ||
    !name.trim() || name.length > BOOKING_MAX.name || !NAME_RE.test(name.trim()) || /\bwww\./i.test(name) ||
    email.length > BOOKING_MAX.email || !EMAIL_RE.test(email) ||
    notes.length > BOOKING_MAX.notes
  ) {
    return { kind: 'invalid' };
  }

  return {
    kind: 'send',
    request: {
      start,
      name: name.trim(),
      email: email.trim(),
      notes: notes.trim(),
      timeZone: isTimeZone(timeZone) ? timeZone : HOURS.timeZone,
    },
  };
}

/** The times in `times` that do not touch anything in `busy`. */
export const freeTimes = (times: string[], busy: { start: string; end: string }[]) =>
  times.filter((t) => !busy.some((b) => Date.parse(b.start) < Date.parse(endOf(t)) && Date.parse(b.end) > Date.parse(t)));

/** The secret in a confirmation email's link. */
export const isBookingId = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{32}$/.test(value);
