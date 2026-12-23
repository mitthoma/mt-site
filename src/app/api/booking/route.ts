import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { checkBooking, endOf, freeTimes, offeredTimes } from '@/lib/booking';
import type { Booking } from '@/lib/bookingCalendar';
import { clientIp, createRateLimiter } from '@/lib/rateLimit';
import { eventText, isPreview, openCalendar, ownerMail, readSettings, sendMail, siteOrigin, visitorMail } from './desk';

// GET lists the open times. POST books one.

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // the calendar waits for Google to make the Meet link

const looks = createRateLimiter(60, 10 * 60 * 1000);
const tries = createRateLimiter(10, 10 * 60 * 1000);

const NOT_SET_UP = 'Booking is not set up yet.';
const FAILED = 'That did not go through, and nothing was booked. Please try again.';
const UNSURE = 'I could not confirm that booking, so please don\'t count on it. Try again in a minute.';

const refuse = (error: string, status: number, extra: object = {}) => NextResponse.json({ error, ...extra }, { status });
const tooMany = (retryAfter: number) =>
  NextResponse.json({ error: 'Too many tries from your connection. Give it a few minutes.' }, { status: 429, headers: { 'Retry-After': String(retryAfter) } });

export async function GET(request: Request) {
  const rate = looks(clientIp(request.headers));
  if (!rate.ok) return tooMany(rate.retryAfter);

  const times = offeredTimes();
  const config = readSettings();
  if ('missing' in config) {
    // A preview still shows the picker, and says which settings it lacks.
    if (isPreview()) return NextResponse.json({ times, missing: config.missing });
    console.error('Booking: missing settings:', config.missing.join(', '));
    return refuse(NOT_SET_UP, 503);
  }

  try {
    const busy = await openCalendar(config.settings).busy(times[0], endOf(times[times.length - 1]));
    return NextResponse.json({ times: freeTimes(times, busy) });
  } catch (err) {
    console.error('Booking:', err);
    return refuse('The calendar did not load.', 502);
  }
}

/** What the page shows once a call is booked. */
const receipt = ({ id, start, name, email, meetingUrl }: Booking) => ({ booked: { id, start, name, email, meetingUrl } });

export async function POST(request: Request) {
  const rate = tries(clientIp(request.headers));
  if (!rate.ok) return tooMany(rate.retryAfter);

  const check = checkBooking(await request.json().catch(() => null));
  switch (check.kind) {
    case 'drop':
      return NextResponse.json({ dropped: true });
    case 'reload':
      return refuse('Please reload the page and try again.', 400);
    case 'invalid':
      return refuse('I need a time, your name and a valid email.', 400);
  }
  const wanted = { ...check.request, id: randomBytes(16).toString('hex'), end: '' };
  // Anything not on offer: a past time, a Friday, 3 in the morning.
  if (!offeredTimes().includes(wanted.start)) return refuse('That time is not open. Pick another one.', 409, { retime: true });
  wanted.end = endOf(wanted.start);

  const config = readSettings();
  if ('missing' in config) {
    if (isPreview()) return NextResponse.json({ ...receipt({ ...wanted, meetingUrl: 'https://meet.google.com/', sequence: 0 }), missing: config.missing });
    console.error('Booking: missing settings:', config.missing.join(', '));
    return refuse(NOT_SET_UP, 503);
  }

  const { settings } = config;
  const calendar = openCalendar(settings);
  const origin = siteOrigin(request);
  const { notify } = settings;
  try {
    const answer = await calendar.book({ ...wanted, ...eventText(wanted, origin) });
    if (answer.outcome === 'taken') return refuse('Someone just took that time. Pick another one.', 409, { retime: true });
    if (answer.outcome === 'already') return refuse('That email address already has a call booked. The link in its confirmation email moves or cancels it.', 409);
    if (answer.outcome !== 'ok') return refuse('That\'s all the bookings I can take today. Send me a message instead, or try tomorrow.', 409);
    const { booking } = answer;

    // A call counts as booked once it is on my calendar and both emails are
    // accepted. If either email fails, the call comes off the calendar again.
    if (!(await sendMail(settings, ownerMail('booked', booking, notify, origin), `${booking.id} booked owner`))) {
      await calendar.cancel(booking.id);
      return refuse(FAILED, 502);
    }
    if (!(await sendMail(settings, visitorMail('booked', booking, notify, origin), `${booking.id} booked visitor`))) {
      await calendar.cancel(booking.id);
      await sendMail(settings, ownerMail('undone', booking, notify, origin), `${booking.id} undone owner`);
      return refuse(`I could not send a confirmation to ${booking.email}, so nothing was booked. Check the address and try again.`, 502);
    }
    return NextResponse.json(receipt(booking));
  } catch (err) {
    console.error('Booking:', err);
    // The calendar's reply can get lost after the call was added. Take it off,
    // so the time is not held by a booking the visitor was told not to count on.
    await calendar.cancel(wanted.id).catch((e: unknown) => console.error('Booking: clean-up failed:', e));
    return refuse(UNSURE, 502);
  }
}
