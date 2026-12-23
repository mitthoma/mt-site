import { describe, expect, it } from 'vitest';
import { calendarFile, type CalendarEvent } from './ics';

const event: CalendarEvent = {
  uid: 'u1@mitchell-codes.com', sequence: 2, start: '2027-01-05T18:00:00.000Z', end: '2027-01-05T18:30:00.000Z',
  title: 'Free AI audit; with commas, too', description: 'Line one\nLine two', url: 'https://meet.google.com/abc-defg-hij',
  organizer: { name: 'Mitchell "MT" Thomas', email: 'me@example.com' }, attendee: { name: 'Ada', email: 'ada@example.com' },
  stamp: '2026-12-23T23:00:00.123Z',
};
const unfold = (file: string) => file.replace(/\r\n /g, '');

describe('calendarFile', () => {
  it('writes the call in UTC with its id, sequence and people', () => {
    const file = unfold(calendarFile(event, 'request'));
    for (const line of [
      'METHOD:REQUEST', 'UID:u1@mitchell-codes.com', 'SEQUENCE:2', 'DTSTAMP:20261223T230000Z', 'DTSTART:20270105T180000Z', 'DTEND:20270105T183000Z',
      'SUMMARY:Free AI audit\\; with commas\\, too', 'DESCRIPTION:Line one\\nLine two', 'LOCATION:https://meet.google.com/abc-defg-hij',
      'ORGANIZER;CN="Mitchell MT Thomas":mailto:me@example.com', 'STATUS:CONFIRMED',
    ]) expect(file.split('\r\n')).toContain(line);
    expect(file).toMatch(/ATTENDEE;CN="Ada";.*:mailto:ada@example\.com/);
  });

  it('cancels with the same id', () => {
    const file = calendarFile(event, 'cancel');
    expect(file).toContain('METHOD:CANCEL');
    expect(file).toContain('STATUS:CANCELLED');
    expect(file).toContain('UID:u1@mitchell-codes.com');
  });

  it('keeps every line within 75 bytes without cutting a character in half', () => {
    const description = 'Ünïcödé 李小龍 '.repeat(40);
    const file = calendarFile({ ...event, description }, 'request');
    for (const line of file.split('\r\n')) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
    expect(unfold(file)).toContain(`DESCRIPTION:${description}`);
  });
});
