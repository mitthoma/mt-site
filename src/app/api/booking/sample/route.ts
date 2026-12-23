import { endOf, offeredTimes } from '@/lib/booking';
import type { BookingEvent } from '@/lib/bookingEmail';
import { isPreview, ownerMail, siteOrigin, visitorMail } from '../desk';

// Shows a booking email in the browser with made-up details, so its look can
// be checked without sending one. Previews only: the live site answers 404.
// ?event=booked|moved|cancelled  &to=visitor|owner

export const dynamic = 'force-dynamic';

const EVENTS: BookingEvent[] = ['booked', 'moved', 'cancelled'];

export async function GET(request: Request) {
  if (!isPreview()) return new Response('Not found', { status: 404 });
  const q = new URL(request.url).searchParams;
  const event = EVENTS.find((e) => e === q.get('event')) ?? 'booked';
  const [first, second] = offeredTimes();
  const booking = {
    id: '0'.repeat(32),
    start: second,
    end: endOf(second),
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    notes: 'Quotes take us two days. I would like them out the same afternoon.',
    timeZone: 'America/Chicago',
    meetingUrl: 'https://meet.google.com/',
    sequence: 0,
  };
  const mail = (q.get('to') === 'owner' ? ownerMail : visitorMail)(event, booking, 'me@example.com', siteOrigin(request), event === 'moved' ? first : undefined);
  return new Response(mail.html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' } });
}
