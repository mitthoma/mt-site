/**
 * Calendar days, written as ISO strings (2026-10-24) everywhere in the
 * content: blog frontmatter, now.mdx, the /work data. A day is read as
 * midnight UTC so it never shifts with the reader's or the server's zone.
 */

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** True for a real YYYY-MM-DD day. Not for a Date, a time, or 2026-13-45. */
export function isIsoDay(value: unknown): value is string {
  return typeof value === 'string' && ISO_DAY.test(value) && !Number.isNaN(Date.parse(value));
}

/** The day as a Date at midnight UTC. */
export function utcDay(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

/** Today as YYYY-MM-DD, in UTC. */
export function todayIso(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

const DAY = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

/** "Oct 24, 2026". */
export function formatDay(iso: string): string {
  return DAY.format(utcDay(iso));
}
