import { NextResponse } from 'next/server';
import { endOf, isBookingId, offeredTimes } from '@/lib/booking';
import type { Booking } from '@/lib/bookingCalendar';
import type { BookingEvent } from '@/lib/bookingEmail';
import { clientIp, createRateLimiter } from '@/lib/rateLimit';
import { openCalendar, ownerMail, readSettings, sendMail, siteOrigin, visitorMail } from '../desk';

// Looks up, moves or cancels a booking for whoever has the link from its
// confirmation email. POST for all three: the link's secret stays out of
// addresses, and a mail scanner that opens links cannot cancel anything.

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const limited = createRateLimiter(30, 10 * 60 * 1000);

const GONE = 'This link no longer matches a booking. The call was cancelled or is over.';

const refuse = (error: string, status: number, extra: object = {}) => NextResponse.json({ error, ...extra }, { status });
const view = ({ id, start, name, email, meetingUrl }: Booking) => ({ id, start, name, email, meetingUrl });

export async function POST(request: Request) {
  const rate = limited(clientIp(request.headers));
  if (!rate.ok) {
    return NextResponse.json({ error: 'Too many tries from your connection. Give it a few minutes.' }, { status: 429, headers: { 'Retry-After': String(rate.retryAfter) } });
  }

  const { id, action, start } = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  if (!isBookingId(id)) return refuse(GONE, 404);

  const config = readSettings();
  if ('missing' in config) {
    console.error('Booking: missing settings:', config.missing.join(', '));
    return refuse('Booking is not set up yet.', 503);
  }
  const { settings } = config;
  const calendar = openCalendar(settings);
  const origin = siteOrigin(request);

  /** Tells both of us. The calendar is already changed, so the page says so if their email fails. */
  const tell = async (event: BookingEvent, b: Booking, was?: string) => {
    const key = `${b.id} ${event} ${b.sequence}`;
    const [, emailed] = await Promise.all([
      sendMail(settings, ownerMail(event, b, settings.notify, origin, was), `${key} owner`),
      sendMail(settings, visitorMail(event, b, settings.notify, origin, was), `${key} visitor`),
    ]);
    return emailed;
  };

  try {
    const booking = await calendar.find(id);
    if (!booking || Date.parse(booking.start) <= Date.now()) return refuse(GONE, 404);

    if (action === 'look') return NextResponse.json({ booking: view(booking) });

    if (action === 'cancel') {
      const cancelled = await calendar.cancel(id);
      if (!cancelled) return refuse(GONE, 404);
      return NextResponse.json({ cancelled: true, emailed: await tell('cancelled', { ...cancelled, sequence: cancelled.sequence + 1 }) });
    }

    if (action === 'move') {
      if (typeof start !== 'string' || !offeredTimes().includes(start)) return refuse('That time is not open. Pick another one.', 409, { retime: true });
      const answer = await calendar.move(id, start, endOf(start));
      if (answer.outcome === 'taken') return refuse('Someone just took that time. Pick another one.', 409, { retime: true });
      if (answer.outcome !== 'ok') return refuse(GONE, 404);
      return NextResponse.json({ booking: view(answer.booking), emailed: await tell('moved', answer.booking, booking.start) });
    }

    return refuse('Unknown action', 400);
  } catch (err) {
    console.error('Booking:', err);
    return refuse('That did not go through. Please try again.', 502);
  }
}
