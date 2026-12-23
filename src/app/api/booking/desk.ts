/**
 * Everything the booking endpoints share: the settings, the calendar and the
 * emails. The rules are in src/lib/booking.ts, the emails' look in
 * src/lib/bookingEmail.ts.
 */
import { createHash } from 'node:crypto';
import { Resend } from 'resend';
import { BOOKING_PATH, callName, callPlace, CHANGE_PATH, haveReady } from '@/content/booking';
import { createBookingCalendar, isCalendarUrl, type Booking } from '@/lib/bookingCalendar';
import { ownerEmail, visitorEmail, type BookingEvent, type BookingMail, type OwnerEvent } from '@/lib/bookingEmail';
import { EMAIL_RE } from '@/lib/contact';
import { calendarFile } from '@/lib/ics';
import { SITE_URL } from '@/lib/site';

const FROM_EMAIL = 'bookings@mitchell-codes.com'; // the domain is verified in Resend
const ME = 'Mitchell Thomas';
const words = { callName, callPlace, haveReady };

export interface Settings {
  resendKey: string;
  /** where booking emails to me go. A setting, so the address is not in the repo. */
  notify: string;
  calendarUrl: string;
  calendarSecret: string;
}

/** The settings, or the names of the ones that are missing or unusable. Read per request, so the build needs none. */
export function readSettings(env: NodeJS.ProcessEnv = process.env): { settings: Settings } | { missing: string[] } {
  const settings = {
    resendKey: env.RESEND_API_KEY ?? '',
    notify: env.BOOKING_NOTIFY_EMAIL ?? '',
    calendarUrl: env.BOOKING_CALENDAR_URL ?? '',
    calendarSecret: env.BOOKING_CALENDAR_SECRET ?? '',
  };
  const missing: string[] = [];
  if (!settings.resendKey) missing.push('RESEND_API_KEY');
  if (!EMAIL_RE.test(settings.notify)) missing.push('BOOKING_NOTIFY_EMAIL');
  if (!isCalendarUrl(settings.calendarUrl)) missing.push('BOOKING_CALENDAR_URL');
  if (!settings.calendarSecret) missing.push('BOOKING_CALENDAR_SECRET');
  return missing.length > 0 ? { missing } : { settings };
}

/** True on Vercel previews and in local dev: anywhere that is not the live site. */
export const isPreview = () => (process.env.VERCEL_ENV ?? process.env.NODE_ENV) !== 'production';

export const openCalendar = (s: Settings) => createBookingCalendar({ url: s.calendarUrl, secret: s.calendarSecret });

/** Links in emails point at the site that took the booking, so a preview's emails can be tested there. */
export const siteOrigin = (request: Request) => (isPreview() ? new URL(request.url).origin : SITE_URL);

/** After the #, so the secret never reaches a server log or another site. */
export const changeUrl = (origin: string, id: string) => `${origin}${CHANGE_PATH}#${id}`;

/** What the event on my calendar says. Bookings made on a preview are marked as tests. */
export const eventText = (b: Pick<Booking, 'id' | 'name' | 'email' | 'notes'>, origin: string) => ({
  title: `${isPreview() ? '[Test] ' : ''}${callName}: ${b.name}`,
  description: [`${b.name}, ${b.email}`, b.notes && `Notes: ${b.notes}`, `Move or cancel, and tell them: ${changeUrl(origin, b.id)}`].filter(Boolean).join('\n\n'),
});

interface OutgoingMail extends BookingMail {
  from: string;
  to: string[];
  replyTo: string;
  attachments?: { filename: string; content: string; contentType: string }[];
}

export function visitorMail(event: BookingEvent, b: Booking, notify: string, origin: string, was?: string): OutgoingMail {
  const change = changeUrl(origin, b.id);
  const method = event === 'cancelled' ? 'cancel' : 'request';
  const file = calendarFile({
    uid: `${b.id.slice(0, 16)}@mitchell-codes.com`, // half the id: enough to be unique, useless as the secret
    sequence: b.sequence,
    start: b.start,
    end: b.end,
    stamp: new Date().toISOString(),
    title: `${callName} with ${ME}`,
    url: b.meetingUrl,
    description: [`Join on Google Meet: ${b.meetingUrl}`, `${haveReady.title}:\n${haveReady.items.map((i) => `- ${i}`).join('\n')}`, `Move or cancel: ${change}`].join('\n\n'),
    organizer: { name: ME, email: notify },
    attendee: { name: b.name, email: b.email },
  }, method);
  return {
    from: `${ME} <${FROM_EMAIL}>`,
    to: [b.email],
    replyTo: notify,
    ...visitorEmail(event, b, words, { change, book: `${origin}${BOOKING_PATH}` }, was),
    attachments: [{
      filename: 'invite.ics',
      content: Buffer.from(file).toString('base64'),
      contentType: `text/calendar; charset=utf-8; method=${method.toUpperCase()}`,
    }],
  };
}

export function ownerMail(event: OwnerEvent, b: Booking, notify: string, origin: string, was?: string): OutgoingMail {
  return {
    from: `mitchell-codes.com <${FROM_EMAIL}>`,
    to: [notify],
    replyTo: b.email,
    ...ownerEmail(event, b, words, { change: changeUrl(origin, b.id) }, was),
  };
}

/** Sends one email, trying twice. Resend drops the repeat if the first try did get through. */
export async function sendMail(s: Settings, mail: OutgoingMail, key: string): Promise<boolean> {
  const resend = new Resend(s.resendKey);
  const idempotencyKey = createHash('sha256').update(key).digest('hex');
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { error } = await resend.emails.send(mail, { idempotencyKey });
      if (!error) return true;
      console.error('Booking email:', error);
    } catch (err) {
      console.error('Booking email:', err);
    }
  }
  return false;
}
