/** The calendar file (RFC 5545) attached to a visitor's emails. Pure. */

export interface CalendarEvent {
  uid: string;
  sequence: number;
  start: string;
  end: string;
  title: string;
  description: string;
  url: string;
  organizer: { name: string; email: string };
  attendee: { name: string; email: string };
  /** when the file was written */
  stamp: string;
}

const stamp = (iso: string) => iso.replace(/[-:]|\.\d+/g, '');
const text = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const param = (s: string) => `"${s.replace(/["\r\n]/g, '')}"`;

/** Lines over 75 bytes continue on the next line after a space. */
function fold(line: string): string {
  const out: string[] = [];
  let current = '';
  let size = 0;
  for (const char of Array.from(line)) {
    const bytes = Buffer.byteLength(char);
    if (size + bytes > 73) {
      out.push(current);
      current = '';
      size = 0;
    }
    current += char;
    size += bytes;
  }
  return [...out, current].join('\r\n ');
}

/** `request` adds the call to a calendar or updates it; `cancel` takes it off. */
export function calendarFile(event: CalendarEvent, method: 'request' | 'cancel'): string {
  const cancelled = method === 'cancel';
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//mitchell-codes.com//Booking//EN',
    'CALSCALE:GREGORIAN',
    `METHOD:${cancelled ? 'CANCEL' : 'REQUEST'}`,
    'BEGIN:VEVENT',
    `UID:${event.uid}`,
    `SEQUENCE:${event.sequence}`,
    `DTSTAMP:${stamp(event.stamp)}`,
    `DTSTART:${stamp(event.start)}`,
    `DTEND:${stamp(event.end)}`,
    `SUMMARY:${text(event.title)}`,
    `DESCRIPTION:${text(event.description)}`,
    `LOCATION:${text(event.url)}`,
    `ORGANIZER;CN=${param(event.organizer.name)}:mailto:${event.organizer.email}`,
    `ATTENDEE;CN=${param(event.attendee.name)};ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;RSVP=FALSE:mailto:${event.attendee.email}`,
    `STATUS:${cancelled ? 'CANCELLED' : 'CONFIRMED'}`,
    'TRANSP:OPAQUE',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].map(fold).join('\r\n');
}
