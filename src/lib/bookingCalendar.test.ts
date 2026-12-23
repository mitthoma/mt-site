import { beforeEach, describe, expect, it } from 'vitest';
import { fakeGoogleCalendar } from '../../test/googleCalendar';
import { createBookingCalendar, isCalendarUrl, type NewBooking } from './bookingCalendar';

let google: ReturnType<typeof fakeGoogleCalendar>;
let calendar: ReturnType<typeof createBookingCalendar>;

const day = 24 * 3600_000;
const time = (halfHours: number) => new Date(Math.ceil(Date.now() / day) * day + 7 * day + halfHours * 1800_000).toISOString();
const call = (n: number, patch: Partial<NewBooking> = {}): NewBooking => ({
  id: String(n).padStart(32, '0'), start: time(n), end: time(n + 1), name: 'Ada', email: `ada${n}@example.com`, notes: '',
  timeZone: 'America/New_York', title: 'Free AI audit: Ada', description: 'x', ...patch,
});

beforeEach(() => {
  google = fakeGoogleCalendar();
  calendar = createBookingCalendar(google);
});

describe('the booking calendar script', () => {
  it('adds a call with its own Meet link, and reports it busy', async () => {
    const answer = await calendar.book(call(1));
    expect(answer).toMatchObject({ outcome: 'ok', booking: { id: call(1).id, start: time(1), end: time(2), email: 'ada1@example.com', sequence: 0 } });
    const second = await calendar.book(call(3));
    const links = [answer, second].map((a) => (a.outcome === 'ok' ? a.booking.meetingUrl : ''));
    expect(links[0]).toMatch(/^https:\/\/meet\.google\.com\//);
    expect(await calendar.busy(time(0), time(9))).toEqual([{ start: time(1), end: time(2) }, { start: time(3), end: time(4) }]);
  });

  it('waits for a Meet link that comes late, and takes the call back when none comes', async () => {
    google.state.meetAfter = 3;
    expect(await calendar.book(call(1))).toMatchObject({ outcome: 'ok', booking: { meetingUrl: expect.stringMatching(/^https/) } });
    google.state.meetAfter = 99;
    await expect(calendar.book(call(3))).rejects.toThrow('Google made no Meet link');
    expect(google.active()).toHaveLength(1);
  });

  it('refuses a time that a booking or anything else on the calendar touches', async () => {
    await calendar.book(call(1));
    google.add('dentist', time(4), time(6));
    expect(await calendar.book(call(2, { start: time(1), end: time(2) }))).toEqual({ outcome: 'taken' });
    expect(await calendar.book(call(5))).toEqual({ outcome: 'taken' });
    expect(await calendar.book(call(6))).toMatchObject({ outcome: 'ok' });
  });

  it('holds one upcoming call per email address', async () => {
    await calendar.book(call(1));
    expect(await calendar.book(call(5, { email: 'ADA1@example.com' }))).toEqual({ outcome: 'already' });
  });

  it('stops after twenty new bookings in a day', async () => {
    for (let n = 1; n <= 20; n++) expect(await calendar.book(call(n))).toMatchObject({ outcome: 'ok' });
    expect(await calendar.book(call(30))).toEqual({ outcome: 'full' });
  });

  it('moves a call, even onto a time that overlaps its own', async () => {
    await calendar.book(call(1));
    await calendar.book(call(5));
    expect(await calendar.move(call(1).id, time(1.5), time(2.5))).toMatchObject({ outcome: 'ok', booking: { start: time(1.5), sequence: 1 } });
    expect(await calendar.move(call(1).id, time(5), time(6))).toEqual({ outcome: 'taken' });
    google.add('dentist', time(8), time(9));
    expect(await calendar.move(call(1).id, time(8), time(9))).toEqual({ outcome: 'taken' });
    expect(await calendar.move('f'.repeat(32), time(9), time(10))).toEqual({ outcome: 'gone' });
  });

  it('cancels a call once, and frees its time', async () => {
    await calendar.book(call(1));
    expect(await calendar.cancel(call(1).id)).toMatchObject({ email: 'ada1@example.com' });
    expect(await calendar.cancel(call(1).id)).toBeNull();
    expect(await calendar.find(call(1).id)).toBeNull();
    expect(await calendar.book(call(1, { id: 'e'.repeat(32) }))).toMatchObject({ outcome: 'ok' });
  });

  it('never shows or cancels an event the site did not book', async () => {
    google.add('a'.repeat(32), time(1), time(2));
    expect(await calendar.find('a'.repeat(32))).toBeNull();
    expect(await calendar.cancel('a'.repeat(32))).toBeNull();
    expect(google.active()).toHaveLength(1);
  });

  it('refuses a calendar it cannot read, rather than calling it free', async () => {
    google.state.calendarErrors = true;
    await expect(calendar.busy(time(0), time(9))).rejects.toThrow('Cannot read calendar');
    await expect(calendar.book(call(1))).rejects.toThrow('Cannot read calendar');
  });

  it('answers only with the right secret, and only the actions it knows', async () => {
    await expect(createBookingCalendar({ url: google.url, secret: 'guess' }).busy(time(0), time(1))).rejects.toThrow('wrong secret');
    expect(google.doPost(JSON.stringify({ secret: 'secret', action: 'toString' }))).toEqual({ error: 'unknown action' });
    expect(google.doPost('not json').error).toBeTruthy();
    const fresh = fakeGoogleCalendar({ secret: '' });
    expect(fresh.doPost(JSON.stringify({ action: 'busy' }))).toEqual({ error: 'wrong secret' });
  });

  it('makes its secret once and logs it for the site settings', () => {
    const fresh = fakeGoogleCalendar({ secret: '' });
    fresh.setup();
    fresh.setup();
    const secret = fresh.props.get('SECRET');
    expect(secret).toMatch(/^[0-9a-f]{64}$/);
    expect(fresh.logged).toEqual(Array(2).fill(`BOOKING_CALENDAR_SECRET is ${secret}`));
  });
});

describe('createBookingCalendar', () => {
  it('treats an HTML error page as a failure', async () => {
    google.state.down = true;
    await expect(calendar.find('a'.repeat(32))).rejects.toThrow(/no usable reply/);
  });

  it('knows a deployed script address', () => {
    expect(isCalendarUrl('https://script.google.com/macros/s/AKfycb_x-1/exec')).toBe(true);
    for (const bad of [undefined, '', 'https://script.google.com/macros/s/x/dev', 'https://evil.example/macros/s/x/exec']) expect(isCalendarUrl(bad)).toBe(false);
  });
});
