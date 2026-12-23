import { describe, expect, it } from 'vitest';
import { callName, callPlace, haveReady } from '@/content/booking';
import { ownerEmail, visitorEmail } from './bookingEmail';
import type { Booking } from './bookingCalendar';

const words = { callName, callPlace, haveReady };
const b: Booking = {
  id: 'a'.repeat(32), start: '2027-01-05T18:00:00.000Z', end: '2027-01-05T18:30:00.000Z', name: 'Ada Lovelace', email: 'ada@example.com',
  notes: 'Quotes <take>\ntwo days', timeZone: 'America/Chicago', meetingUrl: 'https://meet.google.com/abc?a=1&b=2', sequence: 0,
};
const urls = { change: 'https://mitchell-codes.com/book/change#x.y', book: 'https://mitchell-codes.com/book' };
const mine = { change: urls.change };

describe('to the person who booked', () => {
  it('has the time in both zones, the Meet link, what to bring and the change link, in both versions', () => {
    const mail = visitorEmail('booked', b, words, urls);
    expect(mail.subject).toBe('Booked: Free AI audit, Tuesday, January 5, 12:00 PM CST');
    for (const text of ['Tuesday, January 5', '12:00 PM CST', 'Tuesday, January 5, 1:00 PM EST', '30 minutes', 'Join on Google Meet', 'Move or cancel the call', haveReady.title]) {
      expect(mail.html).toContain(text);
      expect(mail.text).toContain(text);
    }
    for (const item of haveReady.items) expect(mail.text).toContain(`- ${item}`);
    expect(mail.text).toContain(b.meetingUrl);
    expect(mail.text).toContain(urls.change);
    expect(mail.html).toContain('href="https://meet.google.com/abc?a=1&amp;b=2"');
    expect(mail.text).toContain("don't send passwords or customer data");
  });

  it('leaves my time out when theirs reads the same', () => {
    expect(visitorEmail('booked', { ...b, timeZone: 'America/Toronto' }, words, urls).text).not.toContain('My time');
  });

  it('does not repeat their notes, and never turns a name into a link', () => {
    const mail = visitorEmail('booked', { ...b, name: 'cheap.example' }, words, urls);
    expect(mail.text).not.toContain('Quotes');
    expect(mail.text).toContain('Hi cheap. example,');
  });

  it('gives the old and the new time after a move', () => {
    const mail = visitorEmail('moved', b, words, urls, '2027-01-06T18:00:00.000Z');
    expect(mail.subject).toMatch(/^New time: /);
    expect(mail.text).toContain('from Wednesday, January 6, 12:00 PM CST');
    expect(mail.text).toContain('Move or cancel the call');
  });

  it('confirms a cancel with a way to book again and no Meet link', () => {
    const mail = visitorEmail('cancelled', b, words, urls);
    expect(mail.subject).toMatch(/^Cancelled: /);
    expect(mail.text).toContain(urls.book);
    expect(mail.html).not.toContain('meet.google.com');
  });
});

describe('to me', () => {
  it('says who, when and what they wrote, escaped', () => {
    const mail = ownerEmail('booked', b, words, mine);
    expect(mail.subject).toBe('Ada Lovelace, booked: Tuesday, January 5, 1:00 PM EST');
    expect(mail.text).toContain('Their time: Tuesday, January 5, 12:00 PM CST');
    expect(mail.text).toContain('Email: ada@example.com');
    expect(mail.html).toContain('Quotes &lt;take&gt;<br>two days');
    expect(mail.text).toContain(mine.change);
  });

  it('gives the old time after a move, and only the facts after a cancel', () => {
    expect(ownerEmail('moved', b, words, mine, '2027-01-06T18:00:00.000Z').text).toContain('Was: Wednesday, January 6, 1:00 PM EST');
    const cancelled = ownerEmail('cancelled', { ...b, notes: '' }, words, mine);
    expect(cancelled.subject).toContain('cancelled');
    expect(cancelled.text).toContain('Notes: None');
    expect(cancelled.text).not.toContain('meet.google.com');
  });

  it('says why when a booking had to be undone', () => {
    const mail = ownerEmail('undone', b, words, mine);
    expect(mail.subject).toContain('not booked');
    expect(mail.text).toContain('could not send their confirmation');
    expect(mail.text).not.toContain('meet.google.com');
  });
});
