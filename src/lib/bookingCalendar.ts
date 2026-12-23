/**
 * The site's side of the booking calendar. The other side is
 * scripts/booking-calendar.gs, which runs in my Google account and holds the
 * bookings as events on my calendar. There is no other copy of them.
 */
export interface Booking {
  /** 32 random hex characters: the event's id, and the secret in the link that moves or cancels the call */
  id: string;
  start: string;
  end: string;
  name: string;
  email: string;
  notes: string;
  timeZone: string;
  /** Google Meet, made for this call */
  meetingUrl: string;
  /** goes up on every change, as calendars expect */
  sequence: number;
}

export type NewBooking = Omit<Booking, 'meetingUrl' | 'sequence'> & { title: string; description: string };

type Outcome<Refusal extends string> = { outcome: 'ok'; booking: Booking } | { outcome: Refusal };

export const isCalendarUrl = (value: string | undefined): value is string =>
  /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(value ?? '');

export function createBookingCalendar({ url, secret }: { url: string; secret: string }) {
  async function ask<T>(action: string, args: object): Promise<T> {
    // Apps Script answers with a redirect to the reply, which fetch follows.
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, action, ...args }),
      cache: 'no-store',
      signal: AbortSignal.timeout(25_000),
    });
    // When the script itself breaks, Google answers 200 with an HTML page.
    const data = (await res.json().catch(() => null)) as { result?: T; error?: string } | null;
    if (!res.ok || !data || data.result === undefined) throw new Error(`Booking calendar, ${action}: ${data?.error ?? `status ${res.status}, no usable reply`}`);
    return data.result;
  }

  return {
    /** What is on my calendar between two times. */
    busy: (from: string, to: string) => ask<{ start: string; end: string }[]>('busy', { from, to }),
    /** Adds a call. `already`: this email address has one coming up. `full`: too many new bookings today. */
    book: (booking: NewBooking) => ask<Outcome<'already' | 'taken' | 'full'>>('book', { booking }),
    find: (id: string) => ask<Booking | null>('find', { id }),
    move: (id: string, start: string, end: string) => ask<Outcome<'taken' | 'gone'>>('move', { id, start, end }),
    /** The booking it cancelled, or null when it was already gone. */
    cancel: (id: string) => ask<Booking | null>('cancel', { id }),
  };
}
