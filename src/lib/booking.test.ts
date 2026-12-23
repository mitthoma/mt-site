import { describe, expect, it } from 'vitest';
import {
  BOOKING_MAX, HOURS, checkBooking, dayIn, endOf, formatDate, formatTime, formatTimeWithZone,
  formatWhen, freeTimes, isBookingId, isTimeZone, offeredTimes, sameClock,
} from './booking';

const NY = 'America/New_York';
const at = (iso: string) => Date.parse(iso);

describe('offeredTimes', () => {
  it('starts on Tuesday, January 5 at 1 PM Eastern, with eight half hours to 5 PM', () => {
    const times = offeredTimes(at('2026-12-23T23:00:00Z'));
    expect(times.slice(0, 8)).toEqual([
      '2027-01-05T18:00:00.000Z', '2027-01-05T18:30:00.000Z', '2027-01-05T19:00:00.000Z', '2027-01-05T19:30:00.000Z',
      '2027-01-05T20:00:00.000Z', '2027-01-05T20:30:00.000Z', '2027-01-05T21:00:00.000Z', '2027-01-05T21:30:00.000Z',
    ]);
    expect(times[8]).toBe('2027-01-06T18:00:00.000Z');
  });

  it('offers only Monday to Thursday, and ends every call by 5 PM', () => {
    for (const t of offeredTimes(at('2027-02-10T12:00:00Z'))) {
      expect(formatDate(t, NY)).toMatch(/^(Monday|Tuesday|Wednesday|Thursday), /);
      expect(['1', '2', '3', '4']).toContain(formatTime(t, NY).split(':')[0]);
      expect(at(endOf(t)) - at(t)).toBe(30 * 60_000);
    }
  });

  it('stays at 1 PM Eastern when the clocks change', () => {
    // Daylight saving starts March 14, 2027.
    const times = offeredTimes(at('2027-03-10T12:00:00Z'));
    expect(times).toContain('2027-03-11T18:00:00.000Z');
    expect(times).toContain('2027-03-15T17:00:00.000Z');
    expect(times).not.toContain('2027-03-15T21:00:00.000Z');
  });

  it('leaves out the past and anything inside the notice period', () => {
    // Tuesday 9 AM Eastern: today is too soon, tomorrow is fine.
    const morning = offeredTimes(at('2027-01-12T14:00:00Z'));
    expect(morning[0]).toBe('2027-01-13T18:00:00.000Z');
    // Midnight Eastern: 1 PM the same day is thirteen hours away.
    const midnight = offeredTimes(at('2027-01-12T05:00:00Z'));
    expect(midnight[0]).toBe('2027-01-12T18:00:00.000Z');
  });

  it('looks six weeks ahead', () => {
    const times = offeredTimes(at('2027-02-01T12:00:00Z'));
    expect(dayIn(times[times.length - 1], NY)).toBe('2027-03-11');
    // Six Mondays to Thursdays of eight, less Monday itself, which is too soon at 7 AM.
    expect(times).toHaveLength(6 * 4 * 8 - 8);
  });
});

describe('writing a time', () => {
  const t = '2027-01-05T18:00:00.000Z';

  it('gives the day and time in any zone', () => {
    expect(formatWhen(t, NY)).toBe('Tuesday, January 5, 1:00 PM EST');
    expect(formatTimeWithZone(t, 'America/Los_Angeles')).toBe('10:00 AM PST');
    expect(formatDate('2027-01-07T21:30:00.000Z', 'Asia/Tokyo')).toBe('Friday, January 8');
    expect(dayIn('2027-01-07T21:30:00.000Z', 'Asia/Tokyo')).toBe('2027-01-08');
  });

  it('knows when two zones read the same', () => {
    expect(sameClock(t, NY, 'America/Toronto')).toBe(true);
    expect(sameClock(t, NY, 'America/Chicago')).toBe(false);
  });

  it('tells a real time zone from anything else', () => {
    expect(isTimeZone('Europe/Paris')).toBe(true);
    for (const bad of ['Mars/Olympus', '', 7, undefined, 'x'.repeat(65)]) expect(isTimeZone(bad)).toBe(false);
  });
});

describe('checkBooking', () => {
  const good = { start: '2027-01-05T18:00:00.000Z', name: ' Ada ', email: 'ada@example.com', notes: ' Quotes \n', timeZone: 'Europe/Paris', elapsed: 9000, contact_ref: '' };

  it('passes a good booking through, trimmed', () => {
    expect(checkBooking(good)).toEqual({
      kind: 'send',
      request: { start: good.start, name: 'Ada', email: 'ada@example.com', notes: 'Quotes', timeZone: 'Europe/Paris' },
    });
  });

  it('falls back to Eastern for a time zone it does not know', () => {
    expect(checkBooking({ ...good, timeZone: 'nope' })).toMatchObject({ request: { timeZone: HOURS.timeZone } });
  });

  it('catches bots and stale pages like the contact form does', () => {
    expect(checkBooking({ contact_ref: 'x' })).toEqual({ kind: 'drop' });
    expect(checkBooking({ ...good, elapsed: 2999 })).toEqual({ kind: 'drop' });
    expect(checkBooking({ ...good, elapsed: undefined })).toEqual({ kind: 'reload' });
    expect(checkBooking(null)).toEqual({ kind: 'reload' });
  });

  it.each([
    ['no name', { name: ' ' }],
    ['a name that is too long', { name: 'n'.repeat(BOOKING_MAX.name + 1) }],
    ['a link for a name', { name: 'Win at https://spam.example' }],
    ['a bare www link for a name', { name: 'www.spam.example' }],
    ['markup in the name', { name: '<b>Ada</b>' }],
    ['a name on two lines', { name: 'Ada\nBcc me' }],
    ['no email', { email: '' }],
    ['a bad email', { email: 'ada@example' }],
    ['an email that is too long', { email: `${'e'.repeat(250)}@x.co` }],
    ['notes that are too long', { notes: 'n'.repeat(BOOKING_MAX.notes + 1) }],
    ['notes that are not text', { notes: 4 }],
    ['no time', { start: undefined }],
  ])('refuses %s', (_, patch) => {
    expect(checkBooking({ ...good, ...patch })).toEqual({ kind: 'invalid' });
  });

  it('takes the names people have', () => {
    for (const name of ["Siobhán O'Neill-Díaz", 'J. R. Smith Jr.', '李小龍']) expect(checkBooking({ ...good, name }).kind).toBe('send');
  });
});

describe('freeTimes', () => {
  const times = ['2027-01-05T18:00:00.000Z', '2027-01-05T18:30:00.000Z', '2027-01-05T19:00:00.000Z'];

  it('drops a time that overlaps something, and keeps one that only touches it', () => {
    expect(freeTimes(times, [{ start: '2027-01-05T18:45:00Z', end: '2027-01-05T19:00:00Z' }])).toEqual([times[0], times[2]]);
    expect(freeTimes(times, [{ start: '2027-01-05T00:00:00Z', end: '2027-01-06T00:00:00Z' }])).toEqual([]);
    expect(freeTimes(times, [])).toEqual(times);
  });
});

describe('isBookingId', () => {
  it('takes 32 hex characters and nothing else', () => {
    expect(isBookingId('0a'.repeat(16))).toBe(true);
    for (const bad of [undefined, 4, '', '0A'.repeat(16), '0a'.repeat(17), '0g'.repeat(16)]) expect(isBookingId(bad)).toBe(false);
  });
});
